// The street rig shares the metric rest map used by the original motion
// solver. The additional joints own gaze, brow movement, finger tips,
// swing panels and roll guides. They remain stable when the mesh changes.
import * as T from 'three'
import {ActorDriver,skeletonFor} from '../gait.js'
import {TravelMeasure,SoleTrack} from './support.js'
import {Performance} from './performance.js'
import {joint} from '@arcforge2/animation'
import {V,Q,pm,TAU,ease,ramp} from './tailor.js'
// The live palette needs local matrices. Authoring tools occasionally
// read absolute matrices as well. Once an external consumer asks for an
// absolute matrix, retain its identity and refresh it every update.
const identityScale=V(1,1,1)
class StreetJoint{
 constructor(source,parent){
   this.b=source.b;this.rest=source.rest;this.pos=source.pos;this.q=source.q
   this.poseMatrix=source.matrix;this.parent=parent;this.i=source.i
   this.offset=source.rest.clone()
   if(parent)this.offset.sub(parent.rest)
   this.scaled=false;this.stale=false;this.observed=false;this.pendingScale=null
 }
 get matrix(){
    if(this.stale){
       this.poseMatrix.compose(this.pos,this.q,this.scaled&&this.pendingScale?this.pendingScale:identityScale)
       this.stale=false
    }
    this.observed=true
    return this.poseMatrix
 }
 set matrix(value){
    this.poseMatrix=value;this.stale=false;this.observed=true
 }
}
// A fitted skin consumes finger rotations in the wrist frame. Keep those
// local rotations until a reader asks for the source's absolute pose.
// A retained public Vector3 or Quaternion must remain live on later steps.
class LocalDigit extends StreetJoint{
 constructor(source,parent,rig){
    super(source,parent)
    this.owner=rig;this.relative=Q();this.pending=false
 }
 read(){
    if(this.owner.retarget)this.observed=true
    this.resolve()
 }
 // Internal IK reads must not pin the matrix forever. A parked grip or a
 // partial launch only needs this one orientation in the current wrist.
 resolve(){
    if(!this.pending)return this.rotation
    this.pending=false
    const parent=this.parent
    const rotation=parent.relative?parent.resolve():parent.q
    this.position.copy(this.offset).applyQuaternion(rotation).add(parent.relative?parent.position:parent.pos)
    return this.rotation.multiplyQuaternions(rotation,this.relative)
 }
 get pos(){this.read();return this.position}
 set pos(v){this.position=v}
 get q(){this.read();return this.rotation}
 set q(v){this.rotation=v}
}
export function residentSkeleton(p,fitted=false){
 const rig=skeletonFor(p),{bones,list}=rig
 bones.head.b.name='Head'
 bones.mouth.rest.set(0,1.5196,.103)
 const add=(name,parent,x,y,z)=>{
   const b=new T.Bone();b.name=name;b.matrixAutoUpdate=false
   const node={b,rest:V(x,y,z),pos:V(),q:Q(),matrix:new T.Matrix4(),parent:bones[parent],i:list.length}
   node.parent.b.add(b)
   list.push(node);bones[name]=node
 }
 if(p.courier)add('carrier','chest',0,1.269,-.106)
 if(p.clerk)for(const s of [-1,0,1])add('lap'+s,'hip',s*.163,1.032,s?.062:.115)
 add('pouch','chest',.041,1.218,.156)
 for(const prop of ['mug','ticket','rag'])add(prop,'chest',0,0,0)
 for(const s of pm){
   add('brow'+s,'head',s*.043,1.628,.102)
   add('iris'+s,'head',s*.043,1.596,.099)
   add('lash'+s,'head',s*.043,1.596,.094)
   add('fore'+s,'elbow'+s,s*p.shoulder,.942,0)
   add('wristRoll'+s,'fore'+s,s*p.shoulder,.836,0)
   add('collar'+s,'chest',s*.106,1.384,-.015)
   add('hipHem'+s,'hip',s*p.hip,.849,0)
   for(let i=0;i<4;i++){
     add('dip'+s+'_'+i,'ph'+s+'_'+i,s*p.shoulder,.709,.029-.019*i)
   }
   add('thumbTip'+s,'thumb'+s,s*(p.shoulder-.013),.775,.046)
   add('toe'+s,'foot'+s,s*p.hip,.043,.112)
   add('sweep'+s,'head',s*.091,1.591,-.087)
 }
 rig.skeleton.dispose()
 rig.skeleton=new T.Skeleton(list.map(o=>o.b),list.map(o=>new T.Matrix4().makeTranslation(-o.rest.x,-o.rest.y,-o.rest.z)))
 // Most street joints have a known local pivot and a rigid parent. Do
 // not decompose or invert a 4x4 matrix for every finger on every actor.
 // Keep the full affine fallback for a scaled parent and the same absolute
 // matrices for IK, diagnostics and the weighted skin.
 const I=new T.Quaternion(),one=V(1,1,1),inverse=Q(),rotation=Q(),point=V()
 // Use a single joint layout for the original and added bones.
 for(let i=0;i<list.length;i++){
    const item=list[i]
    const parent=item.parent?list[item.parent.i]:null
    list[i]=fitted&&/^(?:kn|ph|dip|thumb)/.test(item.b.name)?new LocalDigit(item,parent,rig):new StreetJoint(item,parent)
 }
 for(const key of Object.keys(bones))bones[key]=list[bones[key].i]
 function absolute(o,scale){
    o.scaled=scale.x!==1||scale.y!==1||scale.z!==1
    o.stale=!o.observed&&(rig.retarget||!o.scaled&&o.parent!=null&&!o.parent.scaled)
    if(!o.stale)o.poseMatrix.compose(o.pos,o.q,scale)
    else if(o.scaled)(o.pendingScale??=V()).copy(scale)
    o.b.matrixWorldNeedsUpdate=true
 }
 // A retarget source supplies joint positions and rotations. Its original
 // skin is not drawn. Keep prop scales and the blink measurement live.
 rig.retarget=false
 // Rigid source targets have stable identities. A fitted actor consumes
 // their values immediately, including the guide transforms of a grip.
 // Keep the live Matrix4 when a tool has retained a reference to it.
 if(fitted){
    rig.writeRigid=(o,pos,q)=>{
       o.pos.copy(pos);o.q.copy(q)
       o.scaled=false;o.stale=!o.observed
       if(o.observed)o.poseMatrix.compose(pos,q,one)
       o.b.matrixWorldNeedsUpdate=true
    }
    const inactive=[bones.phone,bones.cup,bones.ticket,bones.mug,bones.rag]
    const zeroScale=V(.0001,.0001,.0001),mouthScale=V(.844,1,.975)
    rig.stowEffects=(spoken,detail)=>{
       const chest=bones.chest.pos
       for(let i=0;i<inactive.length;i++){
          const o=inactive[i]
          o.pos.copy(chest);o.q.copy(I)
          absolute(o,zeroScale)
       }
       if(detail){
          mouthScale.y=spoken
          rig.childJoint(bones.mouth,I,mouthScale)
       }
    }
 }
 rig.childJoint=(o,q=I,scale=one)=>{
    if(o.relative){
       o.relative.copy(q)
       if(rig.retarget&&!o.observed&&scale===one){
          o.pending=true;o.stale=true;o.b.matrixWorldNeedsUpdate=true
          return
       }
       o.pending=false
    }
    const h=o.parent
    o.pos.copy(o.offset).applyQuaternion(h.q).add(h.pos)
    o.q.multiplyQuaternions(h.q,q)
    absolute(o,scale)
    if(rig.retarget)return
    if(h.scaled)o.b.matrix.copy(h.poseMatrix).invert().multiply(o.poseMatrix)
    else o.b.matrix.compose(o.offset,q,scale)
 }
 rig.child=(name,q=I,scale=one)=>rig.childJoint(bones[name],q,scale)
 // Scale the entire head branch in the final draw matrix only. The
 // analytic gaze and mouth solver remain in their canonical rest chart.
 const skull=V(1,1,1).multiplyScalar(p.headScale??1),stanceQ=Q(),stanceEuler=new T.Euler()
 const stance=rig.stance={x:0,y:0,z:0,roll:0,yaw:0}
 rig.set=(name,pos,q=I,scale=one)=>{
   if(name==='hip'){
     pos.x+=stance.x;pos.y+=stance.y;pos.z+=stance.z
     q.multiply(stanceQ.setFromEuler(stanceEuler.set(stance.pitch||0,stance.yaw,stance.roll,'YXZ')))
     // The runner rises over the loaded leg. A long turn can use part of
     // that extension, so never spend more than the remaining reach.
     if(stance.solvers&&(stance.y>.00001||stance.carry)){
       for(const shoe of stance.solvers){
         at.set(shoe.s*p.hip,0,0).applyQuaternion(q)
         const x=shoe.ankle.x-pos.x-at.x,z=shoe.ankle.z-pos.z-at.z
         const cap=Math.sqrt(Math.max(.311,.854**2-x*x-z*z))
         pos.y=Math.min(pos.y,shoe.ankle.y+cap-at.y)
       }
     }
   }
   const o=bones[name],h=o.parent
   o.pos.copy(pos);o.q.copy(q)
   absolute(o,scale)
   if(rig.retarget&&name!=='eye1')return
   if(!h)o.b.matrix.copy(o.poseMatrix)
   else if(h.scaled)o.b.matrix.copy(h.poseMatrix).invert().multiply(o.poseMatrix)
   else{
      inverse.copy(h.q).conjugate()
      point.subVectors(o.pos,h.pos).applyQuaternion(inverse)
      rotation.multiplyQuaternions(inverse,o.q)
      o.b.matrix.compose(point,rotation,scale)
   }
   if(name==='head')o.b.matrix.scale(skull)
 }
 return rig
}
const rot=Q(),blendQ=Q(),tilt=Q(),at=V(),unit=V(1,1,1)
const localEuler=new T.Euler(),localAim=Q()
const local=(x=0,y=0,z=0)=>localAim.setFromEuler(localEuler.set(x,y,z,'YXZ'))
export class ResidentDriver extends ActorDriver{
 constructor(p,rig,root){
  super(p,rig)
  this.travel=new TravelMeasure(root)
  this.life=new Performance(p,root,rig.stance)
  this.baseCadence=p.style.cadence
  p.style={...p.style}
  this.entrySpeed=0
  this.feet=this.feet.map(sample=>new SoleTrack(sample))
  rig.stance.solvers=this.feet
  this.gaze=V();this.armAnchor=V()
  // All five digit chains have stable identities for this driver.
  this.digitChains=pm.map(s=>{
    const b=rig.bones
    const fingers=Array.from({length:4},(_,i)=>{
       const id=s+'_'+i
       return {kn:b['kn'+id],ph:b['ph'+id],tip:b['dip'+id]}
    })
    return {hand:b['hand'+s],thumb:b['thumb'+s],thumbTip:b['thumbTip'+s],fingers,
       upper:b['upper'+s],elbow:b['elbow'+s],foot:b['foot'+s]}
  })
  this.lookShift=V()
  this.hairLift=0;this.liftVelocity=0;this.hairCurl=0;this.curlVelocity=0
  this.lod=0
  this.fingerSampler=null
  this.restSampler=null
  this.relaxed=[false,false]
  this.sampleLater=false
 }
 update(dt,state={}){
   // Greeting someone is an upper-body overlay. Keep the seated marker,
   // cup grip and fixed case in the same support frame for the whole reply.
   if((state.baseMode==='sit'||state.lookAt&&Number.isFinite(state.seatHeight))&&
      state.mode!=='sit'&&(!state.mode||['idle','greet','reply','beckon'].includes(state.mode))&&!(state.speed>.04)){
      state={...state,gesture:state.mode!=='idle'?state.mode:null,mode:'sit'}
   }
   this.travel.start(this,dt,state)
   const v=(state.speed??Math.hypot(state.side||0,state.forward||0))/this.p.scale
   // Lengthen a fast walk before increasing its cadence. Scale is already
   // included in v. Shorter legs take slightly more steps at the same speed.
   const hurry=.069*ramp(1.475,1.991,v)*(1.-ramp(2.11,2.98,v))
   // A streamed actor can already be moving. Start on its own phase
   // instead of replaying a launch from the constructor's neutral pose.
   if(!this.start&&v>.421){
      this.speed=v;this.amount=ramp(.025,.775,v)
   }
   const angle=Math.abs(this.travel.bearing)
   const bend=ramp(.071,.491,angle)*(.175-.106*ramp(1.932,2.741,v))
   const pace=this.baseCadence*(.966+hurry+.137*ramp(2.682,3.481,v)+bend)
   this.p.style.cadence=ease(this.p.style.cadence,pace,1.-Math.exp(-17*dt))
   if(this.entrySpeed<.029&&v>=.029&&this.amount<.126){
     this.gait=(this.p.key&2)?.146:.646
     for(const f of this.feet){f.raw.pin=null;f.raw.last=.0;f.raw.release.setScalar(0)}
   }
   this.entrySpeed=v
   // Locomotion reacts quickly. A loaded sit or rise has a longer weight
   // transfer, using a slower solve clock only while the feet are at rest.
   this.stepDuration=Math.max(.00001,Math.min(.12,dt||1/60))
   const w0=this.w.sit||0,arriving=state.mode==='sit'
   const seatClock=arriving?1.-ramp(.901,.99,w0):ramp(.003,.077,w0)
   const tick=dt*(1.-(this.p.courier?.808:.746)*seatClock*(1.-ramp(.03,.41,v)))
   this.elapsed+=dt-tick
   super.update(tick,state)
   if(this.w.sit>.0001)this.seat(dt,state)
   if(this.lod===2)return
   const {child,childJoint,bones,set}=this.rig,t=this.elapsed
   const w=this.w,p=this.p
   const interval=2.823+.184*(p.key%5)
   const cycle=(t+p.seed*.291)/interval
   const blink=((cycle%1)+1)%1
   const pulse=Math.exp(-((blink-.559)**2)/.000255)
   const open=Math.max(.002,1.-Math.max(.994*pulse,this.life.blink)-.16*w.phone-.034*w.talk)
   const snap=ramp(.372,.077,open)
   const eyeOpen=Math.max(.0004,open*(1.-snap))
   if(this.rig.retarget&&!this.sampleLater){
      const lid=bones.eye1
      set('eye1',lid.pos,bones.head.q,unit.set(1,eyeOpen,1))
   }
   const step=Math.floor(cycle*1.784)
   const drift=Math.sin(step*5.153+p.seed*2.235)*.00138
   const shift=Math.sin(step*14.18-.847)*.00062
   const glance=state.glance
   const lookX=glance?.x??(drift+.00061*Math.sin(t*.98))
   const lookY=glance?.y??(shift-.0014*w.phone-.00082*this.run)
   const a=1.-Math.exp(-24*dt)
   this.gaze.x=ease(this.gaze.x,lookX,a)
   this.gaze.y=ease(this.gaze.y,lookY,a)
   if(this.sampleLater)return
   const head=bones.head
   if(p.clerk)this.apron(t)
   if(p.tied&&!p.trench)this.ponytail(dt)
   if(!this.rig.retarget)child('pouch',Q(.026*Math.sin(2.4*t)+.038*this.run,.019*this.soft,.041*Math.sin(TAU*this.gait)*this.amount))
   for(const s of pm){
     const chain=this.digitChains[s>0?1:0],hand=chain.hand
     if(!this.rig.retarget){
        const pupil=bones['iris'+s],lid=bones['eye'+s]
        unit.set(1,eyeOpen,1)
        set('eye'+s,lid.pos,head.q,unit)
        const pos=this.lookShift.copy(pupil.rest).sub(head.rest)
        pos.x+=this.gaze.x;pos.y+=this.gaze.y*eyeOpen
        pos.applyQuaternion(head.q).add(head.pos)
        set('iris'+s,pos,head.q,unit)
        const brow=bones['brow'+s],alert=.00242*w.wave+.00186*this.life.speaking
        const raise=alert+.000725*Math.sin(2.344*t+s)-.0007*w.phone
        const pivot=this.lookShift.copy(brow.rest).sub(head.rest);pivot.y+=raise
        pivot.applyQuaternion(head.q).add(head.pos)
        set('brow'+s,pivot,head.q)
        const lash=bones['lash'+s],where=this.lookShift.copy(lash.rest).sub(head.rest)
        where.z-=.029*(1.-ramp(.024,.265,snap))
        where.applyQuaternion(head.q).add(head.pos)
        unit.set(1,.0004+.9996*ramp(.041,.761,snap),1)
        set('lash'+s,where,head.q,unit)
        child('sweep'+s,Q(.064*this.amount+.035*Math.sin(t*1.64+s),this.soft*.156,this.soft*.429))
        const thigh=bones['thigh'+s],guide=bones['hipHem'+s]
        blendQ.copy(bones.hip.q).slerp(thigh.q,p.trench?.819+.101*w.sit:.646)
        at.copy(guide.rest).sub(thigh.rest).applyQuaternion(blendQ).add(thigh.pos)
        if(p.trench){
          const rest=ramp(.096,.884,w.sit)
          at.z+=.088*rest;at.y+=.025*rest
        }
        set('hipHem'+s,at,blendQ)
        const rise=this.rig.stance.hand===s?(this.rig.stance.shoulder||0):0
        child('collar'+s,Q(0,0,s*rise*5.17))
        // Distribute pronation about the forearm's local long axis. The last
        // guide bisects the remaining swing into the palm and keeps its girth.
        const arm=bones['elbow'+s]
        rot.copy(arm.q).invert().multiply(hand.q)
        if(rot.w<0)rot.set(-rot.x,-rot.y,-rot.z,-rot.w)
        const twist=2*Math.atan2(rot.y,Math.max(.0001,rot.w))
        const swing=Math.max(-1.479,Math.min(1.479,twist*.648))
        tilt.set(0,Math.sin(.5*swing),0,Math.cos(.5*swing))
        child('fore'+s,tilt)
        blendQ.copy(bones['fore'+s].q).slerp(hand.q,.53)
        set('wristRoll'+s,hand.pos,blendQ)
        const shoe=this.feet[s>0?1:0]
        child('toe'+s,Q(-shoe.toe*(1.-Math.max(this.w.sit,this.w.ride)),0,0))
     }
     const slot=s>0?1:0
     if(this.relaxed[slot])continue
     const pose=this.life.hands[slot]
     const grip=pose||this.life.travelGrip[slot],strength=grip?.fingerWeight??grip?.weight??0.
     const sampled=this.fingerSampler?.(slot,s,chain,grip,strength,pose)
     if(!sampled)for(let i=0;i<4;i++){
       const {kn,ph,tip}=chain.fingers[i],curl=grip?.fingers?.[i]??grip?.close??0
       if(strength>.0001){
         const spread=(i-1.5)*Math.min(.226,grip.spread)
         const arc=-s*(.738*curl+.031*i),fold=-s*1.174*curl
         if(strength>.9999997){
           childJoint(kn,local(spread,0,arc))
           childJoint(ph,local(0,0,fold))
         }else{
           const base=kn.relative?kn.resolve():kn.q
           rot.copy(hand.q).invert().multiply(base)
           tilt.copy(base).invert().multiply(ph.relative?ph.resolve():ph.q)
           childJoint(kn,rot.slerp(local(spread,0,arc),strength))
           childJoint(ph,tilt.slerp(local(0,0,fold),strength))
         }
       }
       childJoint(tip,local(0,0,-s*ease(.126+.214*this.run+.379*w.phone,.551*curl,strength)))
     }
     const contact=grip?.thenar
     if(contact&&strength>.0001){
       const [tilt,yaw,roll,tip]=contact
       const oppose=local(tilt,-s*yaw,-s*roll)
       if(strength>.9999997)childJoint(chain.thumb,oppose)
       else{
          rot.copy(hand.q).invert().multiply(chain.thumb.relative?chain.thumb.resolve():chain.thumb.q)
          childJoint(chain.thumb,rot.slerp(oppose,strength))
       }
       childJoint(chain.thumbTip,local(ease(.108,.067,strength),s*ease(.19,.09,strength),-s*ease(.162,tip,strength)))
       continue
     }
     if(strength>.0001){
       const spread=ramp(.065,.193,grip.spread)*ramp(.102,-.311,grip.thumb)
       const base=.105+.214*grip.close-.844*spread
       const oppose=local(base,-s*(.159+grip.thumb),s*(.294*spread-.221-.31*grip.close))
       if(strength>.9999997)childJoint(chain.thumb,oppose)
       else{
          rot.copy(hand.q).invert().multiply(chain.thumb.relative?chain.thumb.resolve():chain.thumb.q)
          childJoint(chain.thumb,rot.slerp(oppose,strength))
       }
     }
     childJoint(chain.thumbTip,local(.108,.19*s,-.162*s))
   }
 }
 arm(s,chest,style,state,phase,breath,dt){
   this.relaxed[s>0?1:0]=false
   if(this.rig.retarget&&(this.life.rain||this.life.bouquet)){
     // A partial prop grip blends from the previous *absolute* fingertip
     // orientation. Materialize that hand before moving its wrist.
     const chain=this.digitChains[s>0?1:0]
     for(const finger of chain.fingers){
       finger.kn.read?.();finger.ph.read?.();finger.tip.read?.()
     }
     chain.thumb.read?.();chain.thumbTip.read?.()
   }
   const shape=this.rig.stance
   const lift=shape.hand===s?shape.shoulder||0:0
   if(lift>0){
     const pos=V(.179*lift*s,lift,.287*lift).applyQuaternion(chest.q).add(chest.pos)
     chest={pos,q:chest.q}
   }
   this.armAnchor.set(s*this.p.shoulder,.163,0).applyQuaternion(chest.q).add(chest.pos)
   // At full motion weight the resident grip replaces all finger values.
   // Do not submit the same ten finger matrices twice to obtain that pose.
   const detail=this.detail
   if(this.sampleLater)this.detail=false
   else if(detail&&this.life.cross===1&&this.life.idle<.0007&&!this.life.custom&&
      this.amount>.9999999&&(this.mode==='walk'||this.mode==='jog')){
      const w=this.w
      if(Math.max(w.wave,w.reach,w.talk,w.sit,w.ride,w.jump,w.phone,w.lean)<.0000001)this.detail=false
   }
   const w=this.w
   const direct=(this.compiledReach||this.rig.retarget)&&!this.p.commuter&&this.lod===0&&this.amount===1&&
      !w.sit&&!w.jump&&!w.ride&&!w.wave&&!w.reach&&!w.lean&&!w.talk&&!w.phone
   if(direct&&!this.detail&&this.compiledReach&&this.rig.retarget&&this.rig.writeRigid){
      // With a complete travel target the provisional stride rays are
      // overwritten. Still integrate wrist speed, elbow turning limits and
      // live hand grips on *every* step, including an intermediate contact.
      const slot=s>0?1:0,arm=this.digitChains[slot],work=this.work,write=this.rig.writeRigid
      const wrist=work.wrist.setScalar(0),pole=work.pole.set(s*.463,-.414,-1)
      const goal=this.life.handGoal(this,s,wrist,pole,false,this.elapsed)
      const reach=this.compiledReach[slot].solve(this.stepDuration,3.057+.948*this.run)
      write(arm.upper,this.armAnchor,work.a)
      write(arm.elbow,reach,work.b)
      const hand=work.hand.identity()
      this.life.applyHand(this,goal,hand)
      if(arm.hand.pos.y>.127)hand.copy(work.delta.copy(arm.hand.q).rotateTowards(hand,this.stepDuration*10.3))
      write(arm.hand,wrist,hand)
   }else super.arm(s,chest,style,state,phase,breath,this.stepDuration,direct)
   this.detail=detail
 }
 ponytail(dt){
   const step=TAU*2*this.gait,move=this.amount
   const {child}=this.rig
   const up=.032+(.189+.217*this.run)*move+.081*move*Math.sin(step-.231)
   const low=-.049-.117*move-.094*this.run-.071*move*Math.sin(step-.977)
   const n=Math.max(1,Math.ceil(dt/.015))
   for(let i=0;i<n;i++){
      const h=dt/n
      this.liftVelocity+=((up-this.hairLift)*132-14*this.liftVelocity)*h
      this.hairLift+=this.liftVelocity*h
      this.curlVelocity+=((low-this.hairCurl)*109-10*this.curlVelocity-.919*this.liftVelocity)*h
      this.hairCurl+=this.curlVelocity*h
   }
   child('lock',local(this.hairLift,-.316*this.soft,.88*this.soft))
   child('tail',local(this.hairCurl,-.253*this.tail,.712*this.tail))
 }
 apron(t){
   // The apron stays tied at the waist. Three stations span the lap, each
   // following its own leg. In a seat the middle bridges the two knees.
   const {bones,set}=this.rig,hip=bones.hip,w=this.w.sit
   const a=hip.q.clone().invert()
   const turn=side=>{
      const dir=V(0,-1,0).applyQuaternion(bones['thigh'+side].q).applyQuaternion(a)
      return Math.atan2(-dir.z,-dir.y)
   }
   const l=turn(1),r=turn(-1)
   for(const s of [-1,0,1]){
      const point=bones['lap'+s]
      const own=s*(l-r)*.386+(l+r)*.5
      const walking=Math.min(own*.87-.091,.044)+.031*Math.sin(t*1.331+s)
      const lower=ease(walking,s?-1.057:-1.287,ramp(.0,.83,w))
      const rot=hip.q.clone().multiply(Q(lower,0,s*.021))
      const pos=point.rest.clone().sub(hip.rest)
      pos.y+=(s?.026:.012)*w
      pos.z+=(s?.018:.009)*w
      set('lap'+s,pos.applyQuaternion(hip.q).add(hip.pos),rot)
   }
 }
 seat(dt,input){
   // Use staggered foot transfers during a sit or a rise. The back of the
   // thigh settles on the seat while the soles remain at the ground plane.
   const {bones,set}=this.rig,weight=this.w.sit,down=V(0,-1,0)
   const reach=(input.seatDepth??.44)-.44
   for(const f of this.feet){
     const s=f.s,t=s>0?ramp(.086,.537,weight):ramp(.287,.771,weight)
     const home=f.base.position
     const guard=V(s*.109,.083,.398+.052*s+reach*.293)
     const ankle=V(home.x,.083,home.z).lerp(guard,t)
     ankle.y+=.056*Math.sin(Math.PI*t)**2
     const hip=bones['thigh'+s].pos
     const pole=V(s*.176,.0,1).normalize()
     const knee=joint(hip,ankle,pole,.425,.432,1,null,dt,.06)
     const orient=(a,b)=>new T.Quaternion().setFromUnitVectors(down,b.clone().sub(a).normalize())
     set('thigh'+s,hip,orient(hip,knee).multiply(Q(0,.043*s,0)))
     set('knee'+s,knee,orient(knee,ankle).multiply(Q(0,.031*s,0)))
     set('foot'+s,ankle,Q(.101*Math.sin(t*Math.PI)**2,ease(f.base.yaw,.102*s,t),0))
   }
 }
}
