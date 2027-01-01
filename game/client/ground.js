import {followCruise} from '../estuary/east/cruise.js'
import {stationClamp} from '../estuary/track.js'
import {enabled as innerBay} from '../estuary/plan.js'
import {borderRoad,linkRise} from '../estuary/periphery.js'
import {hosted,surfaceOffset,inCove} from '../estuary/plan.js'
import {towerParts} from './airspace.js'
import {outer} from '../metro/region.js'
import {edgeOfMap,outsideOffset} from '../metro/decks.js'
import {pilot} from './cruise.js'
import {bridgeAt,crossingBox} from '../world/crossing.js'
import {trailHeight} from '../world/trails.js'
import {levelFloor,summitFloor} from '../world/elevations.js'
import {apronSurface,mouthOut} from '../library/interchange.js'
import {routeHeight,roads} from '../world/routes.js'
import {streetHeight,isBlossom} from '../world/atlas.js'
import {Space,box,penetration} from '@arcforge2/physics'
import {clamp,wrap,smoothstep,damp,lerp,mixAngle,turn} from '@arcforge2/core'
import {roadFloor,roadTilt,road,project} from '../library/alignment.js'
// Travel and camera share solids. A spatial index also serves crowds and
// exit-clearance probes without building new collision scenes per NPC.
export const WALK=1,CAMERA=2,BIKE=4,ALL=7
const far=(m,n,o)=>Math.hypot(m.x-n.x,m.z-n.z)>o
const tile=m=>Math.floor(m*.125)
const key=(i,j)=>j*2048+i
const omitCam=/^(tree|fence|plant|bollard|bench|seat|planter|lamp|signal|bin|car|station\.rail)$/
const make=(x,z,yaw,w,d,h,id,mask=ALL)=>box({x,z,yaw,w,d,h,id,mask})
export class Ground{
 constructor(list,limit=63,plan=null){
  const sites=new Map((plan?.sites||[]).map(q=>[q.x+'|'+q.z,q]))
  this.space=new Space();this.grid=new Map();this.dynamic=[];this.seen=0;this.pool=[]
  for(const b of list){
   const o=box({...b,mask:b.mask??(omitCam.test(b.id)?WALK|BIKE:ALL)})
   if(b.id.startsWith('door-')){o.source=b;this.dynamic.push(o);continue}
   const hw=(Math.abs(o.c)*o.w+Math.abs(o.s)*o.d)*.5,hd=(Math.abs(o.s)*o.w+Math.abs(o.c)*o.d)*.5
   if(o.id==='metro.tower')o.site=sites.get(o.x+'|'+o.z)
   const pad=o.site?.name?14:0
   for(let i=tile(o.x-hw-pad);i<=tile(o.x+hw+pad);i++)for(let j=tile(o.z-hd-pad);j<=tile(o.z+hd+pad);j++){
     const k=key(i,j)
     if(!this.grid.has(k))this.grid.set(k,[])
     this.grid.get(k).push(o)
   }
  }
  this.statics=this.dynamic.length
  this.limit=limit
 }
 sync(traffic,bike,riding=false,car=null,driving=false){
  this.dynamic.length=this.statics
  for(const d of this.dynamic){d.x=d.source.x;d.z=d.source.z}
  for(const c of traffic.cars){
   if(!c.root.visible)continue
   const body=make(c.x,c.z,c.yaw,c.w+.02,c.l-.03,c.vehicle.size.h,'traffic',WALK|BIKE)
   body.y=c.y||0;this.dynamic.push(body)
  }
  if(traffic.coast){
    const rail=traffic.coast
    const shell=make(rail.x,rail.z,rail.yaw,2.803,15.914,3.729,'bay.carriage',CAMERA)
    shell.y=rail.y;this.dynamic.push(shell)
  }
  if(!riding){const ob=make(bike.x,bike.z,bike.yaw,.662,1.69,1.14,'scooter',WALK|BIKE);ob.y=bike.y;this.dynamic.push(ob)}
  if(car&&!driving){
   const ob=make(car.x,car.z,car.yaw,car.model.size.w,car.model.size.l,1.38,'coupe',WALK|BIKE)
   ob.y=car.y;this.dynamic.push(ob)
  }
 }
 near(x,z,r=2,top=-Infinity){
  if(this.combatSpace)return this.combatSpace
  const contacts=this.pool
  contacts.length=0
  const seen=++this.seen
  for(let i=tile(x-r);i<=tile(x+r);i++)for(let j=tile(z-r);j<=tile(z+r);j++){
    const cells=this.grid.get(key(i,j));if(!cells)continue
    for(const o of cells)if(o.seen!==seen){
      o.seen=seen
      const pieces=o.site&&top>o.site.y+2.51?towerParts(o.site):null
      if(pieces)contacts.push(...pieces)
      else contacts.push(o)
    }
  }
  for(const o of this.dynamic)if(Math.abs(o.x-x)<r+Math.max(3,o.d*.53)&&Math.abs(o.z-z)<r+Math.max(3,o.d*.53))contacts.push(o)
  this.space.boxes=contacts;return this.space
 }
 cast(a,b,pad=.14){
  const d=Math.hypot(b.x-a.x,b.z-a.z)
  return this.near((a.x+b.x)*.5,(a.z+b.z)*.5,d*.5+.56,Math.max(a.y,b.y)).cast(a,b,{pad,mask:CAMERA})
 }
 clear(x,y,z,r=.315,h=1.8,except){
  if(Math.max(Math.abs(x),Math.abs(z))>this.limit-r||edgeOfMap(x,z,r))return false
  for(const b of this.near(x,z,r+.24,y+h).boxes)if((b.mask&WALK)&&b.id!==except&&y<b.y+b.h-.001&&y+h>b.y&&penetration(x,z,r,b,y+h*.5))return false
  return true
 }
 // Predict the same walking surface as move(), including the current
 // deck or road level. A probe cannot jump up to a bridge overhead.
 walkFloor(x,z,fromY){
  if(this.combatSpace)return this.combatSpace.sampleFloor(x,z)
  const floor=roadFloor(x,z,fromY)
  return Math.abs(floor-fromY)<.42||fromY>floor?floor:0
 }
 move(a,v,opts={}){
  if(this.combatSpace)return this.combatSpace.move(a,v,opts)
  const s=this.near(a.x,a.z,2.21,a.y+1.78)
  if(this.pedestrians&&opts.mask===WALK){
    // Only add shoulder constraints to walking sweeps. The static grid,
    // store interactions, camera and path planner retain their own filters.
    for(const q of this.pedestrians){
      if(Math.abs(q.x-a.x)>1.62||Math.abs(q.z-a.z)>1.62||Math.abs(q.y-a.y)>1.34)continue
      const dx=q.x-a.x,dz=q.z-a.z,R=Math.hypot(dx,dz)
      const w=q.fixed?.361:q.route.length===1?.292:.235
      if(R<.02)continue
      const obstacle=make(q.x,q.z,q.yaw,w,w*.845,q.fixed?1.238:1.677,'resident',WALK)
      obstacle.y=q.y;s.boxes.push(obstacle)
      const along=(dx*v.x+dz*v.z)/R
      if(along<=.001||R>.91||R<.247)continue
      const slip=(v.x*dz-v.z*dx)/R
      const k=clamp((.872-R)*3.18,0,1)*along
      const tangent=Math.sign(slip||.1)*k*.54/R
      v.x+=dz*tangent-dx*k*.237/R
      v.z-=dx*tangent+dz*k*.237/R
    }
  }
  // Overtaking another pedestrian can leave the player's line aimed
  // directly at a post. A shallow shoulder pass follows the unobstructed
  // inside of the walk. A lateral input always takes over immediately.
  if(opts.mask===WALK&&a.grounded&&a.z<-288&&a.z>-396&&Math.abs(v.z)>.008&&Math.abs(v.x)<Math.abs(v.z)*.268&&hosted(a.x,a.z)){
    let aim=0
    for(const item of s.boxes){
       if(item.id!=='bridge-post'&&item.id!=='arch-spring'&&item.id!=='bridge-pylon'&&item.id!=='bridge-tower')continue
       if(item.y>a.y+1.55||item.y+item.h<a.y+.14)continue
       const axis=item.x<-250?-492:item.x<139?-42:item.x<520?319:734
       const side=Math.sign(item.x-axis),dx=(a.x-item.x)*side,dz=(item.z-a.z)*Math.sign(v.z)
       const hx=(Math.abs(item.c)*item.w+Math.abs(item.s)*item.d)*.5,hz=(Math.abs(item.c)*item.d+Math.abs(item.s)*item.w)*.5
       const q=dx+hx+.397
       if(dz<-hz-.21||dz>hz+2.256||q<=0||dx>hx+.38)continue
       const weight=1-smoothstep(.11,2.27,dz-hz)
       const shift=-side*Math.min(Math.abs(v.z)*.611,q*.291)*weight
       if(Math.abs(shift)>Math.abs(aim))aim=shift
    }
    v.x+=aim
  }
  const atEdge=edgeOfMap(a.x+v.x,a.z+v.z,opts.radius??.315)
  if(atEdge){
    if(edgeOfMap(a.x+v.x,a.z,opts.radius??.315))v.x=0
    if(edgeOfMap(a.x+v.x,a.z+v.z,opts.radius??.315))v.z=0
  }
  s.floor=this.walkFloor(a.x+v.x,a.z+v.z,a.y)
  // Maintain sole support while descending a continuous grade. A jump or
  // ledge still obeys the ballistic solver and may leave the ground.
  if(a.grounded&&v.y<=0&&a.y>s.floor&&a.y-s.floor<.158)v.y=Math.min(v.y,s.floor-a.y-.00031)
  const hit=s.move(a,v,opts)
  if(atEdge)hit.blocked=hit.limit=true
  if(hit.grounded&&s.floor>0&&Math.abs(a.y-s.floor)<.018)a.y=roadFloor(a.x,a.z,a.y)
  s.floor=0
  const hi=this.limit-(opts.radius??.315)
  if(Math.abs(a.x)>hi||Math.abs(a.z)>hi){a.x=clamp(a.x,-hi,hi);a.z=clamp(a.z,-hi,hi);hit.blocked=hit.limit=true}
  return hit
 }
 moveBike(a,dx,dz,nextYaw,car=false){
  const sn=Math.sin(nextYaw),cs=Math.cos(nextYaw)
  const start={x:a.x,z:a.z}
  a.x+=dx;a.z+=dz
  const close=this.near(a.x,a.z,3.36).boxes
  let collision=false
  // Three circles follow the handlebar, floorboard and rear tyre. Resolve the
  // bicycle as a rigid body, preserving travel along a grazing wall.
  for(let pass=0;pass<5;pass++){
   let clear=true
   for(const b of close){
    if(!(b.mask&BIKE)||b.y>a.y+(car?1.42:1.92)||b.y+b.h<a.y+.025)continue
    for(const off of car?[-1.357,-.661,0,.661,1.357]:[-.632,0,.632]){
     const q=penetration(a.x+off*sn,a.z+off*cs,car?.959:off===0?.394:.322,b)
     if(!q)continue
     a.x+=q.x*q.depth;a.z+=q.z*q.depth;collision=true;clear=false
    }
   }
   if(clear)break
  }
  const hi=this.limit-(car?2.36:1.07)
  if(Math.abs(a.x)>hi||Math.abs(a.z)>hi){a.x=clamp(a.x,-hi,hi);a.z=clamp(a.z,-hi,hi);collision=true}
  if(collision&&Math.hypot(a.x-start.x,a.z-start.z)>.65+Math.hypot(dx,dz)){
   a.x=start.x;a.z=start.z;return {hit:true,along:0}
  }
  const floor=roadFloor(a.x,a.z,a.y)
  if(Math.abs(floor-a.y)>.38||inCove(a.x,a.z)||edgeOfMap(a.x,a.z,car?1.81:.75)){
   a.x=start.x;a.z=start.z;return {hit:true,along:0}
  }
  a.yaw=nextYaw;a.y=floor
  return {hit:collision,along:(a.x-start.x)*sn+(a.z-start.z)*cs}
 }
}
export const asphaltHeight=(x,z,fromY=Infinity)=>{
 if(hosted(x,z))return surfaceOffset(x,z,fromY)
 if(borderRoad(x,z))return -.055+linkRise(x,z)
 if(outer(x,z))return outsideOffset(x,z,fromY)
 if(z< -159.19&&z> -166.29){
   if(Math.abs(Math.abs(x)-31)<12.561||Math.abs(Math.abs(x)-82)<13.457||Math.abs(x-135)<16.549)return .069
 }
 if(x>366&&x<405.11&&z< -74.39&&z> -89.562)return .014
 if(x>395&&x<405&&z< -48.802&&z> -74.39&&Math.abs(x-399.91+.188*(z+60))<2.474)return .009
 if(crossingBox(x,z)&&bridgeAt(x,z,fromY)!==null)return .002
 if(isBlossom(x,z)){
   const h=streetHeight(x,z)
   if(h!==null)return h
 }
 // The east turnaround crosses the old downtown boundary. Sample the
 // street's measured width on both sides, including its seaward kerb.
 if(x>214&&x<247&&z>36&&z<60&&roads.hit(x,z))return routeHeight(x,z)
 if(x>230.5||x< -233||z< -230){
   if(z>=-392&&z<=-292||z>=-496&&levelFloor(x,z,fromY)!==null)return .003
   if(z<-923&&x> -306&&x< -231&&summitFloor(x,z,fromY)!==null)return .002
   if(x<-260||z<-697){
    const t=trailHeight(x,z)
    if(t!==null)return t
   }
   return z>57?.002:routeHeight(x,z)
 }
 if(x>188&&fromY<3.1&&roadFloor(x,z)>3.641){
   const distance=Math.min(Math.abs(z),Math.abs(z+52),Math.abs(z+106.8))
   return -.036*(1-smoothstep(3.26,4.04,distance))
 }
 const lane=project(x,z),d=Math.abs(lane.offset)
 if(d<11.711)return .038
 if(lane.offset>0){
    if(d<=mouthOut){
      const y=apronSurface(lane,roads)
      if(y!==null)return y
    }
    if(d>15.06&&(z< -192||x< -151&&z>38)&&roads.hit(x,z))return routeHeight(x,z)
 }
 if(d<=15.06)return .069
 if(z>65)return .007
 const n=Math.min(Math.abs(x-52*Math.round(x/52)),Math.abs(z-52*Math.round(z/52)))
 return -.035*(1-smoothstep(3.01,3.4,n))
}
export const stop=a=>{a.vx=a.vz=a.vy=a.speed=a.turn=0}
export const actor=(start={})=>({x:start.x||0,y:0,z:start.z||0,yaw:start.yaw||0,vx:0,vy:0,vz:0,grounded:true,
 speed:0,phase:0,turn:0,radius:.31,mode:'idle',status:'free',coyote:.12,buffer:0,land:0})
