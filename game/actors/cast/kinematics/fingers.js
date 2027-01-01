import {bindChannels} from '@arcforge2/animation/baked'
import {Quaternion,Euler} from 'three'
import {layout,values} from './finger-curves.js'
import {PoseRotation} from './views.js'

let track
function load(){
 if(!track){
   const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(values):Uint8Array.from(atob(values),c=>c.charCodeAt(0))
   track=bindChannels({...layout,data:new Float64Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/8)})
 }
 return track
}

// Finger motion follows grip closure, which is itself a continuous function
// of stride phase and running weight. Leave the shoulder, palm, thumb and
// extra jog flexion live. Never sample across a gesture or object transfer.
const rotation=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
function relaxedPose(s){
   const raw=[],coefficients=new Float64Array(96)
   const add=q=>{
      const j=raw.length*4
      if(j<48){
         q.toArray(coefficients,j)
         new Quaternion().slerp(q,.66).toArray(coefficients,j+48)
         coefficients[j+1]*=s;coefficients[j+2]*=s
         coefficients[j+49]*=s;coefficients[j+50]*=s
      }
      raw.push(q)
   }
   for(let i=0;i<4;i++){
      const bend=(1+i*.086)*.222
      add(rotation(0,.03,s*(-bend*.55+(i-1.5)*.027)))
      add(rotation(0,0,-s*bend*.89))
      add(rotation(0,0,-s*.126))
   }
   add(rotation(.36,-s*.1,-s*(.23+.222*.28)))
   add(rotation(.108,.19*s,-.162*s))
   return {raw,coefficients}
}
const resting=[relaxedPose(-1),relaxedPose(1)]
export function bindTravelFingers(source,feet,driver){
 const {childJoint}=source
 const sampler=load()
 for(const f of feet){
   f.track=new Float64Array(sampler.width)
   f.sampled=false
   const chain=driver.digitChains[f.s>0?1:0]
   f.markers=chain.fingers.flatMap(({kn,ph,tip})=>[kn,ph,tip])
   // Write the sampled quaternion directly into the source joint. No second
   // bank of copied quaternions is needed. A retained object stays live,
   // including when an interrupted grip returns to a hand-authored pose.
   for(let i=0;i<f.markers.length;i++){
      const marker=f.markers[i]
      marker.relative=new PoseRotation(f.track,4*i).copy(marker.relative)
   }
   f.markers.push(chain.thumb,chain.thumbTip)
   f.resting=false
 }
 driver.restSampler=slot=>{
   if(driver.life.hands[slot]||driver.life.travelGrip[slot].weight!==0)return false
   const f=feet[slot],{raw,coefficients}=resting[slot]
   if(!f.resting)f.track.set(coefficients)
   for(let i=0;i<raw.length;i++){
      const ref=f.markers[i]
      // Reading a fingertip can materialize its parent without retaining
      // that parent's matrix. Re-arm the whole resolved chain next step.
      if(!f.resting||ref.observed||!ref.pending)childJoint(ref,raw[i])
   }
   driver.relaxed[slot]=f.resting=f.sampled=true
   return true
 }
 driver.fingerSampler=(slot,s,chain,grip,weight,pose)=>{
   const f=feet[slot]
   f.resting=f.sampled=false
   if(pose||weight<=.9999997||weight>1||grip.spread!==.019||
     grip.close<sampler.start||grip.close>sampler.end)return false
   const a=sampler.sample(grip.close,f.track)
   if(weight!==1)for(let i=0;i<4;i++){
         const j=12*i
         // At the end of a damped transition the first two joints already
         // carry the full grip. The last phalanx still blends its own arc.
         const u=.126+.214*driver.run+.379*driver.w.phone
         const angle=-.5*(u+(.551*grip.fingers[i]-u)*weight)
         a[j+10]=Math.sin(angle);a[j+11]=Math.cos(angle)
         a[j+58]=Math.sin(.66*angle);a[j+59]=Math.cos(.66*angle)
   }
   if(s<0)for(let j=1;j<48;j+=4){a[j]=-a[j];a[j+1]=-a[j+1]}
   for(let i=0;i<12;i++){
      const ref=f.markers[i]
      if(source.retarget&&!ref.observed){
         if(!ref.pending){ref.pending=ref.stale=true;ref.b.matrixWorldNeedsUpdate=true}
      }else childJoint(ref,ref.relative)
   }
   f.sampled=true
   return true
 }
}
