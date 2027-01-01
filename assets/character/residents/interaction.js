// A resident already consumes these clips inside its locomotion tick. Azure
// uses the same palm centres and poles, then its original tendon / sleeve IK.
// Wrapping is optional. The wrapper owns props, never the actor or its root.
import {V,Q,ramp,ease} from './tailor.js'
import {targetOf,choreography,greetingSample,gestureDurations,hasAction} from './choreography.js'
import {handProp} from './props.js'
import {RainHold,rainAmount,rainStyle} from './rain-hold.js'
import {Bouquet,bouquetKind,stowBouquet} from './bouquet.js'
const cyclic=new Set(['wipe','wait','sit'])
const exclusive=new Set(['ride','drive','drink','jump','reach'])
const ordered=['a','o']
const clamp=x=>Math.max(0,Math.min(1,x))
const zero=()=>({hands:[null,null],chin:0,look:0,lean:0,bank:0,twist:0,lift:0,blink:0})
function mixGoal(a,b,t){
 if(!a)return b?{...b,weight:b.weight*t}:null
 if(!b)return {...a,weight:a.weight*(1-t)}
 const weight=ease(a.weight,b.weight,t)
 const v=weight>.00001?b.weight*t/weight:t
 const knot=(v<.5?a:b)
 const axis=a.axis.clone().lerp(b.axis,v)
 if(axis.lengthSq()<.000001)axis.copy(knot.axis)
 return {...knot,weight,point:a.point.clone().lerp(b.point,v),axis:axis.normalize(),
    pole:a.pole.clone().lerp(b.pole,v),close:ease(a.close,b.close,v),
    propQ:a.prop&&a.prop===b.prop?a.propQ.clone().slerp(b.propQ,v):knot.propQ,
    show:a.prop===b.prop?ease(a.show,b.show,v):knot.show}
}
function overlay(a,b,t){
 if(t>=1)return b
 if(t<=0)return a
 const c=zero()
 for(const k of ['chin','look','lean','bank','twist','lift','blink'])c[k]=ease(a[k],b[k],t)
 for(let i=0;i<2;i++)c.hands[i]=mixGoal(a.hands[i],b.hands[i],t)
 return c
}
function posture(p,c){
 // Pose members can still point to the animator's previous contacts. Assign
 // fresh values here so its next step and the companion legs stay untouched.
 const roll=Q(c.lean*.72,c.twist,c.bank*.71)
 const around=(pos,centre)=>pos.clone().sub(centre).applyQuaternion(roll).add(centre)
 const centre=p.waist
 p.bodyQ=roll.clone().multiply(p.bodyQ)
 p.spineQ=Q().slerp(roll,.43).multiply(p.spineQ)
 p.neck=around(p.neck,centre)
 p.chest=around(p.chest,centre)
 p.headQ=Q(c.chin+c.lean*.138,c.look,c.bank*.61).multiply(p.headQ)
 p.head=V(0,.155,.014).applyQuaternion(p.headQ).add(p.neck)
 for(let i=0;i<2;i++){
   const arm=p[ordered[i]]
   arm.sh=around(arm.sh,centre)
   arm.sh.y+=c.lift*(c.hands[i]?.weight||0)
 }
}
function author(target,h){
 const w=clamp(h.weight)
 if(w<.0001)return
 target.point.lerp(h.point,w)
 target.pole.lerp(h.pole,w)
 target.axis.lerp(h.axis,w)
 if(target.axis.lengthSq()<.00001)target.axis.copy(h.axis)
 target.axis.normalize()
 target.close=ease(target.close,h.close,w)
 target.away*=1-w
}
function digits(contact,h){
 const fan=h.spread*.452
 const limits=h.prop==='ticket'?[.79,.26,.337,.64,.777]:
   h.prop==='rag'?[.83,.639,.738,.801,.896]:
   h.prop?[.957,.871,.902,.938,.961]:
   [.728,...(h.fingers||[.36,.48,.67,.79]).map(x=>Math.min(1.07,.284+x))]
 contact.fingerPose={curl:limits,spread:fan*h.weight,thumb:(h.prop?-.057:-.176)*h.weight}
}
function restGrip(actor){
 const p=actor.pose
 const contact=p?.contacts?.[0]
 if(!contact)return null
 return {point:contact.centre.clone(),pole:p.a.elbow.clone().sub(p.a.sh).normalize(),
   axis:contact.axis.clone(),close:contact.close,away:1}
}
function easeSip(pose,target,held,h,blend){
  const {idle}=held
  if(!idle)return
  const mix=1.-blend
  target.point.lerp(idle.point,mix)
  target.pole.lerp(idle.pole,mix)
  target.axis.lerp(idle.axis,mix)
  if(target.axis.lengthSq()<.00001)target.axis.copy(idle.axis)
  target.axis.normalize()
  target.close=ease(target.close,idle.close,mix)
  target.away=ease(target.away,idle.away,mix)
  const delta=target.point.clone().sub(held.point).clampLength(0,2.954*h)
  target.point.copy(held.point.add(delta))
  // In the mouth-contact interval the original beverage solver is exact.
  // Outside it, damp the sudden preparatory nod and the return to attention.
  held.head.rotateTowards(pose.headQ,2.46*h)
  pose.headQ=held.head.clone()
  pose.head=V(0,.155,.014).applyQuaternion(pose.headQ).add(pose.neck)
}
export function createInteraction(actor){
 if(!actor?.root||typeof actor.update!=='function')throw new TypeError('An actor is required')
 if(!actor.grip||!actor.soda){
    return {actor,update:(dt,state)=>actor.update(dt,state),dispose(){},get cue(){return actor.driver?.life?.custom}}
 }
 const props=new Map()
 let rain=null,bouquet=null,release=null
 let cue=zero(),old=cue,mode='',phase=0,age=0,active=false,disposed=false,held=null
 function hide(){for(const mesh of props.values())mesh.visible=false}
 function prop(grasp,h){
   if(!h.prop||h.weight<.02)return
   const size=h.show*ramp(.035,.672,h.weight)
   if(size<.004)return
   let mesh=props.get(h.prop)
   if(!mesh){
     mesh=handProp(h.prop)
     props.set(h.prop,mesh);actor.root.add(mesh)
   }
   mesh.visible=true
   mesh.position.copy(grasp.centre)
   if(h.prop==='ticket'){
      mesh.position.add(V(-h.s*.019,.038,.012).applyQuaternion(h.propQ))
   }
   mesh.quaternion.copy(h.propQ)
   const radius=h.prop==='cup'?.777:1.
   mesh.scale.set(size*radius,size,size*radius)
 }
 function update(dt,state={}){
   if(disposed)return
   const cover=state.umbrella>0?rainAmount(state):0
   const petals=state.bouquet?bouquetKind(state):0
   if((petals||cover)&&(active||held)){hide();cue=old=zero();active=false;held=null}
   if(bouquet&&!petals){
      release=stowBouquet(actor,bouquet)??release
      bouquet.dispose();bouquet=null
   }
   // Keep the previous return as the base pose if a second object is
   // picked up before the hand has returned to its walking trajectory.
   if(release){
      const returned=release(state,dt)
      if(returned)state=returned
      else release=null
   }
   if(petals){
      bouquet??=new Bouquet(actor.root,petals,null,0,state.stream!==false)
      bouquet.replace(petals)
      state=bouquet.hero(actor,state)
   }
   if(rain&&(!cover||rain.key!==rainStyle(null,actor.outfit))){rain.dispose();rain=null}
   if(cover){
      rain??=new RainHold(actor.root,null,actor.outfit,0,state.stream!==false&&cover<.31)
      rain.progress=cover
      state=rain.hero(actor,state)
   }
   const name=state.mode||'idle',direct=exclusive.has(name)||!!state.transfer
   const step=Math.max(0,Math.min(.11,dt||1/60))
   const changed=mode!==name
   phase=state.phase??(changed?0:phase+step)
   const drink=name==='sip'&&!state.holdCup&&phase<gestureDurations.sip
   const wants=hasAction(name)&&!direct&&!drink&&(name!=='sit'||state.prop==='cup')
   const base=state.baseMode||((state.speed||0)>.12?'walk':'idle')
   if(direct){
      if(active){hide();cue=old=zero();active=false}
      held=null;mode=name
      return actor.update(dt,state)
   }
   if(drink||held&&(!hasAction(name)||name==='sip'&&!state.holdCup)){
      if(active){hide();cue=old=zero();active=false}
      if(drink&&(!held||held.tail>0)){
         const idle=restGrip(actor)
         held={idle,point:idle?.point.clone(),head:actor.pose.headQ.clone(),tail:0,blend:0}
      }
      if(drink){
         held.blend=ramp(.0,.329,phase)*ramp(1.941,1.584,phase)
         held.tail=0
      }else held.tail+=step
      const mix=drink?held.blend:ease(held.blend,1.,ramp(.049,.312,held.tail))
      const beforeGrip=(p,targets,h)=>{
         state.beforeGrip?.(p,targets,h)
         easeSip(p,targets[0],held,h,mix)
      }
      const product=state.product||(state.prop==='cup'?'coffee':'can')
      mode=name
      actor.update(dt,{...state,mode:drink?'drink':name==='sip'?base:name,phase,product,beforeGrip})
      if(held.tail>=.34)held=null
      return
   }
   held=null
   if(!wants&&!active){
      mode=name
      return actor.update(dt,state)
   }
   const side=name==='wipe'?1:(state.handSide===1?1:-1)
   const settings={side,prop:state.prop,hold:!!state.holdCup}
   const frame=wants?choreography(name,phase,settings):null
   if(changed){
     old=cue
     age=mode===''?Math.min(phase,.45):0
     mode=name
   }else age+=step
   const t=ramp(0,frame?(cyclic.has(name)?.38:.236):.352,age)
   active=!!frame||t<1
   const next=frame||zero()
   if(frame){
      const gaze=targetOf(state,actor.root,actor.eyes)
      if(gaze){
        const soft=cyclic.has(name)?1:ramp(.0,.411,phase)*ramp(gestureDurations[name],gestureDurations[name]-.296,phase)
        next.look+=gaze.yaw*.818*soft;next.chin+=gaze.pitch*.793*soft
        next.twist+=gaze.yaw*.187*soft
      }
   }
   cue=overlay(old,next,t)
   hide()
   const baseMode=wants&&name!=='sit'?base:name
   if(!active)return actor.update(dt,baseMode===name?state:{...state,mode:baseMode})
   const beforeGrip=(pose,targets,h)=>{
      state.beforeGrip?.(pose,targets,h)
      posture(pose,cue)
      if(name==='sip'&&frame){
        const lips=V(0,-.084,.105).applyQuaternion(pose.headQ).add(pose.head)
        const prev=frame.hands[side>0?1:0]
        lips.add(V(0,0,-.00714).applyQuaternion(prev.propQ))
        const sampled=choreography(name,phase,{...settings,lips})
        cue.hands=overlay(old,sampled,t).hands
      }
      for(let i=0;i<2;i++)if(cue.hands[i])author(targets[i],cue.hands[i])
   }
   const afterGrip=(pose,h)=>{
      state.afterGrip?.(pose,h)
      for(let i=0;i<2;i++){
        const grip=cue.hands[i]
        if(!grip||grip.weight<.0001)continue
        const solved=pose.contacts[i]
        digits(solved,grip);prop(solved,grip)
      }
   }
   actor.update(dt,{...state,mode:baseMode,phase,beforeGrip,afterGrip})
   if(cue.blink>.01)actor.rig.blink(Math.max(actor.rig.closure,cue.blink))
 }
 function dispose(){
   if(disposed)return
   disposed=true
   rain?.dispose();rain=null
   bouquet?.dispose();bouquet=null
   for(const mesh of props.values()){
     mesh.removeFromParent()
     mesh.geometry.dispose();mesh.material.dispose()
   }
   props.clear()
 }
 return {actor,update,dispose,get cue(){return cue},get rain(){return rain},get bouquet(){return bouquet},get props(){return props}}
}
// Use sample() for two independent update loops. update() owns one tick of
// both actors if the caller is a cutscene. Neither variant edits root motion.
export function createGreeting(first,second,{delay=.36}={}){
 if(first===second)throw new TypeError('Two distinct actors are required')
 const A=createInteraction(first),B=createInteraction(second)
 delay=Math.max(0,delay)
 const duration=Math.max(gestureDurations.greet,delay+gestureDurations.reply)
 let elapsed=0
 function sample(time){
   const patch=(id,partner)=>{
      const h=greetingSample(time,id,delay)
      return h?{...h,lookAt:partner}:null
   }
   return [patch(0,second),patch(1,first)]
 }
 function update(dt,a={},b={}){
    const [one,two]=sample(elapsed)
    A.update(dt,one?{...a,...one}:a)
    B.update(dt,two?{...b,...two}:b)
    elapsed+=Math.max(0,dt)
    return elapsed<duration
 }
 return {duration,sample,update,reset(){elapsed=0},get phase(){return elapsed},
    dispose(){A.dispose();B.dispose()}}
}
