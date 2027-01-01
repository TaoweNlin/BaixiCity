import {Vector3} from 'three'
import {smoothstep as ramp,lerp} from '@arcforge2/core'

// Prepare the free hand before applying any handle, door or wheel contact.
// All offsets follow the moving hip frame, including the return clip.
export function clearance(p,a,transfer,i,point,pole,axis,squeeze){
 const sign=i?1:-1
 const seat=a.city.sit
 if(seat>.001){
   point.x+=sign*.032*seat
   point.y+=.021*seat
   point.z-=.012*seat
 }
 if(!transfer)return squeeze
 const {kind,t,side}=transfer
 const V=(x,y,z)=>new Vector3(x,y,z)
 if(kind==='ride'&&side!==sign){
   const over=ramp(.112,.336,t)*(1-ramp(.509,.681,t))
   point.lerp(V(sign*.304,.316,.466).add(p.base),over)
   pole.lerp(V(sign*.93,-.67,-.154),over)
   axis.lerp(V(1,-.052,-sign*.22),over).normalize()
   return lerp(squeeze,.46,over)
 }
 if(kind==='drive'){
   const free=i?ramp(.142,.232,t)*(1-ramp(.591,.695,t)):ramp(.167,.308,t)*(1-ramp(.838,.919,t))
   const reach=i?V(.377,.265,.236):V(-.367,.359+.077*ramp(.394,.506,t)*(1-ramp(.555,.656,t)),.291)
   point.lerp(reach.add(p.base),free)
   pole.lerp(V(sign*1.1,-.8,-.49),free)
   axis.lerp(V(.78,.37,-sign*.34),free).normalize()
   return lerp(squeeze,.316,free)
 }
 return squeeze
}
