// The same rest map drives every body shape. Movement is in metres and seconds.
import * as T from 'three'
import {clamp,lerp,damp,smoothstep} from '@arcforge2/core'
import {joint,curves} from '@arcforge2/animation'
import {StreetLife} from './city-life.js'
import {V,Q,pm,TAU,up,forward} from './weave.js'

export const motions=Object.freeze({
 day:{cadence:1,stride:1,swing:1,lean:0,load:0},
 rush:{cadence:1.055,stride:.964,swing:1.18,lean:.045,load:.12},
 carry:{cadence:.952,stride:.986,swing:.69,lean:.007,load:1},
 stroll:{cadence:.94,stride:.964,swing:.81,lean:-.024,load:0},
 jog:{cadence:1.024,stride:1,swing:1.036,lean:.029,load:.01}
})
const ident=Q(),unit=V(1,1,1),down=V(0,-1,0)
const responseTracks=['sit','ride','wave','reach','jump','lean','phone','talk','jog']
const responseMask=new Map(responseTracks.map((name,i)=>[name,1<<i]))
const poseRotation=(q,e,x,y,z)=>q.setFromEuler(e.set(x,y,z,'YXZ'))
const ramp=(a,b,x)=>smoothstep(a,b,x)
const add=(v,base,q)=>v.clone().applyQuaternion(q).add(base)
const axis=(a,b,yaw=0)=>{
 const to=b.clone().sub(a).normalize()
 const q=Q(0,yaw)
 return new T.Quaternion().setFromUnitVectors(down,to).multiply(q)
}
export function skeletonFor(p){
 const bones={},list=[]
 function bone(k,parent,x,y,z){
  const b=new T.Bone();b.name=k;b.matrixAutoUpdate=false
  const rest=V(x,y,z),matrix=new T.Matrix4(),obj={b,rest,matrix,q:Q(),pos:V(),parent:bones[parent],i:list.length}
  if(obj.parent)obj.parent.b.add(b)
  bones[k]=obj;list.push(obj)
 }
 bone('hip',null,0,.94,0);bone('spine','hip',0,1.063,0);bone('chest','spine',0,1.21,0)
 bone('head','chest',0,1.462,0);bone('lock','head',0,1.66,-.09);bone('tail','lock',0,1.515,-.158)
 bone('jacket','spine',0,1.135,-.081);bone('bag','chest',0,1.269,-.106)
 for(const s of pm){
  bone('thigh'+s,'hip',s*p.hip,.94,0)
  bone('knee'+s,'thigh'+s,s*p.hip,.515,0)
  bone('foot'+s,'knee'+s,s*p.hip,.083,0)
  bone('upper'+s,'chest',s*p.shoulder,1.373,0)
  bone('elbow'+s,'upper'+s,s*p.shoulder,1.094,0)
  bone('hand'+s,'elbow'+s,s*p.shoulder,.836,0)
  bone('fringe'+s,'head',s*.083,1.65,.07)
  {
   bone('eye'+s,'head',s*.046,1.598,.093)
   bone('tip'+s,'fringe'+s,s*.124,1.46,.055)
   bone('strap'+s,'spine',s*.148,1.042,-.042)
   for(let j=0;j<4;j++){
    bone('kn'+s+'_'+j,'hand'+s,s*p.shoulder,.759,.029-j*.019)
    bone('ph'+s+'_'+j,'kn'+s+'_'+j,s*p.shoulder,.729,.029-j*.019)
   }
   bone('thumb'+s,'hand'+s,s*p.shoulder,.795,.033)
  }
 }
 bone('phone','chest',0,0,0);bone('cup','chest',0,0,0)
 bone('mouth','head',0,1.5167,.104)
 if(p.commuter)bone('case','hand-1',-p.shoulder+.011,.742,0)
 const skeleton=new T.Skeleton(list.map(o=>o.b),list.map(o=>new T.Matrix4().makeTranslation(-o.rest.x,-o.rest.y,-o.rest.z)))
 const set=(name,pos,q=ident,scale=unit)=>{
  const o=bones[name];o.pos.copy(pos);o.q.copy(q);o.matrix.compose(pos,q,scale)
  if(o.parent)o.b.matrix.copy(o.parent.matrix).invert().multiply(o.matrix)
  else o.b.matrix.copy(o.matrix)
  o.b.matrixWorldNeedsUpdate=true
 }
 const child=(name,q=ident,scale=unit)=>{
  const o=bones[name],h=o.parent
  const pos=add(o.rest.clone().sub(h.rest),h.pos,h.q)
  set(name,pos,h.q.clone().multiply(q),scale)
 }
 return {bones,list,skeleton,set,child}
}
function soleHeight(rot){
 // Local contact profile: heel, ball and rounded toe.
 const c=Math.cos(rot),s=Math.sin(rot)
 return Math.max(.060*c+.192*s,.082*c+.117*s,.083*c-.055*s,.067*c-.095*s)
}
// Footfall tables only describe the time in flight. During stance the pad is a
// stationary point, taken backwards through the actor's measured displacement.
// Columns: transfer, stride fraction, extra sole clearance, ankle pitch (rad).
const rollStep=curves([
 [0,0,0,.32],[.085,-.039,.008,.445],[.19,.004,.031,.49],[.32,.125,.061,.36],
 [.48,.399,.068,.219],[.64,.73,.057,.074],[.77,.941,.035,-.078],
 [.91,1.038,.011,-.168],[1,1,0,-.131]
])
const runStep=curves([
 [0,0,0,.635],[.084,-.118,.066,.84],[.2,-.167,.188,1.021],[.327,-.102,.237,1.07],
 [.46,.159,.23,.91],[.586,.462,.193,.69],[.722,.825,.139,.39],
 [.824,1.066,.083,.139],[.926,1.104,.026,-.011],[1,1,0,-.048]
])
const speedStep=curves([
 [0,0,0,.78],[.085,-.129,.082,.948],[.19,-.16,.23,1.19],[.32,-.065,.364,1.22],
 [.472,.181,.377,1.061],[.61,.551,.297,.80],[.731,.899,.196,.43],
 [.842,1.116,.109,.21],[.927,1.147,.041,.093],[1,1,0,.017]
])
const skateStep=curves([
 [0,0,0,.067],[.083,-.041,.022,.11],[.31,.106,.079,.161],[.53,.55,.11,.122],[.8,.975,.047,.051],
 [.92,1.034,.011,.003],[1,1,0,-.019]
])
function rollOffset(k){
 const pivot=k<0?-.064:.157
 return .082*Math.sin(k)+pivot*(1-Math.cos(k))
}
class Foot{
 constructor(s,p){
  this.s=s;this.p=p;this.ankle=V(s*(p.hip+.014),.083,s*.028)
  this.floor=V(this.ankle.x,0,this.ankle.z);this.sole=Q()
  this.pin=null;this.last=0;this.release=V();this.pitch=0;this.yaw=0;this.lift=0
 }
 step(ctx,dt){
  const {s,p}=this,{gait,dir,speed,run,sprint,amount,contact,cycle,yawDelta}=ctx
  const ph=(gait+(s<0?.5:0))%1
  // The provisional stride is exactly the rest marker at zero velocity
  // and zero motion weight. Preserve the yaw damper and phase even here.
  if(ctx.rig?.retarget&&amount===0&&speed===0&&!this.settling&&this.pitch===0&&this.lift===0&&
     this.floor.x===s*(p.hip+.015)&&this.floor.z===s*.029&&ctx.lateral===0){
     this.last=ph;this.contact=ph<=contact
     this.swing=this.contact?0:(ph-contact)/(1-contact)
     this.pin=null;this.release.setScalar(0)
     this.yaw=lerp(this.yaw,s*.103,damp(32,dt))
     poseRotation(this.sole,ctx.work.e,0,this.yaw,0)
     this.ankle.set(this.floor.x,.083,this.floor.z)
     return
  }
  const lean=clamp(ctx.lateral,0,1),reverse=clamp(-dir.z,0,1)
  const across=Math.max(lean,reverse*.81),stepLength=Math.min(.809,speed*cycle*contact)
  const lead=lerp(.484,.372,run)
  const small=clamp(Math.max(amount,speed*.87),0,1)
  const width=lerp(p.hip+.019,lerp(.068,.022,lean),small)
  const sideFlow=ctx.signedLateral
  const angle=Math.atan2(dir.x,Math.max(.01,Math.abs(dir.z)))
  const heading=s*(.103-.047*amount)+clamp(angle,-.167,.167)*small
  const offset=V(s*width,0,s*(.032*(1-amount)-.138*sideFlow*amount))
  const along=(x)=>offset.clone().addScaledVector(dir,x*stepLength)
  const previous=ctx.delta
  const unmove=x=>x.applyAxisAngle(up,-yawDelta).sub(previous)
  let tilt=0,h=0,goal,headingGoal
  if(ph<=contact){
    const ratio=ph/contact
    tilt=lerp(lerp(-.13,-.049,run)+.064*sprint,-.018,across)*(1-ramp(0,.318,ratio))+
      lerp(lerp(.32,.635,run)+.145*sprint,.067,across)*ramp(.54,1,ratio)
    if(!this.pin||this.last>ph){
     this.pin=along(lead-ratio)
     this.pinYaw=heading
    }else{
     unmove(this.pin);this.pinYaw=clamp(this.pinYaw-yawDelta,-.54,.54)
    }
    goal=this.pin.clone()
    this.contact=true;this.swing=0;headingGoal=this.pinYaw
  }else{
    const u=(ph-contact)/(1-contact)
    const q=rollStep(u),r=runStep(u),fast=speedStep(u),sk=skateStep(u)
    const sample=j=>lerp(lerp(q[j],lerp(r[j],fast[j],sprint),run),sk[j],across)
    const distance=sample(0)
    goal=along(lead-1+distance)
    if(this.pin){
      this.release.copy(unmove(this.pin)).sub(goal)
      this.pin=null
    }
    goal.addScaledVector(this.release,1-ramp(.028,.41,u))
    goal.x+=s*.018*Math.sin(Math.PI*u)*(1-lean)
    h=sample(1)
    tilt=sample(2)
    this.contact=false;this.swing=u
    headingGoal=heading
  }
  if(amount<.005){
    this.pin=null;this.release.setScalar(0)
  }
  const rest=V(s*(p.hip+.015),0,s*.029)
  if(!this.settling&&ctx.braking&&amount>.24&&ctx.active>.98){
    this.settling={start:this.floor.clone(),yaw:this.yaw,tilt:this.pitch,h:this.lift,
     delay:this.contact?.094:0,age:0,step:this.floor.distanceTo(rest)>.086}
  }
  if(!ctx.braking||ctx.active<.98)this.settling=null
  const stop=this.settling
  h*=amount;tilt*=amount
  if(stop){
    stop.age+=dt
    const p=clamp((stop.age-stop.delay)/.216,0,1),v=p*p*(3-2*p)
    unmove(stop.start)
    goal=stop.start.clone().lerp(rest,v)
    h=stop.h*(1-v)+(stop.step?.055:0)*Math.sin(p*Math.PI)**2
    headingGoal=lerp(stop.yaw,s*.08,v);tilt=lerp(stop.tilt,0,v)
    this.contact=h<.001
  }else if(amount<.98)goal.lerp(rest,(1-amount)**2)
  this.yaw=lerp(this.yaw,headingGoal,damp(32,dt))
  this.pitch=lerp(this.pitch,tilt,damp(47,dt))
  const delta=goal.clone().sub(this.floor);delta.y=0
  const cap=dt*(2.04+Math.min(6.8,speed)*1.84)
  if(delta.length()>cap)delta.setLength(cap)
  this.floor.add(delta)
  this.floor.x=clamp(this.floor.x,-.451,.451)
  this.floor.z=clamp(this.floor.z,-.65,.48)
  if(lean<.2)this.floor.x=s*Math.max(.038,s*this.floor.x)
  const dx=rollOffset(this.pitch)
  this.sole.setFromEuler(new T.Euler(this.pitch,this.yaw,0,'YXZ'))
  this.ankle.copy(this.floor)
  this.ankle.x+=Math.sin(this.yaw)*dx;this.ankle.z+=Math.cos(this.yaw)*dx
  this.lift+=clamp(h-this.lift,-dt*4.3,dt*4.3)
  this.ankle.y=soleHeight(this.pitch)+this.lift
  this.last=ph
 }
}
const addLocal=(parent,offset)=>add(offset,parent.pos,parent.q)
const sample=(p,side)=>p?.[side>0?'left':'right']
export class ActorDriver{
 constructor(p,rig){
  this.p=p;this.rig=rig;this.elapsed=p.seed*.273;this.feet=pm.map(s=>new Foot(s,p));this.gait=(p.seed*.61803399)%1;this.speed=0
  this.delta=V();this.lateral=0;this.signedLateral=0;this.amount=0;this.side=0;this.along=0;this.dir=forward.clone();this.turn=0
  this.hipsY=.931;this.soft=0;this.softV=0;this.tail=0;this.tailV=0
  this.life=new StreetLife(p);this.w={idle:1};this.vw={};this.phase=0;this.mode='idle';this.curl=0
  this.intent=0;this.changing=0
  // Joint setters copy their arguments. Keep transient source rays private
  // to this driver so a busy pavement does not allocate per limb per step.
  this.work={e:new T.Euler(),hip:Q(),chest:Q(),spine:Q(),head:Q(),p:V(),k:V(),
    wrist:V(),pole:V(),ray:V(),a:Q(),b:Q(),hand:Q(),delta:Q(),
    axes:pm.map(s=>({upper:Q(0,s*.016),fore:Q(0,s*.081)}))}
 }
 update(dt,state={}){
  dt=clamp(Number.isFinite(dt)?dt:1/60,.00001,.12)
  const p=this.p,mode=state.mode||'idle',style=motions[state.style]||p.style
  this.phase=mode===this.mode?this.phase+dt:0;this.mode=mode
  const t=this.elapsed+=dt
  const first=this.start!==true;this.start=true
  // A critically damped response with zero residual and velocity is an
  // exact fixed point. Only changed targets and unfinished tails advance.
  const intent=responseMask.get(mode)??0
  let workMask=first||!this.rig.retarget?(1<<responseTracks.length)-1:this.changing|(intent^this.intent)
  this.intent=intent;this.changing=0
  while(workMask){
   const bit=workMask&-workMask,k=responseTracks[31-Math.clz32(bit)]
   workMask^=bit
   const target=mode===k?1:0,old=this.w[k]||0
   if(!first&&this.w[k]===target&&this.vw[k]===0)continue
   // Critically damped tracks keep the velocity of an interrupted reach.
   // In particular, greeting someone while a cup is moving cannot reset
   // the forearm to the first keyed pose in a single update.
   const freq=k==='lean'?10.5:k==='wave'?12.4:k==='phone'||k==='talk'?11.8:k==='jog'?11:18.5
   const omega=this.vw[k]??0,decay=Math.exp(-freq*dt)
   const x=old-target,slope=omega+freq*x
   this.w[k]=first?target:clamp(target+(x+slope*dt)*decay,0,1)
   this.vw[k]=first?0:(omega-freq*slope*dt)*decay
   if(this.w[k]!==target||this.vw[k]!==0)this.changing|=bit
  }
  const seated=this.w.sit,riding=this.w.ride,flying=this.w.jump
  const active=Math.max(0,1-seated-riding-flying)
  const speed=Math.max(0,(state.speed??Math.hypot(state.side||0,state.forward||0))/p.scale)*active
  const sx=(state.side||0)/p.scale*active,sz=(state.forward??speed*p.scale)/p.scale*active
  const length=this.commandSpeed=sx===0?Math.abs(sz):Math.hypot(sx,sz)
  if(length>.035)this.dir.set(sx/length,0,sz/length)
  this.speed=lerp(this.speed,speed,damp(21,dt));this.amount=lerp(this.amount,ramp(.025,.775,speed),damp(speed>.1?17:13,dt))
  this.side=sx;this.along=sz;this.scale=p.scale
  const life=this.life
  life.sample(this,state,t,dt,first)
  const jogging=this.w.jog*ramp(1.049,2.411,this.speed)
  this.run=lerp(ramp(1.95,3.44,this.speed),.748+.129*ramp(2.38,3.45,this.speed),jogging)
  this.sprint=ramp(4.36,6.08,this.speed)
  this.lateral=lerp(this.lateral,ramp(.49,.932,Math.abs(this.dir.x)),damp(18,dt))
  this.signedLateral=lerp(this.signedLateral,this.lateral*Math.sign(this.dir.x),damp(22,dt))
  this.active=active
  this.braking=speed<.027
  this.delta.set(sx*dt,0,sz*dt)
  const pace=lerp(1.042-.201*ramp(.53,1.934,this.speed),.628-.132*this.sprint,this.run)
  this.cycle=lerp(lerp(pace,.749-.065*ramp(2.32,3.24,this.speed),jogging),lerp(.842,.547,ramp(.53,2.03,this.speed)),this.lateral)/style.cadence
  const hold=lerp(lerp(.564,.273-.048*this.sprint,this.run),.317+.019*(p.seed%2),jogging)
  this.contact=lerp(hold,.495,this.lateral)
  if(this.amount>.03)this.gait=(this.gait+dt/this.cycle*lerp(.67,1,ramp(.15,1.18,speed)))%1
  this.turn=lerp(this.turn,clamp(state.turn||0,-6,6),damp(8,dt))
  this.yawDelta=clamp((state.turn||0)*dt,-.46,.46)
  for(const foot of this.feet)foot.step(this,dt)
  const {bones,set,child}=this.rig
  const phase=this.gait*TAU,sw=Math.sin(phase),co=Math.cos(phase)
  const run=this.run,sprint=this.sprint,a=this.amount
  const breathe=Math.sin(t*2.39+p.seed*.73)
  const turn=this.turn*active
  const side=Math.abs(this.dir.x),chestTwist=a*(.082+.09*run)*Math.cos(phase-.14)*style.swing
  const lean=life.lean+this.w.phone*.041+(.022+breathe*.009+a*(.055+.096*run+.165*sprint+style.lean))*active
  const bank=clamp(-turn*.052,-.17,.17)*a+life.bank
  const steer=state.steer||0
  const work=this.work
  const hQ=poseRotation(work.hip,work.e,.018+a*.054-.065*seated+life.lean*.549,-.142*co*a*(1-side)+life.twist*.281,.025*sw*a+bank*.51)
  const lowY=.934+.0025*breathe-a*(.021+.041*run)+lerp(-.022*Math.cos(2*phase-.225),-.023*Math.sin(2*phase-.022),run)*a
  const base=work.p.set(a*.021*sw*(1-run*.78)+Math.sin(.91*t)*.005*active,lowY-this.w.lean*.033,-.035*this.w.lean)
  for(const foot of this.feet){
   const k=work.k.set(foot.s*p.hip,0,0).applyQuaternion(hQ)
   const dx=foot.ankle.x-k.x-base.x,dz=foot.ankle.z-k.z
   base.y=Math.min(base.y,foot.ankle.y+Math.sqrt(Math.max(.446,.854**2-dx*dx-dz*dz))-k.y)
  }
  base.y=Math.max(.754,base.y)
  this.hipsY=lerp(this.hipsY,base.y,damp(36,dt))
  base.y=Math.min(base.y,this.hipsY+.006)
  const anchors=state.anchors
  // Do not build an inactive target. Test exact zero only: interruption
  // velocities can keep a small but real blend alive for many frames.
  if(flying)base.lerp(V(0,.863,0),flying)
  if(seated)base.lerp(V(0,(state.seatHeight??.46)/p.scale+.098,-.027),seated)
  if(riding)base.lerp(V(...(anchors?.pelvis??[0,.857,-.135])).multiplyScalar(1/p.scale),riding)
  set('hip',base,hQ)
  const rigid=this.rig.retarget&&this.rig.writeRigid
  const chestQ=poseRotation(work.chest,work.e,lean+seated*.076+riding*.365,chestTwist+turn*.024+riding*steer*.29+life.twist,bank+.016*breathe)
  const spineQ=work.spine.copy(hQ).slerp(chestQ,.48)
  work.k.set(0,.123,0).applyQuaternion(bones.hip.q).add(bones.hip.pos)
  if(rigid)rigid(bones.spine,work.k,spineQ);else set('spine',work.k,spineQ)
  work.k.set(0,.147,0).applyQuaternion(bones.spine.q).add(bones.spine.pos)
  if(rigid)rigid(bones.chest,work.k,chestQ);else set('chest',work.k,chestQ)
  const h=bones.chest
  const headQ=poseRotation(work.head,work.e,life.chin+lean*.18+Math.sin(t*1.7)*.019+riding*.056,life.look+turn*.051+Math.sin(t*1.045+p.seed)*.079*active+riding*steer*.55,bank*.41)
  work.k.set(0,.252,0).applyQuaternion(h.q).add(h.pos)
  if(rigid)rigid(bones.head,work.k,headQ);else set('head',work.k,headQ)
  const moveSpeed=state.speed??0
  // The retargeter solves both legs again using the fitted limb lengths.
  // Grounded feet still supply the ankle and sole on every sample. Keep the
  // source IK throughout seat, ride and jump blends, including their tails.
  // Editors may retain references to the source joint matrices.
  const feetOnly=this.rig.retarget&&!seated&&!riding&&!flying&&!p.clerk&&!p.courier&&
    !bones.thigh1.observed&&!bones['thigh-1'].observed&&!bones.knee1.observed&&!bones['knee-1'].observed
  for(const foot of this.feet){
    const s=foot.s
    if(feetOnly){
      if(rigid)rigid(this.digitChains[s>0?1:0].foot,foot.ankle,foot.sole)
      else set('foot'+s,foot.ankle,foot.sole)
      this.arm(s,h,style,state,phase,breathe,dt)
      continue
    }
    const hip=addLocal(bones.hip,V(s*p.hip,0,0))
    let ankle=foot.ankle.clone(),rot=foot.sole.clone()
    if(flying){
      ankle.lerp(V(s*.091,s>0?.382:.252,s>0?-.285:.114),flying)
      rot.slerp(Q(.61,s*.08),flying)
    }
    if(seated){
      ankle.lerp(V(s*.107,.083,.392+(.047*s)),seated)
      rot.slerp(Q(0,s*.13),seated)
    }
    if(riding){
      const point=sample(anchors?.feet,s)||[s*.164,.224,.111]
      const rideFoot=V(point[0],point[1]+.084,point[2]-.033).multiplyScalar(1/p.scale)
      if(s>0)rideFoot.lerp(V(.228,.093,-.095),1-ramp(.2,1.65,moveSpeed))
      ankle.lerp(rideFoot,riding)
      rot.slerp(Q(.025,s*.066),riding)
    }
    const pole=V(s*(.115+.052*a+.241*riding+.61*this.lateral),.01,1).normalize()
    const knee=joint(hip,ankle,pole,.425,.432,1,null,dt,.06)
    const thighQ=axis(hip,knee,s*.048),calfQ=axis(knee,ankle,s*.041)
    set('thigh'+s,hip,thighQ);set('knee'+s,knee,calfQ);set('foot'+s,ankle,rot)
    this.arm(s,h,style,state,phase,breathe,dt)
  }
  this.secondary(dt,t,breathe,turn)
  if(!this.sampleLater)life.mount(this,t)
 }


