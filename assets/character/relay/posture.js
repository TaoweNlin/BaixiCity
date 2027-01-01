import {Vector3,Quaternion,Euler} from 'three'
import {smoothstep as ramp,lerp} from '@arcforge2/core'

const V=(x,y,z)=>new Vector3(x,y,z)
const angles=q=>new Euler().setFromQuaternion(q,'YXZ')
const rotation=e=>new Quaternion().setFromEuler(e)
const shorten=.0165

// The planted hips, legs and feet are already solved. Share the forward
// lean across the belt, spine and rib cage without moving either contact.
// All corrections operate on the presentation pose, never the IK history.
export function alignTorso(p,a,transfer){
 const lead=transfer?0:a.runMix||0
 const body=angles(p.bodyQ)
 const w=lead*ramp(.054,.40,body.x)
 if(w>.0001){
   const hips=angles(p.hipsQ)
   const upper=body.x*(1-.151*w)
   const turn=body.z
   body.x=upper;body.z*=1-.23*w
   hips.x=lerp(hips.x,.752*upper,w)
   hips.z*=1-.15*w
   const hipsQ=rotation(hips),bodyQ=rotation(body)
   const spineQ=hipsQ.clone().slerp(bodyQ,.418)
   const low=hipsQ.clone().slerp(spineQ,.58)
   const high=spineQ.clone().slerp(bodyQ,.65)
   const waist=V(0,.147,0).applyQuaternion(low).add(p.base)
   const chest=V(0,.266,0).applyQuaternion(high).add(waist)
   const neck=V(0,.091,.012).applyQuaternion(bodyQ).add(chest)
   const orig=p.bodyQ.clone().invert()
   for(const arm of [p.a,p.o]){
     const shoulder=arm.sh.clone().sub(p.chest).applyQuaternion(orig).applyQuaternion(bodyQ).add(chest)
     const delta=shoulder.clone().sub(arm.sh)
     arm.sh=shoulder
     arm.elbow=arm.elbow.clone().add(delta)
     arm.hand=arm.hand.clone().add(delta)
   }
   Object.assign(p,{hipsQ,bodyQ,spineQ,waist,chest,neck})
 }
 const stand=transfer?0:a.relay?.stand||0
 if(stand>.0001){
   // Keep the sloping support line in the legs. Counterturn the waistband
   // and lower rib cage so the zipper remains centred over the pelvis.
   const waist=angles(p.hipsQ),rib=angles(p.spineQ)
   waist.x+=.063*stand;waist.z*=1-.60*stand
   rib.x+=.031*stand;rib.z*=1-.49*stand
   p.hipsQ=rotation(waist)
   p.spineQ=rotation(rib)
 }
 if(!transfer&&a.relay?.relax){
    // Keep the leg contacts solved in the locomotion frame. Distribute
    // the residual pitch and yaw through the rib cage before skinning.
    const w=a.relay,active=w.relax.hold*w.free*(1-Math.max(a.city.wave,a.city.drink,a.city.reach))
    const soft=active*Math.max(stand,w.walk)
    if(soft>.00001){
       const hips=angles(p.hipsQ)
       const turn=stand
       const extent=soft*(1-turn)
       hips.z*=1-.52*extent
       hips.y*=1-.44*extent
       const hipQ=rotation(hips)
       const spineQ=hipQ.clone().slerp(p.bodyQ,.49)
       const lower=hipQ.clone().slerp(spineQ,.68)
       const upper=spineQ.clone().slerp(p.bodyQ,.63)
       const waist=V(0,.147,0).applyQuaternion(lower).add(p.base)
       const chest=V(0,.266,0).applyQuaternion(upper).add(waist)
       const delta=chest.sub(p.chest).multiplyScalar(soft)
       p.hipsQ=hipQ
       p.spineQ=p.spineQ.clone().slerp(spineQ,soft)
       p.waist=p.waist.clone().lerp(waist,soft)
       p.chest=p.chest.clone().add(delta)
       p.neck=p.neck.clone().add(delta)
       for(const arm of [p.a,p.o])for(const key of ['sh','elbow','hand'])arm[key]=arm[key].clone().add(delta)
    }
  }
 if(!transfer){
   // Lengthen the open side of the chest without changing leg reach.
   // Fade this away before a hand reaches a vehicle contact or a drink.
   const free=1-Math.max(a.city.sit,a.city.ride,a.city.drink,a.city.reach,a.city.wave)
   const rise=V(0,.012*free,0).applyQuaternion(p.bodyQ)
   p.chest=p.chest.clone().add(rise)
   p.neck=p.neck.clone().add(rise)
   p.waist=p.waist.clone().addScaledVector(rise,.47)
   for(const arm of [p.a,p.o]){
     for(const key of ['sh','elbow','hand'])arm[key]=arm[key].clone().add(rise)
   }
 }
 if(transfer?.kind==='drive'){
   const t=transfer.t
   const arc=(t0,t1,t2,t3)=>ramp(t0,t1,t)*(1-ramp(t2,t3,t))
   // Guide each knee along its own IK circle. Carry the foot over the
   // sill without moving either pedal station or the driver's seat root.
   for(const [name,tag,bend] of [
     ['right','R',.425*arc(.353,.441,.479,.609)],
     ['left','L',-.578*arc(.648,.741,.795,.884)]
   ]){
      if(!bend)continue
      const leg=p[name],axis=leg.ankle.clone().sub(leg.hip).normalize()
      const q=new Quaternion().setFromAxisAngle(axis,bend)
      const knee=leg.knee.clone().sub(leg.hip).applyQuaternion(q).add(leg.hip)
      p[name]={...leg,knee}
      for(const bone of ['thigh','shin'])p.frames[bone+tag]=p.frames[bone+tag].clone().premultiply(q)
   }
   const roll=angles(p.hipsQ)
   roll.x-=.294*ramp(.276,.437,t)
   p.hipsQ=rotation(roll)
 }
 const gaze=angles(p.headQ)
 const axis=angles(p.bodyQ)
 const curve=.92*w
 const neckQ=rotation(new Euler(lerp(gaze.x,axis.x,curve),lerp(gaze.y,axis.y,curve*.54),
   lerp(gaze.z,axis.z,curve*.58),'YXZ'))
 const reach=.064+.021*w
 const lower=V(0,reach,.004).applyQuaternion(neckQ)
 const upper=V(0,.155-shorten-reach,.010+.007*w).applyQuaternion(p.headQ)
 p.neckQ=neckQ
 p.head=lower.add(upper).add(p.neck)
}

// The original skin uses one orientation for gaze and for the neck.
// Rotate the neck joint only, keeping the head and its simulated children
// in their solved world pose.
export function placeNeck(rig,p){
 if(!p.neckQ)return
 const {bones}=rig.skeleton
 const index=4
 const b=bones[index],world=rig.world,inverse=rig.inverses
 world[index].makeRotationFromQuaternion(p.neckQ).setPosition(p.neck)
 inverse[index].copy(world[index]).invert()
 b.matrix.multiplyMatrices(inverse[3],world[index])
 bones[5].matrix.multiplyMatrices(inverse[index],world[5])
}

export function alignPortrait(bones,world){
 for(let i=0;i<bones.length;i++){
   for(let b=bones[i];b;b=b.parent)if(b.name==='Head'){
      world[i].elements[13]-=shorten
      break
   }
 }
}
