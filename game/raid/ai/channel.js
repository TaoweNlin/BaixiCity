import {clamp} from '@arcforge2/core'
import {strikeComponent} from '../hostile/modules.js'

// The sender only knows reports delivered to this unit or contacts it
// personally witnessed. Interrupting the transmission buys a second try.
// Breaking the set kills the whole link, even after a packet was sent.
export function makeChannel(actor,fields){
 const m=actor,late=m.zone>0
 const opening=late?2.48:3.46
 const state={actor:m,phase:'idle',started:0,until:0,progress:0,sentAt:0,lostAt:0,
    reason:'',next:m.spawned+opening,attempts:0}
 let strain=0,prior=-10,pulse=0
 function stop(){
   m.action='';m.actionProgress=0
   m.burst=0;m.ready=false
 }
 function lose(t,reason){
   if(state.lostAt)return false
   state.lostAt=Math.max(1e-6,t)
   state.phase='lost';state.progress=0;state.until=t;state.reason=reason
   stop()
   m.nextPlan=t+.17
   m.shotIn=Math.max(m.shotIn,.85)
   return true
 }
 function jam(t,rig){
   const item=m.kit.radio
   if(!m.alive||state.sentAt||state.lostAt||item.broken)return false
   strikeComponent(m,'radio',item.hp,t)
   lose(t,'jam')
   m.hurtUntil=Math.max(m.hurtUntil,t+.63)
   fields.signal?.(m,'jam')
   rig.hit(m,'torso',item.point,m.shootDir.clone().negate(),47,false,{broken:true,disrupted:true})
   return true
 }
 m.radioHit=(t,power,killed)=>{
   const calling=state.phase==='calling'
   if(killed||m.kit.radio.broken){
     const changed=lose(t,killed?'down':'radio')
     return calling&&changed
   }
   if(!calling)return false
   strain=(t-prior<.51?strain:0)+power
   prior=t
   if(strain<44)return false
   state.phase='interrupted';state.progress=0;state.until=t;state.next=t+(late?2.36:3.07)
   state.reason='hit';m.hurtUntil=Math.max(m.hurtUntil,t+.47)
   m.shotIn=Math.max(m.shotIn,.77);m.nextPlan=t+.35
   stop()
   fields.signal?.(m,'cut')
   return true
 }
 function tick(t,policy){
   if(!m.alive||m.kit.radio.broken)lose(t,'lost')
   if(state.lostAt||state.sentAt||t<m.wake)return
   const contact=Math.max(m.intel,m.lastHit)
   const ready=contact>=m.spawned&&(t-contact<5.18||state.attempts>0)
   if(state.phase!=='calling'){
     if(t<state.next||!ready||m.reload||m.burst||t<m.hurtUntil||m.disabled>t)return
     if(m.dest||m.speed>.16){m.requestStop=true;return}
     state.phase='calling';state.reason='';state.started=t
     state.until=t+(late?2.97:3.61)*(.58+.42*policy.cadence)
     state.attempts++
     strain=0;pulse=0
     m.action='call';m.stance='relay'
     fields.signal?.(m,'call')
   }
   const u=clamp((t-state.started)/(state.until-state.started),0,1)
   m.actionProgress=state.progress=u
   if(u>=1){
      state.phase='sent';state.sentAt=t;m.radioSent=true
      stop();m.shotIn=Math.max(m.shotIn,.57);m.nextPlan=t+.1
      fields.signal?.(m,'sent')
   }else if(u>(pulse+1)/3){
      pulse++
      fields.signal?.(m,'ping')
   }
 }
 return {state,tick,jam}
}
