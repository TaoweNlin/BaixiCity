import {createStrideMotor,makeSkeleton,measureHuman} from '@arcforge2/physics'
import {createStrideMotion} from '@arcforge2/animation'
import {liveGarment} from '../../assets/character/relay/elastic.js'

const supports=new Set(['idle','walk','run','sprint','jump'])
// One live set of buffers for the controlled character. World streaming,
// crowd LOD and the handhold / vehicle controllers retain their bindings.
export function fieldStride(actor){
 let motion=null,cloth=null,running=false,location=null
 function reset(){
   motion?.reset();cloth?.reset();running=false
 }
 function release(){
   reset();cloth?.dispose();cloth=null;motion=null
 }
 // Use the actor's true capsule frame, even when contact, collision
 // or a different steering controller replaces the predicted velocity.
 const frame={x:0,z:0,yaw:0}
 function sample(physics,remaining,h){
   if(!physics||!Number.isFinite(physics.x+physics.z+physics.yaw))return
   const {x,z,yaw}=physics
   if(!running||Math.hypot(frame.x-x,frame.z-z)>.46+12*h*remaining){
      if(running)reset()
      frame.x=x;frame.z=z;frame.yaw=yaw
   }else{
      frame.x+=(x-frame.x)/remaining;frame.z+=(z-frame.z)/remaining
      const d=yaw-frame.yaw
      frame.yaw+=Math.atan2(Math.sin(d),Math.cos(d))/remaining
   }
   return frame
 }
 function solve(p,a,state,h,remaining=1){
   const active=!!state.field?.active&&supports.has(state.mode||'idle')&&!state.air&&!state.transfer&&
      !(state.umbrella>.001||state.bouquet||(state.beforeGrip&&!state.field.tool)||a.city.sit>.006||a.city.ride>.006||a.city.drink>.006)
   if(!active){
      if(motion)release()
      return
   }
   if(!motion){
      const d=measureHuman(actor.rig.skeleton,actor.profile,{headDrop:a.summer?.0165:0,kneeRadius:.0494})
      motion=createStrideMotion(createStrideMotor(makeSkeleton(d)))
      if(a.summer)cloth=liveGarment(actor)
   }
   const basis=sample(state.physics,remaining,h)
   location=basis||a
   running=true
   motion.resolve(p,a,state,actor.terrain,h,basis)
 }
 function dress(h,present=true){if(running)cloth?.update(h,present)}
 return {solve,reset,release,dress,get frame(){return running?location:null},get motion(){return motion},get cloth(){return cloth},get active(){return running}}
}