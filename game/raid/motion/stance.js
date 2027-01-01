import {Euler,Quaternion,Vector3} from 'three'
import {groundHair} from './ground.js'
import {contactCycle} from './support.js'
import {bearings} from '../rig/bearings.js'
import {turnFrame} from '../rig/turn-frame.js'
import {joint,orientRig,soleFloor} from '@arcforge2/animation'
import {clamp,damp,lerp as mix,smoothstep as ease} from '@arcforge2/core'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const turn=(yaw,pitch=0,roll=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))
const sat=t=>clamp(t,0,1),deg=180/Math.PI
// Radius of the folded tibial side from the shipping corrective surface.
const plantedKnee=.0488

// Cover steering lives in simulation space. These curves only resample the
// authored weight and use the actor's measured displacement for planted steps.
export function stance(state,m,h){
 state.coverTracking=false
 const fall=sat(state.down||0),impact=sat(state.hurt||0)
 const hit=h.hit=mix(h.hit||0,impact,damp(impact>h.hit?42:24,m.dt))
 if(!fall){
   if(state.cover)h.guard=state.cover
   else if(h.guard?.weight>.008&&h.guard?.box?.active===false){
     // A crate can disappear before the cover controller's detach curve.
     const q=h.guard
     h.guard={...q,slide:0,weight:Math.max(0,q.weight-m.dt*4.85),peek:Math.max(0,q.peek-m.dt*7),blind:Math.max(0,q.blind-m.dt*7)}
   }else h.guard=null
 }
 const c=h.guard
 const w=ease(0,1,c?.weight||0)
 if(!w&&!fall&&hit<.003){
   h.coverSide=h.coverStep=h.legFrames=h.guardKnees=h.fallSide=null
   h.coverRay=h.coverArc=h.coverFlank=null
   h.pace=h.coverWalk=h.guardPivot=h.coverMotion=0
   state.coverBreach=false
   state.coverLine=null
   return null
 }
 const direction=c?.side<0?-1:1
 const lower=c?.low===true,dist=c?.dist??.47
 const rawAim=sat(c?.peek||0),rawBlind=sat(c?.blind||0)
 const aim=rawAim,blind=rawBlind
 const lateral=c?.port==='side'||!lower
 const out=sat(aim+blind)
 const edge=clamp(c?.edge??(.04+.33*(1-out)),0,3)
 const slide=fall?0:clamp(c?.slide||0,-3.5,3.5)
 const velocity=h.pace=mix(h.pace??0,clamp(Math.abs(slide)/1.35,0,1),damp(15,m.dt))
 const moving=h.coverMotion=mix(h.coverMotion||0,ease(.13,1.67,Math.abs(slide)),damp(26,m.dt))
 const prev=h.coverSide??direction
 h.coverSide=prev+clamp(direction-prev,-m.dt*7.88,m.dt*7.88)
 const side=c?.facing??h.coverSide
 const tall=lateral?0:ease(0,.977,aim)
 const wide=lateral?ease(0,.963,aim):tall
 const sideAim=lower&&lateral?wide:0
 const flankTarget=lower?(1-ease(.638,1.416,edge))*(1-tall):0
 const flank=h.coverFlank=mix(h.coverFlank??flankTarget,flankTarget,damp(16,m.dt))
 const brake=c?.brake||0
 const root=Number.isFinite(state.actorX)?{x:state.actorX,z:state.actorZ,yaw:state.heading}:null
 // The support transfer peaks in the middle of a turn. Travel momentum
 // is a separate track, so a standing pivot cannot restart the walk cycle.
 const stride=h.coverWalk=mix(h.coverWalk??velocity,
   sat(Math.max(velocity*1.2,c?.launch>0?.811:0,c?.mode==='corner'?.82:0)),damp(velocity>.36?23:16,m.dt))
 // Evaluate the weight transfer on the actual bearing. A fresh input
 // can reset the turn timer partway through a step. Invert the smoothstep
 // of the support shift, so the pelvis never drops its load for one tick.
 const phase=Math.asin(clamp(side,-1,1))/3
 const transfer=c&&Math.abs(side)<1?Math.cos(Math.PI*Math.sin(phase))**1.25:0
 const walk=lower?mix(stride,1,transfer):Math.max(stride,transfer)
 const catchStep=(c?.catch||0)/.136
 const settle=fall?0:Math.sin(Math.min(1,catchStep)*Math.PI)
 const pivot=h.guardPivot=mix(h.guardPivot||0,c?.sliding?1:0,damp(17,m.dt))
 if(!fall||h.fallSide==null)h.fallSide=state.hurtSide<0?-1:1
 if(!fall||h.toss==null)h.toss=V(0,0,1).applyQuaternion(state.prop.root.quaternion).x>.12?1:-1
 const hitSide=clamp(state.hurtSide||0,-1,1)
 const hurt=hit*(1-ease(0,.23,fall))
 const height=Math.max(.82,c?.height||(lower?1.05:2.3))
 let blocked=false
 // Input and the camera stay immediate. An extreme reticle flick cannot
 // teleport either wrist. The bore catches up at a bounded angular speed.
 if(w&&h.coverRay){
   const dx=m.yaw-h.coverRay.yaw,dy=m.pitch-h.coverRay.pitch
   const arc=Math.hypot(dx,dy),maxStep=11.7*m.dt
   if(arc>maxStep&&arc>1e-6){
     m.yaw=h.coverRay.yaw+dx*maxStep/arc
     m.pitch=h.coverRay.pitch+dy*maxStep/arc
     state.coverTracking=out>.02
   }
 }
 h.coverRay={yaw:m.yaw,pitch:m.pitch}
 // Restrict the presentation ray at the cover boundary. A blocked aim is
 // reported separately so the simulation cannot fire down the clipped ray.
 if(w&&out>.001){
   const length=state.prop.muzzle.z
   const behind=blind/out
   if(!lateral){
     const extra=m.f.short?.108:0
     if(!m.f.short)m.deepHold=w*ease(.024,.67,blind)*ease(.053,.38,m.pitch)
     const dip=mix((.27+extra)/(length+.245),(.074+extra)/(length+.015),behind)
     blocked=m.pitch < -dip
     m.pitch=Math.max(m.pitch,-dip)
   }else{
     const acc=m.f.short?.346:.443
     const guard=direction>0?.348:.221
     const room=Math.max(0,mix(acc,guard,behind)-edge-.077)
     const sweep=room/(length+.438*(1-behind))
     blocked=m.yaw*direction>sweep
     m.yaw=direction*Math.min(m.yaw*direction,sweep)
   }
 }
 if(w){
   m.wall*=1-w
   m.focus=mix(m.focus,aim,w)
   m.raise=mix(m.raise,out,w)
   m.run*=1-w
 }
 const stance={w,lower,side,direction,dist,height,aim,blind,out,edge,tall,wide,velocity,slide,
  lateral,sideAim,flank,brake,root,walk,stride,transfer,moving,settle,pivot,turning:!!c?.turning,mode:c?.mode,anchor:c?.anchor,
  fall,hitSide,hurt,blocked,fallSide:h.fallSide||1,toss:h.toss}
 stance.bearing=bearings(stance,m)
 m.guard=stance
 return stance
}

