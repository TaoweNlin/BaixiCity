import {chooseCruise} from '../estuary/east/cruise.js'
import {enabled as innerBay,hosted,inCove,inGallery,inVisitor} from '../estuary/plan.js'
import {avenues} from '../estuary/avenues.js'
import * as T from 'three'
import {createCourse} from '../fleet/zhuxi/course.js'
import {planTransfer,alignTransfer} from '../actors/transition.js'
import {createInteraction} from '../actors/residents/index.js'
import {createFlurries} from '../world/flurries.js'
import {choosePickup,deliverable} from './delivery.js'
import {climate} from '../pipeline/rain-field.js'
import {createPerson,costumes} from '../actors/index.js'
import {createVehicle,riderAnchors,driverAnchors} from '../fleet/index.js'
import {clamp,lerp,mixAngle,wrap,dist,smooth,turn} from '@arcforge2/core'
import {crossDoor,transitRide,switchCarriage} from './passenger.js'
import {Ground,actor,stop,setMotion,walkStep,driveStep,coupeStep,asphaltHeight} from './ground.js'
import {crowd} from './people.js'
import {foliageFocus} from '../pipeline/sight.js'
import {occlusion,screenPosts} from './occlusion.js'
import {createVoyager} from './voyager.js'
import {driverHands} from './cockpit.js'
import {TraversalEffects} from '../effects/traversal.js'
import {isBlossom} from '../world/atlas.js'
import {edgeOfMap} from '../metro/decks.js'
import {aeronaut} from './aeronaut.js'
import {flightKit} from '../actors/aero-kit.js'
import {makeCombat} from '../tps/combat.js'
import {makeTraversal,travelEdge} from './traversal.js'
import {makeRaid} from '../raid/index.js'
import {chaseCamera} from './camera.js'
import {signalColors} from '../library/street.js'
import {signalAt,tramStops} from '../fleet/traffic.js'
import {stops as classicStops} from '../library/transit.js'
import {project,road,roadFloor,roadTilt,zone} from '../library/alignment.js'
import {grade} from '../world/datum.js'
import {outer,land} from '../metro/region.js'
import {regionalPickup} from '../metro/destinations.js'
import {lifts,platform as lookoutDeck,under} from '../metro/decks.js'
import {localTo} from '../world/city.js'
// Reject out-of-range city residents before the exact circular distance test.
const near=(a,b,r)=>Math.abs(a.x-b.x)<r&&Math.abs(a.z-b.z)<r&&Math.abs((a.y??0)-(b.y??0))<.72&&dist(a,b)<r
const at=(o,offset,side=0)=>({x:o.x+Math.sin(o.yaw)*offset+Math.cos(o.yaw)*side,z:o.z+Math.cos(o.yaw)*offset-Math.sin(o.yaw)*side})
const still=()=>({side:0,fwd:0})
export function makePlay(look,city,options,events,pref={}){
 const {scene,cam}=look,{traffic,anchors}=city
 const a=actor(options.bayStart)
 const stops=traffic.rail.names||classicStops
 const reel=traffic.rail
 let coachAngle=0
 const terrainAt=(x,z)=>world.combatSpace?.floor??(roadFloor(x,z,a.y,true)+asphaltHeight(x,z,a.y))
 const hero=createPerson({role:'hero',outfit:pref.outfit||'relay'})
 scene.add(hero.root)
 const gestures=createInteraction(hero)
 const bike={...options.bike,y:0,speed:0,steer:0,brake:false,lean:0,reverseTime:0,model:createVehicle({kind:'scooter',seed:2})}
 const car={...options.sport,y:0,speed:0,steer:0,door:0,brake:false,slip:0,reverseTime:0,throttle:0,gear:1,cruise:false,itinerary:null,radius:1.12,halfLength:2.42,
  model:createVehicle({kind:'coupe',color:0xe84925,seed:1})}
 scene.add(bike.model.root,car.model.root)
 const world=new Ground(city.contacts,options.world.extent||64,city.district?.metro?.plan)
 const weather=city.climate=climate()
 const petals=createFlurries(scene,city.contacts,(x,z,y)=>roadFloor(x,z,y,true)+asphaltHeight(x,z,y),city.district?.metro?.forest?.points)
 const people=crowd(scene,city,world,events.residents)
 world.pedestrians=people.nearby
 const camera=chaseCamera(cam,world,a.yaw,pref)
 const flight=aeronaut(a,world,city.district?.metro?.plan,camera.view,events)
 const gear=flightKit(scene,hero,flight)
 const zx=createCourse({a,hero,camera,world,look,events,gestures,scene,ferry:city.district.ferry,ring:city.ring,walk:start})
 Object.defineProperty(camera.view,'wing',{get:()=>gear.carrier.visible&&gear.sail.visible?gear.outline:null})
 const fx=city.fx=new TraversalEffects(look.quality)
 fx.skin.prepare(hero)
 fx.on('swing:catch',()=>events.sound('taut'))
 fx.on('swing:bottom',()=>events.sound('pass'))
 camera.view.pitch=.099;camera.view.length=camera.view.actual=4.27
 let clock=8.81,action=null,origin=null,context=null,platform='',rideOffset=3.8,transit=null,occupied=null
 const bunches=['收起花束','珊瑚玫瑰','向日葵','绣球花']
 let bouquet=0,holding=false,studioPose=0
 const tps=makeCombat({scene,world,hero,a,cam,city,look,camera,events,time:()=>clock})
 const traversal=makeTraversal({a,world,view:camera.view,s:tps.state,notice:message=>events.note(message)})
 // The same actor, camera and input motor continue across both worlds.
 let cityReturn=null
 function canDeploy(){
   return !localScene&&!transit&&!action&&!studioPose&&!voyager.busy&&!zx.active&&!traversal.active&&a.status==='free'&&a.grounded
 }
 const raid=makeRaid({scene,world,city,hero,a,tps,camera,look,events,
   resetAt(p){
     if(!cityReturn){
       const {yaw,pitch,length,actual}=camera.view
       cityReturn={yaw,pitch,length,actual,holding,inside,venue,steps,platform}
     }
     jumpTo(p.x,p.z,p.yaw,p.y,true)
     context=null;holding=false;inside=false;venue=null;events.note('')
   },
   goBack(p){
     if(p)jumpTo(p.x,p.z,p.yaw,p.y,true)
     else reset()
     if(cityReturn){
       const {yaw,pitch,length,actual}=cityReturn
       Object.assign(camera.view,{yaw,pitch,length,actual})
       ;({holding,inside,venue,steps,platform}=cityReturn)
       cityReturn=null
     }
     context=select();events.note('')
   }
 })
 let shore=true
 function combat(trial=false,switchLane=false){
  if(localScene||raid.active||traversal.active)return false
  if(trial){
   if(switchLane)shore=!shore
   if(shore)reset('yard')
   else jumpTo(731.61,69.5,Math.PI)
   tps.state.shore=shore
   camera.reset(a.yaw)
   look.native?.frame?.reset()
  }else if(tps.active){tps.exit();return false}
  if(a.status!=='free'||zx.active||transit||action||voyager.busy||studioPose){
   events.note('请先结束互动，回到步行状态');return false
  }
  holding=false;events.note('')
  return tps.boot(trial)
 }
 function hold(){
   if(traversal.active)return
   if(!bouquet){events.note('先到茜庭花房挑一束花');return}
   holding=!holding
   events.note(!holding?'已收起花束':weather.umbrella>.1?'收伞后拿花':bunches[bouquet])
 }
 let drinks=0,steps=0,drinkTimer=0,boundary=0,lastY=0,boardHint=0,previousMode='idle',inside=false
 const exits=anchors.filter(q=>q.action==='lift')
 const stations=exits.filter(q=>!q.platform)
 const nearbyInteractions=anchors.filter(p=>p.action&&p.action!=='store')
 const boardings=anchors.filter(p=>p.action==='board')
 const counter=city.mart.anchors.counter
 const quay=city.district?.quay
 const ferry=city.district.ferry
 const voyager=createVoyager(ferry,events)
 let venue=null,recordIndex=0
 const records=['蓝调慢车','海盐汽水','天光之下']
 const shuttle=city.district?.bus,coast=city.district?.sea?.rail
 let seaOffset=0,seaFrom=null,seaQueue=false
 let passenger=null,exitRequest=false,originStop=null
 function setCockpit(value){
  a.pilot=!!value
  car.model.cockpit?.setActive(a.pilot&&a.status==='drive')
  bike.model.cockpit?.setActive(a.pilot&&a.status==='ride')
  camera.reset(a.yaw);camera.view.pitch=.153
 }
 function face(){
  if(a.status==='wheel'){
     const inside=city.ring.ferris.face()
     events.note(inside?'观景轮 · 舱内视角':'观景轮 · 外景')
     return
  }
   if(a.status==='flight'){
      events.note(camera.flight.nextView(a))
      context=select()
      return
   }
  if(zx.active){zx.angle();return}
   if(a.status==='ferry'){voyager.cameraCut(a,camera);return}
   if(!transit&&(a.status==='ride'||a.status==='drive')){
    setCockpit(!a.pilot)
    events.note(a.pilot?'驾驶视角 · 拖动观察':'车外视角');return
   }
   if(innerBay&&a.status==='tram'){
     a.railView=!a.railView;camera.reset(a.tramAxis+(a.railView?.642:rideOffset>0?0:Math.PI));camera.view.pitch=a.railView?.186:.03
     events.note(a.railView?'云湾线 · 沿途风景':'云湾线 · 车厢');return
   }
   if(a.status==='seaRide'){a.cabin=!a.cabin;camera.reset(a.cabin?1.551:.28);camera.view.pitch=a.cabin?.054:.164;events.note(a.cabin?'海上电车 · 车厢':'海上电车 · 远眺');return}
   if(a.status==='bus'){events.note(switchCarriage(a,camera.view));return}
   camera.view.yaw=wrap(a.yaw+Math.PI)
 }
 function boardBus(c){
   if(!c?.open)return
   passenger=c.bus;originStop=c.stop;exitRequest=false
   transit=crossDoor(passenger,a,true);stop(a)
   transit.done=()=>{
     a.busTransfer=false;a.status='bus';a.interior=0;setMotion(a,'sit',0)
     camera.reset(0);camera.view.pitch=.208;camera.view.length=4.541
     events.sound('chime')
     events.note('17 路　·　开往'+c.target.title+'　　F 切换视角')
   }
 }
 function enterSea(q){
   if(!coast.canEnter||coast.stop!==q.stop)return
   seaOffset=q.offset;seaFrom=q.stop;seaQueue=false
   start(.846,{x:coast.x+q.offset,y:coast.floorY,z:coast.z-.257,yaw:0},'embarkSea',null,()=>{
     a.status='seaRide';a.seaYaw=coast.yaw;a.oceanX=coast.x;a.oceanZ=coast.z;a.cabin=true;camera.reset(1.552);camera.view.pitch=.061
     events.note('滨海线 · 下一站 '+coast.destination+'　　F 切换视角')
   })
 }
 function exitSea(){
  const entry=anchors.find(q=>q.action==='seaBoard'&&q.offset===seaOffset&&q.stop===coast.stop)
  if(!entry||!coast.canEnter)return
  seaQueue=false
  start(.789,{...entry,yaw:Math.PI},'leaveSea',null,()=>{
    a.status='free';seaFrom=null;camera.reset(Math.PI);camera.view.pitch=.113
    events.note('滨海线 · '+(coast.stop==='pier'?'晴屿栈桥':'镜湾中心'))
  })
 }
 function exitBus(){
   if(!passenger?.station||passenger.doors<.91)return
   transit=crossDoor(passenger,a,false)
   camera.reset(passenger.yaw-Math.PI/2)
   camera.view.pitch=.052;camera.view.length=2.172
   a.status='alight'
   transit.done=()=>{
     a.busTransfer=false;a.coach=0;a.status='free';exitRequest=false
     const station=passenger.station
     events.note((station?.title||'17 路')+'　·　已下车')
     camera.reset(a.yaw);camera.view.pitch=.13;camera.view.length=3.069
     passenger=originStop=null
   }
 }
 const place=(x,y,z,yaw)=>{Object.assign(a,{x,y,z,yaw,grounded:true,buffer:0,phase:0,turn:0,coyote:0});stop(a)}
 function takeoff(mode){
   if(traversal.active)return
   if(a.status==='air'){
     if(mode)flight.switchTo(mode)
     else flight.toggle()
     return
   }
   if(a.status==='look'||a.status==='dome'){a.status='free';camera.reset(a.yaw)}
   if(a.status!=='free'||transit||studioPose||voyager.busy||inside){
     events.note(inside?'请到室外起飞':'先回到地面步行状态');return
   }
   const overhead=world.cast({x:a.x,y:a.y+1.615,z:a.z},{x:a.x,y:a.y+3.01,z:a.z},.183)
   if(overhead){events.note('头顶有遮挡，请移至空旷处');return}
   holding=false;action=null;context=null;flight.toggle()
   if(mode)flight.switchTo(mode)
 }
 function fly(bayView=false){
   if(traversal.active)return
   const f=camera.flight
   if(f.active&&(!bayView||bayView==='inlet'&&f.loop)){
     f.leave(a,camera.view);hero.root.visible=true
     events.note('已回到拍摄起点')
   }else{
     if(!f.active){
       if(a.status!=='free'||transit||studioPose||action||!a.grounded){events.note('请先回到步行状态');return}
       stop(a);f.enter(a,camera.view,cam);hero.root.visible=false
     }
     if(bayView==='inlet'){
       f.inlet(a)
       events.note('七区巡游　·　E 暂停　F 变焦　6 返回')
       context=select()
       return
     }
     if(bayView==='tide')f.frameSea(a)
     else if(bayView)f.frameBay(a)
     events.note(bayView==='tide'?'海面取景 · F 换机位，T 换光线，6 返回':
        bayView?'海湾全景 · F 换机位，E 继续航拍':'全城航拍 · E 暂停，6 返回')
   }
   context=select()
 }
 function reset(destination='corner',transfer=false){
  traversal.reset()
  tps.exit()
  if(!transfer)zx.leave()
  if(a.status==='wheel')city.ring.ferris.leave(a)
  flight.reset();gear.reset();fx.reset();hero.resetDynamics();a.land=0
  if(camera.flight.active){camera.flight.leave(a,camera.view);hero.root.visible=true}
  const returnCar=a.status==='drive'||destination==='bay'||transit?.tag==='enterCar'
  const returnBike=a.status==='ride'||destination==='corner'||transit?.tag==='mount'
  studioPose=0
  voyager.detach(a)
  if(a.pilot)setCockpit(false)
  hero.root.removeFromParent();scene.add(hero.root);a.status='free';a.carShot=0;setMotion(a,'idle',0)
  passenger=originStop=null;exitRequest=false;seaQueue=false;seaFrom=null;a.coach=0;a.busTransfer=false;a.interior=0
  const point=city.district?.pointsById.get(destination)
  const enter=point??(destination==='bay'?options.bayStart:options.entry)
  place(enter.x,enter.y??roadFloor(enter.x,enter.z,0),enter.z,enter.yaw)
  if(transit?.tag==='gallery')transit.reset()
  action=origin=occupied=transit=null;platform='';camera.reset(enter.yaw);events.fade(0)
  if(point?.arm){camera.view.pitch=point.pitch;camera.view.length=camera.view.actual=point.arm}
  else if(destination==='radio'){camera.view.pitch=-.058;camera.view.length=camera.view.actual=4.774}
  else if(['florist','laundry','photo'].includes(destination)){camera.view.pitch=-.069;camera.view.length=camera.view.actual=4.59}
  else if(destination==='bay'){camera.view.pitch=.099;camera.view.length=camera.view.actual=4.27}
  else {camera.view.pitch=.091;camera.view.length=camera.view.actual=3.876}
  if(!transfer&&returnCar)Object.assign(car,options.sport,{pickup:null,y:0,speed:0,steer:0,door:0,slip:0,throttle:0,brake:false,reverseTime:0,cruise:false,itinerary:null})
  if(!transfer&&returnBike)Object.assign(bike,options.bike,{y:0,speed:0,lean:0,steer:0})
  if(!transfer&&Math.hypot(a.x-car.x,a.z-car.z)<2.543&&destination!=='bay')Object.assign(car,options.sport,{y:0,pickup:null})
  if(!transfer&&Math.hypot(a.x-bike.x,a.z-bike.z)<1.251)Object.assign(bike,options.bike,{y:0})
  world.sync(traffic,bike,false,car)
 }
 function costume(id){
  if(traversal.active||raid.active)return
  const i=id===undefined?(costumes.findIndex(q=>q.id===hero.outfit)+1)%costumes.length:costumes.findIndex(q=>q.id===id)
  if(i<0||hero.outfit===costumes[i].id)return
  hero.setOutfit(costumes[i].id);events.outfit(hero.outfit);events.note(costumes[i].name)
 }
 // Optional scene interactions. The game owns locomotion and only commits
 // a transfer when the whole reach finishes on the simulation clock.
 let interactions=null,localScene=null
 // Only the installed scene receives simulation, control and draw calls.
 // The same character driver keeps outfit, gait and dynamic bones intact.
 function enterScene(scene,scope){
   if(localScene||a.status!=='free'||!a.grounded||action||transit)throw Error('Player is occupied')
   const previous={...a},view={...camera.view},where=hero.root.parent,oldContext=context
   const originalCamera={fov:cam.fov,length:camera.view.length,data:{...cam.userData}}
   localScene=scene
   scope.defer(()=>{
     localScene=null
     Object.assign(a,previous)
     camera.reset(view.yaw);Object.assign(camera.view,view)
     cam.fov=originalCamera.fov;cam.userData=originalCamera.data;cam.updateProjectionMatrix()
     where.add(hero.root);hero.root.visible=true
     hero.resetDynamics();stop(a);context=oldContext
     applyPose(1/60);look.native.frame.scene=look.scene;look.native.frame.reset()
   })
   const point=scene.spawn
   place(point.x,point.y,point.z,point.yaw)
   camera.reset(point.yaw)
   Object.assign(camera.view,{pitch:point.pitch??.14,actual:4.3,length:4.3})
   Object.assign(a,{land:0,airImpact:0,strike:null,umbrella:0})
   cam.userData={...cam.userData,bxPosts:null,lens:null,blur:0,scope:false,flying:0}
   hero.resetDynamics()
   scene.world.renderRoot.add(hero.root)
   scene.enter(gestures)
   look.native.frame.reset()
 }
 function bindInteractions(driver){
   interactions=driver
   return ()=>{if(interactions===driver)interactions=null}
 }
 function reach(npc,complete,seconds=.72,mode='reach',station=null){
   if(transit||action||a.status!=='free'||!a.grounded||voyager.busy||studioPose)return false
   const grab=()=>{
     stop(a)
     action={mode,npc,duration:seconds,time:seconds,complete,reachTarget:station?.hand}
     if(npc?.role)npc.wave=1.74
   }
   if(station){
     const {x,z,yaw}=station
     const d=Math.hypot(a.x-x,a.z-z)
     // Short automatic approaches may not cut through a wall or a parked car.
     if(d>.135&&d<=2.72){
       const divisions=Math.ceil(d/.168)
       let valid=true
       for(let i=1;i<=divisions&&valid;i++){
         const u=i/divisions
         valid=world.clear(lerp(a.x,x,u),a.y+.052,lerp(a.z,z,u),.299,1.68)
       }
       if(valid){
         start(Math.max(.28,d/1.83),{x,y:a.y,z,yaw},'service',null,grab)
         return true
       }
     }
   }
   grab();return true
 }
 function endService(){
   if(action?.complete)action=null
   if(transit?.tag==='service')transit=null
 }
 function select(){
  if(traversal.active||raid.active||zx.active)return null
  if(interactions&&a.status==='free'&&a.grounded&&!transit&&!action&&!studioPose&&!voyager.busy){
    const option=interactions.choose(a)
    if(option)return {action:'service',...option}
  }
  if(!transit&&!action&&a.grounded&&zx.nearby())return {action:'zxMount',title:'骑上逐汐'}
  if(transit||action||studioPose||voyager.busy||!a.grounded)return null
  if(a.status==='flight')return {title:camera.flight.held?'继续航拍':'暂停航拍',action:'airHold'}
  if(a.status==='wheel')return city.ring.ferris.act()
  if(a.status==='ferry')return voyager.action()
  const rail=traffic.rail
  if(a.status==='bus'){
    const next=shuttle.stops[passenger.next]
    const ready=passenger.station&&passenger.doors>.958
    return ready?{title:passenger.station.title+' · 下车',action:'busExit'}:
      {title:(exitRequest?'取消预约 · ':'下站下车 · ')+next.title,action:'busReserve'}
  }
  if(a.status==='seaRide'){
    if(coast.canEnter)return {action:'seaExit',title:(coast.stop==='pier'?'晴屿栈桥':'镜湾中心')+' · 下车'}
    return {action:'seaReserve',title:(seaQueue?'取消预约 · ':'下站下车 · ')+coast.destination}
  }
  if(a.status==='drive')return Math.abs(car.speed)>.38?null:{title:'下车',action:'exitCar'}
  if(a.status==='dome')return {title:'返回前坪',action:'back'}
  if(a.status==='look')return {title:camera.view.optic?.art?.book?'合上立体书':camera.view.optic?.art?.model?'离开沙盘':camera.view.optic?.art?'结束鉴赏':'收起望远镜',action:'back'}
  if(a.status==='seated')return {title:'起身',action:'stand'}
  if(a.status==='ride')return Math.abs(bike.speed)>.38?null:{title:'停放电摩',action:'off'}
  if(a.status==='tram')return {title:rail.canBoard?'下车 · '+stops[rail.station]:'驶往 '+stops[rail.next]+'　'+Math.ceil(rail.eta)+'s',action:'leave',disabled:!rail.canBoard}
  if(near(a,car,3.62)){
   const door=at(car,-.312,1.389)
   if(dist(a,door)<2.59)return {title:'驾驶轿跑',action:'enterCar'}
   const local=localTo(car,a.x,a.z)
   if(Math.abs(local.z)<2.2)return {title:'请绕到驾驶侧',action:'nearCar',disabled:true}
  }
  if(near(a,bike,2.36))return {title:'骑上电摩',action:'ride'}
  let min=Infinity,best
  for(const p of nearbyInteractions){
    if(p.venue&&venue?.kind!==p.venue)continue
    if(!near(a,p.approach||p,p.action==='board'?1.87:p.action==='lift'?1.65:p.action==='drink'?1.37:1.765))continue
    const target=p.approach||p
    const distance=dist(a,target)
    if(p.approach&&distance>1.315)continue
    if(distance>=min)continue
    if(p.action==='drink'&&drinkTimer>0)continue
    // Do not interact through a wall or an unrelated display case.
    const hit=world.cast({x:a.x,y:a.y+1.29,z:a.z},{x:target.x,y:target.y+1.29,z:target.z},.022)
    if(hit&&hit.t<distance-.266&&p.action!=='lift')continue
    if(p.action==='broadcast'){
      best={...p,title:city.district.yard.playing?'停止点播 · 晚潮':'折潮电台 · 点播《晚潮》'}
    }else if(p.action==='florist'){
      best={...p,title:!bouquet?'挑选 · 珊瑚玫瑰':'换一束 · '+bunches[1+bouquet%3]}
    }else if(p.action==='sail'){
      const trip=ferry.service(p.stop)
      best={...p,trip,title:trip.open?'登上逐浪号 · '+trip.next.name:'候船 · '+Math.max(1,Math.ceil(trip.eta))+' 秒（快进）'}
    }else if(p.action==='dome'){
      best={...p,title:city.district.star.doors.target>.5?'合上穹顶':'开启穹顶'}
    }else if(p.action==='listen'){
      best={...p,title:(quay.music.core.playing?'暂停 · ':'试听 · ')+records[recordIndex]}
    }else if(p.action==='seaBoard'){
      const ready=coast?.canEnter&&coast.stop===p.stop
      best={...p,disabled:!ready,title:ready?'滨海线 · 乘车前往'+coast.destination:'滨海线 · 约 '+Math.max(1,Math.ceil(coast.arrival(p.stop)))+' 秒进站'}
    }else if(p.action==='busBoard'){
      const service=shuttle.service(p.stop)
      best={...p,service,disabled:!service?.open,title:service?.open?'17 路 · 上车去'+service.target.title:'17 路 · 预计 '+Math.max(1,Math.round(service?.eta||1))+' 秒'}
    }else if(p.action==='board'){
      const waiting=!(rail.canBoard&&rail.station===p.stop)
      const t=Math.max(1,Math.ceil(innerBay?rail.times[p.stop]:p.stop==='A'?rail.tA:rail.tB))
      best={...p,title:waiting?(innerBay?(rail.fast?'候车快进中　':'L 快进 · 进站　'):'电车进站　')+t+'s':'上车 · 前往'+stops[rail.next],disabled:waiting}
    }else best=p
    min=distance
  }
  if(!best){
    for(const q of people.all){
     if(q.fixed||q.role==='clerk'||!near(a,q,2.14)||q.wave>0)continue
     const d=dist(a,q)
     if(d>=min)continue
     if(world.cast({...a,y:a.y+1.2},{x:q.x,y:q.y+1.3,z:q.z},.02))continue
     best={action:'wave',title:'打个招呼',npc:q};min=d
    }
  }
  return best||null
 }
 function start(duration,to,tag,from,done){
  transit={from:from??{x:a.x,y:a.y,z:a.z,yaw:a.yaw},to:{x:to.x,y:to.y??0,z:to.z,yaw:to.yaw},duration,tag,elapsed:0,done}
  const auto=tag==='enterCar'||tag==='exitCar'
  const plan=planTransfer({...transit,seatHeight:occupied?.seatHeight??.46,anchors:auto?driverAnchors:riderAnchors})
  if(plan){transit.plan=plan;transit.duration=plan.duration}
  stop(a)
 }
 function offBike(){
  if(Math.abs(bike.speed)>.38){bike.brake=true;events.note('按住空格刹车，再下车');return}
  for(const side of [1.013,-1.013,1.46,-1.46]){
   const q=at(bike,-.127,side)
   const exitY=roadFloor(q.x,q.z,bike.y)
   if(Math.abs(exitY-bike.y)>.19||!world.clear(q.x,exitY,q.z,.346,1.81)||people.all.some(n=>near(n,q,.71)))continue
   if(a.pilot)setCockpit(false)
   Object.assign(bike,{speed:0,lean:0,steer:0});stop(a)
   hero.root.removeFromParent();scene.add(hero.root)
   a.status='free';a.yaw=bike.yaw
   start(.365,{...q,y:exitY,yaw:bike.yaw},'off',null,()=>events.note('电摩已停好'))
   return
  }
  events.note('靠边留出下车空间')
 }
 function leaveSeat(){
  const o=occupied
  const choices=o.approach?[o.approach,origin]:[at(o,.881),at(o,.881,.6),at(o,.881,-.6),origin]
  const to=choices.find(p=>world.clear(p.x,a.y,p.z,.318,1.81))
  if(!to){events.note('前方有人，稍等一下');return}
  a.status='free';start(.33,{...to,y:to.y??a.y,yaw:o.yaw},'stand',null,()=>{
   if(o.approach)camera.view.length=3.866
  });occupied=null
 }
 function carClear(target=car){
  const q=at(target,-.312,1.389),y=roadFloor(q.x,q.z,target.y)
  if(Math.abs(y-target.y)>.256)return false
  for(const angle of [.09,.47,.89,1.043]){
    const p=at(target,.723-1.312*Math.cos(angle),.944+1.312*Math.sin(angle))
    if(!world.clear(p.x,y+.193,p.z,.164,1.266,'coupe'))return false
  }
  return world.clear(q.x,y,q.z,.318,1.775,'coupe')&&
   !people.all.some(n=>near(n,{...q,y},.53))
 }
 function callCar(){
  if(a.status!=='free'||transit||action||inside||!a.grounded||a.z>83.96&&!outer(a.x,a.z)||lifts.some(l=>lookoutDeck(a.x,a.z,a.y)===l.deck)){
    events.note('请在街面呼叫轿跑');return
  }
  if(near(a,car,5.51)&&carClear()){
     const door=at(car,-.312,1.389)
     events.note('轿跑就在身旁');return {...door,label:'轿跑车门'}
  }
  const spot=!hosted(a.x,a.z)&&outer(a.x,a.z)?regionalPickup(city,a,world,carClear):choosePickup(city,a,world,people.all,carClear)
  if(!spot){events.note('当前没有合适的车位');return}
  const {x,z,yaw,line,door,site}=spot
  Object.assign(car,{x,z,y:spot.y??0,yaw,cruise:false,itinerary:null,speed:0,steer:0,throttle:0,brake:false,slip:0,reverseTime:0,door:0,pickup:site})
  world.sync(traffic,bike,false,car)
  events.note('轿跑已停在'+line+'　·　按 M 查看路线')
  events.sound('chime')
  return {...door,label:'轿跑车门'}
 }
 function cruise(){
  if(a.status==='wheel'){events.note(city.ring.ferris.hurry()?'观景轮 · 加快一圈':'观景轮 · 正常速度');return}
  if(innerBay&&(a.status==='tram'||a.status==='deck'||context?.action==='board')){
     const dest=a.status==='tram'?reel.next:platform||context.stop
     if(a.status==='tram'||!(reel.station===dest&&reel.canBoard)){reel.hurry(dest);events.note('加快到站 · '+stops[dest])}
     return
  }
  if(a.status==='ferry'){voyager.skip();return}
  if(a.status!=='drive')return
  if(car.cruise){car.cruise=false;car.itinerary=null;events.note('已接管驾驶');return}
  if(innerBay&&hosted(a.x,a.z)){
     const path=chooseCruise(a,car)
     if(!path){events.note('顺着主路车道行驶，再按 L 开启巡航');return}
     car.itinerary=path;car.cruise=true;car.pilotAccel=0;car.cruiseHold=''
     events.note(path.label+'　·　巡航中，按 WASD 接管')
     return
  }
  car.itinerary=null
  const p=project(a.x,a.z),offset=p.offset,base=road(p.s).yaw
  const sign=Math.cos(base-a.yaw)>0?1:-1
  if(Math.abs(roadFloor(a.x,a.z)-a.y)>.8||Math.abs(offset)>11.49||sign*offset<1.48||Math.abs(Math.cos(base-a.yaw))<.81){events.note('驶入环路并顺着车流前进后，可开启巡航');return}
  car.cruise=true;car.pilotAccel=0;car.cruiseHold='';car.cruiseDir=sign;car.cruiseLane=Math.abs(offset)<4.75?3.05:6.47
  events.note('已开启环路巡航　·　按 WASD 接管')
 }
 function use(){
  if(localScene){localScene.use();return}
  if(zx.active){zx.off();return}
  if(a.status==='air'){flight.lineAction();return}
  const q=select();if(!q)return
  if(q.disabled){events.note(q.title);return}
  switch(q.action){
   case 'service':interactions?.use(q);break
   case 'zxMount':zx.start(null,true);break
   case 'laundry':costume();events.sound('chime');break
   case 'florist':{
    const take=()=>{
      bouquet=1+bouquet%3;holding=true
      events.note((q.shop||'茜庭花房')+' · '+bunches[bouquet]+(weather.rain>.19?'　收伞后拿花':'　X 收起或拿出'))
      events.sound('serve')
    }
    if(world.clear(q.x,q.y,q.z,.308,1.875)){
      start(.349,q,'align',null,()=>{action={mode:'reach',time:.689};take()})
    }else take()
    break
   }
   case 'photo':{
    // Face the street so that the red curtain, shop glass and lens stay in
    // the photo even when the player approached from the side.
    const pose=()=>{stop(a);setMotion(a,'idle',1/60);studioPose=.51}
    const target={...q,yaw:wrap(q.yaw+Math.PI-.071)}
    if(world.clear(q.x,q.y,q.z,.308,1.875))start(.729,target,'turnPhoto',null,pose)
    else{a.yaw=target.yaw;pose()}
    break
   }
   case 'sail':{
     const s=q.trip
     if(!s.open){stop(a);voyager.wait(q.stop);events.note('逐浪号　·　等待下一班靠岸');break}
     const dest={x:s.boat.x,y:q.y,z:s.boat.z-2.472,yaw:0}
     start(2.516,dest,'boardFerry',null,()=>voyager.enter(a,s,camera))
     break
   }
   case 'ferryExit':voyager.exit(a,camera,start,place);break
   case 'ferryBook':voyager.book();break
   case 'ferrySeat':voyager.selectSeat();break
   case 'seaBoard':enterSea(q);break
   case 'seaExit':exitSea();break
   case 'seaReserve':seaQueue=!seaQueue;events.note(seaQueue?'已预约 · 到站自动下车':'已取消预约');break
   case 'busBoard':boardBus(q.service);break
   case 'busExit':exitBus();break
   case 'busReserve':exitRequest=!exitRequest;events.note(exitRequest?'已预约 · 到站自动下车':'已取消预约');break
   case 'dome':{
    const star=city.district.star
    const aperture=star.toggle()
    stop(a);a.status='dome'
    camera.view.cut=star.camera
    events.sound('chime')
    events.note(aperture?'正在展开观测缝':'穹顶闭合中')
    break
   }
   case 'airHold':camera.flight.held=!camera.flight.held;break
   case 'gondola':{
     stop(a)
     city.ring.ferris.board(a)
     events.note('请稍候，座舱正在靠站')
     break
   }
   case 'wheelHurry':cruise();break
   case 'wheelCancel':city.ring.ferris.leave(a);break
   case 'wheelBusy':break
   case 'skyLift':{
     const cab=city.district.town.glides?.get(q.code)
     if(!cab)break
     stop(a)
     transit=cab.run(a,q.upper)
     transit.done=()=>{events.sound('chime');events.note(q.upper?cab.r.title+' · 街面':cab.r.name+' · '+cab.r.top+' m')}
     events.sound('chime')
     break
   }
   case 'ascend':{
     const lift=lifts[q.booth??0]
     const to=q.top?{...lift.entry,yaw:0}:lift.exit
     start(1.26,to,'lift',null,()=>{
        camera.reset(to.yaw);camera.view.pitch=q.top?.046:.149;camera.view.length=5.6
        events.note(q.top?lift.entry.short+' · 1F':lift.deck.title+' · '+lift.deck.y+' m')
     })
     events.sound('chime');break
   }
   case 'study':{
     stop(a);a.status='look'
     if(q.art.book){
        const {yaw,pitch,length,actual}=camera.view
        camera.view.returnTo={yaw,pitch,length,actual,idle:0}
     }
     camera.view.yaw=q.art.model?q.yaw:Math.PI;camera.view.pitch=q.art.model?.443:0;camera.view.optic=q
     camera.view.zoom=q.art.book?40:q.art.model?57.94:40
     if(q.art.book)events.sound('chime')
     events.note(q.art.note)
     break
   }
   case 'look':{
    stop(a);a.status='look';camera.view.yaw=q.yaw;camera.view.pitch=q.sky?q.pitch:q.scopeHeight?.042:-.004
    camera.view.optic=q
    camera.view.zoom=q.fov??20
    break
   }
   case 'back':{
     const {optic,returnTo}=camera.view;a.status='free';camera.reset(a.yaw)
     if(optic?.art?.book){if(returnTo)Object.assign(camera.view,returnTo);events.note('')}
     if(optic?.sky){camera.view.pitch=optic.pitch;camera.view.length=8.25}break
   }
   case 'enterCar':{
     if(Math.abs(roadTilt(car.x,car.z,car.yaw,car.y).pitch)>.156){events.note('先把车停稳');return}
     if(!carClear()){events.note('车门被挡住了，稍等一下');return}
     start(1,car,'enterCar',null,()=>{
       car.pickup=null;car.door=0;car.brake=false;car.steer=0;a.status='drive'
       car.model.chassis.add(hero.root);hero.root.position.set(0,0,0);hero.root.rotation.set(0,0,0)
       camera.view.idle=1.5;events.sound('ignition')
       events.note('W 油门　S 制动　A / D 转向　空格 手刹')
     })
     break
   }
   case 'exitCar':{
     if(!carClear()){events.note('驾驶侧空间不足，请换个位置停车');return}
     const q=at(car,-.312,1.389)
     if(a.pilot)setCockpit(false)
     stop(a);Object.assign(car,{speed:0,steer:0,slip:0,cruise:false,itinerary:null,brake:true,throttle:0})
     hero.root.removeFromParent();scene.add(hero.root);a.status='free'
     start(1,{...q,y:roadFloor(q.x,q.z,car.y),yaw:car.yaw},'exitCar',null,()=>{car.door=0;events.note('轿跑已停好')})
     break
   }
   case 'sit':{
    occupied=q;origin={x:a.x,y:a.y,z:a.z};start(.388,q,'sit',null,()=>{
      a.status='seated'
      const toward=q.approach?Math.sign(localTo(q,q.approach.x,q.approach.z).x):1
      camera.view.yaw=wrap(q.yaw+Math.PI+toward*(q.approach?1.034:.77))
      if(q.approach){camera.view.pitch=.17;camera.view.length=2.586}
    })
    break
   }
   case 'stand':leaveSeat();break
   case 'broadcast':{
    const venue=city.district.yard
    stop(a)
    const n=people.all.find(p=>p.vendor==='radio')
    if(n){n.wave=1.839;n.lookAt=hero}
    action={mode:'greet',time:1.38,npc:n}
    venue.toggle(clock)
    events.sound('needle')
    events.note(venue.playing?'FM 88.7　·　晚潮':'FM 88.7　·　点播已结束')
    break
   }
   case 'listen':{
    if(!quay||!venue)break
    const deck=quay.music.core
    start(.32,q,'align',null,()=>{
     action={mode:'reach',time:.62}
     deck.setPlaying(!deck.playing)
     events.note((deck.playing?'正在播放':'暂停')+'　·　'+records[recordIndex])
     events.sound('needle')
    })
    break
   }
   case 'browse':
   case 'order':{
    if(!venue)break
    const store=venue
    start(.33,q,'align',null,()=>{
      action={mode:'reach',time:.87}
      if(q.action==='order'){
        const clerk=people.all.find(n=>n.vendor===store.kind)
        if(clerk){clerk.wave=2.08;clerk.lookAt=hero}
        events.note('取走试听卡 · '+records[recordIndex]+'　　左侧唱机可以试听')
      }else if(store.kind==='vinyl'){
        recordIndex=(recordIndex+1)%records.length
        events.note('换片　·　'+records[recordIndex])
        events.sound('needle')
      }else events.note(store.kind==='coffee'?'浅烘 04　·　柑橘、榛果、白花':'今日推荐　·　海盐可颂与桃子奶油塔')
    })
    break
   }
   case 'drink':{
    const shop=q.name==='counter'||!!q.venue
    start(.29,q,'align',null,()=>{
     action={mode:'drink',time:1.82,venue:q.venue}
     if(shop){const n=people.all.find(p=>p.role==='clerk'&&p.vendor===q.venue);if(n){n.wave=2.08;n.lookAt=hero}}
     drinkTimer=4;drinks++;events.sound(q.venue?'serve':'can')
     events.note((q.vendor||(shop?'橘子便利店':q.name==='vending'?'自动售货机':'冰橘汽水车'))+'  ·  '+(q.product||'冰橘汽水')+' × '+drinks)
    })
    break
   }
   case 'wave':{
    q.npc.wave=1.74;q.npc.lookAt=hero;stop(a)
    action={mode:'greet',time:1.58,npc:q.npc};events.sound('greet');break
   }
   case 'ride':{
    start(.349,bike,'mount',null,()=>{
      a.status='ride';bike.model.frame.add(hero.root)
      hero.root.position.set(0,0,0);hero.root.rotation.set(0,0,0);camera.view.idle=1.1
      Object.assign(bike,{speed:0,steer:0,lean:0});events.note('W 加速　A / D 转向　空格刹车')
    });break
   }
   case 'off':offBike();break
   case 'lift':{
    const other=exits.find(e=>e.stop===q.stop&&e.platform!==q.platform)
    if(!other)return
     const faceOut=other.yaw+Math.PI
     start(innerBay?1.128:.595,{...other,yaw:innerBay?faceOut:0},'lift',null,()=>{
      platform=other.platform?other.stop:'';a.status=platform?'deck':'free'
      a.yaw=innerBay?faceOut:(q.stop==='A'?1:-1)*(other.platform?1:-1)*Math.PI/2
      camera.reset(a.yaw);camera.view.length=2.93;camera.view.pitch=.128
      events.note(other.platform?'站台 · 靠近黄色候车线':'到达街面');events.sound('chime')
    });break
   }
   case 'board':{
    rideOffset=q.offset
    const before=traffic.rail.station
    if(innerBay){
       const p=reel.passenger(reel,rideOffset)
       start(.527,{...p,yaw:p.yaw-Math.PI/2},'board',null,()=>{
         a.status='tram';a.railView=false;platform=before
         a.tramAxis=coachAngle=p.yaw
         camera.reset(p.yaw+(rideOffset>0?0:Math.PI));camera.view.pitch=.035
         events.note('下一站　'+stops[reel.next]+'　·　F 看沿途风景')
       })
       break
    }
    start(.353,{x:traffic.rail.x+rideOffset,y:8.35,z:-23.02,yaw:0},'board',null,()=>{
      a.status='tram';platform=before;camera.reset(rideOffset>0?Math.PI/2:-Math.PI/2);camera.view.pitch=.038
      events.note('下一站　'+stops[before==='A'?'B':'A'])
    });break
   }
   case 'leave':{
    const dest=boardings.find(o=>o.stop===traffic.rail.station&&o.offset===rideOffset)
    if(!dest)return
    if(innerBay){
       const heading=dest.yaw+Math.PI
       start(.518,{...dest,yaw:heading},'leave',null,()=>{
         platform=dest.stop;a.status='deck';a.yaw=heading;a.railView=false
         camera.reset(heading);camera.view.length=3.099;camera.view.pitch=.134
         events.note(stops[platform]+'站 · 前往电梯下楼')
       })
       break
    }
    start(.37,{...dest,yaw:Math.PI},'leave',null,()=>{
      platform=dest.stop;a.status='deck';a.yaw=(platform==='A'?-1:1)*Math.PI/2;camera.reset(a.yaw);camera.view.length=2.86;camera.view.pitch=.084
      events.note(stops[platform]+'　·　前往电梯下楼')
    });break
   }
  }
  events.sound('use')
 }
 function summon(){
  if(a.status!=='free'||transit||action||!a.grounded||Math.abs(a.y-roadFloor(a.x,a.z,a.y))>.19||inside||lookoutDeck(a.x,a.z,a.y)||a.z>83.01&&!outer(a.x,a.z)){events.note('请在街面呼叫电摩');return}
  const lane=outer(a.x,a.z)?under(a.x,a.z):null
  const axis=lane?.r.bridge?lane.angle+(lane.across<0?Math.PI:0):camera.view.yaw
  const player={x:a.x,z:a.z,yaw:axis}
  // Prefer a place with a safe launch corridor. In a cramped alley the
  // shorter check is still available without sacrificing door clearance.
  for(const runway of [12.46,5.84,2.34])for(const side of [1.35,-1.35,0,-.36,.65]){
   const q={...at(player,side?1.28:2.33,side),yaw:player.yaw}
   q.y=roadFloor(q.x,q.z,a.y)
   if(Math.abs(a.y-q.y)>.446)continue
   let clear=true
   for(let v=-.675;v<runway+.15;v+=.334){
    const t=at(q,v),y=roadFloor(t.x,t.z,q.y)
    if(t.z>=83.46&&!outer(t.x,t.z)||Math.abs(y-q.y)>.527||!world.clear(t.x,y,t.z,.438,1.8,'scooter')){clear=false;break}
   }
   if(!clear)continue
   Object.assign(bike,q,{speed:0,steer:0,lean:0,brake:false,reverseTime:0});world.sync(traffic,bike,false,car)
   events.sound('chime');events.note('电摩已就位');return
  }
  events.note('这里太窄，请到开阔处呼叫')
 }
 function transitionStep(dt){
  const t=transit
  t.elapsed+=dt
  if(t.plan){
    const q=t.frame=t.plan.sample(t.elapsed)
    if(t.tag==='enterCar'||t.tag==='exitCar'){
      const u=clamp(t.elapsed/t.duration,0,1)
      car.door=q.door
      a.carShot=Math.min(1,Math.sin(Math.PI*u)*1.54)
      a.carYaw=car.yaw
    }
    Object.assign(a,{x:q.x,y:q.y,z:q.z,yaw:q.yaw,speed:q.speed,turn:q.turn,vx:q.vx,vz:q.vz})
    setMotion(a,q.mode,dt)
    if(q.complete){
     transit=null;a.carShot=0;place(t.to.x,t.to.y,t.to.z,t.to.yaw)
     setMotion(a,q.mode,0);t.done?.()
    }
    return
  }
  const u=smooth(t.elapsed/t.duration)
  let mode='walk'
  if(t.tag==='lift'){
    mode='idle';a.y=lerp(t.from.y,t.to.y,u);events.fade(Math.sin(Math.PI*u))
  }else if(t.tag==='align')mode='idle'
  setMotion(a,mode,dt)
  a.x=lerp(t.from.x,t.to.x,u);a.z=lerp(t.from.z,t.to.z,u)
  a.yaw=mixAngle(t.from.yaw,t.to.yaw,u);a.speed=mode==='walk'?1.34:0
  if(u>=.99998){transit=null;place(t.to.x,t.to.y,t.to.z,t.to.yaw);t.done?.();events.fade(0)}
 }

 function applyPose(dt,present=true){
  const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
  const localF=a.vx*s+a.vz*c,localX=a.vx*c-a.vz*s
  const rider=a.status==='ride',driving=a.status==='drive',byBus=a.status==='bus'||a.busTransfer,bySea=a.status==='ferry'||a.status==='seaRide'||transit?.tag==='boardFerry'||transit?.tag==='disembark'
  const auto=driving||transit?.tag==='enterCar'||transit?.tag==='exitCar'
  const flying=a.status==='air'
  const ground=(a.status==='deck'||a.status==='tram'?innerBay?a.y:8.35:terrainAt(a.x,a.z))
  const bikeH=bike.y+asphaltHeight(bike.x,bike.z,bike.y)
  bike.model.root.position.set(bike.x,bikeH,bike.z)
  const bTilt=roadTilt(bike.x,bike.z,bike.yaw,bike.y)
  bike.model.root.rotation.set(bTilt.pitch,bike.yaw,bTilt.bank,'YXZ')
  const cTilt=roadTilt(car.x,car.z,car.yaw,car.y)
  car.model.root.position.set(car.x,car.y+asphaltHeight(car.x,car.z,car.y),car.z)
  car.model.root.rotation.set(cTilt.pitch,car.yaw,cTilt.bank,'YXZ')
  car.model.update(dt,{cockpit:driving&&!!a.pilot,gear:driving?car.gear:'P',throttle:car.throttle,speed:car.speed,steer:car.steer,brake:car.brake,door:car.door,lights:!!look.night,clock})
  bike.model.update(dt,{cockpit:rider&&!!a.pilot,speed:bike.speed,steer:bike.steer,lean:bike.lean,brake:bike.brake,lights:!!look.night,clock})
  if(zx.active){
    zx.pose(dt);gear.place(a,dt,clock)
    fx.visible=false
    return
  }
  if(!rider&&!driving){
   const feet=raid.active||flying||a.status==='wheel'||a.status==='deck'||a.status==='tram'||byBus||bySea?a.y:a.y+asphaltHeight(a.x,a.z,a.y)
   hero.root.position.set(a.x,feet,a.z);hero.root.rotation.set(0,a.yaw,0,'YXZ')
   alignTransfer(hero.root,auto?car.model.chassis:bike.model.frame,transit?.frame?.motion?.transfer)
  }
  if(raid.study){
    raid.study.pose(dt)
    fx.visible=false
    return
  }
  const k=transit?1:0
  const active=(flying||a.status==='free')&&!action&&!transit&&!studioPose&&!holding
  const physics={enabled:active&&pref.physical!==false,x:a.x,z:a.z,y:hero.root.position.y,yaw:a.yaw,
    vx:a.vx,vy:a.vy,vz:a.vz,turn:a.turn,ground:a.grounded,altitude:flying?a.air.altitude:a.y-ground,
    impact:a.airImpact||0,strike:a.strike,air:a.air,near:active?[...world.near(a.x,a.z,1.2,a.y+1.83).boxes]:null}
  tps.place(dt)
  const field={active:active&&!flying,present,tool:tps.active,load:tps.active&&!tps.state.stocked?1:0,
    traversal:active?tps.state.traversal:null}
  if(field.active)field.edge=travelEdge(physics,field.traversal)
  gestures.update(dt,{field,beforeGrip:tps.active?tps.before:undefined,afterGrip:tps.active?tps.after:zx.settle,air:a.air,physics,bouquet:holding&&a.status==='free'&&!action&&(!transit||transit.tag==='turnPhoto')&&weather.umbrella<.045?bouquet:0,umbrella:flying||tps.active||field.traversal?0:weather.umbrella,lookAt:action?.npc?.model,reachTarget:action?.reachTarget,floorAt:a.status==='free'&&!byBus?terrainAt:null,product:action?.venue,mode:a.mode==='drink'?'sip':a.mode,turn:a.turn,speed:flying?0:a.speed,side:flying||k?0:localX,forward:flying?0:k?a.speed:localF,vy:flying?0:a.vy,land:a.land,phase:a.phase,clock,night:look.night,seatHeight:byBus?.448:a.ferryOnSeat?.444:occupied?.seatHeight??.46,steer:auto?car.steer:bike.steer,anchors:auto?driverAnchors:riderAnchors,grips:auto?car.model.grips:bike.model.grips,doorGrip:car.model.doorGrip,innerGrip:car.model.innerGrip,throttle:car.throttle,brake:car.brake,...transit?.frame?.motion})
  tps.finish()
  gear.place(a,dt,clock)
  const floor=flying?a.y-a.air.altitude:a.grounded?hero.root.position.y:ground
  let material='stone'
  if(flying&&a.air.altitude>7)material='stone'
  else if(flying&&(edgeOfMap(a.x,a.z,.05)||!outer(a.x,a.z)&&a.z>84&&floor<.16))material='sea'
  else if(weather.rain>.227||weather.wet>.589)material='wet'
  else if(isBlossom(a.x,a.z))material='petal'
  else if(lookoutDeck(a.x,a.z,a.y)||a.z>68&&!outer(a.x,a.z))material='board'
  else if(outer(a.x,a.z)){
    const street=under(a.x,a.z)
    if(street&&street.edge<=0)material='tarmac'
    else if(!street&&ground>21&&Math.abs(floor-ground)<1)material='soil'
  }else if(ground>21&&Math.abs(floor-ground)<1)material='soil'
  else if(floor-a.y<-.004||Math.abs(floor-a.y-.038)<.0011||flying&&Math.abs(project(a.x,a.z).offset)<11.711)material='tarmac'
  fx.advance(dt,clock,look.quality,{actor:a,hero,pose:hero.pose,root:hero.root,gear,anchor:flight.socket,weather,material,floor,
    land:a.airImpact,enabled:(flying||a.status==='free')&&!transit})
  a.airImpact=0;a.strike=null
  if(a.grounded&&a.status==='free'&&!transit&&!tps.state.cover&&!field.traversal){
   steps+=dt*a.speed
   const stride=a.speed>4.68?1.74:a.speed>2.53?1.25:.69
   if(steps>=stride){steps%=stride;events.sound('step')}
  }
 }
 // Outside the deck the city owns movement and collision at every step.
 // In a combat instance the deck has its own collision space. Present
 // the complete street simulation on the last step of a rendered frame,
 // integrating long intervals in bounded chunks for vehicle steering.
 let ambientDebt=0
 function surroundings(dt,clock,present){
  people.step(dt,clock,a);city.update(dt,clock,a,people.all,look.night,zx.parked?(a.status==='drive'?[bike,zx.anchor]:[car,bike,zx.anchor]):a.status==='drive'?[bike]:[car,bike],present)
  world.sync(traffic,bike,a.status==='ride',car,a.status==='drive')
  if(!raid.active)interactions?.colliders?.(a,world.dynamic)
  const craft=city.district.town.lagoon
  if(craft&&Math.abs(a.x-craft.x)<29&&Math.abs(a.z-craft.z)<32)world.dynamic.push(...craft.boxes)
  zx.parkCollision();signalColors(signalAt(clock))
 }
 function step(dt,input,present=true){
  if(localScene){
    localScene.step(dt,input,present)
    return
  }
  if(raid.frozen)return
  const oldStatus=a.status,prevVy=a.vy
  clock+=dt;drinkTimer=Math.max(0,drinkTimer-dt);boundary=Math.max(0,boundary-dt)
  if(raid.active&&world.combatSpace){
    ambientDebt+=dt
    if(present){
       const n=Math.max(1,Math.ceil(ambientDebt*30-1e-7)),h=ambientDebt/n
       for(let k=1;k<=n;k++)surroundings(h,clock-(n-k)*h,k===n)
       ambientDebt=0
    }
  }else{
    surroundings(dt+ambientDebt,clock,present)
    ambientDebt=0
  }
  if(raid.active){
   a.halfLength=a.radius=.309
   raid.before(dt,input,clock)
   if(tps.state.downed)raid.traversal?.settle(dt)
   weather.tick(dt,a,false,true,false);a.umbrella=0
   applyPose(dt,present);raid.after(dt);context=null;previousMode=a.mode
   return
  }
  const waiting=voyager.timing(dt)
  if(tps.active&&(zx.active||a.status!=='free'||transit||action||waiting))tps.exit()
  const mobile=!zx.active&&a.status==='free'&&!transit&&!action&&!waiting&&!holding&&!studioPose&&
      (traversal.active||tps.active||weather.umbrella<.045)
  if(!mobile)traversal.reset()
  const traversing=mobile&&traversal.update(dt,input)
  if(tps.active)input=tps.step(dt,input,clock)
  if(zx.active)zx.step(dt,input)
  else if(a.status==='flight')camera.flight.step(a,dt,input)
  else if(a.status==='air')flight.step(dt,input)
  else if(transit)transitionStep(dt)
  else if(a.status==='wheel')city.ring.ferris.travel(a,dt,setMotion,camera,events)
  else if(a.status==='ferry')voyager.travel(a,dt,waiting?still():input,camera,start,place)
  else if(waiting){stop(a);setMotion(a,'idle',dt)}
  else if(a.status==='seaRide'&&coast){
   const sn=Math.sin(coast.yaw),cs=Math.cos(coast.yaw)
   a.x=coast.x+seaOffset*sn;a.z=coast.z+seaOffset*cs;a.y=coast.floorY
   a.seaYaw=coast.yaw;a.oceanX=coast.x;a.oceanZ=coast.z
   a.yaw=wrap(coast.yaw-1.276);a.speed=0;setMotion(a,'idle',dt)
   if(!coast.stop)seaFrom=null
   if(coast.canEnter&&coast.stop!==seaFrom){
     seaFrom=coast.stop;events.sound('chime')
     events.note('到站 · '+(coast.stop==='pier'?'晴屿栈桥':'镜湾中心'))
     if(seaQueue)exitSea()
   }
  }
  else if(a.status==='bus'&&passenger){
    transitRide(a,passenger);setMotion(a,'sit',dt)
    if(!passenger.station)originStop=null
    if(passenger.station&&passenger.station!==originStop&&passenger.doors>.962){
       events.sound('chime');events.note('17 路到站 · '+passenger.station.title)
       originStop=passenger.station
       if(exitRequest)exitBus()
    }
  }
  else if(a.status==='tram'){
   const rail=traffic.rail
   if(innerBay){
      const seat=rail.passenger(rail,rideOffset),delta=wrap(seat.yaw-coachAngle)
      a.x=seat.x;a.y=seat.y;a.z=seat.z;a.yaw=wrap(a.yaw+delta)
      a.tramAxis=coachAngle=seat.yaw;a.railDir=rail.dir;a.railX=rail.x;a.railZ=rail.z
      camera.view.yaw=wrap(camera.view.yaw+delta)
   }else{a.x=rail.x+rideOffset;a.y=8.35;a.z=-23.06}
   setMotion(a,'idle',dt)
   if(rail.canBoard&&rail.station!==platform&&boardHint!==rail.station){
    boardHint=rail.station;events.note('到达 '+stops[rail.station]+'  ·  E 下车');events.sound('chime')
   }
   if(!rail.station)boardHint=''
  }else if(a.status==='seated'){
    setMotion(a,'sit',dt)
    if(Math.hypot(input.fwd,input.side)>.35||input.jump)leaveSeat()
  }else if(a.status==='drive'){
   const hit=coupeStep(a,car,input,dt,world,traffic.cars,clock)
   if(hit.hit&&hit.lost>3.45)events.sound('bump')
  }else if(a.status==='look'||a.status==='dome'){
   if(input.fwd||input.side||input.jump){a.status='free';camera.reset(a.yaw)}
  }else if(a.status==='ride'){
   driveStep(a,bike,input,dt,world)
  }else if(action){
   if(action.npc){
      const old=a.yaw
      a.yaw=turn(old,Math.atan2(action.npc.x-a.x,action.npc.z-a.z),7.12*dt)
      a.turn=wrap(a.yaw-old)/dt
   }
   setMotion(a,action.mode,dt);action.time-=dt
   if(action.time<=0){
     const finish=action.complete
     action=null;finish?.()
   }else if(!action.complete&&(Math.hypot(input.fwd,input.side)>.29||input.jump))action=null
  }else if(!traversing){
   const hit=walkStep(a,input,dt,world,camera.view.yaw,a.status==='deck')
   if(hit.limit&&boundary<=0){events.note('街区边缘 · 按 M 查看地图');boundary=3.6}
  }
  if(oldStatus==='free'&&a.grounded&&a.land>=.174&&prevVy<-.3)a.airImpact=-prevVy
  if(a.mode==='jump'&&previousMode!=='jump'&&a.status!=='air')events.sound('jump')
  if(a.mode!=='jump'&&previousMode==='jump')events.sound('land')
  previousMode=a.mode
  a.radius=zx.active?.602:a.status==='drive'?1.055:a.status==='ride'?.899:.309
  a.halfLength=zx.active?1.37:a.status==='drive'?2.406:a.radius
  const pos=localTo(city.mart,a.x,a.z)
  venue=quay?.inside(a)??null
  const visiting=inVisitor(a.x,a.y,a.z)
  const room=innerBay&&avenues.roomAt(a.x,a.y,a.z)
  const indoor=visiting||!!room||inGallery(a.x,a.y,a.z)
  const inStore=indoor||!zx.active&&a.status!=='air'&&(!!venue||a.y<3.72&&Math.abs(pos.x)<5.98&&pos.z<-.27&&pos.z>-8.94)
  if(inStore!==inside){
    inside=inStore
    if(inside){events.sound('chime');events.note(room?room.hint:visiting?'白帆游客厅　·　在沙盘前按 E 环看':indoor?'炉光美术馆　·　在画框前按 E 鉴赏':venue?venue.title+'　·　'+venue.note:'橘子便利店　·　右侧柜台可取汽水')}
  }
  weather.tick(dt,a,inside,!!action||!!transit||tps.active||a.status==='air',
     input.sprint&&!input.creep&&Math.hypot(input.fwd,input.side)>.706)
  a.umbrella=tps.active||zx.active||a.status==='air'||a.status==='wheel'?0:weather.umbrella
  applyPose(dt,present)
  if(studioPose>0){
    if(input.fwd||input.side||input.jump||transit||a.status!=='free')studioPose=0
    else if((studioPose-=dt)<=0){studioPose=0;events.portrait?.()}
  }
  interactions?.step()
  context=select()
 }
 function draw(dt,photo=false){
  if(localScene){localScene.draw(dt);return}
  const vehicle=a.status==='drive'?car:a.status==='ride'?bike:null
  city.tyreVehicle=vehicle
  camera.aim(dt,a,hero.root,photo,vehicle,voyager)
  if(!photo)tps.render()
  if(raid.active)raid.draw()
  else interactions?.draw(photo)
  if(zx.active)zx.fx.draw(cam,zx.view===2&&!photo)
  petals.draw(clock,a,weather,look.quality,cam.position)
  const plate=photo&&camera.view.photoKit
  if(plate){
    const {focus,roll,fov,actor,light,style,blur}=plate
    cam.fov=fov
    if(roll)cam.rotateZ(roll*Math.PI/180)
    const depth=Math.max(.384,Math.hypot(cam.position.x-a.x,cam.position.y-a.y-1.421,cam.position.z-a.z))
    const target=focus>0?.71*Math.pow(79,focus*.01):depth
    cam.userData.lens=[target,blur*.01,light,style]
    cam.updateProjectionMatrix()
    if(!actor)hero.root.visible=false
  }else cam.userData.lens=null
  foliageFocus(cam,a,hero.root.visible,photo)
  screenPosts(cam,a,world)
  city.district?.prepare(cam,a,look)
  city.district?.town?.syncTable?.(traffic.rail,city.ring?.ferris)
  people.animate(dt,clock,look.night,look.quality,cam)
  if(gear.sling.visible)gear.resolveCable(cam,look.canvas?.height)
  fx.visible=hero.root.visible&&!zx.active
  const carried=gear.carrier.visible,tethered=gear.sling.visible
  if(!hero.root.visible)gear.carrier.visible=gear.sling.visible=false
  if((a.pilot&&vehicle||zx.active&&zx.view===2)&&!photo)driverHands(hero.root,()=>look.draw(city,hero,a,clock))
  else occlusion(cam,a,{traffic,people},()=>look.draw(city,hero,a,clock))
  gear.carrier.visible=carried;gear.sling.visible=tethered
 }
 function jumpTo(px,pz,heading,y=roadFloor(px,pz,0),transfer=false){
  reset('corner',transfer);place(px,y??roadFloor(px,pz,0),pz,heading);camera.reset(heading)
  if(y>6&&Math.abs(pz+26)<3&&Math.abs(px)<50){platform=px>0?'A':'B';a.status='deck'}
 }
 let density=2,heads=2
 function applyOptions(){
   // Render preferences are independent of pedestrian and vehicle density.
   // The options object survives a WebGPU device restore.
   const render=look.options,lite=!!render?.lite
   if(render){
     const effects={reflections:!lite&&pref.reflections!==false,parallax:!lite&&pref.parallax!==false,layers:pref.layers!==false,localShadows:!lite&&pref.localShadows!==false,
       regionLight:(pref.regionLight??100)*.01,regionGrade:(pref.regionGrade??100)*.01}
     const changed=Object.keys(effects).some(k=>render[k]!==effects[k])
     Object.assign(render,effects)
     const adjusted=render.districtTrims!==pref.districtTrims
     if(adjusted){
       render.districtTrims=pref.districtTrims
       look.native?.frame?.regions?.applyTrims(render.districtTrims)
     }
     if(changed||adjusted)look.native?.frame?.reset()
   }
   const ceiling=lite?1:2,trafficLevel=Math.min(ceiling,pref.cars??2),footLevel=Math.min(ceiling,pref.crowds??2)
   if(density===trafficLevel&&heads===footLevel)return
   people.setDensity(footLevel,a,clock);heads=footLevel
   traffic.setDensity(trafficLevel,a);density=trafficLevel
   world.sync(traffic,bike,a.status==='ride',car,a.status==='drive')
 }
 if(options.start&&city.district?.pointsById.has(options.start))reset(options.start)
 applyOptions();step(1/60,still())
 return {raid,tps,combat,traversal,canDeploy,enterScene,get inScene(){return !!localScene},bindInteractions,reach,endService,get service(){return action?.complete?action:null},zx,zxCall(){if(transit||action||holding||voyager.busy||traversal.active){events.note('先结束当前互动');return}zx.start()},a,city,hero,bike,car,petals,hold,fly,gear,flight,fx,takeoff,applyOptions,get bouquet(){return bouquet},get holding(){return holding},cruise,callCar,get driverDoor(){return at(car,-.312,1.389)},available:()=>deliverable(city,a,world,people.all,carClear),voyager,camera,world,people,step,draw,stations,counter,reset,use,costume,summon,jumpTo,
   get clock(){return clock},get context(){return localScene?localScene.context:context},get inside(){return inside},get drinks(){return drinks},get platform(){return platform},get passenger(){return passenger},face,
   get playing(){return quay?.music.core.playing??false},get recordIndex(){return recordIndex},get venue(){return venue},
   get vehicle(){return a.status==='drive'?car:a.status==='ride'?bike:null},
   get movingBetween(){return !!transit},get point(){return traffic.rail},get location(){
     if(raid.active)return '断讯泊位'
     if(localScene)return localScene.title
     if(a.status==='look'&&camera.view.optic?.art)return (camera.view.optic.art.book?'月下书展 · ':camera.view.optic.art.model?'沙盘 · ':'馆藏 · ')+camera.view.optic.art.label
     const room=innerBay&&avenues.roomAt(a.x,a.y,a.z)
     if(room)return room.title
     if(inGallery(a.x,a.y,a.z))return '炉光美术馆'
     if(inVisitor(a.x,a.y,a.z))return '白帆码头游客厅'
     if(innerBay&&a.y<16&&a.x>1150&&a.x<1227){
       if(Math.hypot(a.x-1166,a.z+200)<18.29)return '海绵花园 · 雨庭'
       if(Math.hypot(a.x-1166,a.z+479)<17.19)return '白翼花廊'
       if(Math.hypot(a.x-1166,a.z+136.5)<14.34)return '潮音小径'
       if(Math.hypot(a.x-1173,a.z+79.5)<22.831)return '白浪桨板会馆'
       if(Math.hypot(a.x-1192,a.z+6)<27.13)return '望潮路 · 云螺庭'
     }
     if(innerBay&&a.x< -800&&a.x> -855&&a.y<18){
       if(Math.hypot(a.x+818.8,a.z+127)<17.413)return '白帆 · 晴浪冰室'
       if(Math.hypot(a.x+813,a.z+499)<16.28)return '涌泉公园'
     }
     if(a.status==='wheel')return '海风观景轮 · '+Math.round(a.y)+' m'
     if(innerBay&&a.status==='tram')return '云湾线 · '+stops[reel.station||reel.next]+(reel.station?'站':'方向')
     if(innerBay&&a.status==='deck')return stops[platform]+'站 · 云湾线'
     if(zx.active&&inCove(a.x,a.z))return '潮光内湾'
     if(zx.active&&zx.state.onSea)return zx.state.height>2?'白汐湾上空':'白汐湾'
     if(a.status==='flight')return camera.flight.title
     if(a.status==='air'){
       const deck=lookoutDeck(a.x,a.z,a.y)
       if(deck)return deck.sub||deck.title
       if(outer(a.x,a.z))return city.district.neighborhood(a.x,a.z)||'云汐上空'
       if(a.z>84)return '白汐湾'
     }
     if(lookoutDeck(a.x,a.z,a.y)?.id==='wingDeck')return '望潮露台 · 338 m'
     if(lookoutDeck(a.x,a.z,a.y)?.id==='seaview')return '星港瞭望塔 · 165 m'
     if(a.y>600&&a.status!=='tram'&&a.status!=='air')return '云汐之巅 · 613 m'
     if(a.status==='ferry')return '逐浪号 · '+voyager.ship.to.name
     if(innerBay&&Math.hypot((a.x+129.476)*.823,a.z+735.195)<26.023)return '浅坂 · 花汐坡'
     if(innerBay&&Math.hypot(a.x+221.28,a.z+816.66)<23.512)return '浅坂 · 星野营地'
     if(venue)return venue.title
     const street=city.district?.neighborhood(a.x,a.z)
     if(street)return street
     const loc=project(a.x,a.z)
     if(a.z>67)return '白汐湾'
     if(Math.abs(loc.offset)<16.94)return zone(loc.s)
     return a.status==='tram'?'霓湾环线':platform?stops[platform]+'站':inside?'橘子便利店':a.z< -19?(a.x>0?'西环站前':'海风商街'):a.z>32?'滨海大道':a.x>25?'潮音广场':a.x< -28?'百货西街':'霓湾街口'
   }}
}
