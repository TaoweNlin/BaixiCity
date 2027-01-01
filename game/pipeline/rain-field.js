import {grade} from '../world/datum.js'
import {roadFloor} from '../library/alignment.js'
import {atPoint} from '../library/kit.js'
import {bridges} from '../world/atlas.js'
import {seaStops} from '../library/bay-line.js'
const size=256,step=.25,half=size*step*.5
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a))
const mask=(x,y,z,w,d,yaw=0)=>({x,y,z,w,d,c:Math.cos(yaw),s:Math.sin(yaw),radius:Math.hypot(w,d)*.5})
function structure(city){
 const list=[]
 const add=p=>list.push(p)
 for(const b of city.district.town.blocks){
   if(!b.w||!b.d||!b.h||b.asset==='port.crane'||b.asset==='port.gantry'||b.asset==='port.yard')continue
   add(mask(b.x,(b.y||0)+b.h,b.z,b.w-.21,b.d-.3,b.yaw))
 }
 for(const q of city.stores){
   const p=atPoint(q.x,0,q.z,q.yaw,{x:0,z:-4.295})
   add(mask(p.x,4.479,p.z,12.135,9.214,q.yaw))
 }
 for(const p of city.contacts){
   if((p.w*p.d<1.6||p.h<.07)&&!p.id?.includes('awning')||p.y+p.h<1.62||p.id==='boundary'||p.d>320||p.w>320)continue
   if(!p.w||!p.d||!Number.isFinite((p.y||0)+p.h))continue
   if(/upper|awning|tower|shop|roof|building|commercial|city.block|station|plate|loft|wall|bridge|car|shelter|canopy|hall/.test(p.id))
    add(mask(p.x,(p.y||0)+p.h,p.z,p.w,p.d,p.yaw))
 }
 for(const q of city.district.dressing?.props||[]){
    const height=({'parking.ev':3.06,'street.kiosk':2.776,'street.bus':2.868,'street.cafe':2.726,'market.citrus':2.216})[q.tag]
    if(height)add(mask(q.x,height,q.z,q.w*.971,q.d*.978,q.yaw))
 }
 for(const p of seaStops)add(mask(p.x,p.y+3.561,p.z-.512,28.637,5.332))
 return list
}
export class RainField{
 constructor(){
   this.size=size
   this.data=new Uint16Array(size*size)
   this.elevations=new Float32Array(65*65)
   this.world=null
   this.x=this.z=Infinity
   this.count=0;this.lastMs=0
 }
 update(city,cam){
   if(!city?.district)return false
   if(Math.abs(cam.x-this.x)<8.3&&Math.abs(cam.z-this.z)<8.3&&this.world===city)return false
   const t=performance.now()
   if(this.world!==city){this.world=city;this.shapes=structure(city)}
   this.x=8*Math.round(cam.x/8);this.z=8*Math.round(cam.z/8)
   this.left=this.x-half;this.top=this.z-half
   const u=this.left,v=this.top
   const A=this.data,H=this.elevations
   // A metre-scale datum carries the slopes. Quarter-metre samples preserve
   // narrow roofs and platform awnings. Values are encoded at 1/256 metre.
   for(let j=0;j<=64;j++)for(let i=0;i<=64;i++){
     const x=u+i,z=v+j
     let y=-.007
     if(z>83.941){
       const valid=(Math.abs(x-395.821)<18.1||Math.abs(x-589.421)<18.1)&&z<115.4||z<93.47&&(Math.abs(x-825)<5||Math.abs(x+458.5)<5)
       y=valid?(roadFloor(x,z,cam.y)||-.854):-.854
     }else if(z< -292&&z> -392){
       y=bridges.some(q=>Math.abs(q.x-x)<10.12)?0:-3.084
     }else if(z< -496)y=grade(x,z)-.043
     else if(x>35&&x<238&&z> -192&&z<70)y=roadFloor(x,z,99)
     H[j*65+i]=y
   }
   for(let z=0;z<size;z++)for(let x=0;x<size;x++){
      const i=(z>>2)*65+(x>>2),r=(.5+(x&3))*.25,s=(.5+(z&3))*.25
      const h=H[i]+r*(H[i+1]-H[i]),k=H[i+65]+r*(H[i+66]-H[i+65])
      A[z*size+x]=clamp(Math.round((h+(k-h)*s+12)*256),0,65535)
   }
   for(const p of this.shapes){
      if(Math.abs(p.x-this.x)>half+p.radius||Math.abs(p.z-this.z)>half+p.radius)continue
      const minX=Math.max(0,Math.floor((p.x-p.radius-u)*4)),maxX=Math.min(size-1,Math.ceil((p.x+p.radius-u)*4))
      const minZ=Math.max(0,Math.floor((p.z-p.radius-v)*4)),maxZ=Math.min(size-1,Math.ceil((p.z+p.radius-v)*4))
      const height=clamp(Math.round((p.y+12)*256),0,65535)
      for(let z=minZ;z<=maxZ;z++){
        const dz=v+(z+.5)*step-p.z
        for(let x=minX;x<=maxX;x++){
           const dx=u+(x+.5)*step-p.x
           if(Math.abs(dx*p.c-dz*p.s)>.5*p.w||Math.abs(dx*p.s+dz*p.c)>.5*p.d)continue
           const i=z*size+x;A[i]=Math.max(height,A[i])
        }
      }
   }
   this.lastMs=Math.round((performance.now()-t)*100)*.01;this.count++
   return true
 }
 shelter(x,y,z){
   const u=Math.floor((x-this.left)*4),v=Math.floor((z-this.top)*4)
   if(u<0||u>=size||v<0||v>=size||!this.count)return false
   return this.data[v*size+u]>(y+13.92)*256
 }
}
export const weatherNames=['晴天','海湾阵雨','雨后初晴']
export function climate(){
 const sheet=new RainField()
 let mode=0,rain=0,wet=0,shade=0,hand=0,stow=0,inside=false,epoch=0
 function set(v,instant=false){
   mode=((v%3)+3)%3
   if(instant){
      rain=+(mode===1);wet=mode===0?0:mode===1?1:.796;shade=mode===1?.996:mode===2?.162:0
   }
   epoch++
   return weatherNames[mode]
 }
 const move=(v,d,amount)=>Math.abs(v-d)<amount?d:v+Math.sign(d-v)*amount
 function tick(h,a,covered=false,occupied=false,accelerating=false){
   const after=mode===2,storm=mode===1
   rain=move(rain,+storm,h*(storm?.526:.744))
   shade=move(shade,storm?1:after?.162:0,h*(storm?.502:.354))
   wet=move(wet,storm?1:after?.796:0,h*(storm?.361:after?.354:.121))
   inside=covered||sheet.shelter(a.x,a.y,a.z)
   const threshold=rain>0&&sheet.shelter(a.x+(a.vx||0)*.388,a.y,a.z+(a.vz||0)*.388)
   // Start folding at launch, before the reach plant of the first fast step.
   // Hold it through a braking plant or reversal so it cannot flash open.
   const racing=a.status==='free'&&(accelerating||a.mode==='sprint'||a.speed>4.66)
   stow=racing||a.status==='air'?.36:Math.max(0,stow-h)
   const legal=stow===0&&!inside&&!threshold&&a.grounded&&!occupied&&a.status==='free'&&!['drink','reach','jump','greet'].includes(a.mode)
   hand=a.status==='air'?0:move(hand,legal&&rain>.15?1:0,h*(stow?2.86:legal?1.461:1.96))
 }
 return {set,tick,sheet,get mode(){return mode},get rain(){return rain},get cloud(){return shade},
    get wet(){return wet},get label(){return weatherNames[mode]},get umbrella(){return hand},get covered(){return inside},get epoch(){return epoch}}
}