// The ribs, head and hands follow different tracks. The pelvis takes the
// side step; the gaze leads and the stock waits until it is past the edge.
function lowerBody(c,m,h,side){
 const {lower,aim,tall,wide,blind,brake,walk,settle,sideAim,pivot}=c
 const feet=contactCycle(h,c,m)
 const bob=m.bob*.002+feet.lift*.274
 const rise=clamp(c.height-1.063,-.13,.168)
 const load=feet.load,lead=clamp(c.slide/2.31,-1,1)
 const support=load*(.008+.026*walk)
 const step=support*Math.cos(c.bearing.yaw)+lead*.011
 const weightDepth=-support*Math.sin(c.bearing.yaw)
 let base,hips,spine,coat,head
 const {yaw,body,head:look,pitch,rise:poseY}=c.bearing
 const b=m.breath
 if(lower){
   const low=1-tall,shift=sideAim*side,mobile=walk*low
   const h=mix(poseY,.815,tall)+.033*sideAim+.695*rise+.003*b+bob-.011*brake-.012*settle
   base=V(.017*side*low-.086*shift+.006*m.sway+step,
     h,mix(.056-.036*mobile,-.207+.049*tall+.071*sideAim,c.bearing.seat)+weightDepth)
   base.x=mix(base.x,.045*side,blind)
   base.z=mix(base.z,c.lateral?-.199:-.223,blind)
   const lean=mix(.967-.734*tall+.119*mobile-.197*sideAim,.876,blind)
   const roll=.037*side-.038*lead+.236*shift
   hips=turn(yaw,pitch,.024*side+.023*load+.092*shift)
   spine=turn(mix(yaw,body,.50),mix(pitch,lean,.53)+.009*b,.7*roll)
   coat=turn(body,lean-.126*m.pitch*(tall+sideAim)+.017*b-.029*m.kick+.022*brake,roll-.021*blind*m.kick)
   const duck=(m.deepHold||0)*ease(.318,.582,m.pitch)
   head=turn(look-.154*duck,
     .357-.242*tall-.213*sideAim+.037*mobile-.793*m.pitch*(tall+sideAim)+.024*b+.162*blind,
     .027+.026*aim-.305*duck+.173*shift)
 }else{
   const sweep=ease(0,.204,m.yaw*side)
   const live=wide
   const touch=.032*settle+.019*brake
   base=V(-(.145+.031*sweep)*side*live+.011*side*(1-live)+step+(.024*side-.012)*blind,
        poseY-.043*live+.004*b+bob-touch,.103-.172*live-.054*blind-.044*walk+weightDepth)
   hips=turn(yaw,pitch,.032*side+.112*side*live-.031*lead)
   spine=turn(mix(yaw,body,.52),.092+.091*live+.041*walk,
      -.032*side+(.257+.066*sweep)*side*live-.048*lead)
   coat=turn(body,.094+.103*live-.171*m.pitch*live-.034*m.kick+.038*walk+.023*brake,
      -.042*side+(.392+.074*sweep)*side*live+.012*b-.042*lead-.046*side*blind)
   const cheek=.104*ease(.028,.91,-side)
   head=turn(look,.09-.762*m.pitch*live+.017*b+.032*brake,.029*side+(.181*side+cheek)*live)
 }
 // On the far side the bracing shoulder is a full forearm behind
 // the wall. Lean in with the body instead of lengthening the arm.
 if(c.lateral)base.z+=(lower?.031:.069)*ease(.04,.94,-side)*blind
 return {base,hips,spine,coat,head,feet}
}

