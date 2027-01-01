import {Vector3,Quaternion} from 'three'
import {clamp,smoothstep as ramp} from '@arcforge2/core'
const V=(...q)=>new Vector3(...q)
const Q=()=>new Quaternion()
const keys=['a','o']
const armLength=.251+.255
// Rotate only a downstream joint cluster. Hips and spine keep their own
// pivot and angular travel even when the wrist is the only firm support.
function rotate(p,pivot,q,low){
 const apply=v=>v.sub(pivot).applyQuaternion(q).add(pivot)
 if(low){
   apply(p.waist);p.spineQ.premultiply(q)
 }
 apply(p.chest);apply(p.neck);apply(p.head)
 p.bodyQ.premultiply(q);p.headQ.premultiply(q)
 if(p.neckQ)p.neckQ.premultiply(q)
 for(const arm of [p.a,p.o])apply(arm.sh)
}
function shift(p,offset){
 for(const x of [p.base,p.waist,p.chest,p.neck,p.head,p.a.sh,p.o.sh,
                   p.right.hip,p.right.knee,p.right.ankle,p.left.hip,p.left.knee,p.left.ankle])x.add(offset)
}
// A length-limited backwards reach, followed by a forward anatomical
// reconstruction. Resolve a taut wrist upstream instead of stretching the
// arm or snapping the gameplay capsule to an animation pose.
export function solveSuspension(p,targets,goal,hand,weight,power){
 const arm=p[keys[hand]],side=hand?1:-1
 const other=p[keys[1-hand]].sh,before=other.clone()
 const shoulder=arm.sh.clone(),unit=goal.clone().sub(shoulder).normalize()
 const first=goal.distanceTo(shoulder)
 const alignment=clamp(unit.y+.36,0,1)
 const shrug=(.011+.028*power)*weight
 // Scapula: elevation / protraction and a small lateral glide. Torso
 // response comes afterwards and is shared by the unweighted shoulder.
 arm.sh.addScaledVector(unit,shrug).add(V(.006*side*weight,alignment*.012*weight,0))
 let translated=0
 for(let j=0;j<3;j++){
   let reach=goal.distanceTo(arm.sh)
   const stress=weight*ramp(.398,.536,reach)
   if(stress<.002)break
   const point=arm.sh.clone().addScaledVector(goal.clone().sub(arm.sh),clamp((reach-.452)/reach,.021,.29)*stress)
   for(const [joint,limit,low] of [['waist',.049,false],['base',.034,true]]){
      const start=arm.sh.clone().sub(p[joint]).normalize()
      const end=point.clone().sub(p[joint]).normalize()
      const q=Q().rotateTowards(Q().setFromUnitVectors(start,end),limit*weight)
      rotate(p,p[joint],q,low)
   }
   reach=goal.distanceTo(arm.sh)
   const step=Math.min(.061-translated,Math.max(0,reach-.486)*weight*.79)
   if(step>.0001){translated+=step;shift(p,goal.clone().sub(arm.sh).normalize().multiplyScalar(step))}
 }
 targets[1-hand].point.add(other.clone().sub(before))
 const distance=arm.sh.distanceTo(goal)
 const attainable=goal.clone().sub(arm.sh).clampLength(.145,armLength-.0035).add(arm.sh)
 targets[hand].point.lerp(attainable,weight)
 return {hand,requested:first,reach:distance,translated,shoulder:arm.sh.distanceTo(shoulder),residual:distance>armLength?distance-armLength:0}
}
// Two freely articulated arms. Depending on the equipment either leave
// the palm in its anatomical frame, brake a riser, or reach along the line.
// Elbow and wrist motors use independent inertial histories on each side.
export function upperLimb(p,i,state,motor,time,dt){
 const {air,brace,charge,drive,wind,load,line,glide,down}=state
 const arm=i?p.o:p.a,sign=i?1:-1
 const sample=(label,x,f=27,zeta=.81,span=.239,slew=9)=>motor.sample('hand'+i+label,x,f,zeta,span,slew)
 const held=line&&air.attached&&air.hand===i
 const grip=sample('grip',held?1:0,32,.923,.298,7.69)
 const pulley=sample('pulley',glide?1:0,33,.91,.292,8)
 const turn=air.steer,drag=wind.cross||0,climb=wind.up||0
 const breath=Math.sin(time*3.62+sign*.93),flicker=Math.sin(6.71*time+sign*.74)
 // Both vectors point distally in the local ribcage frame. In fast flight
 // the elbows stay clear of the turbine housings and trail the ribs.
 const sweep=.358+.139*drive+.345*brace+.067*turn*sign+.023*breath
 const armTilt=-.13+.143*drive+.139*brace-.069*climb
 const bend=.514-.246*drive+.375*brace+.082*climb+.038*flicker
 const upper=V(sign*sweep-.118*drag,-Math.cos(armTilt),Math.sin(armTilt)).normalize()
 const lower=V(sign*(.215+.25*brace+.136*charge)-.13*drag,-Math.cos(armTilt+bend),Math.sin(armTilt+bend)).normalize()
 const out=upper.clone().multiplyScalar(.251).addScaledVector(lower,.255).applyQuaternion(p.bodyQ)
 let target=out.add(arm.sh)
 let pole=upper.clone().applyQuaternion(p.bodyQ)
 let twist=sign*(.21+.116*drive-.107*brace),flex=-.077+.047*Math.sin(time*2+sign),dev=sign*.029
 let close=.176+.116*brace+.038*climb+.02*breath
 if(glide){
   const brake=turn*sign
   target=V(.211*sign,.263+.103*brake-.032*down,.218+.042*climb).add(arm.sh)
   pole=V(.86*sign,-.344-.097*brake,-.429)
   twist=sign*-.473;flex=.05;dev=sign*.071;close=.936
 }else if(held){
   const along=V(air.lineX+.103*sign,Math.max(.185,air.lineY),air.lineZ+.143).normalize()
   along.x=sign*Math.max(.109,along.x*sign);along.normalize()
   target=V(.141*sign,1.436,.023).addScaledVector(along,.462+.05*load)
   pole=V(.843*sign,-.166,-.731)
   twist=-.359*sign;flex=.081;dev=.023*sign;close=.973
 }else if(line){
   const up=clamp(.423*air.climb+.201*load-.189,-.55,.365)
   const sweep=clamp(-.319*drive-.14*air.lineZ+.258*climb,-.56,.377)
   target=V(sign*(.82+.063*breath),up+.127*breath,sweep).normalize().multiplyScalar(.427+.044*drive).add(arm.sh)
   pole=V(sign*.59,-.733,-.67)
   twist=.584*sign;flex=-.126;dev=sign*.083;close=.126
 }
 // Inertialize the reach in shoulder space. When the rib cage dives
 // under a rising hand, a world-space straight chord can intersect the
 // triceps and the engine nacelle. Transport the bend with the torso.
 const inv=p.bodyQ.clone().invert()
 const request=target.clone().sub(arm.sh).applyQuaternion(inv)
 const bendLocal=pole.clone().applyQuaternion(inv)
 const wrist=V(),elbow=V()
 for(const k of ['x','y','z']){
   wrist[k]=sample('p'+k,request[k],33,.84,.276,5.16)
   elbow[k]=sample('u'+k,bendLocal[k],28,.83,.286,9.113)
 }
 const skirt=(1-ramp(.088,.377,Math.abs(wrist.y)))*(1-ramp(.141,.36,wrist.z))
 wrist.x+=sign*.137*skirt
 wrist.z+=.128*skirt
 if(!line&&!glide){
   const behind=-.058-wrist.z
   wrist.z+=.5*(behind+Math.sqrt(behind*behind+.000961))
   elbow.z=Math.max(-.341,elbow.z)
 }
 wrist.applyQuaternion(p.bodyQ).add(arm.sh)
 elbow.normalize().applyQuaternion(p.bodyQ)
 if(held)wrist.lerp(target,ramp(.641,1,grip)*.965)
 const span=wrist.clone().sub(arm.sh)
 const reach=span.length()
 if(reach<.325){
   const amplitude=.325-reach
   span.x+=sign*amplitude*.743
   span.z+=amplitude*.853
   wrist.copy(arm.sh).add(span)
 }
 const locked=clamp(grip,0,1)
 const gripWeight=clamp(pulley,0,1)
 const action=clamp(locked+gripWeight,0,1)
 return {wrist,pole:elbow,locked,action,close:clamp(sample('curl',close,31,.84,.171,8.8),.08,.99),
         pronation:sample('twist',twist),flex:sample('flex',flex),deviation:sample('dev',dev),
         fingerPose:{curl:[.72+.29*action,.58+.43*action,.697+.31*action,.82+.18*action,.97],spread:.114*(1-action),thumb:.054*action-.09}}
}
