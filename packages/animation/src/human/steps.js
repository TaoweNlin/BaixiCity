import {kneelingBase} from './lowering.js'
import {counterMotion} from './counter.js'
import {captureStep} from './recovery.js'
import {Vector3,Quaternion,Euler} from 'three'
import {clamp,lerp,smoothstep as ease} from '@arcforge2/core'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z),up=V(0,1)
const sides=['R','L']
const sign=s=>s==='L'?1:-1
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t))
const local=(x,z,yaw)=>V(x,0,z).applyAxisAngle(up,yaw)
const yawOf=p=>Math.atan2(p.x,p.z)
const mix=(a,b,t)=>a+wrap(b-a)*t
const rot=(yaw,pitch=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,0,'YXZ'))
const glide=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(-15+6*t))}
const at=(a,b,t)=>glide((t-a)/(b-a))
export function outline(sole,pitch){
 let high=-Infinity,z=0
 for(const s of sole){
    const h=s.z*Math.sin(pitch)-s.y*Math.cos(pitch)
    if(h>high){high=h;z=s.z*Math.cos(pitch)+s.y*Math.sin(pitch)}
 }
 return {height:high,z}
}
const rockerTable=new WeakMap()
function rocker(profile,pitch){
 let lookup=rockerTable.get(profile)
 if(!lookup){
    // Rolling distance is the integral of the measured support height.
    // Tabulate both directions once per sole, in half-degree bins.
    const delta=Math.PI/360,data=new Float64Array(361)
    for(const sign of [-1,1])for(let i=1;i<=180;i++){
       const index=180+i*sign,angle=sign*delta*(i-.5)
       data[index]=data[index-sign]+sign*delta*outline(profile.sole,angle).height
    }
    lookup=a=>{
       const x=clamp(a/delta+180,0,359.99999),i=Math.floor(x)
       return lerp(data[i],data[i+1],x-i)
    }
    rockerTable.set(profile,lookup)
 }
 return lookup(pitch)
}
function station(d,tag,point,yaw,pitch=0,lift=0,rock=0){
   const {height,z}=outline(d.sole,pitch)
   const position=point.clone()
   // During swing the ankle follows a smooth arc. Anchoring its Y to
   // whichever rim is lower introduces a cusp as the shoe levels out.
   position.y=lift>0?Math.max(height,d.standing+lift):height
   if(rock>0){
     position.y+=rock*lift*.49*(1-ease(.011,.05,lift))
     position.add(local(0,rock*rocker(d,pitch),yaw))
   }
   const rotation=rot(yaw,pitch)
   const supportAt=V(0,-height,pitch>.025?z:.033).applyAxisAngle(V(1),-pitch)
   const s=sign(tag)
   return {tag,point:point.clone(),position,yaw,rotation,pitch,supportAt,lift,
     pole:local(.063*s,1,yaw).normalize(),planted:lift<.0015}
}
// A support polygon and a pair of independent planted feet. Targets can
// move continuously. A committed swing lands before a reversal and a
// planted sole never follows a root yaw or a teleported look target.
export function createStepPlanner(d){
 const span=d.thigh+d.shin
 const width=d.hip*1.302
 const footAngle=.099
 // A new support base is reached by normal footfalls. A requested
 // width or stagger never changes a planted shoe, including on release.
 const neutral=(s,c,a,base)=>c.clone().add(local(s*(base?.halfWidth??width),.02+s*(base?.lead??-.014),a))
 const feet={},center=V()
 let step=null,course=0,ready=false,prior=null,travel=0,time=0,aim=0
 let pause=10,brake=0,recoveries=0,drop=null,lowering=true,transitionRate=0,locked=false,grounded=0
 let face=0,upper=0,gaze=0,squat=0,phase=0,pace=0
 const handOffset=V(0,-.069,.011)
 let attentionPitch=0,reachMotion=0
 const motors={R:{},L:{}}
 function requestHands(data,request,pelvis,dt){
    const result={},side=request.side||'R'
    const forward=local(0,1,upper),arm=d.upper+d.lower
    for(const tag of sides){
       const s=sign(tag),m=motors[tag]
       const home=pelvis.clone().add(local(s*(d.shoulder+.102),.053,face))
       home.y-=.101
       const shoulder=pelvis.clone().add(local(s*d.shoulder,.036,upper))
       shoulder.y+=d.waist.length()+d.chest.length()
       let trigger=0
       const spec=request.hands?.[tag]
       const point=spec?.position||(!request.hands&&tag===side?data:null)
       if(point){
          const line=point.clone().sub(shoulder)
          const clear=ease(-.044,.266,line.dot(forward))
          const turnout=1-ease(.56,1.374,Math.abs(wrap(yawOf(line)-upper)))
          trigger=clamp(spec?.weight??request.weight??1,0,1)*clear*turnout
          if(trigger>.012){
             const endpoint=line.clampLength(0,arm+.137).add(shoulder)
             if(!m.goal)m.goal=endpoint
             const travel=endpoint.clone().sub(m.goal)
             // Retarget at bounded hand speed, including a side change
             // or a target passing behind the shoulder.
             m.goal.add(travel.multiplyScalar(1-Math.exp(-dt*19)).clampLength(0,dt*2.54))
          }
       }
       const begin=home.clone().sub(shoulder),end=(m.goal||home).clone().sub(shoulder)
       const span=begin.angleTo(end)
       const duration=.234+.143*span
       m.t=clamp((m.t||0)+clamp(trigger-(m.t||0),-dt/duration,dt/duration),0,1)
       if(m.t<=.001||!m.goal){m.goal=null;continue}
       const w=glide(m.t)
       // Sweep in the movable shoulder frame. A straight return chord
       // from an overhead target would pass through the face, closing
       // the elbow on itself. Retain a soft elbow and a finite moment arm.
       const start=begin.length(),finish=end.length(),arc=Math.sin(w*Math.PI)
       const rotation=new Quaternion().setFromUnitVectors(begin.normalize(),end.normalize())
       const direction=begin.applyQuaternion(new Quaternion().slerp(rotation,w)).normalize()
       const pole=direction.dot(forward)
       if(pole<.155&&arc>.0)direction.addScaledVector(forward,arc*(.155-pole)).normalize()
       const position=direction.multiplyScalar(lerp(start,finish,w)-arc*.083).add(shoulder)
       result[tag]={position,weight:w,local:spec?.local||request.local||handOffset,rotation:spec?.rotation||request.rotation,
           pole:spec?.pole,stiffness:spec?.stiffness,orient:spec?.orient}
    }
    return result
 }
 const arms=counterMotion(d),planned=V()
 let crouchHeight=null,centered=false
 const divergent=V(),previousPressure=V(),loadShift=V()
 function reset(c=V(),heading=0){
   step=prior=drop=null;lowering=true;transitionRate=0;locked=false;grounded=0;pause=10;brake=recoveries=0;time=travel=phase=pace=squat=aim=0
   center.copy(c);loadShift.setScalar(0);arms.reset();centered=false;crouchHeight=null
   motors.R={};motors.L={};attentionPitch=reachMotion=0
   upper=face=course=gaze=heading
   for(const id of sides){
      const s=sign(id)
      feet[id]=station(d,id,neutral(s,c,heading),heading+s*footAngle)
   }
   ready=true
 }
 function choose(goal,yaw,base){
    const delta=wrap(yaw-course),rotate=clamp(delta,-.631,.631)
    const front=course+rotate,turn=Math.abs(delta)
    const point=goal.clone().sub(center);point.y=0
    const stride=point.length()
    let id=null,best=-1
    for(const key of sides){
       const s=sign(key),f=feet[key]
       const dist=neutral(s,goal,yaw,base).distanceTo(f.point),rot=Math.abs(wrap(yaw+s*footAngle-f.yaw))
       const lead=point.dot(local(s,0,course))
       if(dist<.069&&rot<.279)continue
       let priority=dist+.117*rot+.146*s*Math.sign(delta)*Math.min(1,turn*2)+.5*lead
       if(key===prior)priority-=.495
       if(priority>best){id=key;best=priority}
    }
    if(!id)return
    const s=sign(id),stance=id==='R'?'L':'R'
    const anchor=feet[stance].point
    // Plan travel relative to the supporting ankle, not the midpoint
    // between the shoe being lifted and the supporting shoe. A moving
    // foot must be able to pass the stance foot by a full stride.
    const axis=local(0,1,course)
    const advance=point.dot(axis)
    const align=Math.abs(advance)/Math.max(1e-6,stride)
    const glide=ease(.39,.918,align)*ease(.103,.42,stride)*(1-ease(.312,1.33,turn))
    const along=anchor.clone().sub(neutral(-s,center,course,base)).dot(axis)*Math.sign(advance)
    const gait=glide*(1-.7*squat)
    const length=span*(advance>0?.478:.337)
    const distance=lerp(span*.231,clamp(length+along,.141,span*.813),gait)
    const bounded=point.clampLength(0,distance)
    const b=center.clone().add(bounded)
    let yawEnd=course+clamp(delta,-.88,.88)
    const loadYaw=feet[stance].yaw+footAngle*s
    yawEnd=loadYaw+clamp(wrap(yawEnd-loadYaw),-1.052,1.052)
    const spacing=local(s,0,mix(course,yawEnd,.72))
    let end=neutral(s,b,front,base)
    const lateral=end.clone().sub(anchor).dot(spacing)
    if(lateral<.168)end.addScaledVector(spacing,.168-lateral)
    const move=end.clone().sub(feet[id].point)
    const dist=move.length(),twist=Math.abs(wrap(yawEnd+footAngle*s-feet[id].yaw))
    if(dist<.025&&twist<.16){
       if(prior===stance){prior=id;return}
       return
    }
    const wait=pause>.09?.212+.184*squat:id===prior?.246+.079*squat:.034
    prior=id;pause=0
    step={id,s,stance,anchor,start:feet[id],end,yaw:yawEnd+s*footAngle,
       duration:clamp(.354+.174*dist+.076*twist-.016*gait,.396,.629),age:-wait,gait,
       lift:Math.min(.09,.034+.092*dist+.018*twist)*(1-.244*gait),direction:move.dot(local(0,1,front)),arc:spacing}
 }
 function advancePlan(request,dt,preview=false){
    if(!ready)reset(request.initial,request.initialHeading)
    const bilateral=request.hands?.L&&request.hands?.R
    const data=bilateral?request.hands.L.position.clone().lerp(request.hands.R.position,.5):
       request.hands?.L?.position||request.hands?.R?.position||request.target
    time+=dt
    const external=request.center||V()
    const goal=external.clone()
    let yaw=request.heading??0,reach=0,hand=0
    const lookAt=data||request.focus
    let down=clamp(request.crouch||0,0,1)
    if(lookAt){
       const where=lookAt.clone().sub(external)
       const a=yawOf(where)
       if(data){
         const s=bilateral?0:sign(request.hands?.L?'L':request.side||'R')
         const reachLine=where.clone().sub(local(s*d.shoulder,0,yaw))
         reachLine.y=0
         const distance=reachLine.length()
         const shoulderRange=d.upper+d.lower+.074
         // Preserve reach for the vertical offset, lowering the shoulder
         // if a low contact would otherwise consume the entire arm span.
         const drop=d.neutral+d.waist.y+d.chest.y-data.y
         const height=Math.max(0,drop-.396)
         down=Math.max(down,clamp(height/(span*.531),0,1))
         const lateral=Math.sqrt(Math.max(.108,(.882*shoulderRange)**2-(drop-.49*down)**2))
         const stepDistance=Math.max(0,distance-lateral)
         reach=clamp(distance/shoulderRange-.814,0,1)
         yaw+=clamp(wrap(a-yaw),-1.55,1.55)*ease(.385,.974,distance)
         if(request.allowStep!==false)goal.addScaledVector(reachLine.normalize(),Math.min(request.advance??1.02,stepDistance))
         hand=clamp(request.weight??1,0,1)
       }
    }
    aim+=clamp(hand-aim,-dt*3.39,dt*3.7)
    const goalYaw=course+wrap(yaw-course)
    brake=Math.max(0,brake-dt)
    if(!step&&!drop&&brake<=0&&request.allowStep!==false){
       const stand=request.stance
       const base=stand?{halfWidth:clamp(.5*stand.width,.094,.213),lead:clamp(.5*stand.lead,-.163,.163)}:null
       choose(goal,goalYaw,base)
    }
    if(!step&&!drop&&request.kneel&&squat<.17&&pause>.287){
       const front=request.kneel==='R'?feet.L:feet.R
       // The planted foot defines the entire support triangle. Using
       // the midpoint of staggered feet would put the recovery knee
       // too far behind the shoe to unload it on the way up.
       const origin=request.stance?center.clone().add(front.point).sub(neutral(sign(front.tag),center,course)):center
       drop=kneelingBase(d,feet,request.kneel,origin,course,station,rocker,outline)
       phase=0;lowering=true;transitionRate=grounded=0
    }
    if(drop){
       // A foot in flight has to land before the load can reverse.
       // Once ascent starts finish the standing transfer on both feet
       // before accepting another rear-leg choice or a turn.
       if(phase===1)grounded+=dt
       if((grounded>.14||phase<.09)&&request.kneel!==drop.side)lowering=false
       const rate=(lowering?1:-(1-.26*ease(.434,.682,phase)))/drop.duration
       transitionRate+=clamp(rate-transitionRate,-dt*4.25,dt*4.25)
       if(!locked||preview)phase=clamp(phase+transitionRate*dt,0,1)
       if(phase>=1)transitionRate=0
       down=0
       if(phase<=0&&!lowering){drop=null;pause=0}
    }
    if(!step)pause+=dt
    // As weight leaves a flat sole, reserve tibial travel for the next
    // plant. A wide stance in single support needs a higher pelvis than
    // the same stance in double support.
    if(step){
       const angle=Math.abs(wrap(step.yaw-step.start.yaw))
       const margin=clamp(.664-.091*angle-.206*step.end.distanceTo(step.start.point),.442,.664)
       down=Math.min(down,margin)
    }
    const speed=clamp((down-squat)*8,-1.72,1.69)
    pace+=clamp(speed-pace,-dt*9.6,dt*9.6)
    squat=clamp(squat+dt*pace,0,1)
    let load=.5,bob=0
    if(step){
       const m=step
       m.age+=dt
       const t=clamp(m.age/m.duration,0,1)
       const stride=m.gait||0
       const roll=stride*ease(.251,.676,Math.abs(m.direction||0))
       const x=at(.144-.051*stride,.887+.016*stride,t),u=clamp((t-.113)/.778,0,1)
       const carry=Math.sin(u*Math.PI)**2
       const dx=m.start.point.clone().lerp(m.end,x).addScaledVector(m.arc,.038*carry)
       const freeHeel=Math.min(.164,3.41*m.lift)*Math.sin(2*Math.PI*u)*carry**1.5
       // Time the ankle rocker around the measured shoe: toe at release,
       // heel on arrival. Pitch only over a foot that is moving forward.
       const push=at(-.074,.266,m.age/m.duration)*(1-at(.31,.669,t))
       const land=at(.536,.811,t)*(1-at(.841,1,t))
       const angle=m.direction>0?.39*push-.134*land:-.093*push+.166*land
       const heel=lerp(freeHeel,angle,roll)
       const f=feet[m.id]=station(d,m.id,dx,mix(m.start.yaw,m.yaw,x),heel,m.lift*carry,roll)
       f.descending=t>.5
       if(roll>0&&Math.abs(heel)>.009)f.patch=heel>0?'toe':'heel'
       const phaseLoad=ease(0,.264,t)*(1-ease(.754,1,t))
       load=.5+.5*m.s*phaseLoad
       bob=.016*ease(-.192,.183,m.age)*(1-.229*carry)
       if(t===1){
          if(m.rescue)brake=.183
          travel++;step=null
       }
    }
    // If a balance response reassigns the swing to the other leg,
    // the old foot can be in early toe-off. Let that rocker unwind
    // around the planted sole instead of retaining a lifted heel.
    for(const side of sides){
       const f=feet[side]
       if(side===step?.id||!(Math.abs(f.pitch)>1e-6||f.lift>.0001))continue
       const pitch=f.pitch+clamp(-f.pitch,-dt*2.41,dt*2.41)
       const reset=feet[side]=station(d,side,f.point,f.yaw,pitch,Math.max(0,f.lift-dt*.35),1)
       reset.descending=true
    }
    const left=feet.L,right=feet.R
    right.load=load;left.load=1-load
    const mid=right.point.clone().lerp(left.point,.5)
    course=mix(right.yaw+footAngle,left.yaw-footAngle,.5)
    center.copy(mid).sub(local(0,.02,course))
    const shift=right.point.clone().lerp(left.point,1-load).sub(mid)
    const separation=left.point.distanceTo(right.point)
    const depth=span*.456*squat
    const spread=Math.max(0,separation-.208)
    const breathe=Math.sin(time*2.26)
    const turn=drop?0:clamp(wrap(goalYaw-course),-.46,.46)
    const advance=(from,to,rate,lag)=>from+clamp(wrap(to-from)*(1-Math.exp(-lag*dt)),-rate*dt,rate*dt)
    face=advance(face,course+.636*turn,5.69,27)
    const attention=lookAt?yawOf(lookAt.clone().sub(center)):yaw
    upper=advance(upper,face+clamp(wrap(attention-face)*.67,-.587,.587),5.92,18)
    gaze=advance(gaze,upper+clamp(wrap(attention-upper),-.86,.86),7.34,23)
    const still=(step?ease(.012,.25,-step.age):ease(.11,.74,pause))*(1-ease(.012,.27,squat))
    const settle=still*(1-.94*aim)
    const weight=(request.sway??1)*settle*(.76*Math.sin(.977*time+.582)+.24*Math.sin(1.701*time+1.29))
    const lateral=weight*.029
    const vertical=d.neutral-.016+.0131*still-depth-.116*spread-bob+(.0026-.0015*still)*breathe
    const pressure=mid.clone().addScaledVector(shift,1)
    pressure.add(local(lateral*.84,.033-.012*still,course))
    if(step?.rescue)pressure.lerp(step.pressure,2*Math.abs(load-.5))
    const support=drop?.at(phase,pressure,preview,lowering)
    // Share an off-centre load between pressure migration and a
    // postural counter-moment. A single foot leaves less reserve.
    pressure.addScaledVector(loadShift,drop?.17:step?.245:.635)
    if(preview)return pressure
    const free=1-ease(0,.421,separation-.208)
    const sway=lateral*free
    const back=-.543*depth+.021*reach
    const pelvis=center.clone().add(local(sway,back,face)).addScaledVector(shift,.48)
    pelvis.y=vertical
    if(support){
       pelvis.x=lerp(pelvis.x,support.off.x,support.shiftTo)
       pelvis.z=lerp(pelvis.z,support.off.z,support.shiftTo)
       pelvis.y=lerp(pelvis.y,support.off.y,support.amount)
    }
    const hands=requestHands(data,request,pelvis,dt)
    reachMotion+=(reach-reachMotion)*(1-Math.exp(-dt*9))
    const lean=.052+.683*squat+.116*reachMotion+.0075*breathe+(support?.forwardBend||0)
    const eyeY=vertical+.626-.134*squat
    const focus=lookAt?lookAt.clone().sub(center):null
    const pitch=focus?clamp(Math.atan2(eyeY-lookAt.y,Math.hypot(focus.x,focus.z))*.67,-.54,.694):.035+.041*squat
    attentionPitch+=clamp((pitch-attentionPitch)*(1-Math.exp(-dt*14)),-3.2*dt,3.2*dt)
    const drift=.026*weight
    const intent={pressure,heading:face,yaw:upper+.78*drift,look:gaze,pitch:attentionPitch,lean,pelvis,
      tilt:-.74*sway,pelvicRoll:drift,swing:{R:-1.278*drift,L:drift},
      headTilt:.41*sway,feet,hands,drive:1,
      support:step?.stance,steps:travel,recoveries,stepPhase:step?step.age/step.duration:0,squat}
    if(support){
       intent.feet=support.target;intent.kneel=drop.side;intent.lowering=phase
       intent.targets=support.targets;intent.support=support.support
       intent.pelvisWeight=12+13*support.below
    }
    return intent
 }
 function plan(request,dt,feedback){
   const c=feedback?.plan
   const offset=feedback?.payloadOffset
   if(offset)loadShift.lerp(offset,1-Math.exp(-dt*13)).setY(0).clampLength(0,d.soleWidth)
   else loadShift.setScalar(0)
   locked=false
   if(drop&&c&&((lowering&&phase>.118&&phase<.154)||(!lowering&&phase>.491&&phase<.542))){
       const pad=c.soles[drop.front.tag]
       locked=Math.max(pad.heel,pad.toe)>.003||c.target.distanceTo(c.capture)>.027
   }
   if(c&&!drop&&request.allowStep!==false&&(!step||!step.rescue&&step.age<.11*step.duration)){
      const catchStep=captureStep(d,feet,course,c,crouchHeight??d.neutral)
      if(catchStep){step=catchStep;prior=step.id;pause=0;recoveries++}
   }
   if(c&&step&&!step.rescue&&step.age>=.025&&step.age<.104*step.duration){
     // Don't lift a loaded foot on a new clock signal. The previous
     // pressure plan accounts for the whole body's angular momentum.
     // Keep both shoes in contact while the new stance takes the load.
     const toward=step.anchor.clone().sub(step.start.point).normalize()
     const gap=c.target.clone().sub(c.capture)
     const along=toward.dot(gap)
     const cross=gap.x*toward.z-gap.z*toward.x
     const sole=c.soles[step.stance]
     const flat=Math.max(sole.heel,sole.toe)<.0019
     if(!flat||along>.023||Math.abs(cross)>.038)step.age-=dt
   }
   const p=advancePlan(request,dt)
   // Predict the pressure path using a private copy of the two-foot
   // state. The divergent component of motion gives the velocity that
   // will arrive over the next support instead of tipping past it.
   const save=[step,course,prior,travel,time,aim,face,upper,gaze,squat,phase,pace,pause,brake,drop,lowering,transitionRate,grounded]
   const oldCenter=center.clone(),oldR=feet.R,oldL=feet.L
   const savedR=oldR.load,savedL=oldL.load
   if(step)step={...step}
   const period=1/30,horizon=1.5
   const omega=Math.sqrt(9.81/Math.max(.55,p.pelvis.y+.028))
   const decay=Math.exp(-period*omega)
   const reference=p.pressure.clone().multiplyScalar(.5*(1-decay))
   let left=1-.5*(1-decay),lead
   for(let i=0;i<Math.round(horizon/period);i++){
      const f=advancePlan(request,period,true)
      // The shoulder drive is a damped system. Use the same future
      // ankles as the pressure plan to compensate its physical lag.
      if(i===3)lead=feet.L.point.clone().sub(feet.R.point).dot(local(0,1,course))+.028
      const amount=i===Math.round(horizon/period)-1||!step&&!drop&&!request.kneel&&pause>.07?left:left*(1-decay)
      reference.addScaledVector(f,amount);left-=amount
      if(left<=.0001)break
   }
   ;[step,course,prior,travel,time,aim,face,upper,gaze,squat,phase,pace,pause,brake,drop,lowering,transitionRate,grounded]=save
   center.copy(oldCenter);feet.R=oldR;feet.L=oldL
   feet.R.load=savedR;feet.L.load=savedL
   if(!centered){
      planned.copy(p.pressure);divergent.copy(p.pressure);previousPressure.copy(p.pressure)
      centered=true
   }
   // Advance the previous divergent state with the committed pressure,
   // then accept a bounded change in the planned future. A late change
   // of direction is information, not a physical impulse.
   const deviation=divergent.clone().sub(previousPressure)
   divergent.addScaledVector(deviation,Math.expm1(omega*dt))
   const adjustment=reference.clone().sub(divergent)
   divergent.add(adjustment.clampLength(0,dt*1.49))
   reference.copy(divergent);previousPressure.copy(p.pressure)
   planned.lerp(reference,1-Math.exp(-omega*dt))
   const mid=feet.R.point.clone().lerp(feet.L.point,.5).add(local(0,.033,course))
   const shift=planned.clone().sub(mid)
   const lean=-.543*span*.456*squat
   const desired=center.clone().add(local(0,lean,face)).addScaledVector(shift,.89)
   const u=Math.abs(wrap(face-course))
   if(step){
      p.pelvis.x=desired.x;p.pelvis.z=desired.z
      p.pelvis.y-=.018*u
      // Preserve knee travel through heel strike. Both horizontal
      // offsets participate, including the drift of a turning pelvis.
      if(step.gait>0){
         let roof=d.neutral-.007
         for(const side of sides){
            const hip=local(d.hips[side].x,d.hips[side].z,face).add(p.pelvis)
            const foot=feet[side].position
            const r2=(hip.x-foot.x)**2+(hip.z-foot.z)**2
            const slack=.006+.013*ease(.113,.255,Math.sqrt(r2))
            roof=Math.min(roof,foot.y-d.hips[side].y+Math.sqrt(Math.max(.22,(span-slack)**2-r2)))
         }
         // Request peak height just before mid-stance, allowing time for
         // deceleration before touchdown. Sink through the loading limb.
         const t=step.age/step.duration
         const pass=at(-.068,.174,t)*(1-at(.315,.708,t))
         const passHeight=d.neutral-.063+.059*pass
         const depth=.456*span*squat
         p.pelvis.y=lerp(p.pelvis.y,Math.min(roof,passHeight-.88*depth),step.gait)
      }
   }
   if(crouchHeight==null)crouchHeight=p.pelvis.y
   crouchHeight+=(p.pelvis.y-crouchHeight)*(1-Math.exp(-dt*(12.3+6.4*(step?.gait||0))))
   p.pelvis.y=crouchHeight
   p.balancePoint=planned.clone()
   p.capture={reference,omega,pressure:p.pressure}
   arms.apply(p,dt,course,planned,feedback,step?1:1-ease(0,.433,pause),lead)
   return p
 }
 return {reset,plan,get center(){return center},get feet(){return feet},get travel(){return travel},get current(){return step}}
}
