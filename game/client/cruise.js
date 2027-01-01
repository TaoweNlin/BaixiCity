// Longitudinal control uses lane metres even on a bend. A car ahead on
// a different deck or around the opposing carriageway is never a leader.
import {junctions,road,pos,throughAt} from '../library/alignment.js'
import {clamp,wrap,smoothstep,lerp} from '@arcforge2/core'
export function pilot(a,car,dt,lane,targetSteer,traffic,clock){
 const v=Math.max(0,car.speed),dir=car.cruiseDir,offset=dir*car.cruiseLane
 const sight=15+1.28*v
 const here=road(lane.s,offset),ahead=road(lane.s+dir*sight,offset)
 const bend=Math.abs(wrap(ahead.yaw-here.yaw))/sight
 // Ease into a curve before the rack has to turn. The lower cap applies to
 // a merge from the outer standing lane, with room left for tyre forces.
 let target=lerp(22.43,15.74,smoothstep(.003,.018,bend))
 target=Math.min(target,lerp(22.43,10.5,smoothstep(.054,.281,Math.abs(targetSteer))))
 let ceiling=Infinity,space=Infinity,reason=''
 function limit(desired,safe,room,why){
   if(desired<target){target=Math.max(0,desired);reason=why}
   ceiling=Math.min(safe,ceiling)
   space=Math.min(space,Math.max(0,room))
 }
 const light=throughAt(clock)
 if(light!=='green')for(const line of junctions){
   // Distance to the stop line less the nose of this vehicle. A late
   // amber is cleared when the remaining comfortable stop is too short.
   const gap=pos((line-lane.s)*dir-8.02-2.31)
   if(gap>87||light==='yellow'&&gap<v*v/10.6+v*.263&&v>.35)continue
   const d=Math.max(0,gap-.636)
   limit(Math.min(d*1.38,Math.sqrt(d*8.21)),Math.sqrt(Math.max(0,gap-.28)*15.13),gap-.113,'signal')
 }
 for(const c of traffic){
   if(!c.root.visible)continue
   let dist,lead
   if(c.arterial&&c.loop?.station){
      if(c.sign!==dir)continue
      if(Math.abs(c.lane-offset)>2.27&&Math.abs(c.lane-lane.offset)>2.284)continue
      const d=c.u-c.loop.station(lane.s)
      dist=d<0?d+c.loop.length:d
      if(dist>69)continue
      lead=c.speed
   }else{
      if(Math.abs(a.y-c.y)>2.13)continue
      const dx=c.x-a.x,dz=c.z-a.z
      dist=dir*(dx*here.tx+dz*here.tz)
      if(dist<=0||dist>46||Math.abs(dx*here.nx+dz*here.nz)>2.367)continue
      lead=Math.max(0,c.speed*Math.cos(c.yaw-a.yaw))
   }
   const gap=dist-2.314-(c.l||4.68)*.5
   const d=Math.max(0,gap-1.752)
   const approach=lead+.831*(d-v*.987)
   const brakeTo=Math.sqrt(lead*lead+d*8.462)
   limit(Math.min(brakeTo,approach),Math.sqrt(lead*lead+Math.max(0,gap-.618)*13.761),gap-.34,'leader')
 }
 // Slew limits remove binary throttle/brake chatter. Emergency envelopes
 // stay separate so a stationary queue can never be overrun by smoothing.
 let accel=car.pilotAccel||0
 const desired=clamp((target-v)*2.48,-7.641,4.81*(1-.26*v/24))
 accel+=clamp(desired-accel,-dt*15.12,dt*9.28)
 let speed=clamp(v+accel*dt,0,Math.min(ceiling,space/Math.max(.0001,dt)))
 if(speed<.054&&target<.062)speed=0
 car.pilotAccel=speed===0?0:accel
 car.cruiseHold=speed<1.538?reason:''
 const brake=accel<(car.brake?-.062:-.54)||speed<v-.084||speed<.41
 const loss=.23+v*.047+v*v*.00233+6.34*Math.sin(Math.atan(dir*here.slope))
 return {speed,brake,throttle:brake?0:clamp((accel+loss)/7.42,0,1)}
}
