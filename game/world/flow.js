import {districtLines} from '../estuary/east/mobility.js'
import {enabled} from '../estuary/plan.js'
import {lensScale} from '../pipeline/vehicle-lod.js'
import {createCondensedFleet} from '../fleet/research/condense/index.js'
import {roadLines} from './schedules.js'
import {regionalLines} from '../metro/transit.js'
import {makeMotion} from '../pipeline/mobility.js'
// Physics uses stable logical bodies. A near slot can be lent to a different
// vehicle as the camera moves, without invalidating occupants or right of way.
export function streetFlow(scene,shuttle,parked=[],plan){
 const regional=plan?regionalLines(plan,{connectors:true}):[]
 const schedules=[...(enabled?districtLines():roadLines()),...regional].map(p=>({...p,count:Math.max(p.count,Math.min(Math.floor(p.path.length/22),Math.ceil(p.count*(p.path.regional?1.72:1.51))))}))
 const model=makeMotion(schedules),cars=model.cars
 const pool=createCondensedFleet({capacity:Math.max(192,cars.length+parked.length),maxNear:10,near:40.7,middle:128,far:regional.length?968:289})
 scene.add(pool.root)
 pool.prewarm()
 const state={clock:0,night:false,eye:null,cars:cars.concat(parked)}
 const service=shuttle.cars.map(n=>({x:n.x,z:n.z,y:n.y,radius:n.w*.5,halfLength:n.l*.5,source:n}))
 const assigned=[]
 let dt=0
 function update(h,clock,player,night,people,blockers){
  for(const p of service){const {x,y,z}=p.source;p.x=x;p.y=y;p.z=z}
  model.step(h,clock,player,people,blockers,service)
  state.clock=clock;state.night=night;state.eye=player
  dt+=h
 }
 function draw(viewer,cam){
  // Keep driving and physical proximity tied to the player. Only visual
  // assignments use the lens, including detached and lookout cameras.
  state.eye=cam?.position||viewer
  state.optical=cam?lensScale(cam):1
  pool.update(Math.min(.126,dt),state)
  for(const c of assigned)c.visual=null
  assigned.length=0
  for(const c of model.local)if(c.root.visible){
    c.visual=pool.nearRoot(c)
    if(c.visual)assigned.push(c)
  }
  dt=0
 }
 function setDensity(level,viewer){
   model.setDensity(level,viewer);state.cars=cars.concat(parked)
 }
 return {...model,setDensity,regional,pool,parked,update,draw,dispose:pool.dispose,stats:pool.stats}
}
