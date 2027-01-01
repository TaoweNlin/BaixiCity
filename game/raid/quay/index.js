import {Group} from 'three'
import {Build,lamp} from './finish.js'
import {X0,Z0,FLOOR,markers,gates,spawns,lanes,makeSolids,point} from './plan.js'
import {coverAsset} from './fixtures.js'
import {breakables} from './breakables.js'
import {bulkhead,gateRig} from './doors.js'
import {apron} from './apron.js'
import {makeLift} from './lift.js'
import {facilities} from './structure.js'
import {sections} from './collision.js'
import {shoreline} from './shoreworks.js'
export {markers,spawns,lanes,makeSolids,point}

export function makeQuay({scene,city}={}){
 const root=new Group(),solids=makeSolids(),lamps=[]
 root.name='白汐港 B-07 · 断讯泊位'
 root.position.set(X0,FLOOR,Z0)
 const base=Build.buffered()
 apron(base,solids)
 for(const [i,g] of gates.entries()){
   bulkhead(base,g,i)
   lamps.push(lamp(g.x-1.65,FLOOR+4.57,g.z,16.5,7.3,0xb3efff))
 }
 facilities(base,lamps,solids)
 shoreline(base,lamps)
 for(const asset of solids)if(!asset.hoist)coverAsset(base,asset)
 const lift=makeLift(base,root,solids.find(o=>o.hoist))
 const station=base.finish({name:'quay/靠泊设施'}).root
 sections(solids,station)
 root.add(station)
 const shutters=solids.filter(o=>o.kind==='gate').map((o,i)=>gateRig(root,o,i))
 const parts=breakables(root,solids)
 function tick(dt,time){
   for(const door of shutters)door.tick(dt)
   parts.tick(dt);lift.tick(dt)
 }
 function gate(i,open,instant=false){shutters[i]?.set(open,instant)}
 function reset(){
  for(const door of shutters)door.set(false,true)
  parts.reset();lift.reset()
 }
 function dispose(){
   root.removeFromParent();parts.dispose()
   root.traverse(m=>{
      if(m.isInstancedMesh)m.dispose()
   })
 }
 if(scene)scene.add(root)
 return {root,solids,spawns,markers,lanes,lamps,gate,lift,reset,tick,destroy:parts.destroy,dispose}
}
