import {Vector3 as V} from 'three'
import {clamp,lerp,damp,wrap,smoothstep} from '@arcforge2/core'
import {roadFloor} from '../library/alignment.js'
import {coverLens} from '../raid/cover/framing.js'
import {makeRecoil,response} from './impact-profile.js'

// The fixed-step lens is also the source of the aiming ray. Rendering can
// skip a step without a shot going through the previous frame's crosshair.
export function shoulder({a,hero,cam,camera,world},s){
 const eye=new V(),axis=new V(),right=new V(),up=new V(),pivot=new V(),goal=new V()
 const bracket=coverLens()
 const v=camera.view,centre=new V(),orbit=new V(),sideEye=new V()
 const point=new V(),spanToPoint=new V()
 let probe,occluder,anchored=false,fallback=false,manual=false,clipped=false
 let lastAim=0,lastDirection=0,lastSide=1,lastYaw=0,lastPitch=0
 let peek=0,angle=0,tilt=0,wide=0
 const recoil=makeRecoil()
 let mix=0,shoulder=1,drift=0,shake=0,arm=0,zoom=55,rise=0,focusY=0
 function setDepthProbe(measure,obstacle){probe=measure;occluder=obstacle}
 function reset(){
  mix=peek=angle=tilt=rise=wide=0;recoil.reset();drift=shake=0;arm=0;shoulder=s.shoulder;focusY=a.y+1.47
  bracket.reset(shoulder)
  v.pitch=clamp(v.pitch,-.73,.69);v.idle=0
  anchored=fallback=manual=clipped=false
  lastAim=lastDirection=0;lastSide=shoulder;lastYaw=v.yaw;lastPitch=v.pitch
 }
 // Keep a fixed world sample, never a reference to a moving target. Changing
 // the view cancels the sample for the rest of this lens transition.
 function sample(aim){
  const d=aim-lastAim,travel=Math.abs(d)>.00001?Math.sign(d):0
  const switching=lastSide!==s.shoulder
  const start=travel&&lastDirection!==travel||switching
  const changed=manual||Math.abs(wrap(lastYaw-v.yaw))+Math.abs(lastPitch-v.pitch)>.000001
  const clear=arm>0&&mix===1&&!changed&&!clipped&&!peek&&!s.cover&&!s.traversal&&!s.downed&&
    !s.raid?.frozen&&s.draw>.98&&!s.loading&&!(s.swap>=0||s.reload>=0)&&
    !s.blocked&&!s.wallStop&&a.grounded&&a.speed<.04&&s.sprint<.01&&
    Math.abs(pivot.x-a.x)+Math.abs(pivot.z-a.z)<.0005&&Math.abs(rise)+Math.abs(drift)<.0001
  if(!clear)anchored=fallback=false
  else if(start){
    const depth=probe?probe(eye,axis):s.distance
    anchored=depth>arm+1.65&&depth<=125
    fallback=switching&&!depth
    if(anchored)point.copy(eye).addScaledVector(axis,depth)
  }else if(!travel&&Math.abs(s.shoulder-shoulder)<.0001)anchored=fallback=false
  lastAim=aim;lastDirection=travel;lastSide=s.shoulder;manual=false
 }
 function basis(heading,pitch){
   const cp=Math.cos(pitch),cs=Math.cos(heading),sn=Math.sin(heading)
   axis.set(cp*sn,-Math.sin(pitch),cp*cs)
   right.set(-cs,0,sn)
   up.crossVectors(right,axis)
 }
 function destination(distance,offset){
   goal.copy(pivot).addScaledVector(axis,-distance).addScaledVector(right,offset)
   const floor=world.combatSpace?a.y:roadFloor(goal.x,goal.z,a.y)
   const raised=Math.abs(floor-a.y)<2.2&&goal.y<floor+.19
   if(raised)goal.y=floor+.19
   return raised
 }
 function reframe(distance,offset,dt){
   // Invert the actual shoulder transform. The boom travels along the ray,
   // so only its lateral component and pivot height change the sight line.
   const length=Math.hypot(distance,offset)
   const ratio=length<=arm?1:lerp(arm/length,1,damp(12,dt))
   const side=offset*ratio
   const delta=spanToPoint.subVectors(point,pivot)
   const horizontal=Math.hypot(delta.x,delta.z)
   if(horizontal<Math.abs(side)+1.42)return false
   const ahead=Math.sqrt(horizontal*horizontal-side*side)
   const yaw=wrap(Math.atan2(delta.x,delta.z)+Math.atan2(side,ahead))
   const pitch=Math.atan2(-delta.y,ahead)
   if(pitch< -1.1||pitch>1.09||Math.hypot(wrap(yaw-v.yaw),pitch-v.pitch)>4.8*dt)return false
   basis(yaw,pitch)
   if(destination(distance,offset)||world.cast(pivot,goal,.115))return false
   const origin=sideEye.copy(pivot).lerp(goal,ratio)
   if(occluder?.(origin,axis,origin.distanceTo(point)-.025))return false
   v.yaw=yaw-drift;v.pitch=pitch+rise
   return true
 }
 function tick(dt){
  const {aim,draw,sprint,weapon:w}=s
  mix=Math.min(1,mix+dt*2.22)
  peek=clamp(peek+(s.inspect?1:-1)*dt*2.8,0,1)
  s.observing=peek>0
  if(!peek)angle=tilt=0
  const prev=shoulder
  sample(aim)
  shoulder=lerp(shoulder,s.shoulder,damp(13,dt))
  const span=clamp(cam.aspect/1.46,.41,1)
  const focus=draw*(1-.53*sprint)
  const cover=s.cover,down=s.down||0
  // Looking over the inside shoulder while the body leans out on the
  // other side puts the actor outside a tight ADS frustum. Pull the boom
  // back and narrow its lateral sweep. Use this same eye for obstruction
  // checks; looking at the other side does not move the muzzle past a wall.
  const inside=cover&&cover.port==='side'&&s.shoulder*cover.side<0
  const retreat=inside?smoothstep(.02,.76,cover.weight)*smoothstep(0,.57,cover.exposure):0
  wide=lerp(wide,retreat,damp(retreat>wide?28:13,dt))
  const optics=aim*(1-wide)
  const lateral=(.59+.216*focus-(w.id==='41'?.118:.18)*aim)*span*(1-down*.68)
  // With no surface in range, retain the open-ground shoulder reference.
  // Never resume compensation after manual steering or a blocked ray.
  if(fallback&&Math.abs(shoulder-prev)>.0001)
    v.yaw=wrap(v.yaw+(shoulder-prev)*lateral/Math.max(8.5,17-arm))
  const pulse=recoil.step(dt)
  rise=pulse.pitch;drift=pulse.yaw;shake=pulse.roll
  const walk=Math.min(1,a.speed/4.2)*a.grounded
  const sway=(.0027+.006*walk+.006*sprint)*(1-.65*aim)
  const raised=bracket.blend(cover,optics,shoulder*(1-.57*wide),span,{
    eye:1.32+.185*focus+.135*aim-down*.548,lateral:lateral*shoulder,
    arm:(3.23-1.26*focus-.704*aim+.3*sprint+down*1.17)*(1+.44*(1-span)),
    field:lerp(56+3*sprint,w.zoom,optics)+7*(1-span)},dt)
  // Preserve the input ray at both ends of a manoeuvre. Use the locked
  // portion to widen the boom, letting the hand plant and ground stay in
  // frame. Follow the support floor, not the feet at the top of a vault.
  const action=s.traversal
  const vault=action?.kind==='vault'
  const slide=action?.kind==='slide'
  const u=action?.phase||0
  const travel=action?.lock?smoothstep(0,vault?.204:.225,u)*
    (1-smoothstep(vault?.56:.526,vault?.875:.784,u))*(1-(action.cancel||0)):0
  const baseY=hero.root.position.y
  const framed=baseY-(action?.lift||0)*(vault?.76:.33)+(vault?1.302:slide?1.022:1.17)
  const h=lerp(baseY+raised.eye-.134*wide,framed,travel)
  if(Math.abs(focusY-h)>1.1)focusY=h
  focusY=lerp(focusY,h,damp(cover?42:a.grounded?19:28,dt))
  const gait=sway*Math.sin((hero.driver.stance?.phase??a.phase)*4*Math.PI)*walk
  pivot.set(a.x,focusY+gait,a.z)
  const distance=lerp(raised.arm,(vault?3.62:slide?3.53:3.12)*(1+.4*(1-span)),travel)
  // Shift the camera across the body when changing shoulders, keeping the
  // same orientation. Avoid interpolating through a solid corner.
  const offset=lerp(raised.lateral,(vault?.32:slide?.61:.43)*shoulder*span,travel)+shake*.009
  anchored=anchored&&reframe(distance,offset,dt)
  const frameTilt=clamp((vault?.276:.174)-v.pitch,-.041,.212)*travel
  const pitch=v.pitch+frameTilt-rise,heading=v.yaw+drift
  lastYaw=v.yaw;lastPitch=v.pitch
  let barrier=null
  clipped=false
  if(!anchored){
    basis(heading,pitch)
    clipped=destination(distance,offset)
    barrier=world.cast(pivot,goal,cover?.159:.115)
    clipped=clipped||!!barrier
  }
  const length=goal.distanceTo(pivot)
  const safe=barrier?Math.max(.05,Math.min(length,barrier.t-.055)):length
  arm=arm===0||safe<arm?safe:lerp(arm,safe,damp(12,dt))
  eye.copy(pivot).lerp(goal,arm/length)
  zoom=lerp(raised.field,vault?59:58,travel)+.39*pulse.zoom
  s.scope=!!w.scope&&optics>.89&&peek<.015&&!action?.lock
  const limit=cover?.998:.81,relative=wrap(heading-a.yaw)
  s.outsideArc=!!cover&&Math.abs(relative)>limit+.026
  s.pitch=clamp(frameTilt-pitch,-1.1,1.15);s.yaw=clamp(relative,-limit,limit)
  s.cameraDistance=arm
 }
 function render(){
  if(!s.active)return
  const f=smoothstep(0,1,mix)
  cam.position.lerp(eye,f)
  cam.getWorldDirection(goal).lerp(axis,f).add(cam.position)
  cam.lookAt(goal)
  if(shake)cam.rotateZ(.0022*shake)
  cam.fov=lerp(cam.fov,zoom,f)
  cam.userData.blur*=1-.9*s.aim
  cam.userData.run*=1-s.aim
  if(peek>0){
   // Keep shooting in actor space while the player inspects the pose.
   const blend=smoothstep(0,1,peek)
   const lift=.126+tilt,sideArm=(2.43-.235*s.aim+(s.id==='36'?.58:.04))*(1+.73*clamp(1-cam.aspect,0,1))
   centre.set(a.x,hero.root.position.y+1.214,a.z).addScaledVector(axis,(s.id==='36'?.335:.158)*s.draw*(1-s.wallBlend))
   const ox=cam.position.x-centre.x,oy=cam.position.y-centre.y,oz=cam.position.z-centre.z
   const from=Math.atan2(-ox,-oz),pitch=lerp(Math.atan2(oy,Math.hypot(ox,oz)),lift,blend)
   const ideal=from+(wrap(v.yaw-from)+1.96+angle-.54*s.wallBlend)*blend
   const radius=lerp(Math.hypot(ox,oy,oz),sideArm,blend)
   let best=-1,az=ideal,reach=radius
   // A short orbit can face straight into the wall the actor is touching.
   // Search outward on both sides for a clear view, retaining a safe arm.
   for(let j=0;j<29;j++){
    const yaw=ideal+(j%2?-1:1)*Math.ceil(j/2)*.211
    orbit.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    sideEye.copy(centre).addScaledVector(orbit,radius)
    const barrier=world.cast(centre,sideEye,.134)
    const free=barrier?Math.max(.08,barrier.t-.08):radius
    const rank=free-.013*j
    if(rank>best){best=rank;az=yaw;reach=free}
    if(free>Math.min(1.71,radius*.96))break
   }
   orbit.set(-Math.sin(az)*Math.cos(pitch),Math.sin(pitch),-Math.cos(az)*Math.cos(pitch))
   cam.position.copy(centre).addScaledVector(orbit,reach)
   cam.getWorldDirection(goal)
   cam.lookAt(goal.lerp(orbit.negate(),blend).add(cam.position))
   cam.fov=lerp(cam.fov,clamp(39*sideArm/Math.max(.1,reach),39,72),blend)
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  hero.root.visible=!s.scope&&(peek>0?cam.position.distanceTo(centre):arm)>Math.max(.52,.63-.07*s.aim)
 }
 function impulse(power,side,kick){
  anchored=fallback=false
  recoil.push(kick??response(s,side))
 }
 function read(d){
  if(!s.active)return d
  if(d.dx||d.dy)manual=true
  if(s.downed||s.raid?.frozen)return {dx:0,dy:0,dz:0,manual:true}
  if(s.inspect){angle=clamp(angle-d.dx,-3.55,3.92);tilt=clamp(tilt+d.dy,-.44,.98);return {dx:0,dy:0,dz:0,manual:true}}
  const scale=lerp(.82,s.weapon.scope?.164:.5,s.aim*(1-wide))
  return {dx:d.dx*scale,dy:d.dy*scale,dz:0,manual:true}
 }
 return {eye,axis,up,right,pivot,tick,reset,read,render,impulse,setDepthProbe}
}
