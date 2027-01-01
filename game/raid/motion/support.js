import {clamp,wrap,smoothstep as ease,lerp as mix,damp} from '@arcforge2/core'
import {Vector3} from 'three'
const V=(x,y,z)=>new Vector3(x,y,z),axis=V(0,1,0)
const sq=x=>x*x

// Contact points are authored in the body's base frame, NOT the active
// firing shoulder. The trailing knee receives the weight after a stop.
export function planLegs(c){
 const {lower,side,tall,sideAim,walk,bearing:b}=c
 const feet=[]
 const q=b.yaw,cs=Math.cos(q),sn=Math.sin(q)
 for(let j=0;j<2;j++){
   const sign=j?1:-1
   let x,z,yaw,pitch,pole,rear=0
   if(lower){
     const cross=ease(-.499,.499,-sign*side)
     const sit=(1-tall)*ease(.178,.916,Math.abs(side))*(1-c.stride)
     rear=cross*sit
     const width=mix(mix(.172,.136,cross),.147,walk)
     const advance=mix(mix(.213,.182,tall),mix(-.211,-.166,tall),cross)
     // Give the raised thigh a separate lane while the torso folds
     // forward to shoot over the top. Keep the kneeling leg anchored.
     const brace=(1-cross)*c.blind*(1-c.lateral)
     const l=sign*(width+.137*brace)-.038*sideAim*side
     const forward=mix(advance,.114+.104*b.moving,walk)
     x=.014*side+l*cs+forward*sn
     z=mix(.067,-.192,b.seat)+forward*cs-l*sn+.01*sideAim+.046*tall
     // For a centre pivot the two final heel stations nearly coincide
     // with the starting ones. Hold the lanes, change load heel to toe.
     const turn=(1-ease(.677,.992,Math.abs(side)))*(1-c.stride)*(1-b.seat)
     const centred=(1-ease(.035,.796,Math.abs(side)))*(1-c.stride)*(1-b.seat)
     x=mix(x,-(.254-.038*centred)*sign,turn)
     z=mix(z,.069,turn)
     yaw=q+sign*mix(mix(.269,.038,cross),.113,centred)
     pitch=.008+1.186*rear+.169*cross*tall+walk*(.063+.031*cross+.036*b.moving)*(1-tall)
     pole=V(sign*mix(mix(.239,.182,rear),-.007,centred),.129-1.244*rear,1).applyAxisAngle(axis,q)
   }else{
     const moving=b.moving*(1-c.wide)
     // The outer foot faces the destination and the near foot bears
     // weight against the wall. Keep anatomical left on the pelvis' left.
     const span=mix(.192,.051,moving)
     x=-sign*mix(span,.091,c.wide)-.119*side*c.wide
     z=.049+sign*side*mix(.107+.035*moving,.218,c.wide)-.115*c.wide
     yaw=q+sign*(.199-.109*moving)
     pitch=.014+moving*.036
     pole=V(.196*sign,.111,1).applyAxisAngle(axis,q)
   }
   feet.push({x,z,yaw,pitch,pole,rear,lift:0})
 }
 return feet
}
function world(point,root){
 const s=Math.sin(root.yaw),c=Math.cos(root.yaw)
 return {x:root.x+point.x*c+point.z*s,z:root.z+point.z*c-point.x*s,yaw:root.yaw+point.yaw,pitch:point.pitch,rear:point.rear}
}
function local(point,root,out){
 const s=Math.sin(root.yaw),c=Math.cos(root.yaw),x=point.x-root.x,z=point.z-root.z
 out.x=x*c-z*s;out.z=z*c+x*s;out.yaw=wrap(point.yaw-root.yaw);out.pitch=point.pitch
}
function delta(a,b){return Math.sqrt(sq(a.x-b.x)+sq(a.z-b.z))+.059*Math.abs(wrap(a.yaw-b.yaw))+.065*Math.abs(a.pitch-b.pitch)}
// Supporting ankles remain planted in world space. Swing endpoints include
// the fraction of the next stance that the pelvis will travel. Interrupting
// a stride targets the current destination with a shorter terminal step.
export function contactCycle(h,c,m){
 const goals=planLegs(c),dt=m.dt
 const prev=h.coverStep
 const root=c.root||{x:(prev?.root.x||0)-c.slide*dt,z:0,yaw:0}
 const arrive=(c.mode==='attach'||c.mode==='rush')&&c.anchor
 const gap=arrive?Math.hypot(root.x-arrive.x,root.z-arrive.z):Infinity
 const landing=gap<.328
 // Place the receiving foot at the actual stop, including approach depth.
 // Moving the target with the root strands the trailing boot behind the hip.
 const forecast=arrive?Math.min(1,.328/Math.max(.001,gap))*(1-ease(.49,1.08,gap)):0
 const pivot=forecast?{...root,x:mix(root.x,arrive.x,forecast),z:mix(root.z,arrive.z,forecast)}:root
 const target=goals.map(v=>world(v,pivot))
 if(!prev||c.w<.76&&c.mode!=='release'||arrive&&!landing||prev.landing===false&&landing||c.fall>.03||Math.hypot(root.x-prev.root.x,root.z-prev.root.z)>.46){
   h.coverStep={root,landing,feet:target,leg:-1,last:-1,phase:0,weight:0,move:0,anchor:0}
   if(forecast)for(let j=0;j<2;j++){
     local(target[j],root,goals[j])
     goals[j].lift=gap*forecast*(j?.118:.043)
   }
   return {goals,load:0,lift:0,phase:0}
 }
 const k=prev,speed=Math.hypot(root.x-k.root.x,root.z-k.root.z)/Math.max(.001,dt)
 const vx=(root.x-k.root.x)/Math.max(.001,dt),vz=(root.z-k.root.z)/Math.max(.001,dt)
 k.root=root;k.landing=landing
 const step=clamp((c.lower?.331:.383)/Math.max(.15,speed),.142,.238)
 const rest=speed<.112
 const d=target.map((v,i)=>delta(k.feet[i],v))
 // Near a reversal or the beginning of a lean, reposition the free foot
 // before the supporting leg would exceed its anatomical reach.
 if(k.leg<0&&Math.max(...d)>(rest&&!c.turning?.037:.012)){
   let leg=d[0]>d[1]?0:1
   if(!rest&&Math.abs(d[0]-d[1])<.063)leg=k.last>=0?1-k.last:(c.slide>0)===c.lower?0:1
   // Transfer the kneeling leg first. A rolling toe in normal travel
   // is not a kneel, even when the pitch happens to match.
   if((!rest||c.transfer>0)&&Math.max(k.feet[0].rear,k.feet[1].rear)>.59)leg=k.feet[0].rear>k.feet[1].rear?0:1
   if(rest&&d[1-leg]>.066&&leg===k.last&&d[leg]<.15)leg=1-leg
   k.leg=leg;k.from={...k.feet[leg]};k.phase=0;k.land=null
   k.duration=rest?(c.turning?.148:.166):step
   k.advance=0
 }
 const lifted=k.leg
 for(let j=0;j<2;j++){
   // Rotate the supporting boot on its heel before the leg reaches its
   // axial limit. Its contact is still fixed in the world. The unweighted
   // boot will finish the turn on its next step.
   const foot=k.feet[j],yaw=target[j].yaw
   const gap=wrap(yaw-foot.yaw),limit=c.lower?.364:.376
   const tension=gap-clamp(gap,-limit,limit)
   const by=clamp(tension,-8.9*dt,8.9*dt)
   if(j===lifted)k.from.yaw+=by
   foot.yaw+=by
   foot.rock=mix(foot.rock||0,j!==lifted?ease(.021,.295,Math.abs(tension)):0,damp(29,dt))
 }
 if(lifted>=0){
   const end=target[lifted],foot=k.feet[lifted]
   const urgency=ease(.224,.371,d[1-lifted])
   k.duration=Math.min(k.duration,step)
   k.phase=Math.min(1,k.phase+dt*(1+.83*urgency)/k.duration)
   const t=k.phase
   const unroll=ease(.134,.774,k.from.rear)
   const sink=ease(.134,.774,end.rear)
   const u=ease(.044+.183*unroll,.946-.104*sink,t)
   // Freeze the selected ground target at the beginning of the actual
   // touchdown interval. Sub-frame phase rounding must not drag the sole.
   const horizon=landing?0:(1.39-t)*k.duration*(1-.78*c.brake)
   end.x+=vx*horizon;end.z+=vz*horizon
   // Project only the unweighted destination into its anatomical lane.
   // The other foot remains the support until touchdown, including when
   // a strafe is interrupted by a shoulder change.
   const yaw=root.yaw+c.bearing.yaw,sign=lifted?1:-1
   const ax=sign*Math.cos(yaw),az=-sign*Math.sin(yaw)
   const mate=k.feet[1-lifted]
   const space=(end.x-mate.x)*ax+(end.z-mate.z)*az
   const separation=Math.max(0,(c.turning?.211:.161)-space)
   end.x+=ax*separation;end.z+=az*separation
   if(t>=.937){
      if(!k.land)k.land={...end}
      else Object.assign(end,k.land)
   }
   const length=Math.hypot(end.x-k.from.x,end.z-k.from.z)
   k.advance=Math.max(k.advance,length)
   const dx=mix(k.from.x,end.x,u)-foot.x,dz=mix(k.from.z,end.z,u)-foot.z
   const maxTravel=Math.max(4.65,speed*2.53)*dt
   const scale=Math.min(1,maxTravel/Math.max(.000001,Math.hypot(dx,dz)))
   foot.x+=dx*scale;foot.z+=dz*scale
   const rocker=ease(.044+.363*sink,.946-.381*unroll,t)
   foot.rear=mix(k.from.rear,end.rear,rocker)
   foot.pitch+=clamp(mix(k.from.pitch,end.pitch,rocker)-foot.pitch,-13.3*dt,12.1*dt)
   const goal=k.from.yaw+wrap(end.yaw-k.from.yaw)*u
   foot.yaw+=clamp(wrap(goal-foot.yaw),-13.9*dt,13.9*dt)
   const lift=Math.sin(t*Math.PI)**1.33
   // The destination and every intervening swing sample must stay in
   // the anatomical lane. Only the free leg may move while loaded.
   const span=(foot.x-mate.x)*ax+(foot.z-mate.z)*az
   const pressure=clamp((c.lower?.154:.103)-span,0,3.2*dt)
   foot.x+=pressure*ax;foot.z+=pressure*az
   const moving=Math.hypot(dx*scale+pressure*ax,dz*scale+pressure*az)
   // Let the heel come through on the free stride. In support the sole
   // stays flat at its selected contact instead of walking on toe tips.
   goals[lifted].swing=(.325+.102*c.moving)*Math.sin(Math.PI*ease(0,.812,t))*c.walk*(1-unroll)*(1-sink)
   // Let the sole finish the swing before bearing weight. A moving heel
   // cannot be a valid plant, even with a near-zero sampled sine envelope.
   const strideHeight=(.024+.056*ease(.15,.77,k.advance)+.009*c.walk)*lift*(1-.76*Math.max(unroll,sink))
   goals[lifted].lift=t>=.99999?0:Math.max(strideHeight,Math.min(.013,moving*.24))
   if(t>=.99999){k.last=lifted;k.leg=-1}
 }
 // Transfer weight before the free boot changes, and keep the knee pole on
 // the same side of the shin during an interrupted left/right transition.
 k.weight=mix(k.weight,lifted<0?0:lifted===0?1:-1,damp(18,dt))
 for(let j=0;j<2;j++){
   const v=goals[j],heading=v.yaw
   local(k.feet[j],root,v)
   // The patella follows the foot's bearing under load, with the thigh
   // and pelvis sharing the residual turn.
   v.pole.applyAxisAngle(axis,wrap(v.yaw-heading)*.38)
   v.pitch+=(v.swing||0)-.076*k.feet[j].rock*(1-v.rear)
   if(c.lower&&v.rear>0){
     // A fast reversal may leave the wrong heel flat for one step. A
     // grounded patella cannot be requested until that heel actually lifts.
     const contact=Math.min(v.rear,ease(.084,.978,v.pitch))
     v.pole.y+=1.244*(v.rear-contact)
     v.rear=contact
   }
 }
 if(landing)for(let i=0;i<2;i++)goals[i].lift=Math.max(goals[i].lift,gap*(i?.118:.043))
 const lift=Math.max(...goals.map(v=>v.lift))
 return {goals,lift,load:k.weight,phase:k.phase,foot:lifted}
}
