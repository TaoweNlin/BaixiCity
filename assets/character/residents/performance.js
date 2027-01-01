import * as T from 'three'
import {StreetLife} from '../city-life.js'
import {V,Q,pm,TAU,up,ramp,saturate,ease,gauss} from './tailor.js'
import {choreography,hasAction,palm,targetOf} from './choreography.js'
const blendRate=(dt,k)=>1.-Math.exp(-dt*k)
const hide=V(.0001,.0001,.0001),I=Q(),atCase=V()
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const pulse=(t,a,b,c,d)=>ramp(a,b,t)*ramp(d,c,t)
const propNodes=['ticket','mug','rag']
// A standby gesture is local to the moving chest. The solver later
// blends the desired palm station, not upper-arm Euler angles.
function stationary(actor,s,clock,pose){
 const p=actor.p,t=clock,body=actor.rig.bones.chest
 const cadence=.5+.5*Math.sin(1.648*t+p.seed*.294)
 const lift=.0097*cadence
 const anchored=(x,y,z,rot,w,curl,more)=>{
   const centre=V(x,y-1.21,z).applyQuaternion(body.q).add(body.pos)
   const q=body.q.clone().multiply(rot)
   return palm(s,centre,q,w,curl,more)
 }
 const use=(p.seed%11)*.307
 const time=(t+use)%8.743
 if(p.runner)return null
 if(p.clerk){
    const rest=.041*pose.shift
    const outward=p.feminine?s>0:s<0
    const centre=outward?.033*s:.046*s
    const height=(outward?1.052:1.064)+(p.feminine?-.023:0)
    const rot=Q(outward?-1.194:-1.299,-s*(outward?1.627:1.468),-s*.046)
    const extend=.0054*Math.sin(t*2.37+p.seed)
    return anchored(centre+rest,height+.011*cadence,(outward?.214:.169)+extend,rot,1,.208,
     {pole:V(.628*s,-.968,-.393),fingers:[.118,.189,.226,.261],spread:.029,thumb:-.039})
 }
 if(p.commuter){
   if(s<0)return null
   // A hand checks the pocket or straightens the tie at intervals.
   const tidy=pulse(time,2.834,3.592,4.07,4.799)
   const check=pulse(time,5.55,6.073,6.776,7.52)
   const full=p.key%4===3?.73:.342
   const amount=(1.-Math.max(tidy,check))*full+Math.max(tidy,check)
   const x=ease(.164,.045,tidy)
   return anchored(x,ease(.941+lift,1.293,tidy)+.198*check,
    .109+.086*tidy+.167*check,Q(-.23-1.917*tidy-1.188*check,-s*(.449+.674*tidy),s*.245),
    amount,.298+.226*tidy,{pole:V(.699,-.871,-.512)})
 }
 if(p.courier){
   const main=p.feminine?1:-1
   if(s!==main)return null
   const test=pulse(time,4.277,4.985,5.61,6.341)
   return anchored(s*(.116+.049*test),1.275+lift+.312*test,.169-.114*test,
     Q(-2.467-.394*test,-s*.598,.114*s),.986,.718-.418*test,
     {pole:V(.66*s,-.892,-.29),fingers:[.557,.714,.771,.708]})
 }
 if(p.sailor){
    if(s>0){
       const shift=.018*Math.sin(1.038*t)
       return anchored(.061+shift,1.074+lift,.218,Q(-1.297,-1.237,.216),.981,.368,{
          pole:V(.609,-.963,-.476),fingers:[.329,.418,.467,.461],thumb:.102})
    }
    const shade=pulse(time,3.326,4.027,5.035,5.872)
    if(shade<.0001)return null
    const arch=Math.sin(Math.PI*shade)
    return anchored(-.225+.073*shade-.091*arch,.803+.841*shade,
      .083+.051*shade+.251*arch,Q(-.177-2.364*shade,.321+.53*shade,-.109+.172*shade),
      ramp(0,.164,shade),.257,{pole:V(-.509-.341*shade,-.911,-.391+.603*shade),
        thumb:-.134,fingers:[.093,.128,.217,.313]})
 }
 if(p.field){
    if(s>0)return null
    const rhythm=pulse(time,2.138,2.744,3.818,4.433)
    return anchored(-.168+.051*rhythm,1.018+.307*rhythm,.121+.047*rhythm,
       Q(-1.078-1.321*rhythm,.913,-.154),.573+.427*rhythm,.41,
       {pole:V(-.657,-.649,-.431)})
 }
 if(p.passenger){
    if(s<0)return null
    const pulse1=pulse(time,3.772,4.464,5.467,6.225)
    const audio=p.feminine?0:pulse1
    return anchored(s*(.117+.054*audio),1.184+lift+.406*audio,.214-.182*audio,
      Q(-1.697-1.247*audio,-s*1.186+.674*audio,.166*s),
      .959,.338+.115*cadence,{pole:V(.637*s,-1.167,-.229)})
 }
 return null
}
// A removable food box sits beside its owner. The carrier harness and belt
// stay on the chest. Only the rigid case follows the hand over the seat.
function packStation(actor,input){
 const {bones}=actor.rig,p=actor.p,w=actor.w.sit
 const box=bones.bag,spine=bones.chest
 const turn=ramp(.218,.641,w)
 const side=ramp(.0,.393,w),push=ramp(.272,.681,w),down=ramp(.491,.931,w)
 const seat=(input.seatHeight??.46)/p.scale
 const yaw=Q(0,Math.PI*.5,0),q=spine.q.clone().slerp(yaw,turn)
 const pos=V(0,.011,-.264).applyQuaternion(spine.q).add(spine.pos)
 pos.x=ease(pos.x,-.357/p.scale,side)
 pos.z=ease(pos.z,-.008,push)
 pos.y=ease(pos.y+.08*Math.sin(w*Math.PI),seat+.193,down)
 const origin=box.rest.clone().sub(V(0,1.221,-.264)).applyQuaternion(q).add(pos)
 const handle=V(0,.238,.004).applyQuaternion(q).add(pos)
 return {origin,q,handle}
}
function moveGrip(g,x,y,z){
 const offset=V(x,y,z)
 g.point.add(offset);g.wrist.add(offset)
}
function mixHand(a,b,t){
 if(!a&&!b)return null
 if(!a)return {...b,weight:b.weight*t}
 if(!b)return {...a,weight:a.weight*(1-t)}
 const out=t>.5?{...b}:{...a}
 const w=ease(a.weight,b.weight,t)
 const mix=w>.0001?b.weight*t/w:t
 out.point=a.point.clone().lerp(b.point,mix)
 out.wrist=a.wrist.clone().lerp(b.wrist,mix)
 out.q=a.q.clone().slerp(b.q,mix)
 out.pole=a.pole.clone().lerp(b.pole,mix)
 out.weight=w;out.close=ease(a.close,b.close,mix)
 out.spread=ease(a.spread,b.spread,mix)
 if(a.prop&&a.prop===b.prop){
    out.propQ=a.propQ.clone().slerp(b.propQ,mix)
    out.show=ease(a.show,b.show,mix)
 }else if(a.prop!==b.prop){
    out.show*=mix<.5?ramp(.49,.159,mix):ramp(.51,.84,mix)
 }
 return out
}
// Short reaches near the clavicle and changes in the elbow pole are best
// interpolated on the arm's feasible cone. Interpolating two wrist points
// in a straight line can cross the shoulder and flip a folded arm.
const reachStart=V(),reachEnd=V(),armArc=V(),desiredPole=V(),normalAxis=V()
const turnArm=Q(),arcLimiter=Q()
function steerArm(actor,s,wrist,pole){
 const shoulder=actor.armAnchor,bones=actor.rig.bones
 const last=bones['hand'+s].pos,origin=bones['upper'+s].pos
 if(!shoulder||!origin||last.y<.103||origin.y<.1)return
 const dt=actor.stepDuration
 const from=reachStart.subVectors(last,origin),goal=reachEnd.subVectors(wrist,shoulder)
 const prev=from.length(),r=goal.length()
 if(prev<.001||r<.001)return
 from.multiplyScalar(1/prev);goal.multiplyScalar(1/r)
 const angular=from.angleTo(goal)
 const toward=turnArm.setFromUnitVectors(from,goal)
 if(angular>dt*7.713)goal.copy(from).applyQuaternion(arcLimiter.identity().slerp(toward,dt*7.713/angular))
 const a=.279,b=.258
 const inclination=d=>Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1))
 const old=inclination(clamp(prev,.164,.5368))
 const angle=clamp(inclination(clamp(r,.164,.5368)),old-5.864*dt,old+5.864*dt)
 const reach=a*Math.cos(angle)+Math.sqrt(Math.max(.00001,b*b-(a*Math.sin(angle))**2))
 wrist.copy(shoulder).addScaledVector(goal,reach)
 const arc=armArc.subVectors(bones['elbow'+s].pos,origin)
 arc.applyQuaternion(toward.setFromUnitVectors(from,goal))
 arc.addScaledVector(goal,-arc.dot(goal))
 if(arc.lengthSq()<.00001)return
 const desired=desiredPole.copy(pole).addScaledVector(goal,-pole.dot(goal))
 if(desired.lengthSq()<.00001)return
 const roll=Math.atan2(normalAxis.crossVectors(arc,desired).dot(goal),arc.dot(desired))
 const cap=8.846*dt
 pole.copy(arc).applyAxisAngle(goal,clamp(roll,-cap,cap)).normalize()
}
// Counter-rotation of the shoulders is already in the chest pose.
// Author the swing as two pendulums with separate lags. Project that
// solution into the same wrist/pole pair that carries props and gestures.
// This keeps the elbow plane continuous as a moving hand takes a cup.
const elbowRay=V(),wristRay=V(),aim=V(),plane=V(),rot=Q(),euler=new T.Euler()
function travelArm(actor,s,wrist,pole,loaded,grip){
 const {w,p}=actor
 const mask=1.-Math.max(w.sit,w.jump,w.ride,w.lean,w.talk,w.phone,s>0?w.reach:0,s>0?w.wave:0)
 const move=actor.amount
 const weight=mask*(loaded?1.:move)
 grip.weight=weight
 if(weight<.0001)return
 const phase=actor.gait*TAU+.037*(p.key%3-1)+.861*actor.run
 const rays=actor.life
 if(rays.phaseAt!==phase){
    rays.phaseAt=phase;rays.phaseCos=Math.cos(phase+.051);rays.phaseSin=Math.sin(phase)
 }
 const co=s*rays.phaseCos,sw=s*rays.phaseSin
 const run=actor.run
 const swing=(co-.045*sw)*(.955+.018*(p.key%5))*(1.-.604*actor.lateral)
 const drive=.092+.249*p.style.swing*swing+.013*sw
 const sweep=loaded?.053+move*(.081*swing-.013*sw):ease(drive,.233+.539*swing,ramp(.057,.813,run))
 const lag=loaded?.126+.022*sw*move:ease(.325-.104*co+.043*sw,1.421-.079*co+.055*sw,ramp(.057,.813,run))
 const fulcrum=loaded?.184:.133+.017*co+.043*run+.021*(p.arm-1.)
 const q=rot.setFromEuler(euler.set(sweep,.031*s,s*fulcrum,'YXZ'))
 elbowRay.set(0,-.279,0).applyQuaternion(q)
 const lean=sweep-lag
 const radius=loaded?.058:.061+.006*co+.028*run
 rot.setFromEuler(euler.set(lean,loaded?.016*s:-s*(.134+.128*run),s*radius,'YXZ'))
 wristRay.set(0,-.258,0).applyQuaternion(rot)
 aim.copy(actor.armAnchor).add(elbowRay).add(wristRay)
 const clearance=(p.arm*.081+p.hip+(loaded?.065:.061))*(1.-ramp(.107,.236,Math.abs(aim.z)))
 aim.x=s*Math.max(s*aim.x,clearance)
 plane.copy(elbowRay).multiplyScalar(1/.279).addScaledVector(wristRay,-1/.258).normalize()
 wrist.lerp(aim,weight)
 pole.lerp(plane,weight)
 if(actor.lod===2)return
 const roll=loaded?.012:s*(-.047-.163*run+.037*co)
 const fore=loaded?.022+.042*co*move:lean+.071+.083*sw+.041*run
 const pronation=loaded?.029*s:-s*(.219+.213*run+.046*sw)
 grip.q.setFromEuler(euler.set(fore,pronation,roll,'YXZ'))
 const base=loaded?.931:.204+.073*sw+.393*run
 grip.close=base
 grip.thumb=loaded?.342:.076+.163*run
 for(let i=0;i<4;i++)grip.fingers[i]=base+i*(loaded?.019:.067)
}
function travelGrip(){
 return {q:Q(),weight:0,close:0,thumb:0,spread:.019,fingers:[0,0,0,0]}
}
const channels=['lean','look','chin','twist','bank','offset','lift']
export class Performance extends StreetLife{
 constructor(p,root,posture){
   super(p)
   this.root=root;this.posture=posture
   this.hands=[null,null];this.previous=[null,null]
   this.travelGrip=[travelGrip(),travelGrip()];this.swing=null
   this.custom=null;this.rain=null;this.bouquet=null;this.age=0;this.last=''
   this.phaseAt=NaN;this.phaseSin=0;this.phaseCos=1
   this.pose={};this.fromPose={};this.lastSide=this.sign
   this.idle=1;this.hold=1;this.shift=0;this.glance=0;this.nod=0
   this.headYaw=0;this.headPitch=0;this.key=p.key%2?1:-1
   this.blink=0;this.mouth=V();this.state={}
 }
 sample(actor,input,time,dt,first){
   dt=actor.stepDuration??dt
   const p=this.p,w=actor.w,s=this.sign
   if(actor.rig.retarget&&w.talk===0&&w.lean===0&&w.phone===0){
      // All three communication controls have reached exact zero. Keep the
      // independent beat and rail data live even while their weights vanish.
      this.cup=this.speaking=this.lean=this.bank=this.twist=this.chin=this.look=0
      this.phone=this.drink=null
      this.beat=Math.sin((time+p.seed*.57)*5.08)
      this.railHeight=clamp((input.railHeight??1.04)*(1/p.scale),.909,1.195)
      this.railZ=clamp((input.railOffset??.32)*(1/p.scale),.21,.412)
   }else super.sample(actor,input,time,dt,first)
   const awaiting=input.mode==='idle'&&input.holdCup&&input.prop==='cup'
   const mode=input.gesture||(awaiting?'wait':input.mode)||'idle',phase=input.phase??actor.phase
   const sample=hasAction(mode)
   const idle=sample||actor.speed>=.467?0:(1.-ramp(.026,.467,actor.speed))*
      (1.-Math.max(0,w.jump||0,w.ride||0,w.sit||0,w.reach||0,w.phone||0,w.talk||0,w.lean||0,w.wave||0))
   if(first||this.idle!==idle)this.idle=first?idle:ease(this.idle,idle,blendRate(dt,11.4))
   this.state=input
   this.age+=dt
   if(mode!==this.last){
      this.previous=this.hands.slice()
      for(let i=0;i<2;i++)if(this.previous[i]?.rain||this.previous[i]?.flower)this.previous[i]=null
      this.fromPose={...this.pose}
      this.last=mode;this.age=first?.439:0
   }
   this.cross=ramp(.0,.384,this.age)
   const greeting=mode==='greet'||mode==='reply'||mode==='beckon'
   const counter=greeting&&input.baseMode==='wipe'
   const holding=greeting&&input.prop==='cup'&&!!input.holdCup
   const waveCup=greeting&&input.prop==='cup'&&(w.sit>.839||holding)
   const side=counter?-1:waveCup?-s:mode==='wipe'?1:
      (p.commuter?1:input.handSide===-1?-1:input.handSide===1?1:s)
   const cue=sample?choreography(mode,phase,{side,prop:input.prop,hold:!!input.holdCup}):null
   if(cue&&counter){
      const g=choreography('wipe',0,{side:1}).hands[1]
      moveGrip(g,.117,-.047,-.023)
      cue.hands[1]=g
   }
   if(cue&&holding&&p.commuter&&w.sit<.08){
      // Both hands are full. Lift the drink and nod, keeping the handle.
      const g=choreography('wait',0,{side:1,prop:'cup'}).hands[1]
      const wave=cue.hands[0]?.weight||0
      moveGrip(g,.014*wave,.197*wave,.084*wave)
      cue.hands[0]=null;cue.hands[1]=g
   }
   const seated=((input.seatHeight??.46)/p.scale+.098-.94)*w.sit
   if(cue&&w.sit>.02){
      for(let i=0;i<2;i++){
         const g=cue.hands[i]
         if(!g)continue
         if(g.prop==='cup'){
           const hold=choreography('sit',0,{side:g.s,prop:'cup'}).hands[i]
           moveGrip(hold,0,((input.seatHeight??.46)/p.scale-.46)*w.sit,0)
           cue.hands[i]=hold
         }else moveGrip(g,0,seated,-.021*w.sit)
      }
   }
   // Under an umbrella, a waiting passenger still scans the street,
   // keeping the paper ticket tucked away when both hands are occupied.
   if(this.rain&&mode==='wait'&&cue)cue.hands=[null,null]
   this.custom=cue
   const head=targetOf(input,this.root,(1.596+seated)*p.scale)
   if(head||this.headYaw||this.headPitch){
      const align=blendRate(dt,6.81)
      this.headYaw=ease(this.headYaw,head?.yaw||0,align)
      this.headPitch=ease(this.headPitch,head?.pitch||0,align)
   }
   const desired=Math.max(this.idle,w.talk*.743,mode==='wait'?1:0)
   const hold=this.hold=first||this.hold===desired?desired:ease(this.hold,desired,blendRate(dt,10.68))
   let watch=0,shift=0
   if(hold!==0){
      const clock=(time+p.seed*.463)%9.19
      watch=(pulse(clock,.673,1.267,2.298,2.827)-.741*pulse(clock,6.69,7.54,8.12,8.879))*this.key
      const sideBias=(p.key&2?1:-1)*hold
      const stance=clamp(.701+.221*Math.sin(time*.643+p.key)-.476*pulse(clock,3.38,4.94,5.29,6.71),-.946,.946)
      shift=sideBias*stance
   }
   if(first||this.shift!==shift)this.shift=first?shift:ease(this.shift,shift,blendRate(dt,5.39))
   this.blink=cue?.blink||0
   const silent=1.-Math.max(w.ride,w.sit,w.lean,w.jump)
   const moving=actor.amount,weight=this.idle
   const c=this.cross,clip=this.pose
   if(c===1&&!cue)clip.lean=clip.look=clip.chin=clip.twist=clip.bank=clip.offset=clip.lift=0
   else for(const key of channels)clip[key]=ease(this.fromPose[key]||0,cue?.[key]||0,c)
   let turning=0
   if(actor.travel?.stationary){
      const a=actor.feet[0],b=actor.feet[1]
      const support=a.pivot?a:b.pivot?b:null
      const l=Math.sin(a.yaw-a.base.yaw),r=Math.sin(b.yaw-b.base.yaw)
      this.twist+=(l*.5+r*.5)*.169
      turning=.27*l+.27*r
      this.bank+=support?support.s*Math.sin(Math.PI*support.pivot.age/support.pivot.span)*.036:0
   }
   this.lean+=weight*(p.courier?.054:p.clerk?.029:p.commuter?.006:.011)
     +.031*Number(p.runner)*moving+clip.lean
   this.look+=this.headYaw*.723+watch*.252*hold+clip.look
   this.chin+=this.headPitch*.778+(p.clerk?.037:.012)*weight+.049*watch*hold+clip.chin
   this.twist+=this.headYaw*.169+this.shift*.112+clip.twist
   this.bank+=-.043*this.shift+clip.bank
   const cadence=ramp(1.969,2.73,actor.speed)
   this.lean+=.027*cadence
   const shape=this.posture
   shape.x=(-.031*this.shift+clip.offset)*silent
   shape.y=-.0111*hold-.0034*weight*Math.sin(time*1.796)+.017*cadence*gauss(Math.sin((actor.gait-.117)*TAU),.568)
   shape.pitch=.069*cadence
   shape.z=-.0123*weight+.093*Math.sin(w.sit*Math.PI)+w.sit*clamp((.44-(input.seatDepth??.44))*.229,-.047,.047)
   shape.roll=.072*this.shift*silent
   shape.yaw=.113*this.shift*silent+turning+.417*actor.travel.bearing*actor.amount
   shape.carry=actor.amount>.007&&silent>.983
   shape.shoulder=clip.lift
   shape.hand=side
 }
 handGoal(actor,s,wrist,pole,occupied,time){
   const slot=s>0?1:0,p=this.p,cue=this.custom
   this.swing=this.travelGrip[slot]
   travelArm(actor,s,wrist,pole,occupied,this.swing)
   if((actor.compiledReach||actor.rig.retarget)&&!occupied&&!cue&&!this.rain&&!this.bouquet&&this.cross===1&&
      !actor.w.sit&&!actor.w.lean&&!this.speaking&&!this.phone&&!this.drink&&
      (this.idle<=.0007||!p.passenger&&!p.sailor&&!p.field&&!p.clerk&&!p.commuter&&!p.courier)){
       this.hands[slot]=null
       if(actor.lod<2&&!actor.compiledReach)steerArm(actor,s,wrist,pole)
       return null
   }
   const raw=super.handGoal(actor,s,wrist,pole,occupied,time)
   let goal=cue?.hands[slot]
   if(cue?.kind==='sip'&&goal){
     const head=actor.rig.bones.head
     const mouth=this.mouth.set(0,.0578,.104).applyQuaternion(head.q).add(head.pos)
     goal=choreography('sip',this.state.phase??actor.phase,{side:s,lips:mouth,hold:!!this.state.holdCup}).hands[slot]
   }
   if(!goal&&this.idle>.0007&&!occupied){
     goal=stationary(actor,s,time,this)
     if(goal)goal.weight*=this.idle
   }
   if(occupied&&cue?.kind!=='wipe'&&!(actor.w.sit>.8&&goal)){
     goal=null
     const w=actor.w.sit
     if(w>.00001){
        const floor=(this.state.seatHeight??.46)/p.scale
        const y=floor+(p.feminine?.300:.315)
        const point=V(-.288,y+.097*(1.-w),.02+.035*Math.sin(Math.PI*w))
        const hold=palm(s,point,Q(-.962,.244,.693),ramp(.0,.758,w),.926,
          {offset:V(.027,-.085,0),pole:V(-.631,-1.093,-.515),thumb:.247})
        goal=hold
     }
   }
   const w=actor.w.sit
   if(!goal&&w>.0001&&!occupied){
      const hip=actor.rig.bones.hip.pos
      const rest=V(s*(p.clerk?.083:.092),p.clerk?.142:.117,.297+.009*s).add(hip)
      const rotation=Q(-1.282,-s*.236,-s*.873)
      goal=palm(s,rest,rotation,ramp(.0,.952,w),.142,
        {pole:V(s*.661,-.907,-.669),spread:.029,thumb:-.127})
      if(p.courier&&s<0){
         const grip=packStation(actor,this.state)
         const taking=palm(s,grip.handle,Q(-.827,.218,.604),1,.788,{
            offset:V(.013,-.088,.0),pole:V(-.824,-.296,-.702),thumb:.091})
         const weight=pulse(w,.0,.332,.774,.957)
         goal=mixHand(goal,taking,weight)
      }
   }
   if(this.cross<1)goal=mixHand(this.previous[slot],goal,this.cross)
   if(this.rain?.sign===s){
      const g=this.rain.goal(actor,time)
      goal=this.rain.weight>=1?g:mixHand(goal,g,this.rain.weight)
      if(goal){
         goal.rain=true
         // Wrap the four phalanges before the shaft extends.
         if(this.rain.firm>this.rain.weight){
            goal.fingers=g.fingers;goal.thenar=g.thenar
            goal.close=ease(goal.close,g.close,this.rain.firm)
            goal.thumb=ease(goal.thumb,g.thumb,this.rain.firm)
            goal.fingerWeight=this.rain.firm
         }
      }
   }
   if(this.bouquet){
      const one=this.bouquet.goal(actor,s,time)
      if(one){
         goal=one.weight>=1?one.grip:mixHand(goal,one.grip,one.weight)
         goal.flower=true
      }
   }
   this.hands[slot]=goal
   if(goal&&goal.weight>.0001){
      wrist.lerp(goal.wrist,goal.weight)
      pole.lerp(goal.pole,goal.weight)
   }
   if(actor.lod<2&&!actor.compiledReach)steerArm(actor,s,wrist,pole)
   return goal?{...raw,clip:goal}:raw
 }
 applyHand(actor,data,hand){
   if(actor.lod<2&&this.swing?.weight>.0001)hand.slerp(this.swing.q,this.swing.weight)
   super.applyHand(actor,data,hand)
   if(data?.clip)hand.slerp(data.clip.q,data.clip.weight)
 }
 mount(actor,time){
   const rig=actor.rig
   if(rig.retarget&&rig.stowEffects&&!this.phone&&!this.drink&&!this.hands[0]?.prop&&!this.hands[1]?.prop&&
      !rig.bones.carrier&&!rig.bones.case){
      rig.stowEffects(.035+this.speaking*(.753+.584*Math.sin(time*17.55)),actor.detail)
      return
   }
   super.mount(actor,time)
   const {bones,set}=actor.rig
   const tiny=bones.chest.pos
   if(bones.carrier){
      set('carrier',bones.bag.pos,bones.bag.q)
      if(actor.w.sit>.0001){
         const {origin,q}=packStation(actor,this.state)
         set('bag',origin,q)
      }
   }
   for(const node of propNodes)set(node,tiny,I,hide)
   for(const g of this.hands){
      if(!g?.prop||g.weight<.029||g.show<.006)continue
      const hold=bones['hand'+g.s]
      const location=g.offset.clone().applyQuaternion(hold.q).add(hold.pos)
      const turn=hold.q.clone().multiply(g.q.clone().invert()).multiply(g.propQ)
      const scale=Math.max(.0001,g.show*ramp(.035,.652,g.weight))
      set(g.prop,location,turn,V(scale,scale,scale))
   }
   if(bones.case){
      const hold=bones['hand-1']
      atCase.set(.027,-.085,0).applyQuaternion(hold.q).add(hold.pos)
      set('case',atCase,bones.case.q)
   }
   if(this.custom?.kind==='wipe'&&bones.case)set('case',tiny,I,hide)
   else if(bones.case&&actor.w.sit>.00001){
      const floor=(this.state.seatHeight??.46)/this.p.scale
      const place=V(-.288,floor+(this.p.feminine?.3:.315),.02)
      const w=ramp(.636,.979,actor.w.sit)
      set('case',bones.case.pos.clone().lerp(place,w),bones.case.q.clone().slerp(I,w))
   }
 }
}
