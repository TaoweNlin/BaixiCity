import {Vector3,Quaternion,Euler} from 'three'
import {joint} from '@arcforge2/animation'
import {clamp,lerp,smoothstep as ramp} from '@arcforge2/core'
import {updateLegs} from '@arcforge2/physics'
import {FlightMotors} from './motion/inertia.js'
import {solveSuspension,upperLimb} from './motion/airline.js'
const V=(...v)=>new Vector3(...v)
const rot=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const between=(s,t)=>t.clone().sub(s)
const link=(x,y,z,q,o)=>V(x,y,z).applyQuaternion(q).add(o)
const sat=x=>clamp(x,0,1)
const blend=x=>x*x*x*(10+x*(-15+6*x))
const poseMode=a=>a.mode==='swing'?(a.attached?'grip'+a.hand:'release'):a.mode
function airGoals(a,input){
 const glide=a.mode==='glide',line=a.mode==='swing'
 const wind=a.wind||{},load=wind.load??(a.attached?.568:0)
 const drive=wind.forward===undefined?a.drive:ramp(.8,35,wind.forward)
 const charge=wind.pressure||0
 const climb=wind.up??a.climb,brake=wind.airBrake||0
 const down=wind.dive||0
 const brace=sat(brake+.71*(1-ramp(1.1,8,a.altitude))*ramp(.03,.36,-a.climb)+(!input?.87:0))
 const force=wind.along||0,stray=wind.cross||0,lateral=wind.side||0,vertical=wind.vertical||0
 const tilt=clamp(a.bank-.172*lateral,-1,1)
 const pull=a.attached?sat(load*.947+.33):0
 const aux=a.hand===1?1:-1
 // Relative wind is measured in the character frame. Pitch is positive
 // forward. Lift, a braking input and the direction of the line act on
 // different axes, so a vertical boost cannot become a prone speed pose.
 let pitch=.054+.618*drive+.487*charge*drive-.474*climb*drive+.064*down+.126*force-.341*brace
 let yaw=-.142*a.steer-.132*stray-.079*lateral
 let roll=-.438*tilt-.331*stray
 let hips=pitch*.812-.084*vertical-.071*brace
 if(glide){
   pitch=-.199+.276*down+.057*force+.187*brace
   yaw=.109*a.steer-.155*stray
   roll=-.287*tilt-.105*stray
   hips=pitch-.181
 }
 if(line){
   const free=1-pull
   pitch=free*(.372*drive+.191*down)+pull*(.611*a.lineZ-.114)-.14*climb+.14*force
   yaw=pull*(aux*.31+.233*a.lineX)-.178*a.steer
   roll=-.329*tilt-pull*(.61*a.lineX+.179*aux)-.204*stray
   hips=.69*pitch+.139*a.climb-.091*pull
 }
 return {air:a,wind,drive,charge,down,brace,climb,stray,lateral,force,tilt,pull,load,glide,line,aux,
   pitch:clamp(pitch,-.735,1.407),yaw,roll,hips:clamp(hips,-.664,1.21)}
}
// A moving set of targets, not a static pose for each item. Every joint
// has a velocity history and a different response time. Physical contacts
// are resolved in ActivePilot before the final wrist / cable constraints.
export class SkyPose{
 constructor(profile){this.profile=profile;this.motors=new FlightMotors();this.reset()}
 reset(){
   this.motors.reset();this.weight=this.travel=0;this.last=this.frame=null;this.support=null
   this.handsNow=[];this.exiting=false;this.t=0;this.body=null
 }
 sample(p,input,dt,time){
   if(!input&&!this.last)return
   if(input)this.last=input
   this.travel=sat(this.travel+(input?dt/.233:-dt/.255))
   this.weight=blend(this.travel)
   this.exiting=!input
   if(this.weight<.00001&&!input){this.reset();return}
   const a=this.last,w=this.weight,m=this.motors
   const tag=input?poseMode(a):'touchdown'
   m.begin(dt,tag)
   const f=this.body=airGoals(a,input)
   const {pitch,yaw,roll,hips,tilt,glide,line,aux,drive,charge,force,climb,stray,brace,pull,load,wind}=f
   const tick=(...args)=>m.sample(...args)
   const wave=.014*Math.sin(time*3.94)+.007*Math.cos(time*6.11)*drive
   const rotation=(name,x,y,z,k,duration=.274)=>{
     const key=(axis,v)=>tick(name+axis,v,k,.835,duration,8.1)
     return rot(key('X',x),key('Y',y),key('Z',z))
   }
   const hq=rotation('pelvis',hips+.024*wave,.54*yaw+.073*tilt,.617*roll,17.2,.334)
   const sq=rotation('spine',lerp(hips,pitch,.525),yaw*.721,roll*.816,21.8)
   const bq=rotation('chest',pitch+wave,yaw,roll,27.4,.247)
   const gaze=clamp(Math.max(pitch-.925,pitch*.21-.311*climb+.049+.062*Number(glide)), -.37,.634)
   const look=-.095*tilt+.163*a.steer+.057*stray
   const nq=rotation('neck',lerp(gaze,pitch,.368),.44*yaw+.56*look,.58*roll,26.4,.242)
   const fq=rotation('head',gaze,look,.298*roll,29.6,.255)
   const shift=tick('shift',-.076*stray-.071*a.lineX*pull,18,.813)
   const lift=tick('rise',.989+.059*Number(glide)+.037*pull-.026*(wind.vertical||0),18.1)
   const trail=tick('trail',-.049*drive-.05*force-.073*a.lineZ*pull,18,.82)
   const origin=p.base.clone().lerp(V(shift,lift,trail),w)
   const pelvis=p.hipsQ.clone().slerp(hq,w),chestQ=p.bodyQ.clone().slerp(bq,w)
   const spinal=p.spineQ.clone().slerp(sq,w)
   const neckQ=(p.neckQ||p.headQ).clone().slerp(nq,w),headQ=p.headQ.clone().slerp(fq,w)
   const waist=link(0,.153,0,spinal,origin),chest=link(0,.272,0,chestQ,waist)
   const top=link(0,.091,.012,chestQ,chest),crown=link(0,.068,.004,neckQ,top).add(V(0,.071,.01).applyQuaternion(headQ))
   for(const [tag,side,key] of [['right',-1,'a'],['left',1,'o']]){
     const arm=p[key],leg=p[tag]
     // Clavicles rotate under a directional load. Keep the grip side high
     // while the opposite arm counterbalances the suspended body.
     const amount=side===aux?1:0
     const shrug=tick('shrug'+tag,amount*pull*(.023+.012*load)+.009*Number(glide),30,.894)
     const offset=between(p.chest,arm.sh).applyQuaternion(p.bodyQ.clone().invert())
     offset.y+=shrug*w;offset.z+=w*(.019*amount*pull+.021*drive-.012*brace)
     const sh=offset.applyQuaternion(chestQ).add(chest),change=between(arm.sh,sh)
     arm.sh=sh;arm.elbow=arm.elbow.clone().add(change);arm.hand=arm.hand.clone().add(change)
     const flutter=Math.sin(time*3.82+side*.97),hitch=side<0?1:0
     const forward=sat(.5-.73*a.lineZ)
     const stagger=.173*hitch*(1-.42*drive)+.052*flutter+.057*side*tilt+.27*Math.max(0,climb)*hitch*(1-drive)
     let thigh=hips+.118*force-.227-stagger-.018*climb-.118*brace+.17*charge*drive
     let flex=.427+.423*hitch*(1-.519*drive)+.098*force+.081*flutter+.194*brace+.232*climb*hitch
     let spread=.063+brace*.133+.042*drive+.042*climb
     if(glide){
       thigh=-.986-.272*hitch-.135*climb+.055*flutter+.162*brace
       flex=.748+.383*hitch+.082*side*tilt+.11*flutter;spread=.128
     }else if(line){
       thigh=lerp(.19*drive-stagger-.225,.331-1.142*forward-.751*amount-.155*load,pull)+.104*climb
       flex=.532+.521*amount*pull+.393*load+.221*forward+.193*hitch-.14*climb
       spread=.094+.132*pull+.045*flutter
     }
     const landing=wind.arrival||0
     if(landing>0&&!line&&!glide){
       // One sole reaches the ground before the trailing foot. Use the
       // same segment motors so a cancelled approach stays continuous.
       thigh=lerp(thigh,-.242-.112*hitch,landing)
       flex=lerp(flex,.421+.144*hitch,landing)
       spread=lerp(spread,.101,landing)
     }
     const motor=(k,x,w,d=.8,t=.306)=>tick(tag+k,x,w,d,t,8.87)
     const hip=link(this.profile.hip*side,-.015,0,pelvis,origin)
     const A=motor('femur',thigh,17.4,.761,.292)
     const bend=clamp(motor('shin',thigh+clamp(flex,.16,1.9),14.61,.715,.319),A+.162,A+2.18)
     const kneeYaw=motor('yaw',side*.061+.216*stray+.124*a.steer,17.1)
     const kneeRoll=motor('roll',side*spread+.69*roll-.202*stray,16.3)
     const upper=rot(A,kneeYaw,kneeRoll),lower=rot(bend,kneeYaw*.81,kneeRoll*.71)
     const knee=link(0,-this.profile.thigh,0,upper,hip)
     const foot=link(0,-this.profile.shin,0,lower,knee)
     const toeAim=glide?.093+.114*hitch:line?.368+.358*(1-amount)+.37*drive:.278+.25*drive+.056*charge-.156*brace
     const toe=clamp(motor('foot',lerp(bend+toeAim+.039*flutter,.034+.037*hitch,landing),12.21,.739,.367),bend-.289,bend+.686)
     const boot=rot(toe,motor('footYaw',kneeYaw*.79+.056*side,13.6),motor('sole',kneeRoll*.52+.061*side*flutter,12.68))
     const ankle=leg.ankle.clone().lerp(foot,w)
     const pole=between(leg.hip,leg.knee).lerp(between(hip,knee),w)
     const floor=input?-.014-Math.max(0,a.altitude):-.003
     const footQ=leg.q.clone().slerp(boot,w)
     const support=V(0,1,0).applyQuaternion(footQ.clone().invert())
     const h=.064*support.y+.047*Math.abs(support.x)+Math.max(-.157*support.z,.064*support.z)+.019
     ankle.y=Math.max(floor+h,ankle.y)
     p[tag]={...leg,hip,ankle,knee:joint(hip,ankle,pole,this.profile.thigh,this.profile.shin,side,null,dt,floor+.075),q:footQ}
   }
   Object.assign(p,{base:origin,waist,chest,neck:top,head:crown,spineQ:spinal,hipsQ:pelvis,bodyQ:chestQ,neckQ,headQ})
   this.frame=updateLegs(p,this.frame,dt)
   this.handsNow=[0,1].map(i=>upperLimb(p,i,f,m,time,dt))
 }
 hands(p,t){
   if(!this.last)return
   for(const i of [0,1]){
     const ctrl=t[i],hand=this.handsNow[i]
     const initial=ctrl.point.clone().lerp((i?p.o:p.a).elbow,.162)
     ctrl.point=initial.lerp(hand.wrist,this.weight)
     ctrl.pole.lerp(hand.pole,this.weight).normalize()
     ctrl.close=lerp(ctrl.close,hand.close,this.weight)
     ctrl.away=1-this.weight*hand.action
   }
 }
 constrain(p,t){
   this.support=null
   if(!this.last)return
   const a=this.last
   if(!this.exiting&&a.attached&&a.mode==='swing'){
     const i=a.hand||0,m=this.handsNow[i],weight=this.weight*ramp(.663,.993,m.locked)
     this.support=solveSuspension(p,t,m.wrist,i,weight,this.body.load)
   }
   for(const i of [0,1]){
     const hand=this.handsNow[i],ctrl=t[i],arm=i?p.o:p.a
     if(this.body.glide)ctrl.point.lerp(hand.wrist,hand.action*.866*this.weight)
     // Keep enough bend for a stable pole. A straight elbow otherwise
     // changes bend side as the two circles become tangent.
     const delta=ctrl.point.clone().sub(arm.sh)
     delta.clampLength(.134,this.profile.upper+this.profile.lower-.0036)
     const wrist=arm.sh.clone().add(delta)
     ctrl.anatomy={...hand,wrist,locked:hand.locked>.992}
     ctrl.point.copy(wrist)
   }
 }
}