function chain(pose,m,h,c){
 const {w,fall,hurt,hitSide,fallSide}=c
 const target=lowerBody(c,m,h,c.side)
 const torso=[pose.hipsQ,pose.spineQ,pose.bodyQ,pose.headQ]
 const track=c.track=turnFrame(c,pose,h)
 const rotations=[target.hips,target.spine,target.coat,target.head].map((q,i)=>
   track?track.blend(torso[i],q):torso[i].clone().slerp(q,w))
 const {base}=target
 c.endBase=base.clone()
 base.lerp(pose.base,1-w)
 if(hurt>0){
   const amount=hurt*(1-.37*w)
   base.x+=.017*hitSide*amount;base.z-=.028*amount
   base.y-=.027*amount
   for(let i=0;i<4;i++){
    const k=[.17,.55,.82,1][i]*amount
    rotations[i].premultiply(turn(.149*hitSide*k,-.183*k,-.118*hitSide*k))
   }
 }
 const sink=ease(0,.717,fall)
 const impact=Math.sin(Math.PI*ease(.61,.91,fall))
 if(fall>0){
   const fold=Math.sin(Math.PI*ease(0,.46,fall))
   const spin=ease(.107,.718,fall)
   base.lerp(V(.111*fallSide,.13+.038*impact,-.442),sink)
   base.z-=.066*fold
   const q=[
      turn(-.103*fallSide,-1.331+.135*impact,-.183*fallSide),
      turn(-.092*fallSide,-1.564+.128*impact,-.163*fallSide),
      turn(-.076*fallSide,-1.595+.266*impact,-.144*fallSide),
      turn(.481*fallSide,-1.14+.29*impact,-.119*fallSide)
   ]
   for(let i=0;i<4;i++){
     rotations[i].premultiply(turn(.061*fallSide*fold,-.169*fold,.173*fallSide*fold))
     rotations[i].slerp(q[i],i===3?ease(.191,.824,fall):i===0?sink:spin)
   }
 }
 const [hipsQ,spineQ,bodyQ,headQ]=rotations
 const updated=(a,b,relative,q)=>b.clone().sub(a).applyQuaternion(q.clone().multiply(relative.clone().invert()))
 const dWaist=updated(pose.base,pose.waist,torso[0],hipsQ)
 const dChest=updated(pose.waist,pose.chest,torso[1],spineQ)
 const dNeck=updated(pose.chest,pose.neck,torso[2],bodyQ)
 const dHead=updated(pose.neck,pose.head,torso[3],headQ)
 const neckQ=bodyQ.clone().slerp(headQ,.44)
 const weight=Math.max(w,sink)
 // Maintain the measured segment lengths through the pelvic drop.
 const segment=(prev,offset,q)=>prev.clone().add(offset.clone().lerp(
  V(0,offset.length(),0).applyQuaternion(q),weight).setLength(offset.length()))
 const waist=segment(base,dWaist,hipsQ.clone().slerp(spineQ,.45))
 const chest=segment(waist,dChest,spineQ.clone().slerp(bodyQ,.43))
 const neck=segment(chest,dNeck,bodyQ)
 const head=segment(neck,dHead,neckQ.clone().slerp(headQ,.471))
 for(let i=0;i<2;i++){
   const arm=i?pose.o:pose.a
   const sh=chest.clone().add(updated(pose.chest,arm.sh,torso[2],bodyQ))
   if(c.lower&&i){
     const carry=ease(.04,.928,Math.abs(c.side))*(1-ease(.1,.814,c.out))*w*(1-sink)
     sh.addScaledVector(V(0,.128,1).applyQuaternion(turn(c.bearing.sling)),(.066+.023*c.flank)*carry)
   }
   if(!c.lateral&&c.blind>0){
     const lift=w*ease(.032,.68,c.blind)*(1-sink)
     // Scapular elevation accompanies the high hold, with the off shoulder
     // reaching ahead and the firing shoulder carrying the return impulse.
     sh.y+=lift*((i?.068:.056)+.009*m.kick)+.034*(m.deepHold||0)
     sh.z+=lift*((i?.051:.011)-(i?.008:.022)*m.kick)
     sh.x+=lift*(i?.013:-.015)
   }
   if(c.lateral){
     const left=ease(.05,.71,-c.side)
     sh.z+=(i?.047+.011*left:.043*left)*w*c.wide*(1-sink)
   }
   if(c.lower&&!i)sh.z+=.054*w*ease(.05,.74,-c.side)*c.tall*(1-sink)
   const shift=sh.clone().sub(arm.sh)
   arm.elbow=arm.elbow.clone().add(shift)
   arm.hand=arm.hand.clone().add(shift)
   arm.sh=sh
 }
 return {base,waist,chest,neck,head,hipsQ,spineQ,bodyQ,neckQ,headQ,feet:target.feet}
}

