import {enabled,inCove} from '../../estuary/plan.js'
import {tideLight} from './tide-light.js'
import {approachZone,ferryClearance,channel} from './arrival.js'
import * as T from 'three'
import {extent,outer} from '../../metro/region.js'
import {edgeOfMap} from '../../metro/decks.js'
import {seaFloor} from '../../library/bay-line.js'
import {pierFloor} from '../../library/tour-line.js'
import {roadFloor,roadTilt} from '../../library/alignment.js'
import {asphaltHeight} from '../../client/ground.js'
import {penetration,rayBox} from '@arcforge2/physics'
import {clamp,wrap,damp,lerp,mixAngle} from '@arcforge2/core'
import {createTransformVehicle,ModeSequence,GroundDrive,computeContactOffsets,
        computeLeanAndPitch,flarePath} from '../../../assets/fleet/transform/index.js'
import {saddlePose} from './rider.js'
import {soft} from './forge.js'
import {wakeKit} from './wake.js'
const YSEA=-.86,waterline=.226
const stepTo=(v,q,h)=>v+clamp(q-v,-h,h)
const ease=(a,b,k,dt)=>lerp(a,b,damp(k,dt))
const wet=(x,z)=>inCove(x,z)?true:outer(x,z)?edgeOfMap(x,z,.08):z>83.965&&seaFloor(x,z)==null&&pierFloor(x,z)==null

