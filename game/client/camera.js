import {enabled as innerBay} from '../estuary/plan.js'
import {avenues} from '../estuary/avenues.js'
import {doorClearance} from '../shops/avenue/threshold.js'
import * as T from 'three'
import {fieldOfView} from '../metro/grading.js'
import {Flight} from '../metro/flight.js'
import {platform} from '../metro/decks.js'
import {bridgeAt,crossingBox,stairApron} from '../world/crossing.js'
import {seatCamera} from './cockpit.js'
import {carriageCamera,doorwayCamera} from './passenger.js'
import {roadFloor,roadTilt} from '../library/alignment.js'
import {clamp,damp,mixAngle,lerp,wrap} from '@arcforge2/core'
const goal=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3()
export function chaseCamera(cam,world,initial,pref={}){
 const horizon=cam.far
 const doors=innerBay?doorClearance(avenues):null
 let wingRoom=0,running=0,sail=0,aviation=0,bank=0,roll=0,coast=0,airPitch=0,impulse=0,sideDrift=0,speedHeat=0
 const dash=seatCamera(cam),flight=new Flight()
 const view={yaw:initial,pitch:-.066,length:3.91,actual:3.91,idle:9,profile:null}
 let fixedY=1.27,extraPitch=0,extraYaw=0,aside=0,allowCompose=true
 function reset(yaw=initial){
   wingRoom=running=sail=aviation=bank=roll=coast=airPitch=impulse=sideDrift=speedHeat=0
   dash.reset();extraPitch=extraYaw=aside=0
   Object.assign(view,{yaw,pitch:-.066,length:3.91,actual:3.91,idle:9,profile:null,optic:null,cut:null,returnTo:null})
 }
 function read(dt,d,a,photo){
  if(view.tps&&!photo){d=view.tps.read(d);view.idle=0;view.yaw=wrap(view.yaw-d.dx);view.pitch=clamp(view.pitch+d.dy,-1.1,1.09);return}
  if(a.status==='flight')return flight.read(dt,d)
  if(a.status==='dome')return
  if(a.status==='look'&&view.optic?.art){
   if(view.optic.art.model){
      view.yaw=wrap(view.yaw-d.dx)
      view.pitch=clamp(view.pitch+d.dy,.19,view.optic.art.book?.992:.923)
      view.zoom=clamp(view.zoom+d.dz*4.351,11.3,63)
      return
   }
   view.yaw=Math.PI+clamp(wrap(view.yaw-Math.PI-d.dx),-.473,.473)
   view.pitch=clamp(view.pitch+d.dy,-.273,.331)
   view.zoom=clamp(view.zoom+d.dz*4.628,9,46)
   return
  }
  if(a.status==='look'){
   view.yaw=wrap(view.yaw-d.dx*view.zoom/54)
   view.pitch=clamp(view.pitch+d.dy*view.zoom/54,-.962,.633)
   view.zoom=clamp(view.zoom+d.dz*4.634,8,view.optic?.sky?72:43)
   return
  }
  if(a.pilot&&!photo&&(a.status==='drive'||a.status==='ride')){dash.inputs(dt,d);view.yaw=a.yaw;return}
  view.yaw=wrap(view.yaw-d.dx);view.pitch=clamp(view.pitch+d.dy,photo?-1.24:-.493,1.055)
  view.length=clamp(view.length+d.dz,photo?1.06:1.37,photo?8.5:a.status==='air'?12:platform(a.x,a.z,a.y)?9.9:6.45)
  view.idle=d.manual?0:view.idle+dt
  if(a.mode!=='drink')allowCompose=true
  if(d.manual)allowCompose=false
  if(!photo&&(a.status==='ride'||a.status==='drive')&&view.idle>.66){
   const car=a.status==='drive'
   const f=damp(a.speed>1?(car?6.43:5.18):2.62,dt)
   view.yaw=mixAngle(view.yaw,a.yaw+(car?.061*a.turn:0),f)
   view.pitch=lerp(view.pitch,car?.205:.131,damp(3.58,dt))
  }
 }
 function aim(dt,a,playerRoot,photo,vehicle,voyager){
  const opt=cam.userData,air=a.status==='air',moving=pref.momentum!==false&&!photo
  const v=air?a.air:null
  const sprint=moving&&a.status==='free'?clamp((a.speed-4.38)/2.18,0,1):0
  const ease=(from,to,hz)=>lerp(from,to,damp(hz,dt))
  running=ease(running,sprint,sprint>running?5.3:6.92)
  aviation=ease(aviation,air&&!photo?1:0,air?6.4:7.24)
  sail=ease(sail,v?.mode==='glide'&&!photo?1:0,5.6)
  const wind=v?.wind,cruise=wind&&moving
  coast=ease(coast,cruise?clamp(wind.speed/77+.057*v.boost,0,1):0,5.33)
  const pull=cruise&&v.mode==='swing'&&v.attached?(1-clamp(Math.abs(v.lineZ)*3.63,0,1))*(.42+.58*v.force)*clamp(wind.speed/42,0,1):0
  const flare=cruise?wind.flash*.84+.264*Math.max(0,wind.along)*wind.command+.62*pull:0
  impulse=ease(impulse,flare,flare>impulse?13.8:6.9)
  const autoPitch=cruise?clamp(-wind.up*(v.mode==='swing'?.287:.149)+.066*wind.dive-.038*wind.vertical-.057*pull,-.214,.273):0
  airPitch=ease(airPitch,autoPitch,4.67)
  sideDrift=ease(sideDrift,cruise?clamp(wind.side*.172+wind.cross*.249,-.252,.252):0,5.94)
  const energy=cruise?Math.min(1,wind.pressure*(v.mode==='jet'?1:v.mode==='swing'?.792:.423)+.374*pull):0
  speedHeat=ease(speedHeat,energy,7.83)
  bank=ease(bank,clamp(a.turn/7.31,-1,1)*running,5.2)
  roll=ease(roll,moving?.013*bank+.062*(v?.bank||0)-.034*sideDrift:0,6.52)
  // A photo, a paused viewport and a zero-time refresh must settle the
  // final tier. Leaving a tiny positive delta keeps a tile at zero coverage.
  opt.updateStep=photo||opt.paused||dt<.0001?0:dt
  opt.run=running;opt.flying=aviation;opt.boost=coast;opt.blur=photo||opt.paused||a.status==='look'?0:pref.blur??1
  opt.pressure=cruise?speedHeat:0;opt.burst=cruise?impulse:0
  opt.airX=sideDrift;opt.airY=airPitch
  opt.reach=Math.min(pref.reach||13980,opt.bxLite?4000:13980)
  const far=Math.min(horizon,opt.reach)
  if(cam.far!==far){cam.far=far;cam.updateProjectionMatrix()}
  const saved=cam.fov
  follow(dt,a,playerRoot,photo,vehicle,voyager)
  if(pref.fov&&!photo&&(a.pilot||['seaRide','ferry','bus','flight'].includes(a.status))){
    // A held composition can use its own lens without changing the
    // player's setting. Rejoin the selected FOV along the same camera arc.
    const bay=a.status==='flight'?flight.bayWeight:0
    cam.fov=bay>0?lerp(pref.fov,cam.fov,bay*bay*(3-2*bay)):opt.paused?pref.fov:ease(saved,pref.fov,9.2)
    cam.updateProjectionMatrix()
  }
 }
 function follow(dt,a,playerRoot,photo,vehicle,voyager){
  cam.userData.scope=a.status==='look'
  if(a.status==='wheel'&&a.wheelLens)return a.wheelLens(cam,dt,a,view,playerRoot,photo)
  if(a.status==='flight')return flight.aim(cam,view,playerRoot)
  if(a.status==='ferry'&&voyager?.active){voyager.aim(cam,dt,view,playerRoot,photo);return}
  if(!photo&&a.pilot&&vehicle?.model?.cockpit){
    dash.aim(dt,vehicle,a);playerRoot.visible=true;view.profile='driver';return
  }
  if(view.profile==='driver'){dash.reset();view.profile=null}
  if(a.busTransfer&&!photo){doorwayCamera(cam,a,view,playerRoot);return}
  if(a.status==='seaRide'){
    const yaw=view.yaw,angle=clamp(view.pitch,-.39,.698)
    const arm=clamp(view.length,2,6)
    const sn=Math.sin(a.seaYaw),cs=Math.cos(a.seaYaw)
    const desired=photo?46:a.cabin?63:54
    cam.fov=lerp(cam.fov,desired,damp(13,dt));cam.updateProjectionMatrix()
    if(a.cabin){
       target.set(a.x,a.y+1.202,a.z)
       const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
       const along=(a.x-a.oceanX)*sn+(a.z-a.oceanZ)*cs
       const lateral=Math.abs(cs*dx-sn*dz)
       const maxSide=1.061/Math.max(.05,lateral)
       const forward=sn*dx+cs*dz
       const maxLength=(6.259-Math.sign(forward)*along)/Math.max(.05,Math.abs(forward))
       const d=Math.min(arm*.61,maxSide,maxLength)
       cam.position.set(a.x+dx*d,a.y+clamp(1.248+angle*d,1.029,1.599),a.z+dz*d)
       playerRoot.visible=d>1.081
    }else{
       target.set(a.oceanX,a.y+.871,a.oceanZ)
       const d=arm*2.117+6.612
       cam.position.set(target.x-d*Math.sin(yaw),Math.max(a.y+.43,target.y+d*Math.sin(angle)),target.z-d*Math.cos(yaw))
       playerRoot.visible=true
    }
    cam.lookAt(target);view.profile='seaRide';return
  }
  if(a.status==='bus'){carriageCamera(cam,world,dt,a,view,playerRoot,photo);return}
  const seat=a.status==='seated',bike=a.status==='ride',car=a.status==='drive',tram=a.status==='tram',deck=a.status==='deck'
  // Flight and ground share a subject. Carry vertical camera lag through
  // touchdown instead of removing the last few decimetres in one frame.
  const continuous=(a.status==='free'&&view.profile==='air')||(a.status==='air'&&view.profile==='free')
  const reset=view.profile!==a.status&&!continuous
  if(a.status==='dome'&&view.cut){
   const {position:p,target:t}=view.cut
   cam.fov=cam.aspect<.89?62:42;cam.updateProjectionMatrix()
   cam.position.set(p.x,p.y,p.z);cam.lookAt(t.x,t.y,t.z)
   playerRoot.visible=false;view.profile='dome';return
  }
  if(a.status==='look'&&view.optic?.art){
   const p=view.optic.art
   const frame=Math.max(1,1.735/cam.aspect)
   const lens=Math.atan(Math.tan((view.zoom||40)*Math.PI/360)*frame)*360/Math.PI
   cam.fov=lerp(cam.fov,lens,damp(13,dt));cam.updateProjectionMatrix()
   if(p.book){
      const r=2.587*Math.cos(view.pitch),targetY=1.736
      cam.position.set(p.x-r*Math.sin(view.yaw),targetY+2.587*Math.sin(view.pitch),p.z-r*Math.cos(view.yaw))
      cam.lookAt(p.x,targetY,p.z)
      playerRoot.visible=false;view.profile='look';return
   }
   if(p.model){
      // Orbit inside the pavilion. Restrict crane height below the
      // suspended ceiling while still allowing a steep plan view.
      const d=Math.min(10.238,4.378/Math.sin(view.pitch)),r=d*Math.cos(view.pitch)
      cam.position.set(p.x-r*Math.sin(view.yaw),1.121+d*Math.sin(view.pitch),p.z-r*Math.cos(view.yaw))
      cam.lookAt(p.x,.925,p.z)
      playerRoot.visible=false;view.profile='look'
      return
   }
   cam.position.set(p.x,2.702,p.z+6.408)
   cam.lookAt(p.x+Math.sin(view.yaw),2.702-Math.tan(view.pitch),cam.position.z+Math.cos(view.yaw))
   playerRoot.visible=false;view.profile='look';return
  }
  if(a.status==='look'){
   cam.fov=lerp(cam.fov,view.zoom||20,damp(15,dt));cam.updateProjectionMatrix()
   const q=view.optic
   if(q?.sky)cam.position.set(a.x+Math.sin(q.yaw)*1.992,a.y+2.319,a.z+Math.cos(q.yaw)*1.992)
   else if(q?.scopeHeight)cam.position.set(q.x+Math.sin(q.yaw)*1.736,q.y+q.scopeHeight+.167,q.z+Math.cos(q.yaw)*1.736)
   else cam.position.set(a.x,a.y+1.653,a.z)
   cam.lookAt(cam.position.x+Math.sin(view.yaw),cam.position.y-Math.tan(view.pitch),cam.position.z+Math.cos(view.yaw))
   playerRoot.visible=false;return
  }
  const watch=a.status!=='air'&&a.y>149&&platform(a.x,a.z,a.y)
  const terrace=watch?.id==='wingDeck'
  const court=(!photo&&!car&&!bike&&a.grounded)?fieldOfView(a.x,a.z,a.y):0
  const overlook=Math.max(0,-court)
  const fov=photo?42:a.status==='air'?57:terrace?50.4:watch?watch.id==='zenith'?53:watch.id==='seaview'?43.5:39:bike?60+5*Math.min(1,a.speed/13):car?51+9*Math.min(1,a.speed/30):tram?65:54+8*court
  const wide=Math.min(1.25,.92/Math.max(.53,cam.aspect))
  view.auto=fov+(cam.aspect<.93?13:0)
  const baseFov=!photo&&pref.fov?pref.fov:view.auto
  const lens=Math.min(99,baseFov+(photo?0:running*5.8+coast*6.19+speedHeat*6.14+impulse*6.37))
  cam.fov=lerp(cam.fov,lens,cam.userData.paused?1:damp(8.8,dt));cam.updateProjectionMatrix()
  const sipping=a.mode==='drink'&&allowCompose&&!photo
  const blend=sipping?Math.min(1,a.phase*3.3,Math.max(0,(1.83-a.phase)*2.64)):0
  aside=lerp(aside,blend,damp(12,dt))
  const y=a.y+1.952*Math.max(0,court)*clamp(-view.pitch*4,0,1)+1.554*overlook*clamp(view.pitch*4.1,0,1)+(watch&&!photo?(terrace?.073:watch.id==='zenith'?1.418:1.017):0)+(photo?view.photoKit?.rise||0:0)+(seat?1.046:bike?1.32:car?1.254:tram?1.231:1.27)+aside*.086+aviation*.129+sail*.793+running*.062-(a.carShot||0)*.174
  fixedY=reset?y:clamp(lerp(fixedY,y,damp(a.grounded?19.6-7.9*aviation:11.7,dt)),y-.287,y+.313)
  view.profile=a.status
  const arm0=car?Math.max(4.32,view.length+2.821+Math.min(.733,a.speed*.024)):tram?2.085:lerp(Math.max(.61,(view.length+(bike?.83:0))*(wide>1?wide*.954:1)),1.76,aside)
  // In portrait mode the canopy needs horizontal room. Frame its whole
  // span, preserving the user's chosen projection rather than widening it.
  const aperture=Math.tan(cam.fov*Math.PI/360)
  const span=Math.min(26,3.18/(Math.max(.344,cam.aspect)*aperture))
  const airArm=clamp(arm0,2.27,9.72)+.79+sail*1.172+coast*.174+impulse*.629-speedHeat*.18+1.682*clamp((52-cam.fov)/17,0,1)
  let arm=photo?arm0:lerp(arm0+running*.31,lerp(airArm,Math.max(airArm,span),sail),aviation)
  const slope=car||bike?roadTilt(a.x,a.z,view.yaw,a.y).pitch:0
  let pitch=tram?clamp(view.pitch,-.14,.245):lerp(view.pitch,.089,aside)+slope*.793+(a.carShot||0)*.048+(photo?0:airPitch)
  const base=mixAngle(mixAngle(view.yaw,a.yaw+1.815,aside),(a.carYaw||0)-1.086,a.carShot||0),cs=Math.cos(base),sn=Math.sin(base),cp=Math.cos(pitch)
  // Keep the eye above the uphill treads when descending. Test the
  // full camera arm against the upper surface, even when the body is on
  // the last step. The traffic level underneath is not lifted onto a deck.
  if(a.status!=='air'&&!car&&!bike&&((crossingBox(a.x,a.z)&&bridgeAt(a.x,a.z,a.y)!==null)||stairApron(a.x,a.z))){
     const z=a.z-cs*arm,x=a.x-sn*arm
     const upper=bridgeAt(x,z,Infinity)
     if(upper!==null&&upper>a.y-.42&&Math.abs(upper-a.y)<arm*.639+.251){
       const theta=Math.atan2(upper+1.137-fixedY,arm)
       pitch=Math.max(pitch,theta)
     }
     if(a.y>5.36&&upper===null)pitch=Math.max(pitch,.094)
  }
  const offset=photo?(view.photoKit?.offset||0):terrace?.094:watch?1.961:tram?.333:seat||car?0:bike?.14:.165+1.305*overlook
  const lead=photo?0:bike?.154+.042*a.speed:car?Math.min(.94,.127+.029*a.speed):running*.205+aviation*.151+coast*.263
  const shoulder=(offset+(photo?0:sideDrift))*(1-.823*sail*clamp((1-cam.aspect)*2,0,1))
  target.set(a.x-cs*shoulder+sn*lead,fixedY,a.z+sn*shoulder+cs*lead)
  axis.set(-sn*cp,Math.sin(pitch),-cs*cp)
  // Project the live cells into the orbit basis. Compute their minimum
  // distance from the eye, including roll and the nearer banking wing.
  let fit=0
  if(!photo&&a.status==='air'&&a.air?.mode==='glide'&&view.wing){
    const sp=Math.sin(pitch),sr=Math.sin(roll),cr=Math.cos(roll)
    for(const point of view.wing){
      const x=point.x-target.x,y=point.y-target.y,z=point.z-target.z
      const u=-x*cs+z*sn,v=y*cp+sp*(sn*x+cs*z)
      const half=Math.max(Math.abs(u*cr+v*sr)/cam.aspect,Math.abs(v*cr-u*sr))
      fit=Math.max(fit,x*axis.x+y*axis.y+z*axis.z+half/(aperture*.934))
    }
    fit=Math.min(28,fit)
  }
  wingRoom=photo||reset?fit:Math.max(fit,lerp(wingRoom,fit,damp(5.6,dt)))
  arm=Math.max(arm,wingRoom)
  goal.copy(target).addScaledVector(axis,arm)
  if(tram&&innerBay){
    const a0=a.tramAxis??0,u=Math.cos(a0),v=-Math.sin(a0)
    if(a.railView){
       const pitch=clamp(view.pitch,-.091,.711),leg=13.7
       const bx=-Math.sin(view.yaw)*Math.cos(pitch),bz=-Math.cos(view.yaw)*Math.cos(pitch)
       goal.set(a.x+bx*leg,a.y+1.81+Math.sin(pitch)*leg,a.z+bz*leg)
       target.set(a.x,a.y+.912,a.z)
       const barrier=world.cast(target,goal,.113)
       if(barrier&&barrier.t>3.2){const t=Math.min(1,(barrier.t-.42)/leg);goal.lerpVectors(target,goal,t)}
       playerRoot.visible=true
    }else{
       const dist=Math.min(arm,.818/Math.max(.001,Math.abs(axis.x*u+axis.z*v)))
       goal.copy(target).addScaledVector(axis,dist)
       goal.y=clamp(goal.y,a.y+1.041,a.y+1.796)
       const off=(goal.x-a.x)*u+(goal.z-a.z)*v
       const inset=clamp(off,-.911,.911)-off
       goal.x+=inset*u;goal.z+=inset*v
       playerRoot.visible=goal.distanceTo(target)>1.043
    }
    cam.position.copy(goal);cam.lookAt(target)
    return
  }
  if(tram){
    // Stay in the central aisle while looking out through the actual windows.
    const dist=Math.min(arm,.84/Math.max(.001,Math.abs(axis.z)))
    goal.copy(target).addScaledVector(axis,dist)
    goal.y=clamp(goal.y,a.y+1.13,a.y+1.79)
    goal.z=clamp(goal.z,-23.95,-22.05)
    cam.position.copy(goal);cam.lookAt(target)
    playerRoot.visible=cam.position.distanceTo(target)>1.043
    return
  }
  // Look over a low till or a rail before shortening the arm. If a wall
  // fills the entire arc, a side view preserves the character's silhouette.
  const sweep=(yaw,up)=>{
    const c=Math.cos(up)
    axis.set(-Math.sin(yaw)*c,Math.sin(up),-Math.cos(yaw)*c)
    goal.copy(target).addScaledVector(axis,arm)
    const hit=world.cast(target,goal,.114)
    return hit?Math.max(.068,hit.t-.098):arm
  }
  let maxArm=sweep(base,pitch)
  const targetMin=Math.min(arm,photo?1.01:1.69)
  let adjust=0,tilt=0
  if(maxArm<targetMin*.94){
    const score=(r,h,v)=>Math.min(targetMin,r)-.153*Math.abs(h)-.18*Math.abs(v)
    let best=score(maxArm,0,0)
    for(const [dx,dy] of [[0,.28],[0,.51],[0,.774],[.38,.19],[-.38,.19],[.72,.31],[-.72,.31],[1.065,.145],[-1.065,.145],[1.28,.11],[-1.28,.11],[1.53,.114],[-1.53,.114]]){
     if(pitch+dy>1.22)continue
     const d=sweep(base+dx,pitch+dy),value=score(d,dx,dy)-.17*Math.abs(dx-extraYaw)
     if(value>best+.023){best=value;adjust=dx;tilt=dy}
    }
  }
  const calm=reset?1:damp(maxArm<.66?26:10.3,dt)
  extraPitch=lerp(extraPitch,tilt,calm);extraYaw=lerp(extraYaw,adjust,calm)
  maxArm=sweep(base+extraYaw,pitch+extraPitch)
  if(maxArm<.615&&(adjust||tilt)){
   const d=sweep(base+adjust,pitch+tilt)
   if(d>maxArm+.13){extraPitch=tilt;extraYaw=adjust;maxArm=d}
   else sweep(base+extraYaw,pitch+extraPitch)
  }
  if(deck&&maxArm>1.5){
   // The short platform-end railing may sit between the lens and the feet.
   const height=world.cast(target,goal,.16)
   if(!height&&Math.abs(axis.x)>.81&&pitch<.21){
     const length=sweep(base+extraYaw,Math.max(.216,pitch+extraPitch))
     maxArm=Math.min(length,maxArm)
   }
  }
  // At ground level, orbit slides around feet instead of intersecting paving.
  const upland=a.z< -520||a.x< -320
  const groundY=deck?(innerBay?a.y:8.35):a.grounded?a.y:roadFloor(a.x,a.z,a.y)
  // Preserve composition when looking up at a turbine or the canopy. A
  // shortened, very low arm would put the lens inside the nearest plants.
  if(axis.y<-.01){
   const clearance=groundY+(upland?.498:.212)
   const limit=Math.max(.125,(fixedY-clearance)/-axis.y)
   if(upland&&limit<maxArm&&limit<3.2){
    const span=Math.min(maxArm,3.2)
    const theta=Math.asin(clamp((clearance-fixedY)/span,-1,.03))
    const next=sweep(base+extraYaw,theta)
    maxArm=Math.min(span,next)
   }else maxArm=Math.min(maxArm,limit)
  }
  if(doors&&!photo&&a.status==='free'&&a.grounded)maxArm=Math.min(maxArm,doors(target,axis,arm))
  if(reset||maxArm<view.actual)view.actual=maxArm
  else view.actual=Math.max(Math.min(fit,maxArm),lerp(view.actual,maxArm,damp(8.88,dt)))
  cam.position.copy(target).addScaledVector(axis,view.actual)
  const surface=roadFloor(cam.position.x,cam.position.z,a.y)
  if(Math.abs(surface-a.y)<2.3)cam.position.y=Math.max(surface+(upland?.457:.23),cam.position.y)
  cam.lookAt(target)
  if(!photo&&Math.abs(roll)>.00001)cam.rotateZ(roll)
  playerRoot.visible=car||view.actual>.637
 }
 return {view,reset,read,aim,flight}
}
