import {turbines,soilHeight} from './datum.js'
import {trails,linkGates} from './trails.js'
import {createWindTurbine,windSpec} from '../fleet/coastal/wind/index.js'
import {trackway} from '../library/trackway.js'
import {atPoint} from '../library/kit.js'
export function windfarm(town){
 const machines=[]
 for(const p of turbines){
   const {x,z,yaw,seed}=p,y=soilHeight(x,z)
   const model=createWindTurbine({seed,road:true,quality:'medium'})
   const {root}=model
   root.position.set(x,y,z);root.rotation.y=yaw
   const q={x,y,z,yaw,seed,model}
   machines.push(q)
   for(const b of model.colliders)town.contacts.push({...b,...atPoint(x,y,z,yaw,b)})
   town.blocks.push({x,y,z,yaw,w:windSpec.baseRadius*2,d:windSpec.baseRadius*2,h:52,asset:'generator.wind',seed})
   town.cells.static({root,dispose:model.dispose},{x,z,y:y+36,radius:42,reach:1003,skyline:true,
    run:(m,dt,clock,viewer,night)=>model.update(dt,{clock,night,eye:viewer})})
 }
 linkGates(town)
 for(const [k,r] of trails.roads.entries()){
   const m=trackway(r,k+712)
   town.cells.static(m,{x:m.x,y:m.y,z:m.z,radius:m.radius,reach:356})
 }
 return {machines,trails}
}
