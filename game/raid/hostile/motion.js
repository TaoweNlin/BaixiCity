import {V,Q,Y,sat,smooth,tau} from './forms.js'
import {makeResponse,impulse} from './response.js'
import {place} from './rig.js'
import {joint,segment,calibrate,targets,grip,clearKnee} from './grip.js'
import {steer,receiveStep,plant} from './travel.js'
import {drum,aerial} from './specialist.js'
import {lowPoint} from './surface.js'

const mix=(a,b,t)=>a+t*(b-a)
const damp=(v,d,s,h)=>v+(d-v)*(-Math.expm1(-s*h))
const bounded=(v,d,s,rate,dt)=>v+Math.max(-rate*dt,Math.min(rate*dt,(d-v)*(-Math.expm1(-s*dt))))
const at=(p,q,x,y,z)=>V(x,y,z).applyQuaternion(q).add(p)
const socket=(p,q,o)=>o.offset.clone().applyQuaternion(q).add(p)
const sides=[-1,1]
const hair=['nape','fringe','sweep-1','sweep1']

export function createMotion(a,seed){
 return {
  seed,charge:0,roll:0,side:0,forward:0,speed:0,turn:0,
  aim:sat(a.aim||0),crouch:sat(a.crouch||0),lean:a.lean||0,spin:0,pitch:a.pitch||0,
  kick:0,pulse:0,call:0,brace:0,tuck:0,response:makeResponse(),hands:null
 }
}
export function recoil(h,rank){
 h.kick=Math.min(1.2,h.kick+.914)
 h.pulse=1
 h.spin=rank==='boss'?Math.max(h.spin,12):2
}
export function struck(h,actor,part,p,direction,power,feedback){
 const side=impulse(h.response,h.travel?.root??actor.yaw??0,actor,part,p,direction,power,feedback)
 if(part==='leg'&&h.travel)h.travel.injured=side
}
function drape(body,hairPose){
 const {map:m,link}=body
 for(let i=0;i<4;i++)link(hair[i],m.head.q.clone().multiply(hairPose[i]))
}
function step(agent,stance,hip,q,dt){
 const {rig}=agent,{body}=rig,{map:m,set,link}=body
 const {c,l,hit}=stance
 const footfalls=[]
 for(const s of sides){
  const hipSocket=m['thigh'+s],ankle=m['foot'+s]
  const rel=hipSocket.offset.clone().applyQuaternion(q)
  const back=s<0,track=rig.citizen.driver.feet[back?0:1],travel=agent.h.travel
  const blend=back?smooth(c/.96):smooth((c-.37)/.63)
  const split=(back?.143:.217)*(rig.person.F?.946:1)*rig.spec.wide
  const heel=ankle.pos.clone().lerp(V(s*split,0,ankle.rest.z+(back?-.406:.187)),blend)
  const sole=ankle.q.clone().slerp(Q(back?.767:.013,s*.346,0),blend)
  const toe=m['toe'+s].q.clone().slerp(sole,blend)
  const low=rig.soles[s](sole,toe)
  const hurt=travel.injured===s?travel.leg:0
  const carry=track.lift*rig.citizen.profile.scale*(1-blend)
  const rise=back?.074*Math.sin(c*Math.PI)**2:.046*Math.sin(blend*Math.PI)**2
  heel.y=low+carry*(1-.284*hurt)+rise
  const strike=hit*(agent.h.response.legSide===s?1:0)
  // Transfer the load through the hip. Do not pull a planted foot sideways.
  heel.y+=strike*.019*(1-blend)*Math.min(1,carry*18)
  const grounded=heel.y-low<.0025
  const upper=m['knee'+s].offset,lower=ankle.offset
  // Cap the pelvis before solving either leg; planted shoes never lengthen
  // the thigh. In motion, preserve the city's stride pins and toe roll.
  const length=upper.length()+lower.length()-.001
  const dx=heel.x-hip.x-rel.x,dz=heel.z-hip.z-rel.z
  hip.y=Math.min(hip.y,heel.y+Math.sqrt(Math.max(.102,length*length-dx*dx-dz*dz))-rel.y)
  footfalls.push({s,rel,sole,toe,heel,upper,lower,track,grounded})
 }
 set('hip',hip,q)
 for(const {s,rel,sole,toe,heel,upper,lower,track,grounded} of footfalls){
   const start=rel.add(hip)
   const pole=V(s*(.111+(s<0?-.103:.30)*c)-l*.09,.067-(s<0?.26:0)*c,1)
   pole.applyAxisAngle(Y,Math.max(-.928,Math.min(.928,track.yaw*.746))*(1-c))
   // Knee and toe share contact. Derive the rear heel travel from the
   // graded thigh/shin lengths; reusing one z-offset penetrates the floor
   // on a tall man's long tibia and suspends the shorter civilian's patella.
   if(s<0&&c>.682){
     const landing=smooth((c-.682)/.318)
     const x=start.x-.046
     const kneeY=Math.max(rig.person.F?.066:.083,start.y-Math.sqrt(upper.lengthSq()-.019))
     const z=start.z+Math.sqrt(Math.max(.0001,upper.lengthSq()-.046**2-(kneeY-start.y)**2))
     const ankleZ=z-Math.sqrt(Math.max(.0001,lower.lengthSq()-(kneeY-heel.y)**2-(x-heel.x)**2))
     heel.z=mix(heel.z,ankleZ,landing)
     pole.lerp(V(x,kneeY,z).sub(start).normalize(),landing)
   }
   plant(agent,s,heel,sole,toe,grounded,dt)
   const knee=joint(start,heel,pole,upper,lower)
   if(s<0&&c>.6)clearKnee(start,heel,knee,rig.person.F?.066:.083)
   const thigh=segment(upper,start,knee,q),shin=segment(lower,knee,heel,sole)
   set('thigh'+s,start,thigh)
   set('knee'+s,knee,shin)
   set('patella'+s,knee,thigh.clone().slerp(shin,.5))
   set('foot'+s,heel,sole)
   link('toe'+s,toe)
 }
}
export function animate(agent,dt,clock){
 const {actor:a,rig,h}=agent
 const {group,parts:b,spec,rank,body,citizen}=rig,{map:m,set,link}=body
 const {wide,gunScale}=spec,boss=rank==='boss',F=rig.person.F
 h.hands??=calibrate(body)
 const phase=Math.min(2,a.phase||0),tempo=clock+h.seed*4.1
 h.pitch=damp(h.pitch,Math.max(-1.17,Math.min(1.11,a.pitch||0)),19,dt)
 h.crouch=boss?0:bounded(h.crouch,sat(a.crouch||0),22,6.8,dt)
 h.lean=bounded(h.lean,Math.max(-1,Math.min(1,a.lean||0)),15,6.9,dt)
 h.charge=damp(h.charge,sat(a.charge||0),17,dt)
 h.call=bounded(h.call,a.action==='call'?1:0,15,4.5,dt)
 h.tuck=bounded(h.tuck,a.closeGuard&&!a.reload?1:0,22,7.8,dt)
 const open=a.action==='deploy'?smooth(a.actionProgress/.78):a.action==='suppress'?1:0
 h.brace=bounded(h.brace,open,13,4.4,dt)
 h.aim=damp(h.aim,sat(Math.max(a.aim||0,(a.fire||0)*1.25,h.charge*.82)),19,dt)
 h.pulse*=Math.exp(-13*dt);h.kick*=Math.exp(-16*dt)
 const response=h.response;response.step(dt)
 h.spin=damp(h.spin,h.charge*20,8,dt)
 h.roll=(h.roll+h.spin*dt)%tau
 const c=h.crouch,l=h.lean,aim=smooth(h.aim*1.18),
    force=boss?.54:rank==='elite'?.84:1,hit=response.blink.x*force
 const downshot=response.leg.x*force,armshot=Math.abs(response.arm.x)*force,skull=response.skull.x*force
 const headshot=Math.abs(skull),heavy=response.heavy.x*(boss?.85:1)
 const dip=response.recover.x*force,twist=response.torsion.x*force
 const state=steer(rig,h,a,dt),travel=h.travel
 const {yaw,aimLocal,gazeLocal,load}=state
 const gait=smooth(h.speed/.934),run=travel.jog*(.69+.31*travel.power)
 const reload=Number.isFinite(a.reload)&&a.reload>0&&a.reload<1?a.reload:0
 const belt=a.action==='belt'
 // The off hand loses a loaded handle only if the drum is shot away
 // during extraction. Preserve its solved pose for the recovery arc.
 if(h.heldBelt&&!belt&&a.kit?.feed?.broken){
   const wrist=m.hand1.q.clone()
   h.release={p:m.hand1.pos.clone(),wrist,mount:wrist.clone().multiply(h.hands[1].frame.clone().invert()),age:0}
 }
 h.heldBelt=belt&&reload>.05&&reload<.93
 const swap=smooth(reload/(belt?.143:.19))*(1-smooth((reload-.79)/.21))
 const extract=belt?smooth((reload-.113)/.157)*(1-smooth((reload-.662)/.147)):0
 const reach=belt?smooth((reload-.24)/.209)*(1-smooth((reload-.522)/.174)):0
 // Look at the feed latch before the hand arrives; watch the lane
 // again before the replacement handle is released.
 const check=belt?smooth(reload/.159)*(1-smooth((reload-.606)/.201)):0
 const raise=aim*(1-.76*swap)*(1-.37*heavy-.16*armshot)
 group.position.set(a.x,a.y||0,a.z);group.rotation.set(0,yaw,0)
 // Delegate body proportions, face, shoes, hair response and foot contact
 // to the existing civilian driver before layering tactical actions.
 const {angle:t,stance}=receiveStep(citizen,h,state,dt)
 const fromHead=m.head.q.clone().invert()
 const hairPose=hair.map(name=>fromHead.clone().multiply(m[name].q))
 const sway=gait*Math.sin(t),bob=gait*Math.cos(2*t-.42),breath=Math.sin(tempo*(boss?2.46:3.21))
 const weight=travel.injured*stance,stumble=travel.leg*(.31+.69*sat(.51+.56*weight))
 const brace=travel.brake,drive=travel.drive*(.8+.2*travel.power)
 const piv=Math.min(1,Math.abs(travel.angular)*.164)
 const {shift,strafe,back}=travel
 // Keep the source counter-rotation and full foot cycle. Only add the
 // combat weight, shoulder pocket and deceleration above that trajectory.
 const torso=Math.max(-1.056,Math.min(1.056,aimLocal*(.55+.433*raise)+gazeLocal*.113*(1-raise)))
 const bank=.378*l+.014*sway+.166*response.roll.x*force+.077*response.arm.x*force-(.062+.035*run)*h.turn-.068*shift-.054*h.call-.097*reach+
    travel.injured*.134*stumble-.041*stance*strafe
 const spin=torso+.152*twist-(boss?.171:.309)*(.41+.59*raise)*(1-.38*run)*(1-.4*smooth(-torso))+.048*h.turn+.074*shift*(1-raise)
 // Move the loaded torso ahead of the hips on the drive foot. Damp
 // the stride oscillation at the skull, especially with sights raised.
 const carry=run*load*(1-raise)*(1-c)*(1-.65*brace)
 const stridePitch=carry*Math.cos(2*t-.78)
 const lean=.125+.747*c+.09*run+.065*carry+.026*stridePitch+.069*aim-.212*h.pitch*raise-.043*h.kick+.17*response.pitch.x*force+.061*dip+.019*travel.shot+
    load*(.097*drive-.115*brace-.073*back)+.093*stumble+.074*h.brace+.061*reach
 const native=(1-c)*load
 const hipPose=Q().slerp(m.hip.q,native*.83)
 const ribPose=Q().slerp(m.chest.q,native*(.59-.37*raise))
 const hipQ=Q(.036+.264*c+.027*carry+.01*stridePitch,-.086*(1-gait)+.25*torso+.056*h.turn+.105*shift,-.021*stance+.057*l+.056*stumble*travel.injured).multiply(hipPose)
 const chestQ=Q(lean,spin,bank).multiply(ribPose)
 const spineQ=hipQ.clone().slerp(chestQ,.552)
 const headQ=Q(-h.pitch*.79+.035+.172*c-.126*headshot-.032*h.kick+.023*drive-.031*brace+.046*stumble+.018*carry-.006*stridePitch+
   .286*check+.079*reach+.05*h.call*(1+.34*Math.sin(tempo*6.1)),
   gazeLocal+.019*Math.sin(tempo*1.6)*(1-aim)-.15*skull+.08*twist+.231*reach+.048*h.call,
   .118*l+.14*skull+.061*response.roll.x*force-.029*aim-.051*h.turn+.048*stumble*travel.injured-.127*h.call)
 const neckQ=chestQ.clone().slerp(headQ,.48)
 const pelvis=m.hip.pos.clone()
 pelvis.x=pelvis.x*.846-.107*l-.012*(1-gait)+stance*(.015+.013*piv)+.028*shift-.026*travel.injured*stumble
 pelvis.z=pelvis.z*.4-.207*c-.014*run+.027*drive-.06*brace-.027*back
 pelvis.y-=.015+.022*aim+.004*breath+.05*downshot+.041*brace+.023*drive+.022*piv+.047*stumble+.019*strafe+.044*h.brace
 // Match the top of a 1.063 m barricade for either master. The skull
 // centre is measured through this specific graded spine, not a fixed scale.
 const high=m.spine.offset.clone().applyQuaternion(hipQ)
 high.add(m.chest.offset.clone().applyQuaternion(spineQ))
 high.add(m.neck.offset.clone().applyQuaternion(chestQ))
 high.add(m.head.offset.clone().applyQuaternion(neckQ))
 high.add(V(0,spec.headRise,.015).applyQuaternion(headQ))
 pelvis.y=mix(pelvis.y,.876+.006*breath-high.y,c)
 pelvis.y-=(.032*dip+.038*heavy)*(1-.62*c)
 pelvis.x-=(.026*response.legSide*downshot+.013*response.roll.x*force)*(1-.6*c)
 pelvis.z+=.018*response.pitch.x*force*(1-.55*c)
 step(agent,{c,l,hit:downshot},pelvis,hipQ,dt)
 link('spine',spineQ)
 const chest=socket(m.spine.pos,spineQ,m.chest)
 chest.x-=.05*l
 set('chest',chest,chestQ)
 const neck=socket(chest,chestQ,m.neck)
 neck.add(V(boss?-.007:-.038,0,.004).applyAxisAngle(Y,torso).multiplyScalar(raise))
 neck.y-=(boss?.003:.018)*raise
 set('neck',neck,neckQ)
 link('head',headQ)
 drape(body,hairPose)
 // The resident face material is per actor. Keep its blink/turn keys and
 // compress the gaze during an impact without modifying shared face data.
 citizen.group.mats.face.uniforms.plane.value=-(.614+.114*h.seed+.057*aim+.28*hit)
 const reaction=sat(Math.max(headshot*1.88,hit*.64))
 if(reaction>.055)citizen.group.blink(reaction)
 // A single optic frame drives the muzzle, both contact points and the
 // extracting magazine. Fold the weapon across the ribs behind low cover.
 const mortar=boss&&a.attack==='mortar'?h.charge:0
 const lowered=1-raise,weak=travel.arm*load
 const swing=(.044+.07*run)*lowered*load
 const sightQ=Q(-h.pitch*(.46+.54*raise)+((boss?.174:.414)+.148*run+.077*drive-.087*brace)*lowered+
    .193*armshot+.174*heavy+.041*dip-.055*h.kick-.17*swap-.77*mortar-.278*c+.046*weak+.038*stumble+.034*lowered*bob+.285*h.call+.277*h.tuck,
    aimLocal+.074*twist+(boss?.16:.455)*lowered+swing*sway+.139*swap+.947*c+.057*h.turn*lowered-.381*h.call+.663*h.tuck,
    -.046+.037*l+.396*swap+.125*response.arm.x*force-.083*weak+bank*.37-.084*run*lowered+.144*extract)
 const socketX=(boss?-.128:-.101)*wide
 const pocket=Q(0,aimLocal,bank)
 const mount=at(chest,pocket,socketX,
    m['arm-1'].offset.y+(boss?-.122:-.037+.094*raise)-.052*swap+.012*c-.043*run*lowered-.026*weak,
    .077+(F?.265:.216)*c)
 const center=at(mount,sightQ,0,0,gunScale*((boss?.232:.258)-.049*swap)+.018*run-.035*h.kick)
 center.add(V(.035*sway*lowered*load,.009*bob+.006*breath+.006*h.kick,.018*drive-.019*brace).applyQuaternion(pocket))
 const handling=belt?extract:smooth((reload-.14)/.18)*(1-smooth((reload-.69)/.17))
 const lower=belt?reach:smooth((reload-.27)/.18)*(1-smooth((reload-.53)/.21))
 const seat=rig.rifle?.seat??V(0,-.123,.148)
 const clip=at(center,sightQ,seat.x*gunScale,gunScale*(seat.y-(belt?.191:.128)*handling),seat.z*gunScale)
 clip.lerp(at(pelvis,hipQ,(belt?.242:.171)+.137*c,.067+.064*c,(belt?.272:.152)+.081*c),lower)
 const clipRot=sightQ.clone().multiply(Q(-.28*lower,0,.164*handling))
 if(belt)clipRot.slerp(hipQ.clone().multiply(Q(.114,1.036,-.084)),reach)
 const handle=belt?V(.057,-.119,.19).sub(seat).multiplyScalar(gunScale):null
 const arms=targets(h.hands,center,sightQ,spec,swap,clip,clipRot,handle)
 let release=0
 if(h.release){
   const k=h.release,u=smooth((k.age+=dt)/.334),hand=arms[1]
   release=4*u*(1-u)
   hand.p.lerp(k.p,1-u).add(V(.041,-.044,0).applyQuaternion(chestQ).multiplyScalar(release))
   hand.wrist.slerp(k.wrist,1-u);hand.mount.slerp(k.mount,1-u)
   if(u>=1)h.release=null
 }
 if(h.call>.0001){
   // Release the foregrip, bring the palm forward around the cheek, then
   // press the actual receiver on the citizen's left ear. The right hand
   // retains the rifle through the whole transition.
   const l=arms[1],u=smooth(h.call)
   const mount=m.head.q.clone().multiply(Q(-1.41,.087,-.53))
   const wrist=mount.clone().multiply(l.hand.frame)
   const contact=at(m.head.pos,m.head.q,F?.137:.14,.018,.025)
   contact.sub(l.hand.palm.clone().applyQuaternion(wrist))
   l.p.lerp(contact,u).add(V(.137,0,.078).applyQuaternion(chestQ).multiplyScalar(4*u*(1-u)))
   l.wrist.slerp(wrist,u);l.mount.slerp(mount,u)
 }
 const end=arms[1].p,start=socket(chest,chestQ,m.arm1)
 const gap=start.distanceTo(end)-arms[1].hand.max
 if(gap>0&&swap<.63){
   const move=start.sub(end).normalize().multiplyScalar(gap*(1-smooth(swap/.63)))
   center.add(move);clip.add(move)
   for(const arm of arms)arm.p.add(move)
 }
 place(b[16],center,sightQ);place(b[17],center,sightQ.clone().multiply(Q(0,0,h.roll)))
 const heat=.02+.14*phase+.71*h.charge+.205*h.pulse
 b[23].scale.setScalar(Math.max(.0001,heat))
 place(b[23],at(center,sightQ,0,0,spec.weapon-.051),sightQ.clone().multiply(Q(0,0,h.roll*.67)))
 place(b[24],chest,chestQ);b[24].scale.setScalar(.65+.17*phase+.077*h.charge)
 if(boss){
    place(b[19],m.head.pos,m.head.q);b[19].scale.setScalar(phase>=1||h.charge>.27?1:.0001)
    place(b[20],chest,chestQ);b[20].scale.setScalar(phase>=2||h.charge>.57?1:.0001)
 }
 place(b[18],clip.clone().sub(seat.clone().multiplyScalar(gunScale).applyQuaternion(clipRot)),clipRot)
 for(let j=0;j<2;j++){
  const s=sides[j]
  const pole=V(s*(.54+.61*raise+.2*armshot-.13*run),-1,-.46+.31*swap).applyAxisAngle(Y,torso)
  if(j&&h.call)pole.x+=.39*h.call
  if(j&&belt)pole.x+=.19*extract
  grip(body,arms[j],pole,swap,j?1-.87*h.call-.54*release:1)
  const arm=m['arm'+s]
  if(!agent.detached[j])place(b[21+j],arm.pos,chestQ.clone().slerp(arm.q,.433))
 }
}
// The radio sits in a hinged saddle. If a falling body bears down on
// its long aerial, let the saddle tilt about the fixed base. Solve with
// the lowest actual vertex, not a sphere centred on the transmitter.
const clampDot=v=>Math.max(-1,Math.min(1,v))
const saddle=V(0,-.101,0),pinned=V(),up=V(),support=V(),spin=V(),turn=Q()
function foldAerial(e,part){
 const s=e.fall
 if(!s||s.age<=0||s.age>7.9)return
 const g=e.rig.group,p=part.position,q=part.quaternion
 const deck=s.floor(g.position.x+p.x,g.position.z+p.z)-g.position.y+.002
 if(p.y-deck>.48)return
 const casing=e.rig.modules.get(26)
 pinned.copy(saddle).applyQuaternion(q).add(p)
 let allowance=.64
 for(let j=0;j<3&&allowance>.001;j++){
    up.copy(Y).applyQuaternion(turn.copy(q).invert())
    if(p.y+lowPoint(casing,up.x,up.y,up.z,support)>=deck-.0001)break
    support.sub(saddle)
    const span=support.length()
    if(span<.001)break
    support.divideScalar(span);spin.crossVectors(support,up)
    if(spin.lengthSq()<.00001)break
    const gap=Math.asin(clampDot((deck-pinned.y)/span))-Math.asin(clampDot(support.dot(up)))
    const angle=Math.min(allowance,Math.max(0,gap))
    q.multiply(turn.setFromAxisAngle(spin.normalize(),angle))
    p.copy(saddle).applyQuaternion(q).negate().add(pinned)
    allowance-=angle
 }
}
// All attachments are authored in the regular skin stream. Copy the
// final solved frames, including ragdoll and magazine withdrawal, before
// skinned matrices and shot surfaces are sampled.
export function poseKit(e,clock){
 const {rig,actor:a,h}=e,{parts:b}=rig
 if(a.kit.chest&&!e.detached[2])place(b[25],b[2].position,b[2].quaternion)
 if(a.kit.chest?.broken)b[20].scale.setScalar(.0001)
 const feed=a.kit.feed,radio=a.kit.radio
 if(!feed&&!radio)return
 const signal=b[27],part=b[26]
 if(feed){
    const k=rig.spec.gunScale
    if(!e.instrument){
      const mag=b[18]
      place(part,at(mag.position,mag.quaternion,drum[0]*k,drum[1]*k,drum[2]*k),mag.quaternion)
      part.scale.setScalar(k)
    }
    const slide=h.brace
    for(let j=0;j<2;j++){
       const s=j?1:-1,barrel=b[16],panel=b[28+j]
       place(panel,at(barrel.position,barrel.quaternion,s*.04*k,.002,.392*k),
          barrel.quaternion.clone().multiply(Q(0,s*slide*.36,0)))
       panel.scale.setScalar(k)
    }
    place(signal,at(part.position,part.quaternion,0,0,.076*k),part.quaternion)
    signal.scale.setScalar(slide>.02&&!e.instrument&&!e.fall?k*(.92+.08*Math.cos(clock*27)):.0001)
 }else{
    if(!e.instrument){
      const frame=b[2]
      place(part,at(frame.position,frame.quaternion,...aerial),frame.quaternion)
      foldAerial(e,part)
    }
    const wave=.5+.5*Math.sin(clock*11)
    place(signal,at(part.position,part.quaternion,0,-.072+.148*wave,.092),part.quaternion)
    signal.scale.setScalar(!e.instrument&&!e.fall?Math.max(.0001,h.call):.0001)
 }
}
