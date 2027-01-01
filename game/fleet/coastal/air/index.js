import * as T from 'three'
import {coastalFlocks,residents} from './paths.js'
import {flockLevel} from './gull.js'
import {aviation} from './aircraft.js'

const steps={high:[25,82,318],medium:[19,63,231],low:[11,44,156]}
const harbours=[{x:-458.5,z:84},{x:825,z:84}]
const far={x:0,y:9,z:111}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-(q.y??0),p.z-q.z)
const visible=(p,c,r)=>Math.abs(c.x-p.x)<r&&Math.abs(c.z-p.z)<r
function nearby(dock,player){
 if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.z)||Math.abs(player.y??0)>4.6)return false
 const x=Math.abs(player.x-dock.x),z=player.z-dock.z
 return z>4.726&&Math.hypot(Math.max(0,x-3.61),z-8.86)<3.793
}
export function createCoastalAir({wharves=harbours,seaY=-.86,seed=73,quality='high'}={}){
 let q=seed>>>0,time=0,live=true
 const rng=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296)
 const groups=coastalFlocks(rng,seaY)
 const piers=residents(wharves,rng)
 const birds=[...groups,...piers].flatMap(f=>f.birds)
 const root=new T.Group()
 root.name='白汐湾 / 海风与翼群'
 root.userData.gi=false
 const sky=aviation(root)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.812,metalness:.021,side:T.DoubleSide})
 material.name='BX / sea plumage'
 const batches=[0,1,2].map(l=>flockLevel(root,material,l,birds.length))
 const levels=[0,0,0]
 let resting=0,camera=far,ranges=steps.high
 function submit(p){
  const d=distance(p,camera)
  if(d>ranges[2])return
  const tier=d<ranges[0]?0:d<ranges[1]?1:2
  if(p.fold<.2&&tier===2)return
  if(p.mode==='rest')resting++
  batches[tier].put(p,time)
  levels[tier]++
 }
 function update(dt=0,state={}){
  if(!live)return
  time=state.clock??(time+dt)
  camera=state.eye??state.player??far
  ranges=steps[state.quality??quality]??steps.high
  resting=0;levels.fill(0)
  for(const b of batches)b.start()
  for(const group of groups){
   if(!visible(group,camera,ranges[2]+group.r+6))continue
   const k=group.birds.length-(ranges===steps.low?1:0)
   for(let j=0;j<k;j++)submit(group.birds[j].update(time))
  }
  for(const group of piers){
   const near=nearby(group.dock,state.player)
   for(const bird of group.birds)submit(bird.update(dt,time,near))
  }
  for(const b of batches)b.finish()
  sky.update(time,camera,state.night,state.quality??quality)
 }
 function stats(){
  let draws=0,triangles=0,shadows=0
  root.traverseVisible(o=>{
   if(!o.isMesh||o.count===0)return
   const t=(o.count??1)*o.geometry.index.count/3
   draws++;triangles+=t
   if(o.castShadow)shadows+=t
  })
  return {gulls:birds.length,visible:levels[0]+levels[1]+levels[2],resting,tiers:levels.slice(),draws,triangles,shadows}
 }
 function dispose(){
  if(!live)return
  live=false;root.removeFromParent()
  for(const b of batches)b.dispose()
  sky.dispose()
  material.dispose()
 }
 update()
 return {root,update,stats,dispose}
}
