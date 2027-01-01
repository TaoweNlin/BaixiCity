import {capsule} from '../core/capsule.js'
import {V,bones} from './forms.js'
import {jointWorld} from './rig.js'
import {intersectSurface} from './surface.js'

const proxy=(part,id,end,radius)=>({part,joint:bones[id],id,end,radius,a:V(),b:V()})
export function makeVolumes(spec,rank,kit,surfaces){
 const b=spec.bulk*(rank==='boss'?1.108:1)
 // The free jacket includes the loose outer cloth in its torso proxy.
 // In a harness the liner sits behind the ceramic face. Use the same
 // bound anatomy before and after loss; never bias the ray by hit type.
 const fitted=!!kit?.chest
 const parts=[
  proxy('head',3,-1,rank==='boss'?.161:spec.headRise*1.33+.013),
  proxy('torso',0,1,.143*b),
  proxy('torso',1,2,(fitted?.138:.153)*b),
  proxy('torso',2,-2,(fitted?.141:.16)*b),
  proxy('torso',2,-3,(fitted?.136:.146)*b)
 ]
 for(let j=0;j<2;j++){
  const arm=4+3*j,leg=10+3*j
  parts.push(
   proxy('arm',arm,arm+1,.086*b),
   proxy('arm',arm+1,arm+2,.072*b),
   proxy('arm',arm+2,arm+2,.069*b),
   proxy('leg',leg,leg+1,.102*b),
   proxy('leg',leg+1,leg+2,.085*b),
   proxy('leg',leg+2,-4,.086*b))
 }
 for(const key in kit){
   const item=kit[key],id=item.mount,surface=surfaces?.get(id)
   if(!surface)continue
   const p=proxy(item.device?'gear':key==='chest'?'torso':'arm',id,-5,1)
   // The marker sits on the casing. It is not the centre of the bounding
   // box, which for a tall aerial can be a point in empty space.
   const focus=key==='chest'?V(0,.021,surface.bounds.max.z-.016):
     key==='right'||key==='left'?V((key==='left'?1:-1)*(rank==='boss'?.106:.069),0,.107):V()
   Object.assign(p,{module:key,item,focus,surface,normal:V()})
   parts.push(p)
 }
 return parts
}
export function updateVolumes(entry){
 const {rig,hulls}=entry
 const fitted=!!entry.actor.kit?.chest
 for(const part of hulls){
  const {id,end}=part
  if(part.surface){
    if(part.item.broken){part.size=0;continue}
    part.matrix=rig.parts[id].matrixWorld
    part.a.copy(part.focus).applyMatrix4(part.matrix)
    part.b.copy(part.a);part.item.point.copy(part.a)
    part.size=.12
    continue
  }
  const k=rig.spec.scale
  part.size=part.radius*k
  jointWorld(rig,id,0,0,0,part.a)
  if(end>=0)jointWorld(rig,end,0,0,0,part.b)
  else if(end===-1){
   jointWorld(rig,id,0,rig.spec.headRise-.048,rig.rank==='boss'?.045:.021,part.a)
   jointWorld(rig,id,0,rig.spec.headRise+.039,rig.rank==='boss'?.016:0,part.b)
  }else if(end===-2){
   const half=(fitted?.087:.073)*rig.spec.wide
   jointWorld(rig,id,-half,.043,0,part.a)
   jointWorld(rig,id,half,.043,0,part.b)
  }else if(end===-3){
   jointWorld(rig,id,0,.009,fitted?.009:.052,part.a)
   jointWorld(rig,id,0,.136,.012,part.b)
  }else if(end===-4){
   jointWorld(rig,id,0,-.013,.147,part.b)
  }
 }
}
const limb=V(),u=V(),test=V()
export function cast(entries,origin,dir,limit,owner=null){
 let best=limit,subject=null,volume=null
 const d=test.copy(dir).normalize()
 if(d.lengthSq()<.96)return null
 for(const e of entries){
  if(e.actor===owner||e.fall||e.actor.alive===false||!e.rig.group.visible)continue
  const center=e.actor.chest
  u.subVectors(center,origin)
  const depth=d.dot(u)
  if(depth< -2.2||depth>best+2.2||u.lengthSq()-depth*depth>4.84)continue
  for(const part of e.hulls){
   if(!part.size||part.item?.broken)continue
   const distance=part.surface?intersectSurface(part,origin,d,best):capsule(origin,d,part)
   if(distance>=best||!Number.isFinite(distance))continue
   best=distance;subject=e.actor;volume=part
  }
 }
 if(!subject)return null
 const {a,b,part,joint}=volume
 const point=V().copy(origin).addScaledVector(d,best)
 const n=V()
 if(volume.surface)n.copy(volume.normal)
 else{
   n.subVectors(point,a)
   limb.subVectors(b,a)
   const k=Math.min(1,Math.max(0,n.dot(limb)/Math.max(1e-9,limb.lengthSq())))
   n.addScaledVector(limb,-k).normalize()
 }
 if(n.lengthSq()<.001)n.copy(d).negate()
 return {actor:subject,part,joint,module:volume.module,point,distance:best,normal:n,critical:part==='head',crit:part==='head'}
}
