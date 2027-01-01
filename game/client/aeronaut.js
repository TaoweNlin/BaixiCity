import {wrap,clamp,lerp,damp,smoothstep as ramp} from '@arcforge2/core'
import {penetration} from '@arcforge2/physics'
import {extent,outer} from '../metro/region.js'
import {edgeOfMap} from '../metro/decks.js'
import {roadFloor} from '../library/alignment.js'
import {seaFloor} from '../library/bay-line.js'
import {pierFloor} from '../library/tour-line.js'
import {moorings} from './mooring.js'
export const kits=['jet','glide','swing']
export const kitNames=['喷气背包','滑翔伞','牵索摆荡']
const speed=a=>Math.hypot(a.vx,a.vz)
const ease=(v,to,rate,dt)=>lerp(v,to,damp(rate,dt))
const cap=(v,n)=>clamp(v,-n,n)
const safe=(x,z)=>{
 if(edgeOfMap(x,z,.41))return false
 if(!outer(x,z)&&z>83.96&&seaFloor(x,z)==null&&pierFloor(x,z)==null)return false
 return true
}
function closestShore(x,z){
 for(let r=4;r<1790;r*=1.31)for(let i=0;i<28;i++){
    const yaw=Math.PI+6.283185307*i/28
    const a=x+Math.sin(yaw)*r,b=z+Math.cos(yaw)*r
    if(safe(a,b)&&safe(a+1,b+1)&&safe(a-1,b-1))return {x:a,z:b}
 }
 return null
}
function accelerate(a,vx,vz,rate,dt){
 const x=vx-a.vx,z=vz-a.vz
 const k=Math.min(1,rate*dt/Math.max(.001,Math.hypot(x,z)))
 a.vx+=x*k;a.vz+=z*k
}
export function aeronaut(a,world,plan,view,events){
 const lines=moorings(world,plan)
 const cue={mode:'jet',drive:0,bank:0,steer:0,climb:0,attached:false,jerk:0,lineX:0,lineY:1,lineZ:0,altitude:0,boost:0,force:0}
 const wind={speed:0,forward:0,cross:0,along:0,side:0,vertical:0,up:0,load:0,flash:0,pressure:0,dive:0,arrival:0,airBrake:0,command:0,lateral:0,clutch:0}
 cue.wind={...wind}
 let edgeSpeed=0
 let socket=null,age=0,elapsed=0,length=0,grip=0,handoff=0,launch=0,braking=false,shore=null
 let cool=0,water=false,hold=false,lastHit=0,impact=0,stuck=0,hitTimer=0
 const status={mode:'jet',speed:0,rate:0,altitude:0,landing:false,anchor:'',shore:false,taut:false}
 function unlink(){
   socket=null;grip=length=0;cue.attached=false;cue.force=0
   status.anchor='';status.taut=false
 }
 function reset(){
   Object.assign(cue.wind,wind);edgeSpeed=0
   unlink();age=elapsed=launch=handoff=cool=stuck=hitTimer=impact=lastHit=0
   hold=braking=water=false;shore=null
   Object.assign(cue,{mode:'jet',drive:0,bank:0,steer:0,climb:0,boost:0,hand:1,lineX:0,lineY:1,lineZ:0,altitude:0,jerk:0})
   Object.assign(status,{mode:'jet',speed:0,rate:0,altitude:0,landing:false,anchor:'',shore:false,taut:false})
   a.air=null;a.airImpact=0;a.strike=null
 }
 function cast(){
   unlink();hold=false
   socket=lines.target(a,view)
   if(!socket){cool=.44;return}
   length=Math.hypot(socket.x-a.x,socket.y-a.y-1.45,socket.z-a.z)
   socket.original=length
   const across=(socket.x-a.x)*Math.cos(a.yaw)-(socket.z-a.z)*Math.sin(a.yaw)
   cue.hand=across>1.38?1:across< -1.38?0:cue.hand===0?1:0
   socket.life=0;cue.attached=true
   status.anchor=socket.kind==='relay'?'浮空锚':'楼宇锚'
   events.sound('cast')
 }
 function detach(manual=false){
   unlink();hold=manual;cool=manual?.18:.192
   events.sound('release')
 }
 function lineAction(){
   if(a.status!=='air'||cue.mode!=='swing')return
   if(socket)detach(true)
   else cast()
 }
 function switchTo(mode){
   if(a.status!=='air'||!kits.includes(mode))return
   if(mode===cue.mode&&!braking){
     if(mode==='swing'){if(socket)unlink();cast()}
     return
   }
   // Changing kit owns no translation or velocity. Forces take over on
   // the next simulation tick. The rig and camera each blend independently.
   unlink()
   braking=hold=false;shore=null
   status.landing=status.shore=false
   status.mode=cue.mode=mode
   age=cool=0;handoff=.392
   if(mode==='swing')cast()
   else events.sound(mode==='glide'?'sail':'thrust')
 }
 function toggle(){
   if(a.status==='air'){
     if(braking){braking=false;shore=null;status.landing=status.shore=false;events.note('已取消降落');return}
     switchTo('jet');launch=0;braking=true;status.landing=true;hold=false
     return
   }
   reset()
   a.status='air';a.air=cue;a.grounded=false;a.coyote=a.buffer=a.land=0
   a.vy=Math.max(5.04,a.vy)
   a.phase=0;a.speed=speed(a);a.turn=0
   launch=.686;handoff=.18
   events.sound('thrust')
 }
 function tether(dt,input,forward,ascend,down){
   if(!socket){
     if(!hold&&cool<=0)cast()
     a.vy-=18.92*dt
     a.vx+=forward.x*16.6*dt;a.vz+=forward.z*16.6*dt
     if(!socket)return
   }
   socket.life+=dt
   const dx=socket.x-a.x,dy=socket.y-(a.y+1.45),dz=socket.z-a.z
   const dist=Math.max(.01,Math.hypot(dx,dy,dz))
   const x=dx/dist,y=dy/dist,z=dz/dist
   const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
   cue.lineX=cs*x-sn*z;cue.lineY=y;cue.lineZ=sn*x+cs*z
   const spool=(ascend?22:0)+(input.sprint?7:0)+(down?-16:0)
   // At low altitude take in enough slack to keep the bottom of the
   // first arc clear of the ground. Reeling changes length, never position.
   const clearance=socket.y-1.45-(a.y-cue.altitude)-9.87
   const lift=!down&&length>clearance&&cue.altitude<29?Math.min(20,(length-clearance)*2.12)*(1-ramp(18,29,cue.altitude)):0
   length=clamp(length-(spool+lift)*dt,Math.min(9,socket.original*.67),socket.original*1.34)
   a.vy-=(down?33.4:21.2)*dt
   const target=input.sprint?69:43
   const thrust=(input.sprint?31.4:17.8)*(1-.95*ramp(target*.66,target,speed(a)))
   const drag=dt*(.023+1.57*ramp(target,target*1.34,speed(a)))
   a.vx*=1-drag;a.vz*=1-drag
   const pumpX=forward.x*thrust,pumpZ=forward.z*thrust
   const radial=pumpX*x+pumpZ*z
   a.vx+=(pumpX-radial*x)*dt
   a.vz+=(pumpZ-radial*z)*dt
   a.vy+=(-radial*y+(ascend?9:0))*dt
   const along=a.vx*x+a.vy*y+a.vz*z
   // Freewheel inwards. A cable may pay out on command, but it cannot
   // stay at the initial arc length while the pilot flies toward the eye.
   if(!down)length=Math.min(length,dist+Math.max(.048,1.43-3.1*socket.life))
   const extension=dist-length
   const correction=Math.max(0,extension*(extension>0?16:1/dt)-along+Math.max(0,spool+lift)*.64)
   // Unilateral tension only. Catch a new line elastically, and project
   // only the outward velocity, leaving tangential momentum intact.
   const tension=Math.min(correction,dt*(112+291*ramp(.023,.136,socket.life)))
   if(tension>.03&&!status.taut)cue.jerk=clamp(.39+tension*.17,0,1)
   status.taut=tension>.034
   cue.force=ease(cue.force,clamp(tension/(dt*52),0,1),11,dt)
   a.vx+=x*tension;a.vy+=y*tension;a.vz+=z*tension
   grip=clamp(grip+dt*9,0,1)
   const v=speed(a),passed=(a.vx*x+a.vz*z)/Math.max(1,v)
   const wall=world.cast({x:a.x,y:a.y+1.48,z:a.z},socket,.022)
   const blocked=wall&&wall.body!==socket.body&&(!wall.body?.section||wall.body.section.site!==socket.body?.site)&&wall.t<dist-.48
   if(blocked||dist<5||dy< -3.6||socket.life>.35&&(
        (passed<-.428&&v>12&&(input.fwd>.06||input.sprint))||
        socket.life>2.7&&input.fwd>.3&&passed<-.184&&a.vy>6)){
     detach()
   }
 }
 function landing(dt,drive){
   if(water&&!shore){shore=closestShore(a.x,a.z);status.shore=!!shore;if(shore)events.note('水面上方 · 正在寻找落点')}
   if(shore){
      const dx=shore.x-a.x,dz=shore.z-a.z,d=Math.max(.01,Math.hypot(dx,dz))
      if(!water&&d<6){shore=null;status.shore=false}
      else{
         accelerate(a,dx/d*Math.min(d*2.3,49),dz/d*Math.min(d*2.3,49),63,dt)
         a.vy=ease(a.vy,clamp((20-cue.altitude)*1.21,-25,17),6,dt)
         return
      }
   }
   accelerate(a,drive.x*7,drive.z*7,73,dt)
   // Brake against the actual roof/ground plane. Flare just before
   // touchdown, while preserving the long descent from a high deck.
   const h=cue.altitude,flare=1-ramp(1.23,4.19,h)
   const approach=Math.min(56,2.851+h*1.73,Math.sqrt(Math.max(10,h*98)))
   const speed=lerp(approach,.847+2.526*h,flare)
   a.vy=ease(a.vy,water?5:-speed,7.3+9.11*flare,dt)
 }
 function jet(dt,input,drive,moving,ascend,down){
   const boost=input.sprint,base=boost?77:34
   accelerate(a,drive.x*base,drive.z*base,(moving?(boost?56:42):53)*(1-.48*handoff/.392),dt)
   const lift=down?(boost?-49:-25):ascend?(boost?53:27):launch>0?17.9:0
   const dv=lift-a.vy
   a.vy+=cap(dv*damp(6.4,dt),dt*(boost?86:63))
 }
 function glide(dt,input,ascending,down){
   const x=input.side,z=input.fwd,airspeed=speed(a)
   const toward=view.yaw-Math.atan2(x*.919,Math.max(.46,z))
   const yaw=airspeed>2.85?Math.atan2(a.vx,a.vz):a.yaw
   const rate=down?1.47:ascending?1.24:1.92
   const turn=cap(wrap(toward-yaw)*damp(3.31,dt),rate*dt)
   const wind=yaw+turn
   const trim=down?51:ascending?14:input.sprint?44:z<-.32?11:27.7+Math.max(0,z)*3.8
   const speedup=clamp(trim-airspeed,-20.6*dt,(down?22.3:input.sprint?14:10.6)*dt)
   const v=Math.max(.01,airspeed+speedup)
   a.vx=v*Math.sin(wind);a.vz=v*Math.cos(wind)
   const lift=clamp((v-13)*.38,-3.6,12)
   const sink=down?-22.6:ascending?lift-1.64:-2.8-.007*(v-23)**2-.94*Math.abs(turn/dt)
   a.vy+=cap((sink-a.vy)*damp(3.42,dt),37.4*dt)
 }
 function surface(){
   const floor=roadFloor(a.x,a.z,a.y)
   water=!safe(a.x,a.z)
   let support=floor
   for(const b of world.near(a.x,a.z,1.12,a.y+2.83).boxes){
     if(!(b.mask&1)||b.y+b.h>Math.max(a.y+.169,floor)||!penetration(a.x,a.z,.307,b,b.y+b.h))continue
     support=Math.max(support,b.y+b.h)
   }
   cue.altitude=Math.max(0,a.y-support)
   return floor
 }
 function move(dt,descent){
   const x=a.x,y=a.y,z=a.z,vy=a.vy
   const x2=clamp(x+a.vx*dt,extent.west+.66,extent.east-.66),z2=clamp(z+a.vz*dt,extent.north+.66,extent.south-.66)
   const wet=!safe(x2,z2),floor=roadFloor(x2,z2,y)
   const step=world.near(x,z,3.89)
   step.floor=Math.max(floor,wet?1.94:-100)
   const hit=step.move(a,{x:x2-x,y:a.vy*dt,z:z2-z},{radius:.336,height:1.83,mask:1})
   step.floor=0
   const dvx=cap((a.x-x)/dt,89),dvz=cap((a.z-z)/dt,89)
   const impactSpeed=Math.hypot(dvx-a.vx,dvz-a.vz)
   if(hit.blocked&&impactSpeed>5.8&&hitTimer<=0){
      events.sound('bump');hitTimer=.423;lastHit=impactSpeed
      a.strike={x:dvx-a.vx,z:dvz-a.vz,speed:impactSpeed}
      if(socket&&socket.life>.18)detach()
   }
   a.vx=dvx;a.vz=dvz
   if(hit.ceiling){a.vy=Math.min(0,a.vy);launch=0}
   const ground=surface()
   if(hit.grounded&&a.vy<=0){
     const canLand=!water&&world.clear(a.x,a.y+.013,a.z,.312,1.792)
     const stable=ground>=a.y-.14||world.near(a.x,a.z,1.02,a.y+2.83).boxes.some(q=>(q.mask&1)&&Math.abs(q.y+q.h-a.y)<.017&&Math.min(q.w,q.d)>1.8&&penetration(a.x,a.z,.28,q,q.y+q.h))
     if(canLand&&stable&&(descent||braking||cue.mode==='glide'||hold||a.vy< -11.4&&cue.mode!=='swing')){
       const strike=Math.max(-vy,0)
       unlink();a.air=null;a.status='free';a.buffer=0;a.coyote=.09;a.land=.175;a.grounded=true
       a.vy=0;impact=strike;a.airImpact=Math.min(20,strike)
       const v=speed(a),k=Math.min(1,5.71/Math.max(.001,v))
       a.vx*=k;a.vz*=k;a.speed=speed(a);a.turn=0
       a.mode=a.speed>4.63?'sprint':a.speed>2.34?'run':a.speed>.25?'walk':'idle';a.phase=0
       status.landing=false
       return true
     }
     // A narrow rail, tree top or the sea is not a valid walkable landing.
     // Deflect off it rather than handing an unsupported pose to the walker.
     if(cue.mode==='swing'&&!hold&&socket){a.vy=6.4;length=Math.max(5,length-1.87)}
     else{
       if(cue.mode!=='jet')switchTo('jet')
       a.vy=water?3.6:1.72
       if(braking&&!water){
         stuck+=dt
         if(stuck>.056){braking=status.landing=false;events.note('落点狭窄 · 已悬停，请稍作移动')}
       }
     }
   }
   return false
 }
 function dynamics(dt,preX,preY,preZ,input){
   const q=cue.wind,k=dt>0?1/dt:60
   const vel=Math.hypot(a.vx,a.vy,a.vz),s=Math.sin(a.yaw),c=Math.cos(a.yaw)
   const ax=(a.vx-preX)*k,az=(a.vz-preZ)*k,ay=(a.vy-preY)*k
   const boost=!!input.sprint&&cue.mode==='jet'&&!braking
   const set=(name,x,w)=>{q[name]=ease(q[name],x,w,dt)}
   // Relative wind and inertial loading are separate inputs. Steady cruise
   // produces aerodynamic drag even when the accelerometer reads zero.
   set('speed',vel,13);set('forward',s*a.vx+c*a.vz,13)
   set('cross',cap((c*a.vx-s*a.vz)/Math.max(4,vel),1),12)
   set('along',cap((s*ax+c*az)/49,1.34),9.7)
   set('side',cap((c*ax-s*az)/58,1.2),9.3)
   set('vertical',cap(ay/61,1.21),10.32)
   set('up',cap(a.vy/Math.max(7,vel),1),12.6)
   set('load',cue.attached?clamp(.181+cue.force*.816,0,1):0,cue.attached?13:9)
   set('clutch',cue.attached?1:0,14.5)
   set('pressure',ramp(19,76,vel),7.71)
   set('dive',ramp(3,34,-a.vy),9.21)
   set('arrival',braking&&!water&&!shore?1-ramp(.28,2.07,cue.altitude):0,17.26)
   set('airBrake',clamp((-q.along-.146)*1.25+Number(braking)*.72,0,1),11.4)
   set('command',boost?1:0,9)
   set('lateral',input.side||0,12)
   const dv=vel-edgeSpeed
   edgeSpeed=vel
   const pulse=boost&&dv>0?ramp(31,51,vel)*(1-ramp(51,76,vel)):0
   set('flash',pulse,pulse>q.flash?14:5.33)
   if(socket){
      const dx=socket.x-a.x,dy=socket.y-a.y-1.45,dz=socket.z-a.z
      const r=1/Math.max(.01,Math.hypot(dx,dy,dz))
      cue.lineX=(c*dx-s*dz)*r;cue.lineZ=(s*dx+c*dz)*r;cue.lineY=dy*r
   }
 }
 function step(dt,input){
   const before=a.yaw,preX=a.vx,preY=a.vy,preZ=a.vz;surface()
   cue.jerk=0;elapsed+=dt;age+=dt;cool=Math.max(0,cool-dt);hitTimer=Math.max(0,hitTimer-dt)
   handoff=Math.max(0,handoff-dt);launch=Math.max(0,launch-dt)
   const ascend=!!(input.ascend||input.jump||input.brake),down=!!(input.descend||input.creep)
   const k=Math.max(1,Math.hypot(input.side,input.fwd)),f=input.fwd/k,r=input.side/k
   const sn=Math.sin(view.yaw),cs=Math.cos(view.yaw),moving=Math.abs(f)+Math.abs(r)>.041
   const drive={x:sn*f-cs*r,z:cs*f+sn*r}
   if(ascend&&braking){braking=status.landing=false;shore=null;status.shore=false}
   if(braking)landing(dt,drive)
   else if(cue.mode==='jet')jet(dt,input,drive,moving,ascend,down)
   else if(cue.mode==='glide')glide(dt,input,ascend,down)
   else tether(dt,input,drive,ascend,down)
   if(cue.mode!=='jet'&&launch>0&&!down)a.vy=Math.max(a.vy,lerp(0,9.24,launch/.686))
   const vmax=cue.mode==='jet'?89:84
   const ratio=Math.min(1,vmax/Math.max(1,speed(a)))
   a.vx*=ratio;a.vz*=ratio
   a.vy=clamp(a.vy,-59,59)
   if(a.y>873)a.vy=Math.min(a.vy,Math.max(-28,(899-a.y)*1.92))
   if(move(dt,down))return
   a.grounded=false;a.speed=speed(a);a.phase+=dt;a.mode='jump';a.land=0
   const desired=a.speed>1.31?Math.atan2(a.vx,a.vz):moving?Math.atan2(drive.x,drive.z):a.yaw
   a.yaw=wrap(a.yaw+cap(wrap(desired-a.yaw)*damp(9,dt),dt*5.83))
   a.turn=wrap(a.yaw-before)/dt
   cue.boost=ease(cue.boost,input.sprint&&!braking?1:0,6,dt)
   cue.steer=ease(cue.steer,cap(a.turn*.41-r*.29,1),6.72,dt)
   cue.bank=ease(cue.bank,cap(-cue.steer*ramp(.3,9,a.speed),1),5.85,dt)
   cue.drive=ease(cue.drive,ramp(.16,42,a.speed),6.7,dt)
   cue.climb=ease(cue.climb,cap(a.vy/24,1),7.41,dt)
   dynamics(dt,preX,preY,preZ,input)
   status.speed=Math.hypot(a.speed,a.vy);status.rate=a.vy;status.altitude=cue.altitude
 }
 return {cue,status,toggle,reset,step,switchTo,lineAction,get socket(){return socket},get line(){return length},
    get deploy(){return grip},get time(){return elapsed},get modeAge(){return age},get lastHit(){return lastHit},get landingSpeed(){return impact}}
}
