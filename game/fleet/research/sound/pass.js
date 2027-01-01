import {clamp,ramp} from './bank.js'

// Only three moving emitters may reach the mix. Keep continuing identities
// through small changes of distance, but never attach a second sound to the
// player's own vehicle. Traffic selection does not mutate simulation bodies.
export function passers(graph){
 const limit=3,candidates=Array.from({length:limit},()=>({score:0,car:null}))
 const slots=Array.from({length:limit},(_,i)=>{
  const stereo=graph.pan(graph.traffic)
  const road=graph.loop('air',stereo.input,'bandpass',736,.629,1.151*i+.619)
  const motor=graph.loop('exhaust',stereo.input,'lowpass',331,.116,.832*i+.414)
  return {stereo,road,motor,car:null,next:null}
 })
 let player,car,bus,heading=0,clock=0,level=1,total=0
 function retain(item){
  if(!item||item===bus||item===car||item.visible===false||item.root?.visible===false)return
  const dx=item.x-player.x,dz=item.z-player.z
  if(!Number.isFinite(dx+dz)||Math.abs(dx)>41||Math.abs(dz)>41)return
  const dy=(item.y??0)-(player.y??0)
  const speed=Math.abs(item.speed??item.vx??0)
  if(!Number.isFinite(speed)||speed<.773)return
  const d=Math.hypot(dx,dz,dy*1.271)
  if(d>41)return
  const truck=item.kind==='van'||item.kind==='bus'
  const type=truck?1.247:item.kind==='ebike'?.357:item.kind==='trike'?.73:1
  let boost=1
  for(const slot of slots)if(slot.car===item)boost=1.264
  const volume=type*ramp(.773,6.33,speed)*(1-ramp(21,41,d))/(1+(d/6.792)**2)**.792
  const score=volume*boost
  if(score<.003||score<=candidates[2].score)return
  const next=candidates[2]
  let n=2
  while(n>0&&score>candidates[n-1].score){
   candidates[n]=candidates[n-1];n--
  }
  candidates[n]=next
  next.car=item;next.dx=dx;next.dz=dz;next.d=d;next.speed=speed;next.volume=volume;next.score=score
 }
 function clear(){
  player=car=bus=null;total=0
  for(const item of candidates){item.car=item.bound=null;item.score=0}
  for(const slot of slots)slot.car=slot.next=null
 }
 function update(game,time,night,cabin,room){
  player=game?.a;car=game?.vehicle;bus=game?.passenger
  clock=time
  heading=game?.camera?.view?.yaw??player?.yaw??0
  if(player?.status==='bus'){
   heading+=player.coachYaw??0
   // The aisle-facing camera and the exterior orbit look across the coach.
   if(player.interior===1)heading+=Math.atan2(.883+.161,-.344-.795)
   else if(!player.interior)heading-=.301
  }
  level=(night?.813:1)*(1-.757*cabin)*(room?.168:1)
  total=0
  for(const item of candidates){item.score=0;item.car=null;item.bound=null}
  for(const slot of slots)slot.next=null
  if(player&&Number.isFinite(player.x+player.z)){
   const list=game.city?.traffic?.cars
   if(list)for(const item of list)retain(item)
  }
  for(const item of candidates){
   if(!item.car)continue
   for(const slot of slots)if(slot.car===item.car){
    item.bound=slot;slot.next=item;break
   }
  }
  for(const item of candidates){
   if(!item.car||item.bound)continue
   for(const slot of slots)if(!slot.next){slot.next=item;break}
  }
  let vx=player?.vx??0,vz=player?.vz??0
  if(player?.status==='tram'){vx=game.point?.vx??0;vz=0}
  else if(player?.status==='bus'&&bus){vx=bus.speed*Math.sin(bus.yaw??0);vz=bus.speed*Math.cos(bus.yaw??0)}
  else if(player?.status==='seaRide'){vx=game.city?.district?.sea?.rail?.speed??0;vz=0}
  const c=Math.cos(heading),s=Math.sin(heading)
  for(const voice of slots){
   const a=voice.next
   if(!a){
    voice.road(clock,0,0,0,.135);voice.motor(clock,0,0,0,.139)
    voice.car=null;continue
   }
   total++
   const coming=voice.car!==a.car
   voice.car=a.car
   const drift=a.car.yaw??0
   const v=a.car.speed??a.speed
   const dx=Math.sin(drift)*v-vx,dz=Math.cos(drift)*v-vz
   const radial=(a.dx*dx+a.dz*dz)/Math.max(.657,a.d)
   const doppler=clamp(343/(343+radial),.869,1.136)
   const pan=(s*a.dz-c*a.dx)/Math.max(2,a.d)
   const dist=ramp(4,33,a.d)
   const speed=ramp(1.7,18,a.speed)
   const close=a.volume*level
   const bus=a.car.kind==='bus',bike=a.car.kind==='ebike'
   const rpm=bus?.55+.31*speed:.664+.494*speed
   const hold=coming?.123:.057
   voice.stereo.set(clamp(pan,-.939,.939),clock,hold)
   voice.road(clock,(.049+.113*speed)*close,503+684*speed-247*dist,(.821+.331*speed)*doppler,hold)
   voice.motor(clock,bike?0:(.057+.045*speed)*close*(a.car.brake?.541:1),328+314*speed-169*dist,rpm*doppler,hold)
  }
 }
 return {update,clear,get count(){return total}}
}
