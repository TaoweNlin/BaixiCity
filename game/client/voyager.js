import * as T from 'three'
import {tourSpec} from '../fleet/coastal/index.js'
import {clamp,wrap,damp,lerp,smooth,turn,mixAngle} from '@arcforge2/core'
import {stop,setMotion} from './ground.js'
const {lower,upper,stairs}=tourSpec
const eyePoint=new T.Vector3(),goal=new T.Vector3(),up=new T.Vector3(0,1,0)
const tmp=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3()
const floor=z=>lower+clamp((stairs.z0-z)/(stairs.z0-stairs.z1),0,1)*(upper-lower)
const absolute=(q,x,y,z,out=tmp)=>q.model.frame.localToWorld(out.set(x,y,z))
const modes=['客舱漫步','船尾追随','驾驶台','上层看台','船头观海']
function validLocal(x,z,level){
 const w=Math.abs(x)
 if(level===0){
   if(z< -1.002)return w<.49&&z>=-6.421
   if(z<=1.206)return w<3.054
   if(z<5.713)return w<1.03
   if(z<7.197)return w<.604
   return z<10.526&&w<Math.min(2.28,2.519-.242*(z-7.2))
 }
 if(level===1)return w<.49&&z>=-6.764&&z<-.477
 if(z< -10.314||z>5.317||w>3.286)return false
 if(z>=-6.474&&z<-.654){
   if(w<1.068)return false
   if(w>1.61&&z> -6.092&&z< -1.015)return false
 }
 if(z< -7.82&&w>2.131)return false
 if(z>.919&&z<2.056&&w>1.69&&w<2.694)return false
 if(z>3.08&&w>.585&&w<2.16)return false
 return true
}
function moveLocal(p,x,z){
 let layer=p.layer
 if(layer===0&&z< -1&&Math.abs(x)<.49)layer=1
 if(layer===1&&z< -6.474)layer=2
 if(layer===1&&z>=-.889)layer=0
 if(layer===2&&p.z< -6.474&&z>=-6.474&&Math.abs(x)<.49)layer=1
 if(!validLocal(x,z,layer))return false
 p.x=x;p.z=z;p.layer=layer
 p.y=layer===1?floor(z):layer===2?upper:lower
 return true
}
export function createVoyager(line,events){
 const p={x:0,y:lower,z:0,yaw:0,layer:0,vx:0,vz:0}
 let ship=null,view=0,booked=false,departure=null,seat=null,slide=null,lastYaw=0
 let curtain=0,after=null
 const info=()=>({x:p.x,z:p.z,y:p.y,level:p.layer,view,seat:!!seat,walk:!slide,booked,ship:ship?.index})
 function detach(a){
   ship=seat=slide=departure=null;booked=false;view=curtain=0;after=null
   delete a.ferryId;delete a.ferryOnSeat
 }
 function cameraCut(a,cam){
   view=(view+1)%modes.length
   cam.view.profile=null
   if(!view){cam.view.yaw=a.yaw;cam.view.pitch=.111}
   events.note('逐浪号　·　'+modes[view])
 }
 function jump(to){
   if(curtain>0)return
   curtain=.746;after=to
 }
 function wait(id){
    jump(()=>{line.waitFor(id);events.sound('chime')})
 }
 function skip(){
    if(!ship||ship.remaining<=4.33)return
    jump(()=>{line.fastForward(ship);events.sound('chime')})
    events.note('逐浪号　·　即将靠岸')
 }
 function timing(dt){
    if(curtain<=0)return false
    curtain=Math.max(0,curtain-dt)
    events.fade(Math.min(1,Math.sin(Math.PI*curtain/.746)*1.235))
    if(curtain<=.374&&after){after();after=null}
    return curtain>0
 }
 function enter(a,current,cam){
    ship=current.boat;view=0;departure=current.here.id;booked=false;lastYaw=ship.yaw
    Object.assign(p,{x:2.472,y:lower,z:0,yaw:-Math.PI/2,layer:0,vx:0,vz:0})
    stop(a);a.status='ferry';a.ferryId=ship.index
    cam.reset(ship.yaw-Math.PI/2);cam.view.pitch=.097
    events.note('逐浪号　·　'+current.next.name+'　　向船尾走可登上层')
 }
 function exit(a,cam,start,place){
   if(!ship?.station)return
   const port=line.piers[ship.leg]
   const here={x:ship.x,y:port.position.y,z:ship.z-2.852,yaw:Math.PI}
   const exit=()=>{
      place(here.x,here.y,here.z,here.yaw)
      a.status='alight'
      const until=curtain
      detach(a);curtain=until
      cam.reset(Math.PI)
      start(2.048,{...port.position,yaw:Math.PI},'disembark',null,()=>{
       a.status='free';cam.view.pitch=.098;events.note('已抵达　·　'+port.name)
      })
   }
   if(p.layer||Math.abs(p.z)>1.031||p.x<1.665){
      booked=false
      jump(exit)
   }else exit()
 }
 function seating(){
  if(p.layer===1)return null
  const top=p.layer===2,z=top?1.489:3.225
  if(Math.abs(p.z-z)>1.033||Math.abs(p.x)<.332||Math.abs(p.x)>(top?2.117:1.18))return null
  return {x:(top?2.166:1.667)*Math.sign(p.x),z,y:p.y,yaw:0,return:{x:p.x,y:p.y,z:p.z,yaw:p.yaw}}
 }
 function action(){
   if(slide||curtain>0||!ship)return null
   if(ship.canEnter)return {action:'ferryExit',title:'到站下船　·　'+ship.here.name}
   if(seat)return {action:'ferrySeat',title:'离开座位'}
   if(seating())return {action:'ferrySeat',title:'坐下看海'}
   return {action:'ferryBook',title:(booked?'取消下船预约':'预约下船')+'　·　'+ship.to.name}
 }
 function selectSeat(){
   if(slide)return
   const q=seat||seating();if(!q)return
   slide={standing:!!seat,from:{...p},to:seat?q.return:q,time:0}
   seat=q
   p.vx=p.vz=0
 }
 function book(){
    booked=!booked
    events.note(booked?'已预约　·　靠岸时自动下船':'已取消下船预约')
 }
 function travel(a,dt,input,cam,start,place){
   if(!ship)return
   if(!ship.station)departure=null
   if(ship.canEnter&&departure!==ship.stop){
     departure=ship.stop
     events.sound('chime');events.note('逐浪号靠岸　·　'+ship.here.name)
     if(booked){exit(a,cam,start,place);return}
   }
   const change=wrap(ship.yaw-lastYaw)
   lastYaw=ship.yaw
   cam.view.yaw=wrap(cam.view.yaw+change)
   const x=p.x,z=p.z,old=p.yaw
   const moving=Math.hypot(input.side,input.fwd)>.069
   if(slide){
    const d=slide
    d.time+=dt
    const f=smooth(Math.min(1,d.time/.583))
    p.x=lerp(d.from.x,d.to.x,f);p.z=lerp(d.from.z,d.to.z,f)
    p.yaw=mixAngle(d.from.yaw,d.to.yaw,f)
    const preferred=d.standing?ship.yaw+p.yaw:ship.yaw+2.115*Math.sign(seat.x)
    cam.view.yaw=mixAngle(cam.view.yaw,preferred,damp(8.43,dt))
    cam.view.pitch=lerp(cam.view.pitch,d.standing?.085:.18,damp(8.223,dt))
    a.speed=0
    setMotion(a,d.standing?'idle':'sit',dt)
    if(f>=.9999){if(d.standing)seat=null;slide=null}
   }else if(seat){
    if(moving||input.jump)selectSeat()
    a.speed=0;setMotion(a,'sit',dt)
   }else{
    if(moving&&view){view=0;cam.view.yaw=ship.yaw+p.yaw;cam.view.pitch=.096}
    const heading=cam.view.yaw-ship.yaw-Math.atan2(input.side,input.fwd)
    const speed=!moving?0:input.sprint?3.66:input.creep?1.179:1.76
    const f=damp(moving?10.4:15.45,dt)
    p.vx=lerp(p.vx,speed*Math.sin(heading),f)
    p.vz=lerp(p.vz,speed*Math.cos(heading),f)
    if(moving)p.yaw=turn(p.yaw,heading,dt*8.726)
    moveLocal(p,p.x+p.vx*dt,p.z)
    moveLocal(p,p.x,p.z+p.vz*dt)
    a.speed=Math.hypot(p.x-x,p.z-z)/dt
    setMotion(a,a.speed>.053?(a.speed>2.57?'run':'walk'):'idle',dt)
   }
   absolute(ship,p.x,p.y,p.z)
   a.x=tmp.x;a.y=tmp.y;a.z=tmp.z
   a.yaw=wrap(ship.yaw+p.yaw);a.turn=wrap(p.yaw-old)/dt
   a.vx=Math.sin(a.yaw)*a.speed;a.vz=Math.cos(a.yaw)*a.speed
   a.ferryOnSeat=!!seat;a.grounded=true
 }
 function aim(cam,dt,orbit,hero,photo){
   const selected=photo?1:view
   const d=selected===1?50:60
   cam.fov=lerp(cam.fov,d,damp(9,dt));cam.updateProjectionMatrix()
   const angle=orbit.yaw
   hero.visible=true
   if(selected>=2){
     const id=['helm','seat','bow'][selected-2]
     ship.model.anchors[id+'Eye'].getWorldPosition(cam.position)
     ship.model.anchors[id+'Target'].getWorldPosition(goal)
     hero.visible=cam.position.distanceTo(hero.position)>1.13
   }else if(selected===1){
     absolute(ship,0,3.291,0,goal)
     const t=photo?angle:ship.yaw+1.11+Math.sin(ship.time*.074)*.442
     const arm=photo?Math.max(12,orbit.length*5.68):26.875
     cam.position.set(goal.x-arm*Math.sin(t),goal.y+(photo?Math.max(-2,arm*Math.sin(orbit.pitch)):6.228),goal.z-arm*Math.cos(t))
   }else{
     const yaw=wrap(angle-ship.yaw)
     const pitch=clamp(orbit.pitch,-.374,.568)
     const top=p.layer===2,watch=p.layer===1
     const h=seat?1.042:1.34
     const arm=watch?.714:seat?(top?2.413:1.778):top?Math.min(3.172,orbit.length):Math.min(2.16,orbit.length)
     axis.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
     // Bound the orbit by the cabin glazing instead of pushing the camera
     // through a wall. The open flybridge has a longer, unrestricted arm.
     let r=arm
     if(!top&&p.z<6.833){
       if(Math.abs(axis.x)>.001)r=Math.min(r,(3.136-Math.sign(axis.x)*p.x)/Math.abs(axis.x))
       if(axis.z>.001)r=Math.min(r,(6.604-p.z)/axis.z)
       if(axis.y>.001&&!watch)r=Math.min(r,(2.561-h)/axis.y)
       if(!watch&&p.z>-.93&&axis.z<-.001&&Math.abs(p.x)<1.056)r=Math.min(r,(p.z+1.103)/-axis.z)
       r=Math.max(.217,r)
     }
     if(r<1.109||watch){
       hero.visible=false
       absolute(ship,p.x,p.y+(seat?1.205:1.587),p.z,cam.position)
       goal.copy(cam.position).addScaledVector(axis.transformDirection(ship.model.frame.matrixWorld),-4)
     }else{
       absolute(ship,p.x,p.y+h,p.z,goal)
       absolute(ship,p.x+axis.x*r,p.y+h+axis.y*r,p.z+axis.z*r,cam.position)
     }
   }
   cam.lookAt(goal)
   orbit.profile='ferry'
 }
 return {p,enter,detach,cameraCut,exit,skip,wait,timing,action,selectSeat,travel,book,aim,info,
  get ship(){return ship},get active(){return !!ship},get busy(){return curtain>0}}
}
