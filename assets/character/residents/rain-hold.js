// Upper-body rain overlay. Legs, body facing, gaze and animation time stay
// with the actor. A contact belongs to the palm, not the elbow or camera.
import * as T from 'three'
import {palm} from './choreography.js'
import {gripFit} from './cylindrical.js'
import {V,Q,up,ramp,ease,saturate} from './tailor.js'
import {Parasol} from './parasol.js'
const looks={relay:'citrus',festival:'peony',tide:'cay',echo:'dusk',lune:'straw'}
const commuters=['dusk','peony','cay','dusk','dusk','straw','dusk','peony']
const visitors=['straw','cay','cay','peony','straw','cay','dusk','peony']
const basic=new Set(['idle','walk','run','sprint','jog'])
const clamp=(a,n)=>Math.max(-n,Math.min(n,a))
export function rainAmount(state,profile=null){
 const w=state.umbrella
 if(!(w>0)||!Number.isFinite(w)||state.prop||state.holdCup||state.transfer||state.gesture||state.baseMode==='sit')return 0
 if(profile&&profile.role!=='passenger'&&profile.role!=='commuter')return 0
 const mode=state.mode||'idle'
 return basic.has(mode)||profile&&mode==='wait'?saturate(w):0
}
export function rainStyle(profile,outfit){
 if(!profile)return looks[outfit]||looks.relay
 const colors=profile.role==='commuter'?commuters:visitors
 return colors[profile.key]
}
const target=V()
export class RainHold{
 constructor(parent,profile,outfit,lod=0,stream=false){
   this.profile=profile
   this.key=rainStyle(profile,outfit)
   this.cover=new Parasol(parent,this.key,lod,stream)
   this.sign=profile?.commuter?1:-1
   this.pole=V(this.sign*.744,-1.208,-.37)
   this.centre=V();this.contact=V();this.axis=V()
   this.q=Q();this.euler=new T.Euler()
   this.hand=Q()
   this.fit=gripFit(profile,this.sign,28.4)
   this.offset=this.fit.offset
   this.progress=0;this.weight=0;this.firm=0;this.reach=0
   this.ready=false;this.turn=0
 }
 aim(head,state,time,dt){
    const w=this.progress,s=this.sign
    const run=ramp(1.58,4.17,state.speed||0)
    const forward=state.forward??state.speed??0
    const seed=(this.profile?.seed||0)*.72
    const soft=1-Math.exp(-16.8*dt)
    this.turn=ease(this.turn,clamp(state.turn||0,4.3),soft)
    const raise=ramp(.018,.319,w)
    const reach=ramp(.04,.441,w),shade=ramp(.581,1.,w)
    const lift=raise*(1.-shade)
    const phase=seed+time*1.769
    const brim=this.profile?.sailor?1:0
    const azure=this.profile?0:1
    const bias=(this.profile?.feminine?-.002:.003)+.033*brim+azure*(.013+.022*run)
    const f=clamp(forward*.009,.047)
    // Open at arm's length. Draw the loaded canopy back over the crown
    // only after the ribs have passed eye level.
    const x=s*(.236+.044*raise-.084*shade+bias*shade)+.863*head.x
    const y=.967+.321*raise+.117*reach-.082*shade
       +clamp(head.y-1.603,.167)*.611+.0047*Math.sin(phase)
    const z=.216+.132*reach+(-.118+.032*brim+.017*azure)*shade+.891*head.z+f
    const roll=s*(-.058-.073*lift+.229*shade-.032*brim*shade)+.011*Math.sin(phase*1.634)-.011*this.turn
    const pitch=.476-.236*raise-.442*shade+.013*Math.sin(phase*.947)-.006*run
    const q=this.hand.setFromEuler(this.euler.set(pitch,0,roll,'YXZ'))
    target.set(x,y,z)
    const k=this.ready?1.-Math.exp(-dt*(27.42-12.73*shade)):1.
    this.centre.lerp(target,k)
    this.q.slerp(q,k)
    this.axis.copy(up).applyQuaternion(this.q)
    this.cover.swing(dt,-pitch+clamp(.063*forward,.391)+.057*Math.sin(3.82*phase),
       -roll+.036*Math.sin(4.47*phase)-.063*this.turn)
    this.weight=ramp(.0,.421,w)
    this.firm=ramp(.028,.194,w)
    this.reach=ramp(.0,.183,w)*ramp(.439,.233,w)
    this.ready=true
 }
 goal(actor,time){
   const head=actor.rig.bones.head
   const eye=this.contact.set(.0,.146,.008).applyQuaternion(head.q).add(head.pos)
   this.aim(eye,actor.life.state,time,actor.stepDuration)
   const q=this.hand.setFromEuler(this.euler.set(-1.605,-.386*this.sign,.0,'YXZ')).premultiply(this.q)
   const g=palm(this.sign,this.centre,q,1,.983,{offset:this.offset,pole:this.pole,axis:this.axis,
       spread:.004,thumb:.496,fingers:this.fit.fingers})
   g.thenar=this.fit.thumb
   g.rain=true
   return g
 }
 follow(arm,lod,night,cast){
   const grip=this.contact.copy(this.offset).applyQuaternion(arm.q).add(arm.pos)
   this.cover.place(grip,this.q,this.progress,lod,night,cast)
 }
 hero(actor,state){
   const beforeGrip=(pose,targets,dt)=>{
      state.beforeGrip?.(pose,targets,dt)
      this.aim(pose.head,state,state.clock??actor.driver.clock,dt)
      const grip=targets[0],w=this.weight
      grip.point.lerp(this.centre,w)
      // While extracting the handle, the forearm swings around the
      // outside of the shoulder wrap, especially in the low sprint.
      grip.point.x-=.107*this.reach
      grip.point.z+=.022*this.reach
      grip.pole.lerp(this.pole,w)
      grip.axis.lerp(this.axis,this.firm)
      if(grip.axis.lengthSq()<.0001)grip.axis.copy(this.axis)
      grip.axis.normalize()
      grip.away*=1.-this.firm;grip.close=ease(grip.close,.983,this.firm)
   }
   const afterGrip=(pose,dt)=>{
       state.afterGrip?.(pose,dt)
       const hand=pose.contacts[0]
       const t=this.firm
       hand.fingerPose={curl:[.947,.952,1.021,1.033,1.047].map(v=>ease(hand.close,v,t)),spread:.013*t,thumb:-.064*t}
       this.contact.copy(hand.centre)
       this.cover.place(this.contact,this.q,this.progress,0,state.night,true)
   }
   return {...state,beforeGrip,afterGrip}
 }
 dispose(){this.cover.dispose()}
}