export function setMotion(a,mode,dt){
 if(a.mode!==mode){a.mode=mode;a.phase=0}
 else a.phase+=dt
}
function approach(from,to,step){return from+clamp(to-from,-step,step)}
export function walkStep(a,input,dt,world,viewYaw,onDeck=false){
 const mag=Math.hypot(input.side,input.fwd),strength=Math.min(mag,1), moving=mag>.056
 const previous=a.yaw
 const dir=viewYaw-Math.atan2(input.side,input.fwd)
 const max=input.tps?input.strafeSpeed:input.creep?1.62:input.sprint?6.56:4.15
 const goal= moving?max*strength:0
 const ux=Math.sin(dir),uz=Math.cos(dir)
 const face=a.grounded?13.2:6.5
 if(input.tps){
  const delta=wrap(viewYaw-a.yaw)
  a.yaw=wrap(a.yaw+clamp(delta*damp(18.6,dt),-12.6*dt,12.6*dt))
 }else if(moving){
  const delta=wrap(dir-a.yaw),e=clamp(delta*damp(face,dt),-10.6*dt,10.6*dt)
  a.yaw=wrap(a.yaw+e)
 }
 const facing=moving?Math.cos(wrap(dir-a.yaw)):1
 const target=goal*(input.tps?lerp(.72,1,smoothstep(-1,.83,facing)):lerp(.37,1,smoothstep(-.34,.91,facing)))
 const dot=a.vx*ux+a.vz*uz
 const offsetX=target*ux-a.vx,offsetZ=target*uz-a.vz
 const accel=a.grounded?(moving?(dot<-.34?37:23):31.7):11.7
 const k=Math.min(1,accel*dt/Math.max(.000001,Math.hypot(offsetX,offsetZ)))
 a.vx+=offsetX*k;a.vz+=offsetZ*k
 a.buffer=input.jump?.137:Math.max(0,a.buffer-dt)
 a.coyote=a.grounded?.106:Math.max(0,a.coyote-dt)
 if(a.buffer>0&&a.coyote>0&&!onDeck){
  a.vy=5.83;a.buffer=a.coyote=0;a.grounded=false
 }
 a.vy=Math.max(-18,a.vy-17.7*dt)
 const x=a.x,z=a.z,oldGround=a.grounded,preX=a.vx,preZ=a.vz
 const hit=world.move(a,{x:a.vx*dt,y:a.vy*dt,z:a.vz*dt},{radius:.31,height:1.755,mask:WALK})
 if(onDeck&&innerBay)stationClamp(a)
 else if(onDeck){a.z=Math.min(a.z,-24.824);a.y=8.35}
 a.grounded=hit.grounded||onDeck
 if(a.grounded||hit.ceiling)a.vy=0
 a.land=!oldGround&&a.grounded?.175:Math.max(0,a.land-dt)
 a.vx=clamp((a.x-x)/dt,-7,7);a.vz=clamp((a.z-z)/dt,-7,7)
 const v=Math.hypot(a.vx,a.vz),loss=Math.hypot(a.vx-preX,a.vz-preZ)
 if(hit.blocked&&loss>1.98&&a.grounded)a.strike={x:a.vx-preX,z:a.vz-preZ,speed:loss}
 a.speed=v;a.turn=wrap(a.yaw-previous)/dt
 setMotion(a,!a.grounded?'jump':v<.048?'idle':v<2.31?'walk':v>4.61?'sprint':'run',dt)
 return hit
}
export function driveStep(a,bike,input,dt,world){
 const orig=bike.speed,oldX=a.x,oldZ=a.z,oldYaw=a.yaw
 const brake=input.fwd<-.08||input.brake
 const high=input.sprint?15.8:11.8
 bike.reverseTime=brake&&orig<.16?bike.reverseTime+dt:0
 const reverse=bike.reverseTime>.3&&input.fwd<-.24&&!input.brake
 const target=reverse?-2.38:Math.max(0,input.fwd)*high
 const accel=brake&&!reverse?12.6:reverse?3.7:target===0?4.57:5.44-.144*Math.max(0,orig)
 bike.speed=approach(orig,target,dt*accel)
 const angle=-input.side*lerp(.601,.14,smoothstep(2,13.6,Math.abs(bike.speed)))
 bike.steer=lerp(bike.steer,angle,damp(9.8,dt))
 const turn=clamp(bike.speed*Math.tan(bike.steer)/1.46,-2.06,2.06)
 const yaw=wrap(oldYaw+turn*dt)
 const dx=Math.sin(yaw)*bike.speed*dt,dz=Math.cos(yaw)*bike.speed*dt
 const r=world.moveBike(a,dx,dz,yaw)
 if(r.hit){bike.speed=clamp(r.along/dt,Math.min(0,bike.speed),Math.max(0,bike.speed))*.82}
 a.vx=(a.x-oldX)/dt;a.vz=(a.z-oldZ)/dt;a.turn=wrap(a.yaw-oldYaw)/dt
 a.speed=Math.abs(bike.speed)
 bike.lean=lerp(bike.lean,-Math.atan2(turn*bike.speed,19.12)*.54,damp(8.51,dt));bike.brake=brake||r.hit
 Object.assign(bike,{x:a.x,y:a.y,z:a.z,yaw:a.yaw})
 setMotion(a,'ride',dt)
 return r
}

