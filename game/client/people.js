import {avenues} from '../estuary/avenues.js'
import {startFittingFrame,finishFittingFrame} from '../actors/cast/live/fitting.js'
import {facadeVisibility} from '../shops/avenue/sight.js'
import {walkDistrict} from '../estuary/west/footsteps.js'
import {enabled} from '../estuary/plan.js'
import {enrichWalks,footServices} from './district-crowds.js'
import {course} from '../library/coast/route.js'
import * as T from 'three'
import {roadFloor} from '../library/alignment.js'
import {handoff,reveal} from '../pipeline/detail.js'
import {withPresence} from '../actors/cast/presence.js'
import {lensScale} from '../pipeline/vehicle-lod.js'
import {registerCitizens,wardrobe,pedestrian as spawnPedestrian} from '../actors/cast/variety/street.js'
import {insertCast} from '../actors/cast/meeting.js'
import {greetingSample} from '../actors/residents/index.js'
import {shadowPatch} from '../library/kit.js'
import {signalAt} from '../fleet/traffic.js'
import {clamp,damp,lerp,turn,wrap} from '@arcforge2/core'
import {cornerLimits,walkingLane,personalSpace,sidewalkBins} from './sidewalk.js'
import {streetPlan,walkField} from './paths.js'
import {asphaltHeight,Ground} from './ground.js'
const styleSpeeds={day:1.43,stroll:1.14,carry:1.23,rush:1.74,jog:2.81}
const offset=[[1,1],[-1,1],[1,-1],[-1,-1]]
const plane=new T.PlaneGeometry(.985,.596)
const debtSlots=[]
let strideDebt=0
while(strideDebt<.12){
   strideDebt+=1/60
   if(strideDebt<.12)debtSlots.push(strideDebt)
}
const walkUp=damp(6.71,1/60),walkDown=damp(9.3,1/60)
const strideUp=damp(6.71,strideDebt),strideDown=damp(9.3,strideDebt)
function pedestrian(route,role,style,seed,origin=0){
 const [x,z,y=0,yaw=0]=route[origin]
 const next=route[(origin+1)%route.length]
 const heading=route.length===1?yaw:Math.atan2(next[0]-x,next[1]-z)
 return {model:null,root:null,distance:Infinity,debt:0,prepareAt:debtSlots[Math.abs(seed|0)%debtSlots.length],preview:null,x,z,y,yaw:heading,speed:0,role,style,radius:.215,route,seed,corner:origin,phase:0,seconds:seed*.58,
    bends:null,turn:undefined,avx:undefined,avz:undefined,tuck:undefined,umbrella:undefined,shift:undefined,
    lock:undefined,side:undefined,neighbour:undefined,slope:undefined,sheltered:undefined,layer:undefined,
    extra:undefined,citizen:undefined,customFit:undefined,fixed:undefined,idle:undefined,
    cap:styleSpeeds[style]*(.955+(seed%13)*.008),rest:0,wave:0,mode:'idle',nextDraw:0,low:true,vx:0,vz:0}
}
function controls(out,x,z,leg,cap,speed,v){
   const dist=out.dist=Math.max(.00001,Math.hypot(x,z))
   out.avx=x/dist;out.avz=z/dist
   const remaining=out.remaining=leg?x*leg.tx+z*leg.tz:0
   if(leg&&leg.speed<cap-.062){
     const lift=Math.max(0,remaining-.135-speed*.137)
     v=Math.min(v,Math.sqrt(.037+leg.speed**2+6.542*lift))
   }
   return v
}
function steer(out,v,goal,yaw,speed,watch,dt,leg){
   out.yaw=turn(yaw,goal,dt*(watch?4.1:5.1));out.turn=wrap(out.yaw-yaw)/dt
   let forward=1
   if(v>0){
     const facing=clamp(Math.cos(wrap(out.yaw-goal)),0,1)
     forward=.026+.974*clamp(facing*2.34,0,1)
     v*=.042+.958*facing
   }
   const up=v>speed
   const gain=dt===strideDebt?(up?strideUp:strideDown):dt===1/60?(up?walkUp:walkDown):damp(up?6.71:9.3,dt)
   const change=(v-speed)*gain
   out.speed=speed+clamp(change,-dt*6.73,dt*5.99)
   if(!v&&out.speed<.025)out.speed=0
   if(leg)out.amount=Math.min(out.speed*forward*dt,out.dist)/(Math.hypot(out.avx,out.avz)||1)
}
// Distant route control depends only on the current leg, pose and velocity.
// Spread its preparation over the sleeping ticks. Nothing is committed before
// the original tick. A new path, signal, speed, gesture, or variable timestep
// goes through the normal solver, with full near-field avoidance immediately.
function prepareLeg(n){
 const at=(n.corner+1)%n.route.length,p=n.route[at],leg=n.bends[at]
 if(!leg||Math.max(Math.abs(p[0]),Math.abs(p[1]))<=11||n.rest||n.wave)return
 // Allocate the whole route sample together. Adding 23 individual fields
 // transitions V8 into dictionary storage on the hot commit path.
 const t=n.preview??={x:0,z:0,heading:0,velocity:0,cap:0,tx:0,tz:0,limit:0,px:0,pz:0,
   dist:0,avx:0,avz:0,remaining:0,yaw:0,turn:0,speed:0,amount:0,nextX:0,nextZ:0,vx:0,vz:0,ready:false}
 t.x=n.x;t.z=n.z;t.heading=n.yaw;t.velocity=n.speed;t.cap=n.cap
 t.tx=leg.tx;t.tz=leg.tz;t.limit=leg.speed;t.px=p[0];t.pz=p[1]
 const v=controls(t,t.px-t.x,t.pz-t.z,leg,t.cap,t.velocity,t.cap)
 steer(t,v,Math.atan2(t.avx,t.avz),t.heading,t.velocity,false,strideDebt,true)
 t.nextX=t.x+t.amount*t.avx;t.nextZ=t.z+t.amount*t.avz
 t.vx=(t.nextX-t.x)/strideDebt;t.vz=(t.nextZ-t.z)/strideDebt
 t.ready=true
}
function matches(t,n,p,leg){
 return t.ready&&leg&&t.x===n.x&&t.z===n.z&&t.heading===n.yaw&&t.velocity===n.speed&&t.cap===n.cap&&
    t.tx===leg.tx&&t.tz===leg.tz&&t.limit===leg.speed&&t.px===p[0]&&t.pz===p[1]&&!n.wave&&!n.rest
}
function arrived(dist,remaining,leg){
 return dist<.142||leg.wait&&remaining<.193&&dist<.452||remaining<.081&&dist<.914||remaining<-.26
}
function applyLeg(n,t){
 const at=(n.corner+1)%n.route.length,leg=n.bends[at]
 if(!matches(t,n,n.route[at],leg)||n.idle||n.tuck||n.umbrella)return false
 t.ready=false;n.debt=0
 n.avx=t.avx;n.avz=t.avz;n.yaw=t.yaw;n.turn=t.turn;n.speed=t.speed
 n.vx=t.vx;n.vz=t.vz;n.x=t.nextX;n.z=t.nextZ
 if(n.slope)n.y=roadFloor(n.x,n.z,n.y)
 if(arrived(t.dist,t.remaining,leg)){
   n.corner=at
   if(leg.wait)n.rest=2.51
 }
 n.seconds+=strideDebt
 const mode=n.speed>.078?(n.style==='jog'?'jog':'walk'):'idle'
 n.phase=n.mode===mode?n.phase+strideDebt:0;n.mode=mode
 n.tuck=0;n.umbrella=0
 return true
}
function atCrossing(n,p,lights){
 const x=p[0],z=p[1],here=n.route[n.corner]
 // Test once, before stepping off the curb. A pedestrian already in the
 // crossing finishes even if the green walking interval ends.
 if(Math.max(Math.abs(x),Math.abs(z))>11)return false
 if(here[0]*x<0&&Math.abs(n.x)>3.77)return !lights.walkEW
 if(here[1]*z<0&&Math.abs(n.z)>3.77)return !lights.walkNS
 return false
}
function addWalks(add){
 let idx=0
 for(const [sx,sz] of offset){
  const path=[ [sx*6.1,sz*6.17],[sx*6.11,sz*18],[sx*6.12,sz*35],
   [sx*6.05,sz>0?38.75:-45.99],[sx*45.64,sz>0?38.75:-45.93],[sx*45.7,sz*6.04],[sx*32,sz*6.01],[sx*17,sz*6.13]]
  add(path,'commuter',idx%2?'day':'stroll',15+idx,7)
  add(path.slice().reverse().map(([x,z])=>[x+.69*sx,z+.645*sz]),idx%2?'passenger':'courier',idx%2?'carry':'rush',17+idx,6)
  add(path,'passenger','day',41+idx,idx%2===0?2:5)
  idx++
 }
 const crossing=[[-6.35,6.23],[-6.35,3.95],[-6.35,-3.95],[-6.35,-6.23],[-3.95,-6.23],[3.95,-6.23],[6.35,-6.23],[6.35,-3.95],[6.35,3.95],[6.35,6.23],[3.95,6.23],[-3.95,6.23]]
 add(crossing,'commuter','day',8,1);add(crossing,'courier','rush',25,7)
 const second=crossing.slice().reverse().map(([x,z])=>[x+Math.sign(x)*.616,z+Math.sign(z)*.59])
 add(second,'passenger','carry',22,1);add(second,'commuter','stroll',7,8)
 add([[14.73,-26.23,8.35],[26.33,-26.31,8.35]],'commuter','stroll',53)
 add([[-38.43,-26.21,8.35],[-26,-26.37,8.35]],'passenger','stroll',17)
}
// Promenades are parallel to the arterial, with the water on the south.
// The offset leaves the tactile strip and the opening arc of car doors free.
function life(add){
 const place=(role,seed,x,z,yaw,idle,extra={})=>Object.assign(add([[x,z,0,yaw]],role,'day',seed),{idle,...extra})
 const pair=(x,z,yaw,seed)=>{
   const dx=.63*Math.sin(yaw),dz=.63*Math.cos(yaw)
   place('commuter',seed,x-dx,z-dz,yaw,'talk',{partner:0})
   place('passenger',seed+5,x+dx,z+dz,yaw+Math.PI,'talk',{partner:1,prop:'cup'})
 }
 const walk=(x,z,end,style,seed,role='commuter')=>add([[x,z],[end,z]],role,style,seed)
 place('passenger',11,-38.13,68.51,1.61,'phone')
 place('commuter',7,-22.54,83.402,0,'lean',{railHeight:1.07})
 place('passenger',18,5.64,83.403,0,'lean',{prop:'cup',railHeight:1.07})
 place('commuter',9,64.21,83.4,0,'lean',{railHeight:1.07})
 place('commuter',10,-85.77,83.4,0,'lean',{railHeight:1.07})
 pair(-13.83,69.12,-1.34,16)
 pair(31.974,70.743,1.379,22)
 pair(96,71.1,2.02,33)
 pair(85.9,36.9,1.2,15)
 // The conversation and the person on their phone occupy gaps between
 // the tree pits, not the continuous walking lane in front of the stores.
 pair(-29.44,39.103,1.426,31)
 pair(37.43,-5.15,2.22,35)
 place('courier',12,17.59,70.88,2.91,'phone')
 place('passenger',27,-24.394,39.104,-2.1,'phone')
 place('clerk',14,4.628,-18.37,1.48,'phone')
 place('commuter',54,18.81,-20.61,2.27,'phone')
 walk(-31,66.84,-107,'stroll',6,'passenger')
 walk(-19,67.327,129,'jog',9)
 add(course(-46.72,54.18),'commuter','jog',7)
 walk(4,65.97,-69,'day',14)
 walk(47.92,66.43,-3.15,'carry',5,'passenger')
 add(course(145,50.93),'commuter','jog',21);walk(82,67.391,151,'day',8)
 walk(-148,67.48,-82,'carry',11,'passenger')
 for(let i=0;i<4;i++){
  const sx=-66.63+i*42.71
  walk(sx,38.37,sx+21.62,'day',5+i)
  walk(sx+26,39.81,sx+3,'rush',2+i,'courier')
 }
 for(const j of [-1,1]){
  const z=-178+j*15.01
  for(let i=0;i<3;i++){
   const x=-131.54+i*49.35
   walk(x,z,x+45.36,'day',5+i)
   walk(x+41.6,z+j*.84,x+6.69,i===0?'jog':'stroll',16+i,'passenger')
  }
 }
}
const byRange=(a,b)=>a.screenRange-b.screenRange
const shadowFree=m=>!m.castShadow&&!m.geometry.attributes.weave
export function crowd(scene,city,world,residents){
 const leased=new Set(),visual=[],nearby=[]
 const streetSight=enabled?facadeVisibility(avenues):null
 const group=new T.Group(),all=[];scene.add(group);group.name='行人'
 const make=(route,role,style,seed,origin=0)=>{
   const n=pedestrian(route,role,style,seed,origin)
   n.bends=cornerLimits(route,n.cap,seed)
   return n
 }
 const add=(path,role,style,seed,index=0,anchored=false)=>{
  const {route,origin}=streetPlan(path,anchored?null:world,index)
  const n=make(route,role,style,seed,origin)
  all.push(n);return n
 }
 if(enabled)walkDistrict(add,world)
 else{addWalks(add);life(add)}
 city.district?.pedestrians(add)
 const desk=city.mart.anchors.clerk
 add([[desk.x,desk.z,0,desk.yaw]],'clerk','day',9)
 enrichWalks(all,add,world)
 // The initial pedestrian set may be physically simulated while its street
  // is outside the camera. Keep prebuilt models detached until their own
  // logical walkers need them. Never advance the driver during preparation.
 const waiting=new Map()
 let hold=0
 function reserve(visitor,quality){
   const candidates=all.filter(n=>!n.castId&&!n.model&&Math.abs(n.x-visitor.x)<110&&Math.abs(n.z-visitor.z)<110)
   const range=n=>(n.x-visitor.x)**2+(n.z-visitor.z)**2
   candidates.sort((a,b)=>range(a)-range(b))
   const max=quality==='high'?82:54
   for(const n of candidates){
     if(waiting.size>=max||range(n)>101*101)break
     const model=withPresence(spawnPedestrian(n,true),reveal)
     waiting.set(n,model)
     model.root.position.set(n.x,n.y||asphaltHeight(n.x,n.z),n.z)
     model.root.rotation.y=n.yaw;group.add(model.root)
   }
   hold=106
   return ()=>{for(const model of waiting.values())model.root.removeFromParent()}
 }
 function retire(n){
   const m=waiting.get(n)
   if(m){m.dispose();waiting.delete(n)}
 }
 residents?.(add,all)
 registerCitizens(all)
 insertCast(add,world)
 const staff=[...all]
 function release(n){
   if(waiting.size)retire(n)
   if(!n.model)return
   n.model.dispose();n.model=n.root=n.contact=null;n.presence=0;n.distance=Infinity
   leased.delete(n);n.nextDraw=0;n.low=true
 }
 const services=footServices(city.district?.metro?.plan,world,make,release)
 let level=2
 let observerX=0,observerY=0,observerZ=0
 const stepQueue=[]
 function index(player,time,tick){
   observerX=player.x;observerY=player.y;observerZ=player.z
   services.update(player,time,level,all)
   nearby.length=0
   const px=player.x,py=player.y,pz=player.z,run=tick!==undefined
   let count=0
   for(let i=0;i<all.length;i++){
     const n=all[i],x=n.x-px,z=n.z-pz,r2=x*x+z*z
     const d=n.distance=r2<192*192?Math.sqrt(r2+(n.y-py)**2):Infinity
     if(d<114)nearby.push(n)
     else if(run){
       if(n.route.length===1){n.wave=0;continue}
       const debt=n.debt+=tick
       if(debt<.12&&debt!==n.prepareAt)continue
     }
     if(run)stepQueue[count++]=n
   }
   stepQueue.length=count
 }
 function setDensity(value,player,time){
   if(level===value)return
   level=value;all.length=0
   for(const n of staff){
     if(n.layer<=level)all.push(n)
     else release(n)
   }
   index(player,time)
 }
 city.noReflection.push(group)
 const lanes=sidewalkBins()
 const obstacles=world instanceof Ground&&world.near===Ground.prototype.near?walkField(world):null
 const activeControls={}
 function step(tick,time,player){
  const signal=signalAt(time)
  // Logical bodies continue along their authored route when the player is
  // elsewhere. Only the nearby population needs full simulation and rigs.
  index(player,time,tick)
  lanes.reset(nearby,player)
  const collision=obstacles?.reset(player)??world
  // Keep original population order. A distant mover is only read again
  // for its exact preparation or commit tick; near collisions never wait.
  for(let j=0;j<stepQueue.length;j++){
   const n=stepQueue[j]
   if(n.distance>=114){
     if(n.debt<.12){
       prepareLeg(n)
       continue
     }
     if(n.debt===strideDebt&&n.preview&&applyLeg(n,n.preview))continue
   }
   const dt=n.debt+(n.distance<114?tick:0)
   n.debt=0
   n.rest=Math.max(0,n.rest-dt);n.wave=Math.max(0,n.wave-dt)
   const at=(n.corner+1)%n.route.length,p=n.route[at]
   const d=n.distance
   const leg=n.bends[at],smart=d<88&&leg
   const startX=n.x,startZ=n.z,peers=smart?lanes.at(n.x,n.z):nearby
   const c=activeControls
   if(n.preview)n.preview.ready=false
   const watch=n.wave>0||(d<2.825&&n.role==='clerk')
   const cap=n.route.length===1||n.rest>0||atCrossing(n,p,signal)?0:n.cap
   let v=controls(c,p[0]-n.x,p[1]-n.z,leg,n.cap,n.speed,cap)
   if(watch)v=0
   if(smart&&v>0){
      v=walkingLane(n,peers,player,collision,c.avx,c.avz,leg,dt,v,c.dist)
      c.avx=n.avx;c.avz=n.avz
   }
   const goal=watch?Math.atan2(player.x-n.x,player.z-n.z):!leg?p[3]:Math.atan2(c.avx,c.avz)
   steer(c,v,goal,n.yaw,n.speed,watch,dt,leg)
   n.avx=c.avx;n.avz=c.avz;n.yaw=c.yaw;n.turn=c.turn;n.speed=c.speed
   if(leg){
    const {amount,dist,remaining}=c
    const x=n.x+amount*n.avx,z=n.z+amount*n.avz
    if(smart)personalSpace(n,peers,player,collision,x,z,dt,nearby)
    else{n.vx=(x-n.x)/dt;n.vz=(z-n.z)/dt;n.x=x;n.z=z}
    if(d<114)lanes.moved(n,startX,startZ)
    if(n.slope)n.y=roadFloor(n.x,n.z,n.y)
    // A route sample can lie inside the shoulder radius of a person who
    // stopped to browse. Advance to the next sample while steering around
    // that person, without demanding that the blocked point be occupied.
    const occupied=n.neighbour
    const passes=smart&&dist<.718&&n.lock>0&&occupied&&leg.cosine>-.45&&
      Math.hypot(occupied.x-p[0],occupied.z-p[1])<.531
    if(arrived(dist,remaining,leg)||passes){
       n.corner=at
       if(leg.wait)n.rest=2.51
    }
   }
   n.seconds+=dt
   const reply=n.wave>0&&n.role!=='clerk'?greetingSample(1.74-n.wave,1):null
   let mode=n.speed>.078?(n.style==='jog'?'jog':'walk'):(n.idle||'idle')
   if(n.role==='clerk'&&n.wave>0)mode='beckon'
   else if(reply)mode=reply.mode
   else if(n.wave>0)mode='idle'
   else if(mode==='sip'&&(n.seconds%9.37)>1.82)mode='wait'
   n.phase=reply?.phase??(n.mode===mode?n.phase+dt:0);n.mode=mode
   const rain=city.climate
   let open=!n.sheltered&&rain?.rain>.158&&d<(n.umbrella>0?26.5:24)&&n.seed%5!==2&&!n.prop&&!n.fixed&&
      (n.role==='commuter'||n.role==='passenger')&&n.wave<=0&&!rain.sheet.shelter(n.x,n.y,n.z)&&
      (mode==='idle'||mode==='walk'||mode==='jog'||mode==='wait')
   if(open){
     // If the sidewalk narrows to a gate, the person yielding tucks their
     // canopy first. A short hold prevents repeated open/close flicker.
     if(d<5.25&&player.umbrella>.38&&Math.abs(n.y-player.y)<.77){
        const x=n.x-player.x,z=n.z-player.z
        const vx=n.vx-(player.vx||0),vz=n.vz-(player.vz||0)
        // Test time of closest approach so a sprint or sharp turn can't
        // skip the umbrella avoidance window in between two updates.
        const t=clamp(-(x*vx+z*vz)/Math.max(.001,vx*vx+vz*vz),0,.39)
        if(d<1.4||(x+t*vx)**2+(z+t*vz)**2<1.37**2)n.tuck=1.187
     }
     // The bins include all prior positions within 5 m. Even after the
     // maximum 1 m permitted move they cover this 2.12 m canopy check.
     if(!n.tuck)for(const q of lanes.at(n.x,n.z)){
       if(n===q||!(q.umbrella>.29)||n.seed<q.seed||Math.abs(n.y-q.y)>.5)continue
       const x=n.x-q.x,z=n.z-q.z,d2=x*x+z*z
       if(d2>2.12**2)continue
       const ax=x+.337*(n.vx-q.vx),az=z+.337*(n.vz-q.vz)
       if(d2<1.324**2||ax*ax+az*az<1.272**2){n.tuck=1.167;break}
     }
   }
   n.tuck=Math.max(0,(n.tuck||0)-dt)
   n.umbrella=clamp((n.umbrella||0)+(open&&!n.tuck?1.45:n.tuck?-2.91:-1.83)*dt,0,1)
  }
 }
 // Foot contacts follow the fixed-step world. Presentation can run more
 // often than the simulation, or skip several ticks between two poses.
 const streetFrustum=new T.Frustum(),streetView=new T.Matrix4(),bodyBound=new T.Sphere()
 let lastMotionTime
 function animate(dt,time,night,quality,cam){
  const stepTime=lastMotionTime==null?Math.max(0,dt):clamp(time-lastMotionTime,0,.12)
  const poseTick=Math.floor(60*time+.00001)
  const elapsedTicks=lastMotionTime==null?1:poseTick-Math.floor(60*lastMotionTime+.00001)
  lastMotionTime=time
  if(waiting.size&&(hold-=dt)<=0)retire(waiting.keys().next().value)
  const lens=cam?lensScale(cam):1
  const cameraCull=cam?.isPerspectiveCamera&&!cam.userData.driverView&&cam.userData.bxPedestrianCull!==false
  if(cameraCull){
     cam.updateMatrixWorld()
     streetFrustum.setFromProjectionMatrix(streetView.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  const screen=cameraCull&&streetSight?.prepare(cam.position)
  const orbit=cameraCull?Math.min(8,Math.hypot(cam.position.x-observerX,cam.position.y-observerY,cam.position.z-observerZ)+.97):0
  const mobile=!!cam?.userData.bxLite
  const side=mobile?34:quality==='low'?47:quality==='high'?86:67
  const limit=side+(quality==='low'?10:15)
  const hi=quality==='high'
  let cap=mobile?2:hi?11:quality==='low'?3:7
  visual.length=0
  for(const n of leased){
   if(n.distance>=limit){
     if(n.root.visible){
       n.root.visible=false;n.presence=0
       n.model.update(0,{sleep:true})
     }
     if(n.distance>side+51){
       n.model.dispose();n.model=n.root=n.contact=null;n.presence=0
       leased.delete(n);n.nextDraw=0;n.low=true
     }
   }
  }
  for(const n of nearby)if(n.distance<limit){
    // An oblique lens can place somebody much closer to the camera than
    // to the player. Retain the better of the two projected sizes.
    n.screenRange=cam?Math.min(n.distance,Math.sqrt((n.x-cam.position.x)**2+((n.y||0)+.97-cam.position.y)**2+(n.z-cam.position.z)**2))/lens:n.distance
    visual.push(n)
  }
  visual.sort(byRange)
  const maximum=mobile?19:hi?82:quality==='low'?32:54
  startFittingFrame()
  // Prepare the next entrants outside the retained set. This affects
  // worker order only, never visibility, precision, fades or pose timing.
  if(hi&&!mobile)for(let i=maximum;i<Math.min(visual.length,maximum+6);i++){
     const n=visual[i]
     if(!n.model&&!waiting.has(n))wardrobe.preview(n,12+i-maximum)
  }
  let chosen=0
  const frozen=dt<.0001||cam?.userData.updateStep===0
  const rate=frozen?1:Math.min(1,dt/.177)
  for(let i=0;i<visual.length;i++){
    const n=visual[i]
    // Overlap the outgoing walkers at the population limit instead of
    // removing them the instant another person is fractionally closer.
    n.presence=i<maximum?Math.min(1,(n.presence??0)+rate):Math.max(0,(n.presence??0)-rate)
    if(n.presence>0){visual[chosen++]=n;continue}
    if(n.root?.visible){n.root.visible=false;n.model.update(0,{sleep:true})}
  }
  visual.length=chosen
  let rank=0
  for(const n of visual){
   const d=n.screenRange
   if(!n.model){
     const {role,style,seed}=n
     n.model=waiting.get(n)??withPresence(spawnPedestrian(n,!n.castId&&n.screenRange>21),reveal)
     if(waiting.size)waiting.delete(n)
     n.root=n.model.root
     const shade=n.contact=new T.Mesh(plane,shadowPatch())
     shade.rotation.x=-Math.PI/2;shade.position.y=.014;n.root.add(shade)
     group.add(n.root);leased.add(n)
     n.root.visible=false
   }
   n.model.anticipate?.(d,rank++,(n.distance-orbit)/lens)
   if(screen&&streetSight.obscured(n)){
      if(n.root.visible){n.root.visible=false;n.model.update(0,{sleep:true})}
      continue
   }
   const fresh=!n.root.visible
   n.root.visible=true
   const low=d>(n.low?9.41:11.83)*(mobile?.8:1)||cap===0
   if(!low)cap--
   // A standing visitor often has many presentation frames at one marker.
   // Reuse only a height from that exact X/Z, never a nearby terrain sample.
   if(!n.y&&(n.floorX!==n.x||n.floorZ!==n.z)){
      n.floorY=asphaltHeight(n.x,n.z);n.floorX=n.x;n.floorZ=n.z
   }
   n.root.position.set(n.x,n.y||n.floorY,n.z)
   if(n.root.rotation.y!==n.yaw)n.root.rotation.y=n.yaw
   n.model.mesh.castShadow=d<31&&quality!=='low'
   // Never pause the walking clock. Only the final skin pose is deferred
   // for off-camera people with no shadow, accessory or active hand-off.
   // A generous pre-roll margin includes the whole body, turns and jitter.
   const model=n.model
   let hidden=false
   if(cameraCull&&!fresh&&!n.castId&&low&&d>36&&model.lod===2&&!model.hasFade()&&
      !n.wave&&!n.prop&&!n.bouquet&&!n.umbrella&&!n.holdCup&&n.role!=='courier'&&n.role!=='clerk'){
      bodyBound.center.copy(n.root.position);bodyBound.center.y+=.968
      bodyBound.radius=3.47+Math.min(8.,d*.066)
      hidden=!streetFrustum.intersectsSphere(bodyBound)&&model.group.draws.every(shadowFree)
   }
   const returnToView=!hidden&&!model.body.visible
   model.body.visible=!hidden
   n.nextDraw+=stepTime
   // Keep the existing 60/20/10 Hz pose rates. Spread distant actors
   // across simulation ticks so a street full of people does not upload
   // all their joints on the same presentation frame every sixth tick.
   const interval=low?(d>28?6:3):1
   const scheduled=(poseTick+(n.citizen??n.seed)%interval)%interval<elapsedTicks
   const updated=fresh||returnToView||n.low!==low||scheduled||n.nextDraw*60>=interval-.001
   if(updated){
   n.low=low
   n.model.update(Math.min(.109,n.nextDraw||(fresh?1/60:0)),{drawn:true,poseLater:hidden,precise:!low||!!n.castId,blend:!fresh&&!frozen,bouquet:n.bouquet,umbrella:n.umbrella,speed:n.speed,forward:n.speed,turn:n.turn,mode:n.mode,baseMode:n.idle,clock:n.mode==='talk'?time:n.seconds,phase:n.phase,partner:n.partner,lookAt:n.wave>0?n.lookAt:null,prop:n.prop,holdCup:n.holdCup,railHeight:n.railHeight,seatHeight:n.seatHeight,low,distance:d,night})
   n.nextDraw=0
   }
   const amount=n.presence===1&&n.distance<=side?1:reveal(n.presence)*reveal((limit-n.distance)/(limit-side))
   if(updated||n.lastShare!==amount||model.hasFade())model.present(frozen?0:dt,amount,frozen)
   if(n.lastShare!==amount||fresh){
     n.lastShare=amount
     n.contact.visible=amount>.0079
     handoff(n.contact,amount)
   }
  }
  finishFittingFrame()
 }
 return {all,step,animate,visual,nearby,setDensity,reserve,refreshCast:release,stats:()=>({reserved:waiting.size,population:all.length,authored:staff.length,services:services.total,district:services.active,near:nearby.length,leased:leased.size,drawn:visual.length,street:all.filter(p=>p.path).length})}
}
