import {clamp,lerp,smoothstep} from '@arcforge2/core'

// Critically damped lens mounted on the current shoulder. No animation
// callback owns the aiming ray. Probe the swept volume before extending
// the boom; a cut at a camera blocker cannot ease through that blocker.
function settle(c,key,dest,w,dt){
 const x=c[key],v=c[key+'V']
 const t=(v+w*(x-dest))*dt,k=Math.exp(-w*dt)
 c[key]=dest+((x-dest)+t)*k
 c[key+'V']=(v-w*t)*k
 return c[key]
}
export function coverLens(){
 let c
 function reset(side){
   c={eye:1.49,eyeV:0,lateral:.68*side,lateralV:0,arm:2.09,armV:0,field:56,fieldV:0}
 }
 reset(1)
 function blend(q,aim,shoulder,span,native,dt){
   const w=smoothstep(0,1,q?.weight||0)
   const lean=q?.port==='side'
   const out=smoothstep(0,1,q?.exposure||0)
   const raised=out*(1-.61*smoothstep(0,1,(q?.blind||0)/(q?.exposure||1)))
   const low=q?.low
   const height=low?(lean?1.152-.156*raised:1.208+.346*raised):1.243+.302*raised
   const offset=(low?(lean?.703+.177*out:.653-.087*out):.732+.108*out)*shoulder*span
   const length=(low?2.882:3.072)-(low?1.476:1.572)*aim-.214*out
   const close=clamp((1-span)*1.7,0,1)
   const lag=q?.turning?18:aim>.05?31:22
   if(w<.001&&!q){
     reset(shoulder)
     Object.assign(c,native)
     return native
   }
   return {
     eye:settle(c,'eye',lerp(native.eye,height,w),lag,dt),
     lateral:settle(c,'lateral',lerp(native.lateral,offset,w),lag+(q?.turning?0:6),dt),
     arm:settle(c,'arm',lerp(native.arm,length*(1+.292*close),w),26,dt),
     field:settle(c,'field',native.field+2.6*w*(1-aim),32,dt)
   }
 }
 return {reset,blend}
}