 arm(s,h,style,state,phase,breathe,dt,direct=false){
  const {bones,set,child}=this.rig,p=this.p,t=this.elapsed,a=this.amount
  const {ride,sit,jump}=this.w,wave=s===1?this.w.wave:0,reach=s===1?this.w.reach:0
  const shoulder=this.rig.retarget&&this.armAnchor?this.armAnchor:addLocal(h,V(s*p.shoulder,.163,0))
  const occupied=p.commuter&&s<0
  const load=occupied?1:style.load*(s<0?.58:.22)
  const swing=s*Math.cos(phase+.32)*a*style.swing*(1-.59*this.lateral),run=this.run
  const roll=s*(.107+.034*a+.017*breathe+.084*load)
  const jog=occupied?0:this.w.jog*ramp(.973,2.245,this.speed)
  // A fully weighted travel target replaces these provisional rays before
  // IK. The live wrist, elbow, angular limits and grips still run below.
  const work=this.work,wrist=work.wrist
  if(direct)wrist.setScalar(0)
  else{
    const jogSwing=s*Math.cos(phase+.27)*(.89+.029*(p.seed%6))
    const drive=.117+swing*(.369+.293*run)*(1-load*.79)+(.076*a+.347*run)*(1-load*.57)+.024*breathe
    const upperAngle=lerp(drive,.246+jogSwing*.498,jog)
    const foreAngle=upperAngle-lerp(.238+(.197*a+.827*run+Math.max(0,-swing)*.114)*(1-load*.78),1.394-.129*jogSwing,jog)
    const nod=poseRotation(work.a,work.e,upperAngle,.03*s,roll),fore=poseRotation(work.b,work.e,foreAngle,-s*.124,roll*.47)
    wrist.set(0,-.279,0).applyQuaternion(nod).add(shoulder).add(work.ray.set(0,-.258,0).applyQuaternion(fore))
  }
  if(jump)wrist.lerp(addLocal(h,V(s*.346,-.172,s>0?.188:-.233)),jump)
  if(sit)wrist.lerp(V(s*.139,.061,.302).add(bones.hip.pos),sit)
  if(wave)wrist.lerp(addLocal(h,V(s*.326,.34+Math.sin(t*6)*.012,.111)),wave)
  if(reach)wrist.lerp(state.reachTarget?V(...state.reachTarget).multiplyScalar(1/p.scale):addLocal(h,V(s*.157,-.031,.463)),reach)
  let handQ
  if(ride){
    const grip=V(...(sample(state.anchors?.grips,s)||[s*.329,1.047,.421])).multiplyScalar(1/p.scale)
    if(state.steer&&!state.anchors?.steered){
       const center=V(0,.838,.461).multiplyScalar(1/p.scale)
       grip.sub(center).applyAxisAngle(up,state.steer).add(center)
    }
    handQ=Q(-1.341,(state.steer||0)+s*.145,0)
    wrist.lerp(grip.sub(V(s*-.006,-.065,.006).applyQuaternion(handQ)),ride)
  }
  const pole=work.pole.set(s*.463,-.414,-1)
  if(wave)pole.lerp(work.ray.set(s*.62,-1,.41),wave)
  const goals=this.life.handGoal(this,s,wrist,pole,occupied,t)
  const limb=s>0?1:0,aq=work.a,bq=work.b
  const rigid=this.rig.retarget&&this.rig.writeRigid,targets=rigid&&this.digitChains[limb]
  const priorHand=targets?targets.hand:bones['hand'+s],last=priorHand.pos,live=last.y>.127
  let elbow
  if(this.compiledReach&&this.lod<2){
     elbow=this.compiledReach[limb].solve(dt,3.057+.948*run)
  }else{
     if(live){
       const delta=work.ray.copy(wrist).sub(last)
       wrist.copy(last).add(delta.clampLength(0,dt*(3.057+.948*run)))
     }
     const priorElbow=live?bones['elbow'+s].pos:null
     elbow=joint(shoulder,wrist,pole,.279,.258,0,priorElbow,dt)
     const axes=work.axes[limb]
     aq.setFromUnitVectors(down,work.ray.subVectors(elbow,shoulder).normalize()).multiply(axes.upper)
     bq.setFromUnitVectors(down,work.ray.subVectors(wrist,elbow).normalize()).multiply(axes.fore)
  }
  if(rigid){rigid(targets.upper,shoulder,aq);rigid(targets.elbow,elbow,bq)}
  else{set('upper'+s,shoulder,aq);set('elbow'+s,elbow,bq)}
  const hand=direct?work.hand.identity():work.hand.copy(bq).multiply(poseRotation(work.delta,work.e,.024*run,-s*.044*run,-s*lerp(.417,.176,jog)*run))
  if(sit)hand.slerp(Q(-1.4,s*-.25,-1.25*s),sit)
  if(wave)hand.slerp(Q(-3.04,s*1.44,Math.sin(t*10)*.263,'ZXY'),wave)
  if(reach)hand.slerp(Q(-1.27,-.12,-.21),reach)
  if(ride)hand.slerp(handQ,ride)
  this.life.applyHand(this,goals,hand)
  if(live)hand.copy(work.delta.copy(priorHand.q).rotateTowards(hand,dt*10.3))
  if(rigid)rigid(priorHand,wrist,hand)
  else set('hand'+s,wrist,hand)
  if(occupied){
    const hold=V(.011,-.094,0).applyQuaternion(hand).add(wrist)
    // A carried object hangs from the closed palm under gravity. Let it
    // follow a small part of the wrist rotation, never the whole forearm.
    set('case',hold,Q(swing*.074+.023,-.02,.023))
  }
  if(this.detail){
    const activeHand=this.life.sign===s
    const phone=activeHand?this.w.phone:0,cup=activeHand?this.life.cup:0
    const curl=occupied?1.31:.738*phone+.992*cup+(.222+.167*a+.18*run+.262*jog)*(1-wave)*(1-sit)+.85*ride+.256*reach
    if(this.restSampler&&curl===.222&&!ride&&!wave&&!this.w.phone&&!cup&&!run&&
       this.restSampler(s>0?1:0))return
    const chain=this.digitChains?.[s>0?1:0]
    for(let j=0;j<4;j++){
      const bend=(1+j*.086)*curl,grip=ride*.86
      const kn=poseRotation(work.a,work.e,grip*(.74+.07*j),.03,s*(-bend*.55+(j-1.5)*.027))
      const ph=poseRotation(work.b,work.e,grip*.94,0,-s*bend*.89)
      if(chain){
        this.rig.childJoint(chain.fingers[j].kn,kn)
        this.rig.childJoint(chain.fingers[j].ph,ph)
      }else{
        child('kn'+s+'_'+j,kn)
        child('ph'+s+'_'+j,ph)
      }
    }
    const thumb=poseRotation(work.a,work.e,.36-.72*wave+phone*(.13*Math.sin(t*7.1)-.344),-s*(.1+.441*phone+.383*cup),-s*(.23+curl*.28+.219*phone))
    if(chain)this.rig.childJoint(chain.thumb,thumb)
    else child('thumb'+s,thumb)
  }
 }
 secondary(dt,t,b,turn){
  const {child,bones}=this.rig,r=this.run,a=this.amount
  const goal=-turn*.103+(Math.sin(t*2.42)*.035+Math.sin(this.gait*TAU)*a*.075)
  const n=Math.max(1,Math.ceil(dt/.016))
  for(let i=0;i<n;i++){
    const k=dt/n
    this.softV+=((goal-this.soft)*108-this.softV*13)*k;this.soft+=this.softV*k
    this.tailV+=((this.soft*.8-this.tail)*90-this.tailV*10)*k;this.tail+=this.tailV*k
  }
  // Retargeted hair uses the integrated motion above. The resident driver
  // writes its own blink. Retain guide transforms for attachments and any
  // source matrices previously requested by an external reader.
  if(this.rig.retarget&&!bones.carrier&&!this.p.tied&&
     !bones.lock.observed&&!bones.tail.observed&&!bones.jacket.observed&&!bones.bag.observed&&
     !bones.fringe1.observed&&!bones['fringe-1'].observed&&!bones.tip1.observed&&!bones['tip-1'].observed&&
     !bones.eye1.observed&&!bones['eye-1'].observed&&!bones.strap1.observed&&!bones['strap-1'].observed)return
  const flutter=Math.sin(t*2.48)*.036+Math.sin(2*this.gait*TAU)*.062*a
  child('lock',Q(.048+.26*a+.34*r+flutter,-this.soft*.26,this.soft))
  child('tail',Q(-.018+.15*r+flutter*1.1,-this.tail*.19,this.tail))
  child('jacket',Q(-.048*r,0,-this.soft*.18))
  child('bag',Q(.022*b+.06*flutter,-this.soft*.12,.031*b+.04*a*Math.sin(this.gait*TAU)))
  const d=(t+this.p.seed*.47)%3.93
  const open=1-.963*Math.exp(-((d-.148)**2)/.0026)
  for(const s of pm){
    child('fringe'+s,Q(.025+.29*r+flutter,.034*s,this.soft*.47+.027*s))
    if(this.detail){
      child('tip'+s,Q(.128*r+.48*flutter,.012*s,this.tail*.37))
      child('eye'+s,ident,V(1,open,1))
      child('strap'+s,Q(.132*a+flutter,.04*s,this.soft*.38))
    }
  }
 }
}

