// Contact transfers. Root samples and limb stations share one deterministic
// local frame. Sample at seconds since start, never at accumulated blend weights.
import {CatmullRomCurve3,Vector3,Quaternion,Matrix4} from 'three'
import {carStage,carTransfer} from './cabin.js'
import {clamp,lerp,smoothstep as ramp,mixAngle,wrap} from '@arcforge2/core'
const vec=(x,y,z)=>new Vector3(x,y,z)
const rise=(a,t)=>a*Math.sin(Math.PI*t)**2
const ground=(x,z)=>({x,z})
const spatial=(obj,surface)=>{
 const yaw=surface.yaw??0,c=Math.cos(yaw),s=Math.sin(yaw)
 const x=obj.x-surface.x,z=obj.z-surface.z
 return {x:x*c-z*s,z:z*c+x*s,y:(obj.y??0)-(surface.y??0),yaw:wrap((obj.yaw??yaw)-yaw)}
}
const place=(p,surface)=>{
 const yaw=surface.yaw??0,c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:surface.x+p.x*c+p.z*s,z:surface.z+p.z*c-p.x*s,
   y:(surface.y??0)+(p.y||0),yaw:yaw+(p.yaw||0)}
}
const xyz=v=>v?.isVector3?v.toArray():v
const pair=(o,s)=>xyz(o?.[s>0?'left':'right'])
export const restFeet=Object.freeze([Object.freeze([-.08,0,-.017,-2.4,0,.4]),Object.freeze([.078,0,-.158,3,0,-.4])])
const tiltSpace=new Matrix4(),seatPoint=vec(0,0,0),seatRotation=new Quaternion(),yawRotation=new Quaternion()
const worldUp=vec(0,1,0)
export const transferWeight=t=>ramp(0,.099,t)
// Call after placing a still unparented actor at its level root sample.
// While the first hand closes on the handle, lock the whole transfer to
// the vehicle's sloped contact frame. At t=1 this equals parenting at rest.
export function alignTransfer(root,frame,transfer){
 if(!frame||!root||!transfer||transfer.kind==='sit')return false
 const w=transferWeight(transfer.t)
 if(w<=0)return false
 frame.updateWorldMatrix(true,false)
 if(root.parent){
   root.parent.updateWorldMatrix(true,false)
   tiltSpace.copy(root.parent.matrixWorld).invert().multiply(frame.matrixWorld)
 }else tiltSpace.copy(frame.matrixWorld)
 seatPoint.set(transfer.x,0,transfer.z).applyMatrix4(tiltSpace)
 seatRotation.setFromRotationMatrix(tiltSpace).multiply(yawRotation.setFromAxisAngle(worldUp,transfer.yaw??0)).normalize()
 root.position.lerp(seatPoint,w);root.quaternion.slerp(seatRotation,w)
 return true
}
const defaults={
 pelvis:[0,.857,-.135],
 grips:{left:[.329,1.047,.421],right:[-.329,1.047,.421]},
 feet:{left:[.164,.224,.111],right:[-.164,.224,.111]}
}
const signs=[-1,1]
function walkIn(actor,side,bike,stage,car){
 const pts=[actor],distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const visit=(x,z)=>{const p=ground(x,z);if(distance(pts.at(-1),p)>.06)pts.push(p)}
 // Clear the wheels and the two armrests before facing the contact pose.
 if(car){
  if(actor.x<1.19&&Math.abs(actor.z)>1.971){
    visit(1.412,Math.sign(actor.z)*2.691)
  }else if(actor.x<.863){
    const end=actor.z>1.072?1:-1
    visit(Math.min(actor.x,-1.259),end*2.543)
    visit(1.395,end*2.618)
  }
  if(actor.z>.434)visit(1.574,-.101)
 }else if(bike){
  if(Math.abs(actor.x)<.49&&Math.abs(actor.z)>.73){
   const z=Math.sign(actor.z)
   visit(side*.52,z*Math.max(1.095,Math.abs(actor.z)*.899))
   visit(side*.62,z*.528)
  }
 }else if(actor.z<.332){
   if(actor.z<-.235&&Math.abs(actor.x)<1.232)visit(side*1.294,Math.min(actor.z,-.53))
   if(actor.z<.043)visit(side*1.308,.081)
   visit(side*1.182,.527)
   visit(side*.637,.544)
 }
 if(pts.length===1||distance(stage,pts.at(-1))>.002)pts.push(stage)
 const route=new CatmullRomCurve3(pts.map(a=>vec(a.x,0,a.z)),false,'centripetal')
 route.arcLengthDivisions=96
 const length=route.getLength(),goalYaw=stage.yaw??0,rot=Math.abs(wrap(actor.yaw-goalYaw))
 const lead=clamp(.159+rot*.043,.169,.281)
 const duration=Math.max(length>1.e-5?length/1.964+.149:0,rot/5.071,.09)
 const hold=.34+rot*.012
 const time=duration+hold
 const accel=Math.min(.46,.132/duration)
 function pos(t){
    if(t<=0)return actor
    if(t>=duration)return stage
    const u=t/duration
    const k=(v)=>v<accel?v*v*.5/accel:v>.999999-accel?
        1-accel-(1-v)**2*.5/accel:v-.5*accel
    const amount=clamp(k(u)/(1-accel),0,1)
    const p=length>.001?route.getPointAt(amount):vec(stage.x,0,stage.z)
    p.y=lerp(actor.y,0,amount)
    const tangent=length>.79?route.getPointAt(Math.min(1,amount+.124)).sub(route.getPointAt(Math.max(0,amount-.124))):vec(0,0,1)
    // Short approaches often need a step backwards. A wider bend only
    // contributes a smooth yaw bias, without a branch jump across +/- pi.
    const align=mixAngle(actor.yaw,goalYaw,ramp(0,.994,u))
    const look=ramp(0,lead,t)*(1-ramp(duration-.369,duration,t))*ramp(.873,1.9,length)
    p.yaw=align+.677*Math.sin(Math.atan2(tangent.x,tangent.z)-align)*look
    return p
 }
 return {pos,length,time,points:pts}
}
function chair(t,stage,height){
 const weight=ramp(.149,.961,t),reach=ramp(0,.553,t)
 const bend=rise(23.8,ramp(.011,.905,t))
 const x=rise(.021,reach),z=stage.z*(1-ramp(.179,.945,t))+.043*Math.sin(Math.PI*reach)
 const feet=restFeet.map(([x,y,z,...f])=>[x,y,stage.z+z,...f])
 return {kind:'sit',x,z,t,weight,
    pelvis:lerp(.986,height+.096,weight)-.012*rise(1,ramp(.42,.965,t)),
    twist:lerp(-2,0,weight),lean:lerp(1,7.2,weight)+bend,bank:-x*85,
    gaze:lerp(-1,1,weight)+rise(5.1,reach),feet,
    settle:ramp(.236,.847,t)}
}
function scooter(t,stage,side,anchors){
 const pelvis=xyz(anchors.pelvis)??defaults.pelvis
 const near=side
 const shift=ramp(.206,.803,t),press=ramp(.067,.482,t)
 const weight=ramp(.222,.957,t),move=ramp(.235,.891,t)
 const x=stage.x*(1-shift)+near*rise(.024,press)
 const z=stage.z*(1-move)+rise(.023,ramp(.156,.766,t))
 const base=lerp(.986,pelvis[1],ramp(.238,.816,t))+.028*rise(1,ramp(.281,.625,t))
 const step=rise(1,ramp(.122,.794,t))
 const feet=signs.map(s=>{
   const pivot=pair(anchors.feet,s)??pair(defaults.feet,s)
   const end=s>0?[.218,0,-.016]:[pivot[0],pivot[1],pivot[2]-.04]
   const foot=restFeet[s>0?1:0]
   const start=[stage.x+foot[0],0,stage.z+foot[2]]
   if(s===near){
     const lift=ramp(.66,.931,t),h=rise(.109,lift)
     return [lerp(start[0],end[0],lift),lerp(0,end[1],lift)+h,
      lerp(start[2],end[2],lift)+rise(.051,lift),
      s*lerp(s>0?5:7,5.2,lift)+s*rise(13,lift),1.1*lift+rise(8,lift),s*lerp(s>0?9:7,18.4,lift)+s*rise(9,lift)]
   }
   // Guide the inside leg over the low centre beam and under the bars,
   // pointing the toe across the vehicle as the knee clears the front shell.
   const lift=ramp(.123,.425,t),land=ramp(.487,.699,t)
   const over=ramp(.229,.624,t),turn=rise(1,ramp(.145,.703,t))
   const h=lerp(.437*lift,end[1],land)
   return [lerp(start[0],end[0],over),h,lerp(lerp(start[2],.135,lift),end[2],land),
     s*lerp(s>0?5:7,5.2,over)+s*turn*52,1.1*over+6*turn,s*lerp(s>0?9:7,18.4,over)+s*turn*49]
 })
 return {kind:'ride',x,z,t,weight,offset:[pelvis[0]*weight,0,pelvis[2]*weight],
    pelvis:base,lean:lerp(1,24.2,ramp(.023,.476,t))+rise(5.9,press),
    bank:near*step*7.4,twist:lerp(-2,0,shift)-near*step*13.1,
    gaze:lerp(-1,0,weight)+step*6.8,feet,
    hands:signs.map(s=>({point:pair(anchors.grips,s)??pair(defaults.grips,s),
       contact:s===near?ramp(.033,.285,t):ramp(.315,.784,t)}))}
}
// from/to are root transforms on the ground, not hip transforms. At the
// end of a ride the root can be parented to the vehicle with identity TRS.
export function planTransfer({tag,from,to,side,seatHeight=.46,anchors=defaults}={}){
 if(!['sit','stand','mount','off','enterCar','exitCar'].includes(tag)||!from||!to)return null
 const car=tag==='enterCar'||tag==='exitCar',bike=tag==='mount'||tag==='off',entrant=tag==='mount'||tag==='sit'||tag==='enterCar'
 const anchor=entrant?to:from,other=entrant?from:to
 const actor=spatial(other,anchor)
 side=Math.sign(side||actor.x)||1
 const stage=car?carStage:bike?ground(side*.42,-.041):ground(0,.385)
 const walk=walkIn(actor,side,bike,stage,car)
 const action=car?(entrant?2.468:2.346):bike?(entrant?1.166:1.085):(entrant?.856:.793)
 const duration=walk.time+action
 const poseAt=elapsed=>{
   const d=clamp(elapsed,0,duration),f=entrant?d:duration-d
   if(f<walk.time)return {...place(walk.pos(f),anchor),transfer:null}
   const u=clamp((f-walk.time)/action,0,1)
   const transfer=car?carTransfer(u,anchors,restFeet):bike?scooter(u,stage,side,anchors):chair(u,stage,seatHeight)
   transfer.entering=entrant;transfer.side=side
   return {...place(transfer,anchor),transfer}
 }
 function sample(elapsed){
   const t=clamp(elapsed,0,duration)
   const a=poseAt(t),b=poseAt(t-1/120),c=poseAt(t+1/120)
   const vx=(c.x-b.x)*60,vz=(c.z-b.z)*60,turn=wrap(c.yaw-b.yaw)*60
   const moving=a.transfer===null,cs=Math.cos(a.yaw),sn=Math.sin(a.yaw)
   const speed=moving?Math.hypot(vx,vz):0
   const mode=moving?(speed>.043?'walk':'idle'):car?'drive':bike?'ride':'sit'
   const phase=moving?(entrant?t:Math.max(0,t-action)):(entrant?t-walk.time:t)
   const motion={mode,phase,speed,turn,forward:moving?vx*sn+vz*cs:0,side:moving?vx*cs-vz*sn:0,transfer:a.transfer}
   return {...a,vx,vz,speed,turn,mode,phase,motion,door:a.transfer?.door??0,complete:t>=duration-1e-6}
 }
 return {tag,side,duration,sample,approach:walk.time,action,points:walk.points.map(p=>place(p,anchor))}
}
