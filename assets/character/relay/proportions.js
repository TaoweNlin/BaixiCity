import {Matrix4} from 'three'
import {smoothstep as ramp} from '@arcforge2/core'

// Move the knee hinge, the pad pivot and the IK lengths as one unit.
// The femur and tibia are collinear in the bind pose. Moving along the
// local axis preserves the two hip sockets and both foot attachments.
const drop=.048
export const kneeLowering=1000*drop
export const stationY=y=>y-kneeLowering*ramp(110,513,y)*ramp(846,685,y)

export function summerProportions(rig,profile,base){
 const items=[10,12,18,20].map(id=>{
   const inverse=rig.skeleton.boneInverses[id]
   const original=inverse.clone()
   const summer=new Matrix4().makeTranslation(0,drop,0).multiply(original)
   return {inverse,original,summer}
 })
 return (enabled,sole)=>{
   for(const {inverse,original,summer} of items)inverse.copy(enabled?summer:original)
   profile.thigh=base.thigh+(enabled?drop:0)
   profile.shin=base.shin-(enabled?drop:0)
   profile.soleMM=enabled?sole:base.soleMM
 }
}