// A bicycle-model steering rack, combined tyre limit, short wheelbase and
// progressive self-centring. Steering and wheelspin are read by the same rig.
export function coupeStep(a,car,input,dt,world,traffic=[],clock=0){
 const before=car.speed,x=a.x,z=a.z,yaw=a.yaw
 const abs=Math.abs(before),active=!!(input.side||input.fwd||input.brake)
 if(active){car.cruise=false;car.itinerary=null}
 let throttle=Math.max(0,input.fwd),braking=input.brake||input.fwd<-.09
 let targetSteer=-input.side*lerp(.532,.063,smoothstep(2.7,27,abs))
 const rackMax=lerp(2.17,.55,smoothstep(4,26,abs))
 let automatic
 if(car.cruise&&car.itinerary){
   automatic=followCruise(a,car,dt,traffic,clock)
   targetSteer=automatic.steer
   throttle=automatic.throttle;braking=automatic.brake
 }else if(car.cruise){
   const lane=project(a.x,a.z),sign=car.cruiseDir
   const next=road(lane.s+sign*(6.76+abs*.372),sign*car.cruiseLane)
   const tx=next.x-a.x,tz=next.z-a.z
   const aim=Math.atan2(tx,tz),delta=wrap(aim-yaw)
   targetSteer=clamp(Math.atan(2*2.71*Math.sin(delta)/Math.max(1,Math.hypot(tx,tz))),-.47,.47)
   automatic=pilot(a,car,dt,lane,targetSteer,traffic,clock)
   throttle=automatic.throttle;braking=automatic.brake
 }
 car.reverseTime=input.fwd<-.2&&!input.brake&&before<.19?car.reverseTime+dt:0
 const reversing=car.reverseTime>.278
 const gear=abs<9?1:abs<17.7?2:abs<26.71?3:4
 const h=abs/38
 let drive=throttle*(input.sprint?9.56:7.42)*(1-.41*h*h)
 if(before<-.12&&throttle)drive=14.1
 // Aerodynamic drag and rolling resistance keep coasting perceptible.
 const drag=Math.sign(before)*(.23+abs*.047+before*before*.00233)
 const slope=roadTilt(a.x,a.z,a.yaw,a.y)
 if(automatic)car.speed=automatic.speed
 else if(reversing)car.speed=approach(before,-5.65,5.42*dt)
 else if(braking)car.speed=approach(before,0,dt*(input.brake?15.31:11.38))
 else{
   const delta=drive-drag+(abs>.36||throttle?Math.sin(slope.pitch)*6.34:0)
   car.speed=clamp(before+delta*dt,-5.8,input.sprint?39.6:33.4)
   if(throttle===0&&before*car.speed<=0)car.speed=0
 }
 car.steer=approach(car.steer,targetSteer,dt*rackMax*(Math.abs(targetSteer)<Math.abs(car.steer)?1.56:1))
 const yawRate=car.speed*Math.tan(car.steer)/2.71
 const maxRate=Math.min(1.72,(input.brake?16.42:12.67)/Math.max(1,abs))
 const turnRate=clamp(yawRate,-maxRate,maxRate)
 const newYaw=wrap(yaw+turnRate*dt)
 car.slip=lerp(car.slip,(input.brake?-.19:-.064)*turnRate*smoothstep(4,17,abs),damp(input.brake?5.1:8.43,dt))
 const heading=newYaw+Math.atan(.47*Math.tan(car.steer))+car.slip
 const step=car.speed*dt
 const r=world.moveBike(a,step*Math.sin(heading),step*Math.cos(heading),newYaw,true)
 const lost=Math.abs(car.speed-r.along/dt)
 if(r.hit){
   car.speed=clamp(r.along/dt,Math.min(0,car.speed),Math.max(0,car.speed))
   if(lost>.79)car.speed*=.922
   if(lost>3.1){car.cruise=false;car.itinerary=null}
 }
 car.brake=braking||r.hit;car.throttle=throttle;car.gear=reversing||car.speed<-.13?'R':gear
 a.vx=(a.x-x)/dt;a.vz=(a.z-z)/dt;a.speed=Math.abs(car.speed);a.turn=wrap(a.yaw-yaw)/dt
 Object.assign(car,{x:a.x,y:a.y,z:a.z,yaw:a.yaw})
 setMotion(a,'drive',dt);return {...r,lost}
}
