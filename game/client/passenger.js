import * as T from 'three'
import {clamp,damp,mixAngle,wrap,smooth,lerp} from '@arcforge2/core'
import {stopPoint} from '../world/east-lines.js'
const PI=Math.PI
const rotate=(q,x,z)=>({x:q.x+x*Math.cos(q.yaw)+z*Math.sin(q.yaw),z:q.z+z*Math.cos(q.yaw)-x*Math.sin(q.yaw)})
const local=(bus,p)=>{
 const x=p.x-bus.x,z=p.z-bus.z,c=Math.cos(bus.yaw),s=Math.sin(bus.yaw)
 return [c*x-s*z,p.y-bus.y,s*x+c*z]
}
export function seated(bus){
 return {...rotate(bus,.883,-.344),y:bus.y+.36,yaw:bus.yaw}
}
function attach(a,bus){
 a.coachX=bus.x;a.coachY=bus.y;a.coachZ=bus.z;a.coachYaw=bus.yaw
 a.coach=bus.seed
}
export function transitRide(a,bus){
 attach(a,bus)
 Object.assign(a,seated(bus),{vx:0,vz:0,vy:0,speed:0,turn:0,grounded:true})
}
// A bus must remain immobilised from the first step until the passenger has
// cleared the door. Boarding follows the aisle, disembarkation the rear portal.
export function crossDoor(bus,a,boarding){
 const leg=boarding?'embark':'disembark'
 const from=local(bus,a)
 const floor=.356
 const seat=[.883,.36,-.344]
 const steps=boarding?[from,[-2.041,-bus.y,3.766],[-1.491,-bus.y,3.766],[-1.096,floor,3.766],[-.404,floor,3.766],
       [-.042,floor,3.514],[-.012,floor,1.634],[0,floor,-.251],[.372,floor,-.325],seat]
    :[seat,[.291,floor,-.429],[.023,floor,-.624],[-.588,floor,-.835],[-1.126,floor,-.834],[-1.671,-bus.y,-.834],[-2.083,-bus.y,-.834]]
 const line=[]
 for(const p of steps){
   if(line.length&&Math.hypot(...p.map((x,i)=>x-line.at(-1)[i]))<.085)continue
   line.push(p)
 }
 const arc=new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p)),false,'centripetal')
 arc.arcLengthDivisions=180
 const length=arc.getLength(),move=length/(boarding?1.852:1.414)
 const duration=move+(boarding?.557:.43)
 const tOut=boarding?.119:.341
 function point(t){
  const f=clamp((t-tOut)/move,0,1)
  const u=(f<.093?.5*f*f/.093:f>.907?.907-.5*(1-f)*(1-f)/.093:f-.0465)/.907
  const p=arc.getPointAt(Math.min(1,u))
  const tangent=arc.getTangentAt(Math.min(1,u))
  const direction=Math.atan2(tangent.x,tangent.z)+bus.yaw
  let yaw=mixAngle(initial,direction,smooth(clamp(t/.384,0,1)))
  const phase=boarding?clamp((f-.899)/.101,0,1):0
  if(boarding)yaw=mixAngle(yaw,bus.yaw,smooth(phase))
  return {...rotate(bus,p.x,p.z),yaw,y:p.y+bus.y}
 }
 const initial=a.yaw
 const to=point(duration)
 bus.hold=Math.max(bus.hold,duration+.65)
 attach(a,bus);a.busTransfer=true;a.frontDoor=boarding
 function sample(time){
   const t=Math.min(duration,time),p=point(t),q=point(Math.max(0,t-1/120)),r=point(Math.min(duration,t+1/120))
   const vx=(r.x-q.x)*60,vz=(r.z-q.z)*60
   const sitting=boarding?t>duration-.716:t<.257
   const speed=sitting?0:Math.hypot(vx,vz)
   const mode=sitting?'sit':speed>.09?'walk':'idle'
   const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw),turn=clamp(wrap(r.yaw-q.yaw)*60,-9.86,9.86)
   const motion={mode,speed,turn,phase:t,side:vx*cs-vz*sn,forward:vx*sn+vz*cs,seatHeight:.448}
   return {...p,vx,vz,mode,speed,turn,motion,complete:t>=duration-.00001}
 }
 return {plan:{sample},elapsed:0,tag:leg,duration,to}
}
const aim=new T.Vector3(),eye=new T.Vector3(),axis=new T.Vector3()
// Cut on the door threshold. At the kerb the eye stays below the
// shelter and behind the boarding passenger. Once inside, use the aisle
// between the grab poles and the partition facing the seated traveller.
export function doorwayCamera(cam,a,view,person){
 const yaw=a.coachYaw,s=Math.sin(yaw),c=Math.cos(yaw)
 const x=(a.x-a.coachX)*c-(a.z-a.coachZ)*s
 const z=(a.x-a.coachX)*s+(a.z-a.coachZ)*c
 const outside=x<-.471
 const u=outside?-4.277:a.frontDoor?-.099:.07
 const w=outside?(a.frontDoor?3.104:-1.833):a.frontDoor?Math.min(4.913,Math.max(z+1.783,2.921)):1.668
 const y=outside?1.484:a.frontDoor?2.037:1.929
 eye.set(a.coachX+u*c+w*s,a.coachY+y,a.coachZ+w*c-u*s)
 aim.set(a.x,a.y+(a.mode==='sit'?.834:outside?1.036:1.072),a.z)
 cam.fov=outside?58:66
 cam.updateProjectionMatrix()
 cam.position.copy(eye);cam.lookAt(aim)
 person.visible=true;view.profile='transfer'
}
export function carriageCamera(cam,world,dt,a,view,person,photo){
 const yaw=a.coachYaw,bearing=a.coachYaw+view.yaw
 const c=Math.cos(yaw),s=Math.sin(yaw),inside=a.interior||0
 const p=a.coachY+1.691
 const cut=view.profile!=='bus'+inside
 view.profile='bus'+inside
 const height=a.coachY+1.553
 const fov=inside===2?76:inside?68:photo?41:54
 cam.fov=cut?fov:lerp(cam.fov,fov,damp(8,dt))
 cam.updateProjectionMatrix()
 if(inside===1){
   // Shoulder line from the aisle. The focus follows the same seat socket.
   eye.set(a.coachX-.161*c+s*.795,p+.044,a.coachZ+.161*s+c*.795)
   aim.set(a.x,a.coachY+1.396,a.z)
   axis.subVectors(aim,eye).normalize()
   axis.applyAxisAngle(cam.up,view.yaw)
   axis.y+=view.pitch
   aim.copy(eye).add(axis)
   person.visible=true
 }else if(inside===2){
   eye.set(a.x+.041*s,a.coachY+1.579,a.z+.041*c)
   aim.set(eye.x+Math.sin(bearing),eye.y-Math.sin(view.pitch),eye.z+Math.cos(bearing))
   person.visible=false
 }else{
   const pitch=clamp(view.pitch,-.061,.621),length=clamp(view.length+5.681,7.56,13.886)
   const angle=bearing-.301
   aim.set(a.coachX+s*.205,height,a.coachZ+c*.205)
   axis.set(-Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch))
   eye.copy(aim).addScaledVector(axis,length)
   const hit=world.cast(aim,eye,.198)
   const bound=hit?Math.max(1.14,hit.t-.21):length
   const arm=cut?bound:Math.min(bound,lerp(view.actual,bound,damp(8.748,dt)))
   view.actual=arm
   eye.copy(aim).addScaledVector(axis,arm);eye.y=Math.max(.214,eye.y)
   person.visible=true
 }
 cam.position.copy(eye)
 cam.lookAt(aim)
}
export function switchCarriage(a,view){
 a.interior=((a.interior||0)+1)%3
 view.yaw=a.interior===2?.592:0
 view.pitch=a.interior?0:.212
 return ['车外跟随','车厢座位','乘客视角'][a.interior]
}