import {dockZone} from './docking.js'
import {makeTransfer,landBlend} from './boarding.js'
export const trial=[
 {x:-116.25,z:enabled?-161.39:61.44,yaw:1.570796327},
 {x:enabled?209:-108.6,z:enabled?117:118.3,yaw:enabled?Math.PI:1.534},
 {x:enabled?220:-127.4,z:enabled?146:127.3,yaw:enabled?-2.925:1.681,y:31}
]
export function createCourse({a,hero,camera,world,look,events,gestures,scene,ferry:liner,ring,walk}){
 const ferry=channel(liner,ring)
 const loc=(x,z,from)=>{
    if(!wet(x,z))return roadFloor(x,z,from)
    const h=ferry.relief(x,z)
    return YSEA+(h>-.15?h+5.44+Math.min(12,Math.max(0,h))*.45:0)
 }
 const model=createTransformVehicle({name:'逐汐  /  ZHUXI'}),wakes=wakeKit(scene),s=new ModeSequence()
 const driveTrain=new GroundDrive()
 const zone=approachZone(world,ferry,wet,loc)
 const dock=dockZone(a,world,loc,wet),{canFit}=dock
 let boarding=null,parkBox=null,blend=null
 function settle(pose,dt){if(blend?.(pose,dt))blend=null}
 const body=model.root
 scene.add(body);body.visible=false
 const fx=tideLight(scene,model,{sound:k=>events.sound(k)})
 const active=()=>a.status==='zhuxi'
 const view=camera.view,cam=look.cam
 const q={x:0,y:0,z:0,yaw:0,radius:.47,halfLength:1.36}
 const state={speed:0,yawRate:0,steer:0,roll:0,pitch:0,power:0,brake:0,time:0,spin:0,travel:0,plant:0,night:0,water:0,air:0,
   height:0,onSea:false,desired:0,run:0,hit:0,hover:0,reverse:0,vertical:0,popup:0,nearCoast:false}
 const eye=new T.Vector3(),target=new T.Vector3(),stem=new T.Vector3()
 let ready=false,opening=true,manual=0,aimHigh=0,landing=null,downTime=0,parked=false,rideWait=0,perspective=0
 let velocityYaw=0,cool=0,firstCamera=true,turn=0,lookX=0,lookY=0
 let flare=null,settleTime=1,blockedTime=0,scanWait=0,obstacle=0,shore=0
 const outsideAim=camera.aim,outsideRead=camera.read
 function sync(){
   body.position.set(a.x,a.y,a.z)
   body.rotation.set(state.pitch,a.yaw,state.roll,'YXZ')
   model.pose(state)
   if(active()){
     hero.root.position.copy(body.position);hero.root.quaternion.copy(body.quaternion)
   }
   Object.assign(q,{x:a.x,y:a.y,z:a.z,yaw:a.yaw})
 }
 function idle(){
    state.speed=state.steer=state.roll=state.pitch=state.power=state.brake=state.run=state.hit=state.reverse=state.vertical=state.yawRate=0
    state.spin=state.travel=state.water=state.air=state.plant=state.time=0
    state.boost=false;state.desired=0;state.height=0;state.onSea=false
    boarding=null;blend=null;state.mount=null;state.mountSide=1;parkBox=null
    landing=null;downTime=0;flare=null;settleTime=1;blockedTime=0;scanWait=obstacle=cool=shore=0
    lookX=lookY=0;turn=0;velocityYaw=a.yaw
 }
 function parkCollision(){
   if(parked&&parkBox)world.dynamic.push(parkBox)
 }
 function detach(){
    if(active())a.status='free'
    boarding=null;blend=null;state.mount=null;parkBox=null
    if(hero.driver?.city)hero.driver.city.ride=0
    parked=false;body.visible=false;wakes.clear();fx.clear();rideWait=0
    hero.root.visible=true;hero.root.rotation.set(0,a.yaw,0,'YXZ')
    perspective=0;document.body.dataset.zx='off'
 }
 function begin(slot=null,rejoin=false,link=null){
    if(slot===null&&(a.status!=='free'||!a.grounded)){events.note('站到空地后可召出逐汐');return}
    const ii=slot??0
    if(slot===null&&!link){
      const back=nearby()?dock.backTo(q):null
      if(rejoin&&!back){events.note('车旁有障碍，请走到车身侧面');return}
      link=back||dock.summon()
      if(link){
        const plan=link.via?[link.via,link.foot]:[link.foot]
        const join=()=>{
           const to=plan.shift()
           if(!to){
             if(canFit(link.anchor.x,link.anchor.y,link.anchor.z,link.anchor.yaw,.343))begin(null,false,link)
             else events.note('车位被挡住了，请稍后再试')
             return
           }
           const distance=Math.hypot(a.x-to.x,a.z-to.z)
           const twist=Math.abs(wrap(to.yaw-a.yaw))
           if(walk&&(distance>.063||twist>.124))walk(Math.max(.19,distance/1.77,twist/6.42),to,distance>.092?'zxStep':'align',null,join)
           else join()
        }
        join();return
      }
    }
    let p=slot===null?link?.anchor:trial[ii]
    if(!p){events.note('空间太窄，请到开阔处召出逐汐');return}
    let onSea=wet(p.x,p.z)
    if(!ii&&!link&&!canFit(p.x,p.y||0,p.z,p.yaw)){
      for(let i of [4,-4,8,-8,13,-15,21]){
        if(canFit(p.x+i,0,p.z,p.yaw)){p={...p,x:p.x+i};break}
      }
    }
    const travel=link&&makeTransfer(p,link.foot,1,view,cam)
    const y=ii===2||p===q?p.y:onSea?YSEA-waterline:loc(p.x,p.z,p.y??a.y)+asphaltHeight(p.x,p.z,p.y??a.y)
    Object.assign(a,{x:p.x,z:p.z,y,yaw:p.yaw,vx:0,vy:0,vz:0,mode:'ride',status:'zhuxi',speed:0,phase:0,turn:0,pilot:false,air:null,grounded:ii!==2,coyote:0,land:0,buffer:0})
    wakes.clear();fx.clear();idle();s.reset(ii);state.onSea=onSea;state.desired=ii
    state.water=s.water;state.air=s.air;state.plant=ii===0?1:0
    aimHigh=y;state.height=Math.max(0,y-loc(a.x,a.z,y))
    parked=false;ready=true;body.visible=hero.root.visible=true;hero.resetDynamics()
    if(travel){boarding=travel;state.mount=0;state.mountSide=link.foot.side;state.night=look.night}
    hero.root.rotation.set(0,a.yaw,0,'YXZ');sync()
    for(let i=0;i<22;i++)gestures.update(1/60,saddlePose(hero,state))
    camera.reset(a.yaw);opening=true;manual=0;perspective=0;firstCamera=true;rideWait=0
    // On the trial lane the traffic runs immediately to the left.
    // Start on the open promenade side, leaving the moving lane visible
    // behind the rider and keeping the ordinary boarding lens intact.
    const introAngle=ii===2?Math.PI+.327:ii===1?-1.01:slot===0?-1.088:1.05
    Object.assign(view,{yaw:wrap(a.yaw-Math.PI+introAngle),pitch:ii===2?.262:ii===1?.198:.181,length:ii===2?8.75:ii===1?5.92:4.61,actual:ii===2?8.49:ii===1?5.92:4.61,idle:0})
    if(travel)travel.camera(target,1)
    document.body.dataset.zx='on'
    events.sound('ignition')
    look.native?.frame.reset()
 }
 function attemptOff(){
    if(!active())return
    if(boarding){boarding.dir=-boarding.dir;return}
    if(!s.locked||s.target!==0||state.height>.29||state.onSea){events.note('先在陆地切回重机，再下车');return}
    if(Math.abs(state.speed)>.42){rideWait=1;events.note('减速停车中');return}
    const side=state.mountSide
    const foot=dock.spot(q,side)||dock.spot(q,-side)
    rideWait=0
    if(!foot){events.note('车旁没有落脚点，请稍微挪一下');return}
    state.speed=0;state.plant=1;state.mountSide=foot.side
    boarding=makeTransfer(a,foot,-1,view,cam,perspective===2)
    state.mount=1;wakes.clear();fx.clear();manual=0;perspective=0;opening=true
    events.sound('taut')
 }
 function finishOff(foot){
    const {x,y,z,yaw}=foot
    blend=landBlend(hero)
    boarding=null;state.mount=null;parked=true;parkBox=dock.parkedBody(q)
    rideWait=0;wakes.clear();fx.clear()
    Object.assign(a,{x,y,z,yaw,status:'free',mode:'idle',speed:0,vx:0,vy:0,vz:0,turn:0,phase:0,grounded:true,coyote:.1,pilot:false})
    hero.root.position.set(x,y,z);hero.root.rotation.set(0,yaw,0,'YXZ')
    hero.root.visible=true;hero.driver.city.ride=0;hero.resetDynamics()
    const angle=view.yaw,pitch=view.pitch,actual=view.actual
    camera.reset(angle);Object.assign(view,{pitch,actual,idle:0})
    state.speed=0;state.steer=0;model.pose({...state,mount:0})
    document.body.dataset.zx='off'
    look.native?.frame.reset()
 }
 function transfer(dt){
    const {foot}=boarding
    const t=boarding.advance(dt)
    state.mount=t
    state.power=state.hit=state.yawRate=state.vertical=state.run=turn=0
    state.brake=ease(state.brake,0,13,dt)
    state.steer=ease(state.steer,0,13,dt)
    const grade=roadTilt(a.x,a.z,a.yaw,a.y)
    state.roll=grade.bank-.035*foot.side*soft(.728,1,t)
    state.pitch=grade.pitch
    state.night=look.night
    Object.assign(a,{speed:0,vx:0,vy:0,vz:0,turn:0})
    sync()
    if(t===0)finishOff(foot)
    else if(t===1){state.mount=null;boarding=null;events.sound('zxLock')}
 }
 function nearby(){
   return parked&&a.status==='free'&&Math.abs(a.y-q.y)<.72&&Math.hypot(a.x-q.x,a.z-q.z)<2.3
 }
 function request(id){
    if(!active()||boarding||id<0||id>2)return
    rideWait=0
    if(id===2){
       landing=null;downTime=0;blockedTime=0
       aimHigh=Math.min(1050,Math.max(a.y,loc(a.x,a.z,a.y))+(s.target===2?2.86:6.84))
       shift(2)
    }else if(s.target===2&&s.air>.025){
       approach(id)
    }else{
       if(id===0&&wet(a.x,a.z)){events.note('水面保持摩托艇 · 按 3 起飞返岸');id=1}
       landing=null;shift(id)
    }
 }
 function approach(id){
   landing=id;blockedTime=0;scanWait=0
   state.desired=wet(a.x,a.z)?1:id
 }
 function holdAltitude(note){
   landing=null;downTime=0;blockedTime=0;state.desired=2
   aimHigh=Math.max(a.y,loc(a.x,a.z,a.y)+4.62)
   state.vertical=Math.max(0,state.vertical)
   if(note)events.note(note)
 }
 function shift(id){
   state.desired=id
   if(!s.select(id))return
   settleTime=0;scanWait=0
   if(id!==2&&s.air>.001){
     const sea=wet(a.x,a.z)
     const surface=loc(a.x,a.z,a.y)+(sea?-waterline:asphaltHeight(a.x,a.z,a.y))
     flare=flarePath(a.y-surface,state.vertical,s.duration)
   }else flare=null
   events.sound('zxShift')
 }
 // While descending, keep checking the ground the rider will actually pass
 // over. A/D bends the corridor. Space or a new flight command aborts it.
 function inspect(x,z,v,rate,dt,launch=false){
   scanWait-=dt
   if(scanWait<=0){
      obstacle=zone.inspect(x,z,a.y,velocityYaw,v,rate,s,flare,launch)
      scanWait=clamp(2.42/Math.max(1,Math.abs(v)),.032,.091)
   }
   return obstacle
 }
 function descent(x,z,ground,sea,v,rate,dt){
   state.desired=sea?1:landing
   const clearance=a.y-ground
   if(clearance>13.5){aimHigh=ground+4.17;return}
   if(inspect(x,z,v,rate,dt)){
     blockedTime+=dt
     aimHigh=ground+obstacle
     if(blockedTime>=.33&&blockedTime-dt<.33)events.note('前方有障碍 · 飞越后继续降落')
     if(blockedTime>1.4&&Math.abs(v)<.7)holdAltitude('下方有障碍 · 移到空地再降落')
     return
   }
   blockedTime=0
   aimHigh=ground+4.17
   if(clearance<=5.46){
      const id=sea?1:landing
      landing=null;downTime=0
      shift(id)
   }
 }
 // A low bank is a step in the terrain height field. Lift the runners
 // before crossing it, leaving solid walls, jetties and rocks to collision.
 function skim(x,z,speed,y){
   const reach=1.75+clamp(.31*Math.abs(speed),2.4,13.9)
   const sign=speed<0?-1:1,sn=sign*Math.sin(velocityYaw),cs=sign*Math.cos(velocityYaw)
   if(wet(x+sn*reach,z+cs*reach))return y
   let lo=0,hi=reach
   for(let i=0;i<10;i++){
      const d=(hi+lo)*.5
      if(wet(x+sn*d,z+cs*d))lo=d
      else hi=d
   }
   const u=x+sn*hi,w=z+cs*hi,h=loc(u,w,y)
   if(h>YSEA+1.16||h<YSEA)return y
   for(const b of ferryClearance(ferry,u,w,world.near(u,w,3.7,h+2).boxes)){
     if((b.mask&5)&&b.y<h+1.9&&b.y+b.h>YSEA-.18&&penetration(u,w,1.48,b,h+.07))return y
   }
   return lerp(y,h+.51,soft(reach,1.58,hi))
 }
 function bodyHit(x,y,z,yaw,dt,fromY){
   const runner=s.air>.18
   const offsets=computeContactOffsets(s,state.roll)
   let collision=false,below=false,above=false
   const high=Math.max(a.y,y)+1.65,near=ferryClearance(ferry,x,z,world.near(x,z,4.39,high).boxes)
   const sn=Math.sin(yaw),cs=Math.cos(yaw)
   for(let pass=0;pass<3;pass++){
     let changes=false
     for(let b of near){
       if(!(b.mask&5)||b.y+b.h<Math.min(y,fromY)-.74||b.y>high+.21)continue
       for(let [off,k,r,lo,hi] of offsets){
         let ceiling=b.y,top=b.y+b.h
         if(y+hi<=ceiling||y+lo>=top-.003)continue
         const px=x+off*cs+k*sn,pz=z-off*sn+k*cs
         const extra=runner&&/^(upper|tower|metro.tower|building)/.test(b.id)?1.125:0
         const d=penetration(px,pz,r+extra,b,y+(lo+hi)*.5)
         if(!d)continue
         if(runner&&fromY+lo>=top-.056&&y<fromY){
             below=true;y=top-lo+.025;continue
         }
         if(runner&&fromY+hi<=ceiling+.035&&y>fromY){
             above=true;y=ceiling-hi-.012;continue
         }
         x+=d.x*(d.depth+.001);z+=d.z*(d.depth+.001);changes=collision=true
       }
     }
     if(!changes)break
   }
   return {x,y,z,collision,above,below}
 }
 function step(dt,input){
   const x0=a.x,y0=a.y,z0=a.z,v0=state.speed,previous=a.yaw
   state.time+=dt;cool=Math.max(0,cool-dt)
   if(boarding){transfer(dt);return}
   const was=wet(a.x,a.z)
   let air=s.target===2
   if(landing!==null&&input.ascend)holdAltitude()
   const direction=-(input.side||0)
   turn=ease(turn,direction,direction?7.33:10.49,dt)
   driveTrain.reverseHold=state.reverse
   const {speed:v,throttle:thr,braking:brake,boosting:boost,yawRate:rate,steerAngle}=driveTrain.step({
      speed:v0,dt,seq:s,desiredMode:state.desired,onWater:was,input,turnInput:turn,
      pendingLanding:landing!==null,settleTime,rideWait
   })
   state.reverse=driveTrain.reverseHold
   state.boost=boost;state.speed=v
   const m=Math.abs(v),drive=Math.min(1,m/32)
   state.power=ease(state.power,(boost?1:thr*.62),5.9,dt)
   state.brake=ease(state.brake,brake?1:0,8,dt)
   if(thr>0||m>.48||input.side||input.ascend||input.descend){opening=false}
   state.yawRate=rate;state.steer=steerAngle
   let yaw=wrap(a.yaw+rate*dt)
   velocityYaw=m<.3?yaw:mixAngle(velocityYaw,yaw,damp(lerp(23,6.97,s.water+s.air),dt))
   const dx=Math.sin(velocityYaw)*v*dt,dz=Math.cos(velocityYaw)*v*dt
   let x=clamp(a.x+dx,extent.west+4,extent.east-4),z=clamp(a.z+dz,extent.north+4,extent.south-4)
   let sea=wet(x,z),ground=loc(x,z,a.y)
   if(sea&&!air&&was&&(ground>YSEA+.06||ferry.relief(x+Math.sin(yaw)*1.5,z+Math.cos(yaw)*1.5)>-.1)){
     x=x0;z=z0;ground=YSEA;state.speed=Math.min(0,state.speed)
     if(!cool){events.note('礁石临近 · 按 3 升空');cool=2.2}
   }
   shore=Math.max(0,shore-dt)
   if(sea||air)shore=0
   if(sea!==was&&!air){
     settleTime=0
     if(s.target===0){shift(1);events.sound('sail')}
     else if(was&&ground<=YSEA+1.16)shore=.39
   }
   if(air){
     if(input.ascend){state.desired=2;aimHigh=Math.max(aimHigh,a.y)+dt*(boost?29:17.7)}
     if(input.descend&&!input.ascend&&landing===null){
       aimHigh=Math.min(aimHigh,a.y)-dt*(boost?31:18.9)
       downTime+=dt
       if(downTime>.27&&y0-ground<=5.46&&s.air>.51)approach(sea?1:0)
     }else downTime=0
     if(landing!==null)descent(x,z,ground,sea,v,rate,dt)
     else if(!s.locked&&!input.descend&&aimHigh-ground<12&&inspect(x,z,v,rate,dt,true)>6.84){
       aimHigh=Math.max(aimHigh,ground+obstacle)
     }
   }else if(flare&&s.air>.18&&inspect(x,z,v,rate,dt)){
     // A moving obstacle or a new heading may invalidate the last approach.
     // Reopen the wings and keep the rider's intent for the next clear stretch.
     const id=s.target
     shift(2);approach(id);aimHigh=ground+obstacle
   }
   air=s.target===2
   if(s.advance(dt))events.sound('zxLock')
   if(s.locked)settleTime+=dt
   let y=a.y
   if(air){
     model.aero.aimHigh=aimHigh
     const flight=model.aero.stepAltitude({y:a.y,ground,dt,input,boost,landing,sea,airBlend:s.air,vertical:state.vertical})
     aimHigh=model.aero.aimHigh
     state.vertical=flight.vertical;y=flight.y
   }else{
     const base=ground+(sea?-waterline:asphaltHeight(x,z,a.y))
     const wave=.018*Math.sin(state.time*3.1+x*.064)+.009*Math.sin(state.time*5.76+z*.124)
     const float=sea?wave:(.153+.017*Math.cos(2.69*state.time))
     let desired=base+float*s.water+(flare?flare(s.t):2.97*s.air+s.raise+.019*s.click)
     if(s.locked)flare=null
     if(!flare&&sea&&s.water>.2&&ground<=YSEA+.06)desired=skim(x,z,v,desired)
     if(shore>0&&!flare)desired+=Math.max(0,.51-float*s.water)*soft(0,.39,shore)
     // The wet/dry boundary can take several substeps to clear. Comparing
     // the previous water height to dry terrain here used to trap the hull.
     if(!was&&((!shore&&y0<base-.417)||(!sea&&Math.abs(ground-loc(x0,z0,y0))>.546))){
       x=x0;z=z0;desired=y0;state.speed*=.16
     }
     const follow=s.locked&&s.target===0?.224:flare?dt*Math.max(10,Math.abs(state.vertical)):s.air>.02?dt*7.2:shore>0||sea&&desired>base+.055?dt*8.6:dt*4.7
     y=stepTo(y0,desired,follow)
     state.vertical=(y-y0)/dt
   }
   const n=Math.max(1,Math.ceil(Math.hypot(x-x0,z-z0)/.275))
   let bx=x0,by=y0,bz=z0,stop=false
   for(let j=0;j<n;j++){
     const hit=bodyHit(bx+(x-x0)/n,by+(y-y0)/n,bz+(z-z0)/n,yaw,dt,by)
     if(hit.collision&&Math.hypot(hit.x-bx,hit.z-bz)>.67+Math.hypot(dx,dz)/n){stop=true;break}
     bx=hit.x;by=hit.y;bz=hit.z
     if(hit.above||hit.below){
        state.vertical=0;aimHigh=by;if(landing!==null)holdAltitude('降落受阻 · 请移到空地')
        if(hit.below&&!air){shift(2);aimHigh=by+2.21}
     }
     stop||=hit.collision
   }
   if(stop){
     let along=((bx-x0)*Math.sin(yaw)+(bz-z0)*Math.cos(yaw))/dt
     state.speed=clamp(along,Math.min(0,v),Math.max(0,v))*.92
     if(!cool&&Math.abs(v-state.speed)>3.6){events.sound('bump');cool=.55;state.hit=1}
   }
   state.hit*=Math.exp(-9.3*dt)
   Object.assign(a,{x:bx,y:by,z:bz,yaw,vx:(bx-x0)/dt,vy:(by-y0)/dt,vz:(bz-z0)/dt,turn:wrap(yaw-previous)/dt,mode:'ride',speed:Math.abs(state.speed),grounded:!air})
   state.height=Math.max(0,a.y-loc(a.x,a.z,a.y))
   state.onSea=wet(a.x,a.z)
   const grade=state.onSea||air?{bank:0,pitch:0}:roadTilt(a.x,a.z,a.yaw,a.y)
   const {targetRoll,targetPitch}=computeLeanAndPitch({speed:v,prevSpeed:v0,dt,yawRate:rate,turnInput:turn,
      vertical:state.vertical,hit:state.hit,time:state.time,seq:s,grade,plant:state.plant,mountSide:state.mountSide})
   state.roll=ease(state.roll,targetRoll,8.39,dt)
   state.pitch=ease(state.pitch,targetPitch,9,dt)
   state.plant=ease(state.plant,s.target===0?1-soft(.052,1.24,m):0,16,dt)
   state.water=s.water;state.air=s.air;state.night=look.night
   state.spin+=dt*(4.6+drive*7.38)*s.air;state.travel+=state.speed*dt*s.road
   state.run=ease(state.run,opening?0:1,3.286,dt)
   sync()
   wakes.step(dt,state,a);fx.step(dt,state,s)
   if(rideWait&&Math.abs(state.speed)<.414)attemptOff()
 }
 function pose(dt){
   gestures.update(dt,{...saddlePose(hero,state),clock:state.time,physics:{enabled:false}})
 }
 function angle(){
   if(!active()||boarding)return
   perspective=(perspective+1)%3
   if(perspective===1){opening=false;manual=200;view.yaw=wrap(a.yaw+Math.PI);view.pitch=.14;view.length=4.83+2.66*s.air;events.note('迎面视角')}
   else if(perspective===2){manual=0;events.note('驾驶视角')}
   else{opening=false;manual=0;view.yaw=a.yaw;view.pitch=.195;view.length=4.94+2.39*s.air;events.note('追随视角')}
 }
 camera.read=(dt,d,actor,photo)=>{
    if(!active())return outsideRead(dt,d,actor,photo)
    if(boarding&&!photo)return
    if(perspective===2&&!photo){
      lookX=clamp(lookX-d.dx,-1.126,1.126);lookY=clamp(lookY+d.dy,-.41,.548)
      if(!d.manual&&state.speed>.42){lookX=ease(lookX,0,3.65,dt);lookY=ease(lookY,0,3.65,dt)}
      return
    }
    if(d.manual||d.dx||d.dy||d.dz){
      if(perspective!==2)perspective=0
      manual=3.37;opening=false;view.idle=0
    }
    if(perspective===1&&!photo)view.yaw=mixAngle(view.yaw,wrap(a.yaw+Math.PI),damp(7.4,dt))
    else view.yaw=wrap(view.yaw-d.dx)
    view.pitch=clamp(view.pitch+d.dy,-.49,1.26)
    view.length=clamp(view.length+d.dz,photo?1.11:1.694,photo?14:11.6)
    view.idle+=dt
    if(photo)return
    if(!opening)manual=Math.max(0,manual-dt)
    const moving=state.speed>.51||Math.abs(turn)>.12||state.speed<-.31
    if(!manual&&!opening&&perspective===0&&(moving||state.run>.44)){
       const k=damp(4.35+driveLoad(),dt)
       view.yaw=mixAngle(view.yaw,wrap(a.yaw+a.turn*.063),k)
       view.pitch=lerp(view.pitch,.166+.142*s.air+.055*s.water-.143*clamp(state.vertical/12,-1,1),damp(3.25,dt))
       if(!d.dz)view.length=lerp(view.length,4.99+s.air*2.45+s.water*.76,damp(2.41,dt))
    }
 }
 const driveLoad=()=>Math.min(1,a.speed/26)
 camera.aim=(dt,actor,heroRoot,photo,...args)=>{
   if(!active())return outsideAim(dt,actor,heroRoot,photo,...args)
   const opt=cam.userData
   opt.updateStep=photo||opt.paused||dt<.0001?0:dt
   opt.run=0;opt.flying=s.air;opt.boost=state.power;opt.blur=0;opt.pressure=state.power*.51;opt.burst=0;opt.airX=0;opt.airY=0;opt.scope=0
   opt.reach=opt.reach||13980
   const ff=state.run,v=driveLoad(),high=s.air,webcam=perspective===2&&!photo
   hero.root.visible=true
   if(webcam){
      eye.set(0,1.345,-.093).applyQuaternion(body.quaternion).add(body.position)
      cam.position.copy(eye);cam.quaternion.copy(body.quaternion);cam.rotateY(Math.PI);cam.rotateY(lookX);cam.rotateX(-.211-lookY)
      cam.fov=79;cam.updateProjectionMatrix();return
   }
   if(opening){
      let air=s.air,wet=s.water,road=s.road
      view.length=lerp(view.length,4.61+1.22*wet+4.23*air,damp(4.89,dt))
      view.pitch=lerp(view.pitch,.164+.048*wet+.104*air,damp(4.54,dt))
   }
   const far=photo?1:Math.max(1,1.32/cam.aspect)
   const drift=(!manual&&perspective===0&&!photo?1:0)*ff
   target.set(a.x,a.y+.738+.037*ff+.062*high,a.z)
   target.x+=Math.sin(a.yaw)*drift*(.37+.232*v)
   target.z+=Math.cos(a.yaw)*drift*(.37+.232*v)
   const boardingLens=boarding&&!photo?boarding.camera(target,far):0
   const len=view.length*far
   stem.set(-Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch),-Math.cos(view.yaw)*Math.cos(view.pitch))
   eye.copy(target).addScaledVector(stem,len)
   const hit=world.cast(target,eye,.115)
   let reach=hit?Math.max(.69,hit.t-.069):len
   if(a.z>73)for(const o of ferryClearance(ferry,a.x,a.z,[])){
      const obstruction=rayBox(target,stem,o,len,.19)
      if(obstruction)reach=Math.min(reach,Math.max(.55,obstruction.t-.14))
   }
   view.actual=firstCamera||photo||opt.paused?reach:Math.min(reach,lerp(view.actual,reach,damp(9.27,dt)))
   firstCamera=false
   cam.position.copy(target).addScaledVector(stem,view.actual)
   cam.position.y=Math.max(cam.position.y,loc(cam.position.x,cam.position.z,a.y)+.206)
   cam.lookAt(target)
   if(!photo)cam.rotateZ(state.roll*.092*ff)
   if(view.actual<1.52&&!photo)hero.root.visible=false
   cam.fov=boardingLens||(opening?31.8:32.3+ff*10.8+v*5.7+state.power*1.6)+(far>1?3.3:0)
   if(!photo&&!boarding)cam.fov+=fx.kick
   cam.updateProjectionMatrix()
 }
 return {fx,start:begin,leave:detach,off:attemptOff,step,pose,angle,select:request,model,seq:s,state,nearby,wet,canFit,parkCollision,anchor:q,
   get settle(){return blend?settle:undefined},
   get boarding(){return boarding?.dir||0},
   get active(){return active()},get parked(){return parked},get intro(){return opening},get view(){return perspective},get desired(){return state.desired},
   get landing(){return landing!==null},get speed(){return state.speed},get ready(){return ready}}
}
