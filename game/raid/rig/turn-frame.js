import {Vector3,Quaternion} from 'three'
import {wrap} from '@arcforge2/core'

const up=new Vector3(0,1,0)
const spin=a=>new Quaternion().setFromAxisAngle(up,a)
const heading=q=>{
 const forward=new Vector3(0,0,1).applyQuaternion(q)
 return Math.atan2(forward.x,forward.z)
}

// The belt, ribs, head, wrists and soles share one unwrapped heading.
// When cover is interrupted at exactly half a turn their individually
// shortest quaternion arcs can disagree by a complete revolution.
export function turnFrame(c,pose,h){
 const t=c.w
 if(t>=1||t<=0){
   h.coverArc=null
   return null
 }
 const from=heading(pose.hipsQ),to=c.bearing.yaw
 let delta=wrap(to-from)
 if(h.coverArc!=null)delta=h.coverArc+wrap(delta-h.coverArc)
 else if(Math.abs(delta)>Math.PI-.19)delta+=delta*c.side>0?-Math.sign(delta)*2*Math.PI:0
 h.coverArc=delta
 const yaw=from+t*delta,A=spin(-from),B=spin(-to),Q=spin(yaw)
 function blend(first,second,w=t){
   const a=A.clone().multiply(first),b=B.clone().multiply(second)
   return a.slerp(b,w).premultiply(Q)
 }
 function orbit(first,second,pivot){
   const a=first.clone().sub(pivot).applyQuaternion(A)
   const b=second.clone().sub(pivot).applyQuaternion(B)
   return a.lerp(b,t).applyQuaternion(Q).add(pivot)
 }
 return {from,to,delta,yaw,blend,orbit}
}