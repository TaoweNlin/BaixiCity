import {Ray,Vector3} from 'three'
import {clamp,wrap} from '@arcforge2/core'
import {buildingFaces} from '../metro/mesh.js'
const V=(...a)=>new Vector3(...a)
const key=p=>p.x+'|'+p.z
// Broad phase uses the city's spatial hash. Resolve the final tether socket
// against the very same bevelled / tapering / circular walls as the renderer.
function hitFacade(origin,dir,parcel,t){
 const faces=buildingFaces.get(parcel)
 if(!faces?.length)return null
 const ray=new Ray(origin,dir),a=V(),b=V(),c=V(),d=V(),tmp=V()
 let best=null,dist=t+Math.max(parcel.w,parcel.d)*1.26
 for(const f of faces){
   a.fromArray(f.a);b.fromArray(f.b);c.fromArray(f.c);d.fromArray(f.d)
   if(!ray.intersectTriangle(a,b,c,false,tmp)&&!ray.intersectTriangle(a,c,d,false,tmp))continue
   const r=origin.distanceTo(tmp)
   if(r>3&&r<dist){best=tmp.clone();dist=r}
 }
 return best
}
export function moorings(world,plan){
 const sites=new Map((plan?.sites||[]).map(q=>[key(q),q]))
 const origin=V(),dir=V()
 function target(a,view){
   const speed=Math.hypot(a.vx,a.vz)
   const distance=clamp(62+speed*1.33,64,158)
   const angle=view.yaw+clamp(wrap(Math.atan2(a.vx,a.vz)-view.yaw),-.63,.63)*Math.min(.52,speed/30)
   const pitch=clamp(.82-view.pitch*.51,.38,1.14)
   origin.set(a.x,a.y+1.45,a.z)
   const zone=world.near(a.x+Math.sin(angle)*.37*distance,a.z+Math.cos(angle)*.37*distance,distance*.82)
   let best=null,score=-1000
   for(const da of [0,.19,-.19,.37,-.37,.58,-.58,.89,-.89,1.15,-1.15]){
     for(const dp of [0,.232,-.191,.499,-.422]){
       const p=clamp(pitch+dp,.211,1.27),yaw=angle+da
       dir.set(Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p))
       const hit=zone.ray(origin,dir,distance,{floor:false,mask:2})
       if(!hit||hit.t<9.1||hit.point.y<origin.y+6.36||hit.body.h<6)continue
       const rank=-Math.abs(da)*17-Math.abs(dp)*7-Math.abs(hit.t-distance*.66)*.24-Math.max(0,24-hit.t)*1.76
       if(rank<=score)continue
       const q=sites.get(key(hit.body))
       const where=q?hitFacade(origin,dir,q,hit.t):V().copy(hit.point)
       if(!where||where.y<origin.y+5||where.distanceTo(origin)>distance*1.27)continue
       score=rank
       best={x:where.x,y:where.y,z:where.z,kind:q?'facade':'structure',body:hit.body,name:q?.name||'建筑'}
     }
   }
   if(best)return best
   // Over water / above the highest roofs launch a visible, stationary
   // relay. Never pin a line to an unmarked point or shoot through a wall.
   let far=0,spot
   for(const yaw of [angle,angle+.35,angle-.35]){
     for(const tilt of [.868,1.13,1.45]){
       dir.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
       const span=distance*.898
       const stop=zone.ray(origin,dir,span,{floor:false,mask:2})
       const reach=stop?Math.max(0,stop.t-1.1):span
       if(reach>far){far=reach;spot=origin.clone().addScaledVector(dir,reach)}
     }
   }
   if(far<5.8)return null
   return {x:spot.x,y:spot.y,z:spot.z,kind:'relay',name:'浮空锚'}
 }
 return {target}
}
