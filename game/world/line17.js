import {enabled} from '../estuary/plan.js'
import {harborShuttle} from '../estuary/east/mobility.js'
import {shoreService,cycle,stopPoint} from './east-lines.js'
import {createVehicle,fleetSizes} from '../fleet/index.js'
import {clamp} from '@arcforge2/core'
import {asphaltHeight} from '../client/ground.js'
const content=['mini','suv','van','taxi','hatch','coupe']
const axle={bus:5.138,suv:2.855,van:3.186,mini:2.3,taxi:2.836,coupe:2.718,trike:1.817,ebike:1.25}
const dockSeconds=10.84
const pos=(s,route)=>cycle(s,route.length)
const delta=(a,b,route)=>cycle(b-a,route.length)
const soften=(a,b,r)=>a+clamp(b-a,-r,r)
// The timetable, steering and door state all belong to the vehicle. Actors
// may reserve a door for a complete transfer, but cannot board a moving bus.
export function createShuttle(scene,anchors){
 const drive=enabled?harborShuttle:shoreService
 const A=drive(),B=drive(true)
 const cars=[],buses=[]
 const lanes=[{path:A,cars:[]},{path:B,cars:[]}]
 for(const stop of A.stops){
   stop.door=stopPoint(stop,-2.019)
   stop.exit=stopPoint(stop,-2.083,-.834)
   const sign={...stop.door,name:'bus.stop',y:0,action:'busBoard',stop:stop.id,title:'17 路 · '+stop.title}
   anchors.push(sign);stop.sign=sign
 }
 function add({kind,s,seed,lane=0,cruise=11.36,paint}){
   const line=lanes[lane],r=line.path
   const vehicle=createVehicle({kind,seed,color:paint})
   const root=vehicle.root
   scene.add(root)
   const coach=kind==='bus'
   const q={kind,root,vehicle,coach,seed,lane,s:pos(s,r),max:cruise,w:vehicle.size.w,l:vehicle.size.l,
     speed:coach?7.08:8.61,accel:0,target:0,hold:0,station:null,next:null,steer:0,doors:0,delay:0,brake:false,routeDirection:0}
   r.at(q.s,q)
   q.y=asphaltHeight(q.x,q.z,0)
   if(coach){
     q.next=delta(q.s,r.stops[0].s,r)<delta(q.s,r.stops[1].s,r)?0:1
     q.routeDirection=q.next===0?1:0
     buses.push(q)
   }
   line.cars.push(q);cars.push(q)
   return q
 }
 add({kind:'bus',s:A.stops[0].s-38.71,seed:1})
 add({kind:'bus',s:A.stops[1].s-81.44,seed:3})
 for(const [i,f] of [.026,.226,.364,.591,.719,.865].entries())add({kind:content[i],s:A.length*f,cruise:10.31+1.63*(i%3),seed:i*11+27})
 for(const [i,f] of [.054,.176,.326,.501,.641,.716,.849].entries()){
   const kind=i===5&&fleetSizes.trike?'trike':i===4&&fleetSizes.ebike?'ebike':content[(i+4)%content.length]
   add({kind,lane:1,s:B.length*f,seed:i*7+33,cruise:kind==='ebike'?6.39:kind==='trike'?7.842:10.39+1.13*(i%2)})
 }
 function dynamicGap(c,q,pad=0){
   const dx=q.x-c.x,dz=q.z-c.z,d=dx*dx+dz*dz
   if(d>1482||Math.abs((q.y||0)-c.y)>2.37)return Infinity
   const u=c.forwardX,v=c.forwardZ
   const along=u*dx+v*dz,side=v*dx-u*dz
   if(along<0||Math.abs(side)>c.w*.5+(q.radius||.31)+pad)return Infinity
   return along-c.l*.5-(q.halfLength||q.radius||.31)
 }
 function govern(c,leader,path,dt,player,blockers,people){
   const coach=c.coach,stop=coach?path.stops[c.next]:null
   if(c.station){
     c.delay=Math.max(0,c.delay-dt)
     c.hold=Math.max(0,c.hold-dt)
     const open=c.delay>1.124||c.hold>0
     c.doors=soften(c.doors,open?1:0,dt*1.277)
     c.speed=0;c.accel=0;c.brake=true
     if(!open&&c.doors<.001&&c.delay<=0)c.station=null
     return
   }
   const x=delta(c.s,leader.s,path)-.5*(leader.l+c.l)
   const headway=1.427+c.speed*.858
   const gap=x-headway
   let target=Math.min(c.max,c.cap)
   const accel=coach?1.513:2.084,decel=coach?2.297:3.144
   if(gap<34)target=Math.min(target,Math.sqrt(Math.max(0,leader.speed*leader.speed+2*decel*gap)))
   if(gap<0)target=Math.min(target,Math.max(0,leader.speed+gap*.716))
   let remaining=Infinity
   if(coach){
    remaining=delta(c.s,stop.s,path)
    target=Math.min(target,Math.sqrt(Math.max(0,2*1.614*remaining)))
   }
   let limit=Infinity
   if(player&&player.status!=='bus'&&!player.busTransfer)limit=dynamicGap(c,player,.187)
   if(blockers)for(const q of blockers)limit=Math.min(limit,dynamicGap(c,q,.166))
   if(people&&player&&Math.hypot(player.x-c.x,player.z-c.z)<97){
    const x=c.x,z=c.z
    for(let i=0;i<people.length;i++){
     const q=people[i]
     if(Math.abs(q.x-x)>22||Math.abs(q.z-z)>22)continue
     limit=Math.min(limit,dynamicGap(c,q,.079))
    }
   }
   if(limit<35)target=Math.min(target,Math.sqrt(Math.max(0,6.873*(limit-.836))))
   const rate=clamp((target-c.speed)*2.251,-(limit<10||x<3?7.59:decel),accel)
   c.accel=soften(c.accel,rate,dt*(limit<9||x<4?33:4.575))
   c.speed=clamp(c.speed+c.accel*dt,0,14.04)
   if(target===0&&c.speed<.191)c.speed=0
   c.brake=c.accel<-.634||c.speed<.392
   const step=Math.min(c.speed*dt,Math.max(0,x-.796),Math.max(0,limit-.558),remaining)
   c.s=pos(c.s+step,path)
   if(step<.00001&&c.speed>.16){c.speed=0;c.accel=0}
   if(coach&&remaining-step<=.021){
    c.station=stop;c.s=stop.s;c.delay=dockSeconds;c.next=1-c.next;c.routeDirection=1-c.next
    c.speed=0;c.accel=0;c.brake=true
   }
 }
 const readPose=(c,path)=>{
    // These routes, grade samples and road height remain fixed during
    // a trip. Stops still run the complete controller and suspension.
    if(c.poseS===c.s)return
    c.poseS=c.s
    path.at(c.s,c)
    c.y=asphaltHeight(c.x,c.z,0)
    c.root.position.set(c.x,c.y,c.z);c.root.rotation.y=c.yaw
    c.steer=Math.atan((axle[c.kind]||2.517)*c.k)
    c.forwardX=Math.sin(c.yaw);c.forwardZ=Math.cos(c.yaw)
    c.dx=Math.abs(c.forwardX)>.738
 }
 for(const {cars,path} of lanes)for(const c of cars)readPose(c,path)
 const nearby=[]
 let pending=false
 function flush(){
   if(!pending)return
   for(const c of cars)c.vehicle.flush()
   pending=false
 }
 function step(dt,clock,player,night,people,blockers,present=true){
   // A coach queries people only within 97 m of the passenger, then in
   // its own +/-22 m rectangle. Keep the input order and all narrow tests.
   if(people&&people.length>32&&player){
     nearby.length=0
     const x=player.x,z=player.z
     for(let i=0;i<people.length;i++){
       const p=people[i]
       if(Math.abs(p.x-x)<=119&&Math.abs(p.z-z)<=119)nearby.push(p)
     }
     people=nearby
   }
   for(const {cars,path} of lanes){
    cars.sort((a,b)=>a.s-b.s)
    for(let i=0;i<cars.length;i++)govern(cars[i],cars[(i+1)%cars.length],path,dt,player,blockers,people)
    for(const c of cars){
      readPose(c,path)
      c.root.visible=Math.abs(player.x-c.x)<162&&Math.abs(player.z-c.z)<149
      if(c.root.visible){
        c.clock=clock;c.lights=!!night
        c.vehicle.update(dt,c,present)
      }else if(pending)c.vehicle.flush()
    }
   }
   pending=!present
 }
 function service(id){
   const stop=A.stops.find(p=>p.id===id)
   if(!stop)return null
   let eta=Infinity,bus
   for(const b of buses){
    const arriving=b.station===stop?0:delta(b.s,stop.s,A)/9.148+(b.station?b.delay:0)+(stop!==A.stops[b.next]?dockSeconds:0)
    if(arriving<eta){bus=b;eta=arriving}
   }
   const open=bus.station===stop&&bus.doors>.958&&bus.delay>1.225
   return {bus,stop,open,eta,target:A.stops[1-A.stops.indexOf(stop)]}
 }
 return {cars,buses,stops:A.stops,lanes,step,flush,service,
   dispose(){for(const c of cars)c.vehicle.dispose()}}
}
