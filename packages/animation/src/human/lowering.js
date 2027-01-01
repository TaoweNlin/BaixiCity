import {Vector3} from 'three'
import {lerp,clamp} from '@arcforge2/core'
const vector=()=>new Vector3()
const shift=(a,b,t)=>{
 const x=clamp((t-a)/(b-a),0,1)
 return x*x*x*(10+x*(-15+6*x))
}
// Derive a three-point base from socket lengths, ground height and the
// measured toe rocker. The user specifies only which knee is to bear load.
// The lower leg must reach its toe without exceeding ankle dorsiflexion.
export function kneelingBase(d,feet,side,center,yaw,station,rocker,outline){
 const rear=feet[side],front=feet[side==='R'?'L':'R']
 const sign=side==='R'?-1:1
 const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw)),forward=vector().set(-right.z,0,right.x)
 const rel=(x,z)=>center.clone().addScaledVector(right,x).addScaledVector(forward,z)
 const span=d.thigh+d.shin
 let endPitch=.86,base
 for(;endPitch<1.531;endPitch+=.0087){
    base=outline(d.sole,endPitch)
    const beta=Math.acos(clamp((d.kneeRadius-base.height)/d.shin,-1,1))
    if(beta-endPitch<.51)break
 }
 const back=Math.sqrt(d.shin*d.shin-(base.height-d.kneeRadius)**2)
 const reach=.326*d.thigh
 const hipY=d.kneeRadius+Math.sqrt(d.thigh*d.thigh-reach*reach)-d.hips[side].y
 const hipZ=-.322*span
 const kneel=rel(sign*d.hip*1.33,hipZ+d.hips[side].z+reach)
 kneel.y=d.kneeRadius-.003
 const landing=kneel.clone().setY(0).addScaledVector(forward,-back-rocker(d,endPitch))
 const load=front.point.clone().addScaledVector(forward,.021)
 const final=rel(.016*sign,hipZ+.115*span)
 // The projected pressure must stay between the soles until the
 // kneecap touches. In a lunge the two toes form a narrow diagonal,
 // so an interpolation toward the knee too early would fall sideways.
 const toe=landing.clone().addScaledVector(forward,rocker(d,endPitch)+base.z)
 const diagonal=toe.clone().sub(load)
 const heelShare=clamp(final.clone().sub(load).dot(diagonal)/diagonal.lengthSq(),.22,.44)
 const duration=1.69*Math.sqrt(span/.91)
 function at(t,pressure,preview,lowering){
    const shiftTo=shift(0,.185,t),split=shift(.423,.743,t),below=shift(.48,.98,t)
    pressure.lerp(load,shiftTo).lerp(toe,heelShare*(.66*split+.34*below))
    pressure.lerp(final,shift(.865,.994,t))
    if(preview)return
    const travel=shift(.183,.463,t),takeoff=shift(.134,.432,t)
    const pitch=endPitch*(.69*takeoff+.31*below)
    const amount=shift(.051,.493,t)
    const flat=rear.point.clone().lerp(landing,travel)
    const foot=station(d,side,flat,lerp(rear.yaw,yaw,travel),pitch,0,1)
    foot.lift=.086*Math.sin(Math.PI*clamp((t-.162)/.314,0,1))**2
    foot.position.y+=foot.lift
    foot.planted=foot.lift<.001
    foot.descending=foot.lift<.012&&(lowering?t>.32:t<.318)
    if(pitch>.012)foot.patch='toe'
    foot.load=.5*(1-shiftTo)+.32*split
    foot.knee=shift(.854,.97,t)
    foot.lowering=lowering
    const target={...feet,[front.tag]:{...front,load:1-foot.load},[side]:foot}
    const forwardBend=.503*amount*(1-.48*below)
    const x=-.084*sign*shiftTo*(1-split)
    const off=rel(x,lerp(-.154*span*amount,hipZ,below))
    off.y=lerp(d.neutral-.193*span,hipY-.006,below)
    const knee=kneel.clone()
    knee.y+=(1-below)*(.746*d.thigh)
    knee.addScaledVector(forward,-.16*d.shin*(1-below))
    return {foot,target,off,amount,forwardBend,below,shiftTo,split,
      support:front.tag,targets:below>.01?[{body:'shin'+side,position:knee,weight:86*below**3}]:[]}
 }
 return {at,duration,side,front,endPitch}
}