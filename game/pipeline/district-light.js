import {readTrims,trimPalette} from './district-trims.js'
import {volumes,bevels,palettes} from './district-palettes.js'
import {districtGradeWGSL,districtLightingWGSL,headerSize,cellSize,reach} from './district-shader.js'
export {districtGradeWGSL,districtLightingWGSL}

const channels={direct:0,sky:1,ground:4,local:7,lows:10,saturation:13,highs:14,contrast:17,weight:18}
const modes=['day','gold','night']
const ids=Object.freeze(Object.keys(palettes))
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const strength=x=>Number.isFinite(x)?limit(x,0,1.5):1
const ramp=(a,b,x)=>{const t=limit((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const clone=p=>Object.fromEntries(modes.map(k=>[k,p[k].slice()]))
const components=i=>i===0||i===13||i>=17?1:3

// Matches districtCoverage in the compute and display programs. Both the
// CPU colour response and the spatial light use the same overlap priority.
function coverage(b,x,y,z){
 let d=Math.min(x-b.x0,z-b.z0,b.x1-x,b.z1-z)
 if(b.id==='bookshop'){
   for(const plane of bevels)d=Math.min(d,plane[0]*x+plane[1]*z+plane[2])
 }
 return ramp(-b.edge,b.edge,d)*ramp(b.base-.5,b.base,y)*(1-ramp(b.top,b.fade,y))
}
function nearby(b,x,y,z){
 return x>=b.x0-b.edge-reach&&z>=b.z0-b.edge-reach&&x<=b.x1+b.edge+reach&&
   z<=b.z1+b.edge+reach&&y>b.base-.5-reach&&y<b.fade+reach
}
function decode(values){
 const desc={}
 for(const [key,i] of Object.entries(channels)){
   desc[key]=components(i)===1?values[i]:Array.from(values.subarray(i,i+3))
 }
 return desc
}
function resolve(dest,profile,cloud,blend){
 // Overcast softens the residual palette, not the weather or the lamps.
 for(let k=0;k<19;k++){
   const amount=k>=7&&k<10||k===18?1:k===0?1-cloud*.75:1-cloud*.29
   const v=(profile[k]-1)*amount
   dest[k]+=(v-dest[k])*blend
 }
}
function writeCell(out,i,b,v){
 out[i]=b.x0;out[i+1]=b.z0;out[i+2]=b.x1;out[i+3]=b.z1
 out[i+4]=b.edge;out[i+5]=b.top;out[i+6]=b.fade;out[i+7]=b.base
 out[i+8]=v[1];out[i+9]=v[2];out[i+10]=v[3];out[i+11]=v[0]
 out[i+12]=v[4];out[i+13]=v[5];out[i+14]=v[6];out[i+15]=v[18]+1
 out[i+16]=v[7];out[i+17]=v[8];out[i+18]=v[9];out[i+19]=+(b.id==='bookshop')
}

export class DistrictLight{
 constructor(settings={}){
   this.settings=settings
   this.data=new Float32Array(headerSize+cellSize*volumes.length)
   bevels.forEach((p,i)=>this.data.set(p,20+4*i))
   this.ready=false;this.mode='day';this.cloud=0
   this.edits=readTrims(this.settings.districtTrims)
   this.records={};this.live={};this.active=[]
   this.view=new Float32Array(8)
   for(const id of ids){
     this.records[id]=trimPalette(clone(palettes[id]),this.edits[id])
     this.live[id]=new Float32Array(19)
   }
 }
 applyTrims(edits){
   this.edits=readTrims(edits)
   for(const id of ids)this.records[id]=trimPalette(clone(palettes[id]),this.edits[id])
 }
 // Edit absolute multipliers for any phase. The calibration is scoped to
 // this renderer instance, kept separate from the player's saved sliders.
 tune(id,patch,grade='all'){
   if(!ids.includes(id)||grade!=='all'&&!modes.includes(grade))throw RangeError('Unknown district or lighting phase')
   const changes=[]
   for(const [key,value] of Object.entries(patch)){
     if(!Object.hasOwn(channels,key))throw RangeError('Unknown district channel: '+key)
     const i=channels[key],n=components(i),a=n===1?[value]:value
     if(a?.length!==n)throw TypeError('Incorrect number of values: '+key)
     for(let k=0;k<n;k++){
       if(!Number.isFinite(a[k]))throw TypeError('Expected a finite value: '+key)
       const gain=i===18?limit(a[k],0,1):i>=10?limit(a[k],.8,1.2):limit(a[k],.7,1.35)
       changes.push([i+k,gain])
     }
   }
   const record=this.records[id]
   for(const mode of grade==='all'?modes:[grade])for(const [i,v] of changes)record[mode][i]=v
   return decode(record[grade==='all'?this.mode:grade])
 }
 reset(id){
   if(id!==undefined&&!ids.includes(id))throw RangeError('Unknown district')
   for(const name of id===undefined?ids:[id])this.records[name]=trimPalette(clone(palettes[name]),this.edits[name])
 }
 // Predict the steady-state response at an arbitrary survey point without
 // mutating the transition or disturbing the current camera or time of day.
 sample(x,y,z,grade=this.mode,cloud=this.cloud){
   if(!modes.includes(grade)||![x,y,z,cloud].every(Number.isFinite))throw RangeError('Invalid district sample')
   const weights={},mix=new Float32Array(19),v=new Float32Array(19)
   const light=strength(this.settings.regionLight),color=strength(this.settings.regionGrade)
   let remaining=1
   for(const b of volumes){
     if(remaining<=0)break
     const p=this.records[b.id][grade],amount=remaining*coverage(b,x,y,z)*p[18]
     if(amount<=0)continue
     weights[b.id]=(weights[b.id]||0)+amount
     resolve(v,p,limit(cloud,0,1),1)
     for(let i=0;i<18;i++)mix[i]+=amount*v[i]*(i<10?light:color)
     remaining-=amount
   }
   const dominant=Object.keys(weights).reduce((a,id)=>weights[id]>(weights[a]??remaining)?id:a,'city')
   for(let i=0;i<18;i++)mix[i]++
   mix[18]=1-remaining
   return {dominant,weights,neutral:remaining,...decode(mix)}
 }
 status(){
   const u=this.data
   const point=this.ready?this.sample(this.x,this.y,this.z):null
   return {ids,grade:this.mode,cloud:this.cloud,eye:this.ready?[this.x,this.y,this.z]:null,
     regionLight:u[0],regionGrade:u[1],active:this.active.slice(),volumes:u[2],bytes:u.byteLength,
     dominant:point?.dominant,weights:point?.weights,point,
     outdoor:{lows:Array.from(u.subarray(4,7),x=>1+x),highs:Array.from(u.subarray(8,11),x=>1+x),
       saturation:u[7]+1,contrast:u[11]+1},indoor:u[3],
     profiles:Object.fromEntries(ids.map(k=>[k,decode(this.records[k][this.mode])]))}
 }
 prepare(eye,mode,dt,cloud=0){
   const {x,y,z}=eye,u=this.data
   // Do not reset when the camera merely turns, or when TAA history is
   // dropped. A real map jump must not retain the previous district's look.
   const jump=!this.ready||(x-this.x)**2+(y-this.y)**2+(z-this.z)**2>22**2
   this.x=x;this.y=y;this.z=z;this.mode=mode;this.cloud=limit(cloud,0,1)
   const step=!this.ready||dt<=0?1:1-Math.exp(-dt*6.8)
   const blend=jump?1:step
   this.ready=true
   for(const id of ids)resolve(this.live[id],this.records[id][mode],this.cloud,step)
   u[0]=strength(this.settings.regionLight);u[1]=strength(this.settings.regionGrade)
   let count=0,remaining=1,room=0
   this.active.length=0;this.view.fill(0)
   for(const b of volumes){
     if(!nearby(b,x,y,z))continue
     const v=this.live[b.id]
     if(v[18]<=-1)continue
     writeCell(u,headerSize+cellSize*count,b,v)
     this.active[count++]=b.id
     const fraction=coverage(b,x,y,z)*(v[18]+1)
     if(b.id==='bookshop'){
       // Its light and grade are both clipped to the actual room. Keep an
       // independent outdoor look through the doors, even from inside.
       room=fraction
       for(let i=0;i<8;i++)u[12+i]=v[10+i]
     }else if(fraction>0&&remaining>0){
       for(let i=0;i<8;i++)this.view[i]+=v[10+i]*remaining*fraction
       remaining*=1-fraction
     }
   }
   this.used=headerSize+cellSize*count
   u[2]=count;u[3]+=(room-u[3])*blend
   for(let i=0;i<8;i++)u[4+i]+=(this.view[i]-u[4+i])*blend
   return u
 }
}
