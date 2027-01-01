import {elbowClearance} from './clearance.js'
import {Vector3,Quaternion} from 'three'
import {clamp,lerp,smoothstep} from '@arcforge2/core'

const up=new Vector3(0,1,0),front=new Vector3(0,0,1)
const swing=(a,b)=>new Quaternion().setFromUnitVectors(a,b)
const reject=(v,n)=>v.addScaledVector(n,-v.dot(n))

// The wrist and trigger are already pinned. Orient the upper sleeve from
// the actual bind rotation and the bend plane, before the forearm shares
// the remaining pronation with the wrist. All rolls are about the bone.
export function sleeveFrames(hero){
 const skel=hero.rig.skeleton
 const clear=[elbowClearance(),elbowClearance()]
 const settle=supportRelease()
 const socket=['Right','Left'].map(side=>{
   const i=skel.bones.findIndex(b=>b.name===side+'UpperArm')
   return new Quaternion().setFromRotationMatrix(skel.boneInverses[i].clone().invert()).normalize()
 })
 const hooks=socket.map((rest,i)=>(p,contact,base,previous,dt,alpha)=>{
    const neutral=p.bodyQ.clone().multiply(rest)
    const axis=up.clone().applyQuaternion(base)
    const result=swing(up.clone().applyQuaternion(neutral),axis).multiply(neutral)
    const desired=reject(contact.fore.clone().negate(),axis)
    const reliable=smoothstep(.14,.68,desired.length())
    const target=front.clone().applyQuaternion(result)
    if(reliable>0){
       desired.normalize()
       const offset=Math.atan2(target.clone().cross(desired).dot(axis),target.dot(desired))
       result.multiply(new Quaternion().setFromAxisAngle(up,clamp(offset,-.72,.72)*.73*reliable))
    }
    if(previous){
       const transported=swing(up.clone().applyQuaternion(previous),axis).multiply(previous)
       transported.rotateTowards(result,dt*7.2)
       result.copy(transported)
    }
    base.slerp(result,alpha)
 })
 return (controls,c,draw,prop,free)=>{
   // A reversal can outlast the wall constraint by a few ticks. Keep
   // the palm's arc until the target is reached even after detachment.
   settle(controls[1],c?.w?free:0,draw>.63&&!c?.fall)
   if(!c?.w){
     for(let i=0;i<2;i++)clear[i](controls[i],null,0)
     if(controls[1].releaseArc){
       controls[1].transportCuff=carryCuff
       controls[1].orientationWeight=1
     }
     return
   }
   const weight=smoothstep(.018,.93,c.w)*(1-smoothstep(.12,.74,c.fall))
   for(let i=0;i<2;i++){
     const t=controls[i]
     clear[i](t,prop,prop?.id==='41'?0:weight*smoothstep(.43,.91,draw),c.lower,1-smoothstep(.01,.55,c.out),c.tall)
     t.armFrame=hooks[i]
     t.orientationWeight=weight
     t.transportCuff=carryCuff
     const extend=Math.sin(Math.PI*smoothstep(0,.982,c.out))
     t.reachSoftness=!i?weight*Math.max(.027*smoothstep(.18,.72,c.blind),.046*extend):0
     t.innerReach=i?0:.144*weight
     t.carryPlane=weight
     t.bendRate=lerp(42,(c.lower?18.2:16)+6*(1-draw),weight)
   }
 }
}

// During palm release the second hand is free. Follow link arcs instead
// of a straight wrist chord through the shoulder. The latch ends on the
// first reachable hand target, not when a timer expires. The firing hand
// stays attached throughout.
function supportRelease(){
 let catching=false
 function travel(sh,elbow,wrist,before,fore,a,b,dt){
   const axis=up.clone().applyQuaternion(before)
   const humerus=sh.clone().sub(elbow).normalize()
   const ulna=elbow.clone().sub(wrist).normalize()
   const distance=Math.max(axis.angleTo(humerus),fore.angleTo(ulna))
   const limit=dt*16.2
   if(distance<=limit){catching=false;return false}
   const phase=limit/distance
   const arc=(A,B)=>A.applyQuaternion(new Quaternion().slerp(swing(A,B),phase))
   const upper=arc(axis,humerus),lower=arc(fore.clone(),ulna)
   const flex=upper.angleTo(lower),max=2.548
   if(flex>max)lower.applyQuaternion(new Quaternion().slerp(swing(lower,upper),1-max/flex))
   elbow.copy(sh).addScaledVector(upper,-a)
   wrist.copy(elbow).addScaledVector(lower,-b)
   catching=true
   return true
 }
 return (ctrl,free,active)=>{
   if(!active)catching=false
   ctrl.releaseArc=active&&(catching||free>.003)?travel:null
 }
}

// Keep the previous sleeve normal on the new forearm before applying
// pronation. Rotating a deeply bent elbow is otherwise amplified at the cuff.
function carryCuff(cuff,contact,previous,dt,weight){
 const old=previous?.cuff
 if(old&&weight>.001){
    const turn=swing(previous.fore,contact.fore)
    const transport=old.clone().premultiply(turn)
    transport.rotateTowards(cuff,dt*10.6)
    cuff.slerp(transport,weight)
    const radial=previous.radial.clone().premultiply(turn)
    radial.rotateTowards(contact.radial,dt*12.5)
    contact.radial.slerp(radial,weight)
 }
 contact.cuff=cuff.clone()
}