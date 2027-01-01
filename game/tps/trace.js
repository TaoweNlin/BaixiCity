import {Vector3 as V} from 'three'
import {Space} from '@arcforge2/physics'
import {roadFloor} from '../library/alignment.js'
import {pierFloor} from '../library/tour-line.js'
import {seaFloor,coastEdge} from '../library/bay-line.js'
import {land} from '../metro/region.js'

export function surfaceY(x,z,y){
 const floor=roadFloor(x,z,y,true)
 if(z>coastEdge&&floor<.05&&!land(x,z)&&pierFloor(x,z)==null&&seaFloor(x,z)==null)return -.86
 return floor
}

// Use the city's own spatial hash, including low railings & vehicles which
// the camera is allowed to pass. No ray volumes are attached to citizens.
export function makeTrace({world,a,hero},range,lens,s){
 const shoulder=new V(),muzzle=new V(),eject=new V(),ray=new V(),spot=new V(),to=new V(),step=new V()
 const perceive=(...args)=>s.raid?.active?s.raid.trace(...args):range.trace(...args)
 const query=new Space(),curbs=new WeakMap()
 const stock=new V()
 function nearby(x,z,r,top){
  const scope=world.near(x,z,r,top)
  if(Math.abs(z-83.7)>r+.48)return scope
  // The low yellow quay bumper has a taller guard capsule for walking.
  // Trace only the painted lip, leaving movement collision unchanged.
  query.boxes.length=0
  for(const b of scope.boxes){
    if(b.id==='fence'&&Math.abs(b.z-83.771)<.01&&Math.abs(b.h-1.163)<.01){
     if(!curbs.has(b))curbs.set(b,{...b,z:83.668,d:.49,h:.933})
     query.boxes.push(curbs.get(b))
    }else query.boxes.push(b)
  }
  return query
 }
 function occluder(p,dir,far,surface=true){
  if(world.combatSpace)return world.combatSpace.ray(p,dir,far,{pad:.002,mask:7,floor:surface})
  const limit=Math.min(far,128)
  for(let d=0;d<limit;){
   const span=Math.min(limit-d,18)
   step.copy(p).addScaledVector(dir,d)
   const x=step.x+dir.x*span*.5,z=step.z+dir.z*span*.5
   const block=nearby(x,z,span*.5+.37,step.y+Math.max(0,dir.y*span))
        .ray(step,dir,span,{mask:7,pad:.002,floor:false})
   if(surface&&(dir.y<-.003||Math.abs(a.y)>.3)){
    const extent=d+(block?.t??span)
    for(let u=d;u<=extent+.64;u+=.64){
     const t=Math.min(u,extent),xx=p.x+t*dir.x,zz=p.z+t*dir.z
     const floor=surfaceY(xx,zz,a.y)
     if(p.y+dir.y*t<floor+.009){
      let l=Math.max(0,t-.65),h=t
      for(let i=0;i<6;i++){
       const m=(l+h)/2
       if(p.y+dir.y*m>surfaceY(p.x+m*dir.x,p.z+m*dir.z,a.y)+.009)l=m
       else h=m
      }
      return {t:h,point:p.clone().addScaledVector(dir,h),normal:{x:0,y:1,z:0},sea:floor===-.86}
     }
     if(t>=extent)break
    }
   }
   if(block){block.t+=d;return block}
   d+=span
  }
  return null
 }
 // Supply only the distance along an actual centre ray. The camera neither
 // receives a target reference nor knows whether this is an actor or scenery.
 // Sample on an optical transition; the normal idle preview stays short.
 lens.setDepthProbe?.((eye,dir)=>{
   const hit=perceive(eye,dir,125)
   return occluder(eye,dir,hit?.distance??125)?.t??hit?.distance??0
 },occluder)
 // Predict from the uncompressed shoulder line, never from the animated
 // prop. Otherwise a lowered barrel would clear itself and pop up again.
 function clearance(){
  if(!s.prop||s.draw<.37)return 0
  const compact=s.weapon?.compact??s.id==='41'
  // 41 is held off the chest. Its grip reaches about .51 m at full
  // extension. Allow room to tuck the hands while running into a jamb,
  // but release this extra travel once the feet stop or move alongside it.
  const closing=compact?Math.max(0,(a.vx||0)*lens.axis.x+(a.vz||0)*lens.axis.z):0
  const reachProbe=s.prop.muzzle.z+(compact?.51+.135+Math.min(.16,.05*closing):.36+.235)
  shoulder.copy(hero.root.position).addScaledVector(lens.right,compact?.134:.16)
  shoulder.y+=compact?1.474:1.39
  const obstacle=nearby(a.x,a.z,reachProbe+.47,shoulder.y+.45)
     .ray(shoulder,lens.axis,reachProbe,{mask:7,pad:compact?.044:.061,floor:false})
  if(!obstacle)return 0
  return Math.min(1,Math.max(0,(reachProbe-obstacle.t)/Math.max(.32,reachProbe-.4)))
 }
 function anchors(){
  const prop=s.prop
  prop.root.updateWorldMatrix(true,false)
  muzzle.copy(prop.muzzle).applyMatrix4(prop.root.matrixWorld)
  eject.copy(prop.casing).applyMatrix4(prop.root.matrixWorld)
  if(s.cover?.weight>.05)shoulder.set(0,0,0).applyMatrix4(prop.root.matrixWorld)
  else{shoulder.copy(hero.root.position);shoulder.y+=1.34}
  to.subVectors(muzzle,shoulder)
  const length=to.length()
  let corner=occluder(shoulder,to.normalize(),length,false)
  if(world.combatSpace){
    // A physical barrel has length. The receiver can be on the wrong
    // side even though the muzzle point and the camera both see open air.
    stock.copy(prop.stock).applyMatrix4(prop.root.matrixWorld)
    const space=world.combatSpace
    const hit=space.cast(stock,muzzle,{mask:7,pad:.024,floor:false})
    corner=corner||hit
    if(s.cover){
      s.cover.barrel=corner?.body?.ref?.id||corner?.body?.id||''
      s.cover.clearGun=!corner
    }
  }
  s.blocked=!!corner
  if(corner&&s.cover)s.obstruction='barrel'
  return corner
 }
 // Only shoot after verifying both sight line and muzzle line. Never let
 // the crosshair bypass a corner that the actor is still standing behind.
 function resolve(dx=0,dy=0,discharge=false){
  const {eye,axis,right,up}=lens
  ray.copy(axis).addScaledVector(right,dx).addScaledVector(up,dy).normalize()
  const first=perceive(eye,ray,125)
  const sight=occluder(eye,ray,first?.distance??125)
  const depth=sight?.t??first?.distance??125
  spot.copy(eye).addScaledVector(ray,depth)
  to.subVectors(spot,muzzle)
  const distance=to.length()
  const own=b=>b&&(s.cover?.box===b||s.cover?.face?.members?.some(o=>o.box===b))
  if(to.dot(ray)<.02){
    if(s.cover&&own(sight?.body?.ref))
      return {blocked:true,obstruction:true,point:sight.point,reason:'sight',distance:depth}
    return {blocked:true,reason:'behind'}
  }
  to.normalize()
  const drone=perceive(muzzle,to,distance+.09)
  const contact=occluder(muzzle,to,Math.min(distance+.013,drone?.distance??128))
  const hit=contact?null:drone,wall=contact||(!hit&&sight)
  let obstruction=!!contact&&(contact.t<distance-.12||contact.t<.15)
  if(s.cover){
    const atWall=contact&&own(contact.body?.ref)
    const sightBlocked=sight&&own(sight.body?.ref)
    // Only after the unspread centre ray and muzzle have both cleared:
    // a dispersed round striking the far end of this same cover is a real
    // wall impact. Retain the contact, never a target through the wall.
    const graze=discharge&&atWall&&contact.t>=.15&&!sightBlocked
    if(graze)obstruction=true
    else if(atWall||contact&&contact.t<(discharge?.15:.128)||!hit&&sightBlocked)
      return {blocked:true,obstruction:true,point:(contact?.point||sight?.point),reason:atWall?'muzzle':'sight'}
  }
  const point=hit?hit.point.clone():wall?new V().copy(wall.point):spot.clone()
  return {muzzle:muzzle.clone(),casing:eject.clone(),point,dir:to.clone(),normal:wall?new V().copy(wall.normal):null,
     hit,id:s.id,wall:!!wall,body:wall?.body?.ref??null,blocked:!!contact&&contact.t<.07,obstruction,distance:depth,material:wall?.sea?'sea':wall?.body?.ref?.kind==='crate'?'wood':wall?.body?.ref?'metal':wall?.body?.id??(wall?'floor':null)}
 }
 function preview(){
  if(anchors())return
  if(s.cover){
    const shot=resolve()
    s.distance=shot.distance||0
    s.blocked=!!shot.blocked
    s.cover.preview=shot.point
    if(s.blocked)s.obstruction=shot.reason||'muzzle'
    else if(!s.cover.blind&&!shot.obstruction)s.onTarget=shot.hit?.target||null
    return
  }
  const drone=perceive(lens.eye,lens.axis,125)
  const dist=drone?.distance??(s.scope?125:5)
  const check=occluder(lens.eye,lens.axis,dist)
  s.distance=check?.t??drone?.distance??0
  if(drone&&!check){
    const result=resolve()
    s.blocked=result.blocked||result.obstruction
    s.onTarget=result.hit?.target??null
  }else if(check){
    spot.copy(lens.eye).addScaledVector(lens.axis,check.t)
    s.blocked=to.subVectors(spot,muzzle).dot(lens.axis)<.08
  }
 }
 return {clearance,anchors,resolve,preview,muzzle,eject,occluder}
}
