import {arterialCapacity} from './capacity.js'
import {seeded,PI} from '../library/kit.js'
import {clamp} from '@arcforge2/core'
import {createVehicle} from '../fleet/index.js'
import {createTraffic,signalAt,roundedLoop,laneContacts} from '../fleet/traffic.js'
import {A,B,H,L,Q,R,road,junctions,throughAt} from '../library/alignment.js'
import {arterialLights} from '../library/avenue.js'

const mod=(x,n)=>x-n*Math.floor(x/n)
export {throughAt}
const ordered=(a,b)=>a.u-b.u
const half=1.625,outerZ=42.352,upperZ=-106.8+half,entry=5.46
const palette=[0x547388,0xac3c38,0x177171,0xf5f4f2,0x184996,0x393c52,0x99be5c]
const models=['hatch','mini','suv','taxi','hatch','van','suv','taxi','mini']
const empty=[]

// S belongs to the original centreline and is also used by manual cruise.
// U instead measures metres along the offset lane, increasing in the
// direction of travel. The bend length differs on the two carriageways.
function ringLane(sign,offset){
 const lane=sign*offset,width=2*A,span=2*B,arc=Q*(R+lane)/R
 const halfLap=width+span+2*arc,length=2*halfLap
 const scale=(u,oldQ,newQ)=>{
  if(u<=width)return u
  if(u<width+oldQ)return width+(u-width)*newQ/oldQ
  if(u<=width+oldQ+span)return u-oldQ+newQ
  return width+newQ+span+(u-width-oldQ-span)*newQ/oldQ
 }
 const station=s=>mod(sign*((s>=H?halfLap:0)+scale(s%H,Q,arc)),length)
 const sample=(u,c)=>{
  const d=mod(sign*u,length),local=d%halfLap
  const s=(d>=halfLap?H:0)+scale(local,arc,Q)
  const p=road(s,lane)
  c.s=s;c.x=p.x;c.z=p.z;c.y=p.y+.036
  c.dx=sign*p.tx;c.dz=sign*p.tz;c.yaw=p.yaw+(sign<0?PI:0)
  c.pitch=-Math.atan(sign*p.slope);c.k=(local>width&&local<width+arc||local>width+arc+span)?sign/(R+lane):0
  return c
 }
 return {length,sign,lane,station,sample,cars:[],name:'ring'+lane,
  stops:junctions.map(s=>({u:mod(station(s)-8.02,length),phase:'through'}))}
}
function localLane(name,corners,r,main,axis){
 const path=roundedLoop(corners,r),ns=axis==='ns'
 const secondary=ns?main:2
 const stops=[]
 const primaryU=path.along(main,0),minorU=path.along(secondary,ns?-52:0)
 if(ns){
  // The side street feeds the third westbound lane. No path proceeds
  // straight across the median towards the waterfront.
  const east=corners[0][0]+half
  stops.push({u:path.legs[0].turn+1.39,phase:'side'})
  for(const x of [east-52,east-104])stops.push({u:path.along(1,x+8.02),phase:'through'})
 }
 const sample=(u,c)=>{
  path.at(u,c)
  c.s=c.dx*c.x+c.dz*c.z
  // Blend across the flush junction from local asphalt to the avenue.
  const t=clamp((c.z-37.55)/3.84,0,1)
  c.y=-.032+.069*t*t*(3-2*t)
  c.pitch=-Math.atan(.069*6*t*(1-t)*c.dz/3.84)
  return c
 }
 return {name,axis,ns,main,path,primaryU,minorU,sample,length:path.length,cars:[],stops,
  cornerV:ns?4.36:r>6?5.19:3.82}
}
function centreLanes(){
 // The top street and ±104 m feeders physically close the two downtown
 // circuits without a reset. Opposing east-west routes are concentric at
 // the four corners of the northern block, 3.25 m apart.
 const underpass=(name,x,i)=>localLane(name,[
  [x-half,outerZ],[x-104+half,outerZ],[x-104+half,upperZ],[x-half,upperZ]
 ],entry,i,'ns')
 return [
  underpass('city-west',0,0),underpass('city-east',104,2),
  localLane('market-east',[[53.625,half],[53.625,-53.625],[-53.625,-53.625],[-53.625,half]],7.512,0,'ew'),
  localLane('market-west',[[-50.375,-half],[-50.375,-50.375],[50.375,-50.375],[50.375,-half]],4.262,0,'ew')
 ]
}
const ahead=(location,c)=>mod(location-c.u,c.loop.length)
const relative=(location,c)=>mod(location-c.u+c.loop.length*.5,c.loop.length)-c.loop.length*.5
function constrain(c,gap,v,reason){
 const d=Math.max(0,gap)
 c.clearance=Math.min(c.clearance,d)
 const target=Math.min(Math.sqrt(v*v+8.4*d),.731*v+1.33*d)
 if(target<c.target){c.target=target;c.hold=reason}
}
function checkLight(c,u,color){
 if(color==='green')return
 const d=mod(u-c.u-c.l*.5,c.loop.length)
 if(d>65)return
 if(color==='yellow'&&d<c.speed*c.speed/10.7+.23)return
 constrain(c,d-.42,0,'signal')
}
function gate(c,d,owner,primary,lights){
 const front=d-.5*c.l,line=primary?10.5:9.36
 if(front<line||front>39)return
 // Keep both the box and departure crossing clear when a queue backs up.
 const full=c.gap<front+5.34+c.l&&c.leader.speed<2
 if(full||owner&&owner!==c.axis)constrain(c,front-line-.42,0,full?'queue':'cross')
 if(primary)checkLight(c,c.loop.primaryU-line,lights[c.axis])
}
function priority(cars,primary){
 let chosen=null,eta=Infinity,busy=null
 for(const c of cars){
  const d=relative(primary?c.loop.primaryU:c.loop.minorU,c)
  if(primary)c.mainGap=d;else c.minorGap=d
  if(d<-.5*c.l-4.34||d>36)continue
  if(d-.5*c.l<(primary?10.5:9.36))busy=c.axis
  else if(!primary){
   const predicted=(d-.5*c.l-4.34)/Math.max(2.43,c.speed)
   if(predicted<eta){chosen=c.axis;eta=predicted}
  }
 }
 return busy||chosen
}
function reserve(lane,location,lateral,sideV,width,depth,v){
 for(const c of lane.cars){
  const ahead=mod(location-c.u,lane.length)
  if(ahead>57||ahead<.028)continue
  const separation=ahead-depth-c.l*.5
  const horizon=clamp((separation+depth)/Math.max(3.25,c.speed),.16,1.66)
  const future=lateral+sideV*horizon,limit=c.w*.5+width+.117
  if(Math.abs(lateral)>limit&&(Math.abs(future)>limit&&future*lateral>=0||Math.abs(sideV)<.218))continue
  // Reserve the zebra itself when a pedestrian crosses its approach.
  let gap=separation-(depth>.71?1.19:.911)
  if(!lane.sign&&depth<.72){
   if(c.mainGap-.5*c.l>=10.5&&Math.abs(c.mainGap-ahead+6.54)<2.05)gap=Math.min(gap,c.mainGap-.5*c.l-10.91)
   if(c.minorGap-.5*c.l>=9.36&&Math.abs(c.minorGap-ahead+6.54)<2.05)gap=Math.min(gap,c.minorGap-.5*c.l-9.78)
  }
  constrain(c,gap,Math.max(0,v),'obstacle')
 }
}
function pose(c){
 c.root.position.set(c.x,c.y,c.z)
 c.root.rotation.set(c.pitch,c.yaw,0,'YXZ')
}
export function createCityTraffic(scene){
 const base=createTraffic(scene,{y:-.032,seed:13,perLane:0,edge:84})
 const core=[],pool=[],lanes=centreLanes(),cars=[],r=seeded(742121)
 const lights=signalAt(0)
 function spawn(loop,id,kind,u,top,seed,color){
  const vehicle=createVehicle({kind,seed,color}),root=vehicle.root
  const c={id,kind,vehicle,root,w:vehicle.size.w,l:vehicle.size.l,
   axis:loop.axis,sign:loop.sign,lane:loop.lane,arterial:!!loop.sign,
   u,speed:top*.79,top,peak:top,brake:false,dx:0,dz:0,k:0,pitch:0,yaw:0,
   hold:null,clock:0,steer:0,signal:false,lights:false,entered:false}
  Object.defineProperty(c,'loop',{value:loop})
  loop.sample(u,c);pose(c);scene.add(root);loop.cars.push(c)
  if(loop.sign){root.visible=false;pool.push(c)}else core.push(c)
 }
 const initial=[-25,28,-16,-37]
 for(let j=0;j<4;j++){
  const lane=lanes[j],n=lane.ns?11:7
  for(let i=0;i<n;i++){
   const id=i*4+[0,2,1,3][j],kind=i===0?['hatch','taxi','van','hatch'][j]:models[(id*5+j)%models.length]
   const u=mod(lane.primaryU+initial[j]+lane.length*i/n,lane.length)
   spawn(lane,id,kind,u,kind==='van'?6.72:7.68+(id%4)*.29,13+id)
  }
 }
 for(const sign of [-1,1])for(const [k,offset] of [2.994,6.447].entries()){
  const n=k?54:41,lane=ringLane(sign,offset);lanes.push(lane)
  for(let i=0;i<n;i++){
   const kind=r.pick(models),index=pool.length
   const color=kind==='hatch'?r.pick(palette):undefined
   const top=k?10.8+5.6*r():15.7+5.12*r()
   spawn(lane,1000+index,kind,lane.station((i+.18+r()*.47)*L/n),top,401+index,color)
  }
 }
 const demand=arterialCapacity(lanes,core,pool,cars,pose)
 const projectContact=laneContacts(lanes)
 let time=0,disposed=false
 function advance(dt,clock,player,people,blockers){
  const through=throughAt(clock)
  signalAt(clock,lights)
  const main=priority(core,true),minor=priority(core,false)
  // All decisions use the same tick snapshot. Advancing the leader early
  // would make following distance depend on the storage order.
  for(const c of cars){
   const lane=c.loop
   const gap=ahead(c.leader.u,c)-(c.leader.l+c.l)*.5
   c.gap=gap;c.target=c.top;c.hold=null;c.clearance=Infinity
   constrain(c,gap-1.429,c.leader.speed,'leader')
   if(!c.arterial){
    gate(c,c.mainGap,main,true,lights);gate(c,c.minorGap,minor,false,lights)
    c.target=Math.min(c.target,Math.sqrt(lane.cornerV**2+6.1*Math.max(0,c.toTurn)))
   }
   for(const stop of lane.stops){
    checkLight(c,stop.u,stop.phase==='side'?(through==='red'?'green':'red'):through)
   }
  }
  if(player?.status!=='air')projectContact(player,reserve)
  for(const ob of people)projectContact(ob,reserve)
  for(const ob of blockers)projectContact(ob,reserve)
  for(const c of cars){
   const accel=c.arterial?3.79:c.kind==='van'?1.93:2.9
   const v=Math.min(c.clearance/Math.max(dt,.0001),Math.max(0,c.speed+clamp(c.target-c.speed,-9.4*dt,accel*dt)))
   c.brake=v<.2||v<c.speed-.007
   c.speed=v<.014&&c.target<.02?0:v
   const lane=c.loop
   c.u=mod(c.u+c.speed*dt*Math.cos(c.pitch),lane.length)
   lane.sample(c.u,c)
   if(!c.arterial)c.entered=c.mainGap-c.l*.5<10.5&&c.mainGap+c.l*.5> -4.34
  }
 }
 function tick(dt=0,{clock,night=false,player,pedestrians=empty,blockers=empty}={}){
  if(disposed)return
  time=clock??time+dt
  arterialLights(throughAt(time));base.update(dt,{clock:time,night})
  let remain=clamp(dt,0,.25)
  do{
   const h=Math.min(1/30,remain)
   advance(h,time-remain+h,player,pedestrians||empty,blockers||empty)
   remain-=h
  }while(remain>1e-7)
  for(const c of cars){
   const d=(c.arterial?131:127)+(demand.level===2?21:0)
   c.root.visible=!player||(c.x-player.x)**2+(c.z-player.z)**2<d*d
   pose(c)
   if(!c.root.visible)continue
   c.lights=night;c.clock=time
   c.steer=Math.atan((c.kind==='van'?3.186:c.kind==='mini'?2.3:c.kind==='suv'?2.855:c.kind==='taxi'?2.836:2.478)*c.k)
   c.signal=!c.arterial&&c.toTurn<10?(c.turnDir>0?'left':'right'):false
   c.vehicle.update(dt,c)
  }
  return lights
 }
 function dispose(){
  if(disposed)return
  disposed=true
  for(const c of demand.fleet)c.vehicle.dispose()
  for(const lane of lanes)lane.cars.length=0
  cars.length=core.length=pool.length=0
  base.dispose()
 }
 return {...base,cars,arterial:pool,core,update:tick,dispose,setDensity:demand.setDensity}
}
