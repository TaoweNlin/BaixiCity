// Drivers use the car's sprung local frame. All hard points are metres,
// all door angles are radians. Foot stations are the bottoms of the shoes.
import {Vector3} from 'three'
import {clamp,lerp,smoothstep as ramp} from '@arcforge2/core'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const load=v=>v?.isVector3?v.clone():V(...v)
const coords=v=>v?.isVector3?v.toArray():v
const up=V(0,1,0)
const curves=(time,rows)=>{
 const n=rows.length
 let i=1
 while(i<n-1&&time>rows[i][0])i++
 const a=rows[i-1],b=rows[i],h=b[0]-a[0],v=clamp((time-a[0])/h,0,1),w=1-v
 return b.slice(1).map((_,k)=>{
   k++
   const rate=i=>{
    if(i<=0||i>=n-1)return 0
    const u=rows[i-1],x=rows[i],y=rows[i+1]
    const from=(x[k]-u[k])/(x[0]-u[0]),to=(y[k]-x[k])/(y[0]-x[0])
    return from*to<=0?0:2*from*to/(from+to)
   }
   return lerp(a[k],b[k],v*v*(3-2*v))+h*w*v*(w*rate(i-1)-v*rate(i))
 })
}
const cabin={
 pelvis:[.407,.463,-.189],seat:[.407,.368,-.189],
 wheel:{center:[.407,.765,.325],axis:[0,.332,-.943],radius:.169,ratio:2.4,limit:1.03},
 grips:{left:[.576,.765,.325],right:[.238,.765,.325]},
 feet:{left:[.58,.215,.502],right:[.292,.221,.573]},brake:[.434,.241,.532],
 door:{hinge:[.911,.716,.723],outer:[.969,.841,-.484],inner:[.715,.684,-.145],angle:-1.058}
}
const DEG=Math.PI/180
const driver=anchors=>anchors?.wheel?anchors:cabin
// The animation engine takes ankle XZ and height above its rotated support
// plane. Target the ball of the boot at the forward nonslip rib. The heel
// remains clear of the footwell as the pressure moves from brake to gas.
function pedal(p,yaw,pitch,knee){
 const sn=Math.sin(pitch*DEG),cs=Math.cos(pitch*DEG)
 const run=.13*cs-.082*sn
 const sole=.083+Math.max(.144*sn,-.058*sn)
 const height=p[1]+.082*cs+.13*sn-sole
 return [p[0]-Math.sin(yaw*DEG)*run,height,p[2]-Math.cos(yaw*DEG)*run,yaw,pitch,knee]
}
function pedals(a,throttle=0,brake=0){
 const left=[...coords(a.feet.left)],ped=coords(a.feet.right),stop=coords(a.brake)
 const gas=clamp(+throttle||0,0,1),press=clamp(+brake||0,0,1)
 const change=ramp(.015,.794,press)
 const right=ped.map((x,i)=>lerp(x,stop[i],change))
 left[1]+=.033;left[2]+=.051
 right[1]+=.033+.044*Math.sin(Math.PI*change)+.018*(1-Math.max(gas,press));right[2]+=.051
 const pitch=lerp(-22.3+4.2*gas,-25.4+4.2*press,change)
 return [pedal(right,-6+12*change,pitch,-6+3*change),pedal(left,7,-16.6,4)]
}
export const carStage=Object.freeze({x:1.352,z:-.81,yaw:-1.24})
function curbFoot(k,rest){
 const {x,z,yaw}=carStage,s=Math.sin(yaw),c=Math.cos(yaw)
 const [a,b,d,e,f,g]=rest[k]
 return [x+a*c+d*s,b,z-a*s+d*c,e+yaw/DEG,f,g+yaw/DEG]
}
const pose=(a,seat,yaw,weight,other)=>{
 const p=coords(a.pelvis)
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const offset=[p[0]*weight,0,p[2]*weight]
 return {kind:'drive',yaw,weight,x:seat[0]-c*offset[0]-s*offset[2],z:seat[2]+s*offset[0]-c*offset[2],
   pelvis:seat[1],offset,anchor:a,...other}
}
export function drivePose(state,brake,throttle){
 const a=driver(state.anchors),p=coords(a.pelvis)
 const steer=clamp(state.steer??0,-.65,.65),turn=clamp(state.turn||0,-2,2)
 const load=Math.abs(steer)
 const feet=pedals(a,throttle,brake)
 // As one hand follows the wheel down, let the knees track away from the
 // descending sleeve without sliding either shoe off its pedal.
 const steerLoad=clamp(steer,-.432,.432)
 feet[0][5]-=steerLoad*(steerLoad<0?25:11)
 feet[1][5]-=steerLoad*(steerLoad<0?19:17)
 return pose(a,p,0,1,{t:1,door:0,feet,
   twist:steer*3.5,body:steer*11,lean:7+load*10+brake*3.6,
   bank:turn*1.4+steer*2.9,gaze:0,look:turn*4.3+steer*15,
   wheel:[1,1],outside:0,inside:0})
}
export function carTransfer(t,anchors,rest){
 const a=driver(anchors),[px,py,pz]=coords(a.pelvis)
 const pedal=pedals(a)
 // A. Turn into the pull and step clear of the door sweep.
 // B. Plant left, duck under the header and guide the right shoe over the sill.
 // C. Load the cushion, tuck the outside leg, pull the door, take the rim.
 const [x,y,z,yaw]=curves(t,[
  [0,carStage.x,.986,carStage.z,carStage.yaw],
  [.106,1.374,.867,-.787,-1.211],[.18,1.414,.913,-.889,-1.047],
  [.232,1.394,.921,-.832,-.781],[.288,1.348,.861,-.582,-.394],[.329,1.257,.777,-.421,-.22],[.367,1.207,.671,-.361,-.142],
  [.417,1.076,.584,-.286,-.082],[.503,.875,.512,-.213,.038],
  [.578,.758,.487,pz,.142],[.667,.665,py+.017,pz-.017,.108],
  [.742,.637,py+.009,pz-.011,.045],[.812,.564,py-.006,pz-.005,.022],[.857,.479,py-.007,pz-.003,.012],[.915,px,py,pz,0],[1,px,py,pz,0]])
 const [twist,body,lean,bank,look,gaze]=curves(t,[
   [0,-2,2,1,-1.5,-2,0],[.109,1,-3,23,0,1,12],
   [.174,0,6,19,4,4,17],[.239,0,4,8,0,3,5],[.309,-1,6,32,-8,7,15],
   [.364,-5,2,52,7,2,28],[.444,-4,-8,51,17,-7,24],
   [.539,9,10,40,4,5,15],[.619,7,15,25,-18,12,8],
   [.686,6,15,9,-18,20,0],[.743,4,9,3,-4,16,6],[.793,3,6,4,-6,9,10],
   [.836,1,6,11,-11,9,14],[.869,0,1,15,-7,1,10],[.953,0,0,7,0,0,0],[1,0,0,7,0,0,0]])
 const R=curbFoot(0,rest),L=curbFoot(1,rest)
 const right=curves(t,[
   [0,...R],[.317,...R],
   [.379,1.177,.136,-.357,-37,10,-41],
   [.449,.931,.341,.156,-23,5,-35],
   [.51,.7,.317,.275,-17,-5,-32],
   [.573,.442,.266,.347,-14,-14,-23],
   [.658,...pedal[0]],[1,...pedal[0]]])
 const left=curves(t,[
   [0,...L],[.174,...L],
   [.251,1.334,.126,-.436,-18,6,-5],
   [.331,1.211,0,-.125,9,0,13],[.643,1.211,0,-.125,9,0,13],
   [.7,1.151,.173,.075,6,12,13],
   [.76,.918,.341,.29,8,4,22],
   [.819,.720,.275,.37,11,-6,19],
   [.885,...pedal[1]],[1,...pedal[1]]])
 const door=(.985*ramp(.104,.291,t)-.354*ramp(.46,.675,t))*(1-ramp(.732,.938,t))
 return pose(a,[x,y,z],yaw,ramp(.351,.89,t),{
    t,door,feet:[right,left],twist,body,lean,bank,look,gaze,
    wheel:[ramp(.681,.905,t),ramp(.859,1,t)],
    outside:ramp(.006,.101,t)*(1-ramp(.153,.218,t)),
    inside:ramp(.534,.69,t)*(1-ramp(.836,.952,t))})
}
// Door contacts and rotating spokes are converted independently into root
// space so the same clip works with a parked coupe at any world heading.
export function cabinHand(action,state,i,point,axis,pole,squeeze){
 const {x,z,anchor:a,yaw,door}=action,k=i?'left':'right',sign=i?1:-1
 const wheel=a.wheel,bar=load(wheel.axis).normalize(),hub=load(wheel.center)
 const angle=clamp((state.steer||0)*wheel.ratio,-wheel.limit,wheel.limit)
 const local=v=>v.sub(V(x,0,z)).applyAxisAngle(up,-yaw)
 const orient=v=>v.applyAxisAngle(up,-yaw).normalize()
 let lock=0
 if(i&&(action.outside>0||action.inside>0)){
    const exterior=action.outside>0,style=exterior?'outer':'inner'
    const path=exterior?action.outside:action.inside
    const hinge=load(a.door.hinge),theta=a.door.angle*door
    const target=state[exterior?'doorGrip':'innerGrip']??load(a.door[style]).sub(hinge).applyAxisAngle(up,theta).add(hinge)
    point.lerp(local(load(target)),exterior?path:Math.max(path,ramp(.795,.836,action.t)))
    if(exterior){
       // Once the latch releases, carry the wrist around the rear edge
       // of the swinging panel before bringing the elbow back inboard.
       const sweep=Math.sin(Math.PI*ramp(.147,.219,action.t))**2
       point.addScaledVector(V(.067,.082,-.213).applyAxisAngle(up,theta-yaw),sweep)
    }
    axis.lerp(orient(V(0,0,1).applyAxisAngle(up,theta)),path).normalize()
    if(!exterior){
      const away=ramp(.836,.899,action.t)*(1-ramp(.899,.952,action.t))
      point.addScaledVector(V(-.053,.122,.036).applyAxisAngle(up,theta-yaw),away)
    }
    pole.lerp(V(.754,-1.026,-.187),path)
    squeeze=lerp(squeeze,exterior?.88:.993,path)
    lock=path
 }
 const drive=action.wheel[i]
 if(drive>0){
   const dynamic=state.anchors&&!state.anchors.wheel?null:state.grips?.[k]
   const grip=dynamic?load(dynamic):load(a.grips[k]).sub(hub).applyAxisAngle(bar,angle).add(hub)
   const tangent=grip.clone().sub(hub).cross(bar).multiplyScalar(sign)
   axis.lerp(orient(tangent),drive).normalize()
   const down=ramp(-.117,.137,hub.y-grip.y)
   point.lerp(local(grip),drive)
   const rest=1-ramp(.003,.127,Math.abs(hub.y-(dynamic?.y??grip.y)))
   pole.lerp(V(sign*(1.167+.624*down-.316*rest),-.969+1.367*down-.617*rest,-.44+.19*down),drive)
   squeeze=lerp(squeeze,1,drive)
   lock=lerp(lock,1,drive)
 }
 return {lock,squeeze}
}
