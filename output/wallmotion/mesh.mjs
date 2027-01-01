import {V,a,s,hero,props,step,log,equip,dispose} from './harness.mjs'
import {shell} from './hull.mjs'
const {abs,min,max,round}=Math
const mm=t=>Math.round(t*1000)
export const base={weight:1,low:true,side:1,peek:0,blind:0,height:1.063,slide:0,dist:.515}
export const modes={L:{},P:{peek:1},B:{blind:1},R:{low:false},M:{low:false,side:-1},A:{low:false,peek:1},T:{low:false,side:-1,peek:1},X:{low:false,blind:1},Y:{low:false,side:-1,blind:1},D:null}
const short=n=>n.replace(/(Right|Left)(Thumb|Index|Middle|Ring|Little).+$/,'$1Digit').replace('Right','R').replace('Left','L').replace('Lower','Lo').replace('Upper','Up')
const obj=(v,n)=>[mm(v.x),mm(v.y),mm(v.z),n].join('/')
export function measure({stride=3,contact=null,edge=null}={}){
 const c=s.cover
 const diag={below:{},bump:{},wall:{},top:{},sole:{},floor:{},front:{},pos:{},feet:{}}
 const out=Math.max(c?.peek||0,c?.blind||0)
 const xedge=edge??(.04+.33*(1-out))
 const v=V(),q=V()
 const inv=s.prop.root.matrixWorld.clone().invert()
 function take(n,v,g=false){
   const d=diag,x=v.x,y=v.y,z=v.z
   if(y<(d.floor[n]??10)){d.floor[n]=y; d.sole[n]=obj(v,n)}
   if(y<-.001)d.below[n]=mm(d.floor[n])
   d.top[n]=max(d.top[n]??-10,y)
   if(c){
     const depth=c.face?min(z-c.dist,c.height-y,c.span-Math.abs((c.along||0)-x)):
         min(z-c.dist,c.low?c.height-y:x*c.side+xedge)
     if(depth>(d.front[n]??-10)){d.front[n]=depth;d.pos[n]=obj(v,n)}
     if(depth>0)d.wall[n]=mm(d.front[n])
   }
   if(!g&&contact){
     q.copy(v).applyMatrix4(inv)
     if(abs(q.x)<.096&&abs(q.y)<.195&&q.z>-.34&&q.z<.94){
       const fix=contact(q)
       if(fix>0){if(process.argv.includes('--loc')&&fix>.006&&/LUpArm|LRadius/.test(n))d.feet[n]=obj(q,n)+' '+obj(v,n);d.bump[n]=max(mm(fix),d.bump[n]||0)}
     }
   }
 }
 hero.root.traverseVisible(m=>{
   if(!m.isSkinnedMesh||m.name.includes('edge'))return
   const bones=m.skeleton.bones,A=m.geometry.attributes
   const map=bones.map(b=>short(b.name))
   m.skeleton.update()
   for(let i=0;i<A.position.count;i+=stride){
     // The production vertex shader accumulates pose shapes before skinning.
     m.getVertexPosition(i,v)
     v.applyMatrix4(m.matrixWorld)
     const n=map[A.skinIndex.getX(i)]
     take(n,v)
   }
 })
 for(const m of [s.prop.body,s.prop.mag]){
   const pos=m.geometry.attributes.position
   for(let i=0;i<pos.count;i+=stride){
     v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld)
     take('gun',v,true)
   }
 }
 return diag
}
const top=(d,pattern,dir=1)=>Object.entries(d).filter(([k])=>pattern.test(k)).sort((a,b)=>dir*(b[1]-a[1])).map(([k,v])=>[k,mm(v)]).slice(0,1).join(' ')
const clean=(d,p)=>Object.entries(d).filter(([k,v])=>p(k,v)).map(([k,v])=>k+'='+v).join(' ')
export function print(label,d){
 const foot=clean(d.floor,(k,v)=>/KneeVolume|Foot|gun/.test(k)).split(' ').map(k=>k.split('=')).map(([k,v])=>k+' '+mm(+v)).join(' ')
 const bad=clean(d.bump,(k,v)=>!/Digit|Hand/.test(k)||v>7)
 console.log(label,s.coverBreach?'!':'+','roof',top(d.top,/Head|Hair|Fringe/),'floor',top(d.floor,/./,-1),foot,'wall',clean(d.wall,()=>true)||'-','hits',bad||'-','sink',clean(d.below,()=>true)||'-')
 if(process.argv.includes('--loc'))console.log('locations',d.feet)
 if(process.argv.includes('--deep'))console.log(' ',clean(d.sole,(k,v)=>d.floor[k]<.025),'wall',clean(d.pos,(k,v)=>d.front[k]>-.05))
}
if(process.argv[1].endsWith('mesh.mjs')){
 const ids=process.argv.slice(2).filter(x=>x.length===2)
 for(const id of ids.length?ids:['02']){
 await equip(id)
 const contact=shell(s.prop)
 step({down:0},18)
 for(const [key,mode] of Object.entries(modes)){
   if(process.argv.includes('--low')&&!['L','P','B'].includes(key))continue
   if(process.argv.includes('--down')&&key!=='D')continue
   if(process.argv.includes('--high')&&!['R','M','A','T','X','Y'].includes(key))continue
   if(key==='D'){
     step({cover:null,down:0},21)
     for(let i=1;i<=53;i++)step({down:i/53})
     step({},21)
   }else step({cover:{...base,...mode,dist:mode.low===false?.462:.515},aim:mode?.peek||0,fire:mode?.peek||mode?.blind||0,down:0},36)
   const stats=measure({stride:process.argv.includes('--deep')?1:4,contact})
   print(id+key,stats)
   if(process.argv.includes('--log'))log()
 }
 }
 dispose()
}