function shoes(pose,out,m,h,c,profile){
 const {w,lower,wide,tall,fall,side}=c
 const hipTurn=out.hipsQ.clone().multiply(pose.hipsQ.clone().invert())
 const sole=profile.soleMM
 const legs=[]
 const upright=V(0,1,0)
 const frameYaw=q=>{const d=V(0,0,1).applyQuaternion(q);return Math.atan2(d.x,d.z)}
 const from=frameYaw(pose.hipsQ),yawBody=frameYaw(out.hipsQ)
 const last=h.guardKnees
 const carry=c.track&&last?turn(yawBody-last.heading):null
 if(carry&&h.legFrames){
    // The previous pose lives in its own pelvic frame. Transport the
    // bend memory before rate limiting the residual joint rotation.
    for(const id of ['thighR','thighL','shinR','shinL'])
      h.legFrames[id]=h.legFrames[id].clone().premultiply(carry)
 }
 for(const [i,key] of ['right','left'].entries()){
   const sign=i?1:-1,old=pose[key]
   const hip=old.hip.clone().sub(pose.base).applyQuaternion(hipTurn).add(out.base)
   const step=out.feet.goals[i]
   const {x,z,pole:bend,pitch,yaw,lift:touchdown}=step
   // A recovering heel may be half a metre above its plant when the
   // pelvis starts going down. Complete the swing before loading it.
   const raised=ease(.145,.359,old.ankle.y)
   const recover=raised*ease(.016,.644,w)*(1-w)
   const plant=w+.784*recover
   const footQ=c.track?c.track.blend(old.q,turn(yaw,pitch),plant):old.q.clone().slerp(turn(yaw,pitch),plant)
   const travel=mix(i?ease(.157,.94,w):ease(.056,.816,w),ease(.008,.945,w),raised)
   const ankle=V(x,0,z)
   if(w<1&&fall<.001){
     // Interpolate in pelvis space so the two sides follow the turn
     // around the hip sockets, not a straight chord across one another.
     const initial=old.ankle.clone().sub(pose.base).applyAxisAngle(upright,-from)
     const end=ankle.sub(c.endBase).applyAxisAngle(upright,-c.bearing.yaw)
     ankle.copy(initial.lerp(end,travel))
     const tension=4*w*(1-w)
     ankle.x+=sign*Math.max(0,.128-ankle.x*sign)*tension
     const cap=mix(.116,.229,1-raised)
     ankle.z=mix(ankle.z,cap*Math.tanh(ankle.z/cap),tension)
     ankle.applyAxisAngle(upright,yawBody).add(out.base)
   }else if(fall>0)ankle.lerp(old.ankle,1-travel)
   const floor=soleFloor(sole,new Euler().setFromQuaternion(footQ,'YXZ').x*deg)
   ankle.y=mix(old.ankle.y,floor+touchdown,plant)+(.046-.029*raised)*Math.sin(Math.PI*travel)**2
   if(w>0)ankle.y=Math.max(ankle.y,floor)

   const shift=old.knee.clone().sub(old.hip.clone().lerp(old.ankle,.485))
   if(shift.lengthSq()<1e-5)shift.set(0,0,1)
   shift.applyAxisAngle(upright,yawBody-from)
   const pole=shift.normalize().lerp(bend.normalize().applyAxisAngle(upright,yawBody-c.bearing.yaw),w).normalize()
   if(fall>0){
     const t=ease(.088,.887,fall),drop=ease(.318,.816,fall)
     const flip=-1.167+.163*sign
     const shoe=turn(sign*.432,flip,sign*.246)
     ankle.lerp(V(sign*.258,soleFloor(sole,deg*flip)+.002,.294+sign*.074),t)
     footQ.slerp(shoe,drop)
     ankle.y+=.021*Math.sin(Math.PI*drop)
     pole.lerp(V(sign*.41,.94,.271),drop)
   }
   const stretch=Math.sqrt(Math.max(.005,(profile.thigh+profile.shin-.001)**2-(ankle.x-hip.x)**2-(ankle.z-hip.z)**2))
   if(hip.y>ankle.y+stretch){
     const lower=hip.y-ankle.y-stretch
     for(const link of [out.base,out.waist,out.chest,out.neck,out.head,pose.a.sh,pose.o.sh,hip])link.y-=lower
     for(const prior of legs)prior.hip.y-=lower
   }
   // Reserve the moving toe's clearance when the upper reach bound
   // consumes lift. Do not clamp a swinging shoe onto the ground.
   const free=w*Math.min(touchdown,.012)
   legs.push({key,hip,old,ankle,footQ,pole,floor:floor+free})
 }
 // The last measured corrective ends at 151 degrees. Keep both limbs
 // inside the authored range by consuming lift first, then raising the
 // whole chain by any remainder. A loaded ankle never slides to fix reach.
 if(w&&fall<.001){
   const {thigh,shin}=profile
   if(c.lower){
     // A planted knee supplies a second ground constraint. Construct the
     // patella from the current toe anchor and shin, then fit the whole
     // pelvis to the measured femur. This selects the sagittal solution
     // before the bend circle touches the floor, independent of history.
     for(const [i,leg] of legs.entries()){
       const sole=out.feet.goals[i]
       const {hip,ankle,pole}=leg
       const contact=ease(.183,.924,sole.rear)*ease(.43,.971,w)
       if(contact<=0)continue
       const down=plantedKnee,axle=ankle.y-down
       const reach=Math.sqrt(Math.max(.0001,shin*shin-axle*axle))
       const line=V(0,0,1).applyAxisAngle(upright,yawBody+(i?.083:-.083))
       const knee=ankle.clone().addScaledVector(line,reach)
       knee.y=down
       const h2=thigh*thigh-(hip.x-knee.x)**2-(hip.z-knee.z)**2
       const dy=down+Math.sqrt(Math.max(0,h2))-hip.y
       const fit=contact*(1-ease(.081,.149,dy))*ease(-.079,-.004,dy)
       if(fit>0){
         for(const link of [out.base,out.waist,out.chest,out.neck,out.head,pose.a.sh,pose.o.sh,legs[0].hip,legs[1].hip])link.y+=fit*dy
         pole.lerp(knee.clone().sub(hip.clone().lerp(ankle,.483)).normalize(),fit).normalize()
         leg.support=fit
         leg.contactKnee=knee
       }
     }
   }
   const min2=thigh*thigh+shin*shin+2*thigh*shin*Math.cos(149.5/deg)
   let support=0
   for(const {hip,ankle,floor} of legs){
     const drop=Math.sqrt(Math.max(0,min2-(ankle.x-hip.x)**2-(ankle.z-hip.z)**2))
     const excess=ankle.y-hip.y+drop
     const padding=.025
     const backoff=excess<=-padding?0:excess>=padding?excess:(excess+padding)**2/(4*padding)
     ankle.y=Math.max(floor,ankle.y-backoff)
     support=Math.max(support,ankle.y+drop-hip.y)
   }
   if(support>0)for(const link of [out.base,out.waist,out.chest,out.neck,out.head,pose.a.sh,pose.o.sh,...legs.map(l=>l.hip)])link.y+=support
 }
 for(const leg of legs){
   const {key,hip,old,ankle,footQ:q,pole}=leg
   const legIndex=key==='right'?0:1
   const clearance=profile.kneeFloor+.127*w*c.walk*(1-c.tall)*(1-fall)
   const kneeLimit=lower?mix(clearance,plantedKnee-.0005,w*out.feet.goals[legIndex].rear*(1-ease(.126,.338,fall))):profile.kneeFloor
   const rest=last?.[key]
   let prior=carry?rest.knee.clone().sub(rest.hip).applyQuaternion(carry).add(hip):rest?.knee
   // A circle cropped by the ground has two nearby ends on opposite
   // sides of +/- pi. Transport the pole toward the measured contact
   // before cropping it. Otherwise a 1 mm gap can send the knee around
   // the entire long arc on the frame before it finishes kneeling.
   if(prior&&leg.support>0)prior=prior.clone().lerp(leg.contactKnee,ease(.41,.904,leg.support))
   const rate=mix(.854,.344,ease(.066,.487,w))+.42*(leg.support||0)
   const knee=joint(hip,ankle,pole,profile.thigh,profile.shin,key==='right'?-1:1,prior,m.dt*rate,kneeLimit)
   const e=new Euler().setFromQuaternion(q,'YXZ')
   pose[key]={...old,hip,knee,ankle,q,pitch:e.x*deg,yaw:e.y*deg}
 }
 h.guardKnees={left:pose.left,right:pose.right,heading:yawBody}
}

export function adjustBody(pose,m,h,c,profile){
 pose.coverFit=c.w*(1-ease(.12,.72,c.fall))
 const changed=chain(pose,m,h,c)
 shoes(pose,changed,m,h,c,profile)
 const {feet,...actual}=changed
 Object.assign(pose,actual)
 const frames=orientRig(pose,h.legFrames||pose.frames,m.dt)
 h.legFrames=frames
 for(const id of ['thighR','thighL','shinR','shinL'])pose.frames[id]=frames[id]
 // Reuse the grounded hair and cloth constraints already used in a roll.
 if(c.fall>0){
   pose.roll={weight:ease(.15,.62,c.fall)}
   if(pose.head.y<.612)pose.groundHair=groundHair
 }
 pose.tpsBlink=Math.max(c.hurt*.846,ease(.19,.53,c.fall))
}

export {V,turn,sat}
