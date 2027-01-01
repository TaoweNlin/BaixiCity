// High-level procedural character kit. No scene registration, portrait data,
// disk reads, or worker creation on import. Each instance owns its motion.
export {createResident,residentStats,bakingIdle,createInteraction,createGreeting,greetingSample,gestureDurations} from './residents/index.js'
export {residentProfile} from './residents/profile.js'
export {residentSkeleton,ResidentDriver} from './residents/rig.js'
export {createPilot,costumes} from './pilot.js'
export {Wardrobe,uniforms} from './wardrobe/wardrobe.js'
export {motions} from './gait.js'
export {RoadContact} from './road-contact.js'
export {planTransfer,alignTransfer} from './transition.js'
export {SkyPose} from './aerial.js'
export {createTrainerGeometry} from './trainer.js'
import {uniforms} from './wardrobe/wardrobe.js'
import {motions} from './gait.js'

export const characterCatalog=Object.freeze([
 ...['commuter','clerk','courier','passenger'].map(role=>Object.freeze({
   id:'resident.'+role,category:'character',factory:'createResident',
   parameters:Object.freeze({role,seed:1,lod:0,style:'day'}),
   usage:'Procedural resident with shared meshes, separate pose and three LODs'
 })),
 Object.freeze({id:'pilot',category:'character',factory:'createPilot',parameters:Object.freeze({outfit:'relay'}),usage:'Player motion and garments for a compatible host skin and hand profile'}),
 ...uniforms.map(({id,name})=>Object.freeze({id:'pilot.'+id,category:'wardrobe',factory:'createPilot',parameters:Object.freeze({outfit:id}),usage:name})),
 ...Object.keys(motions).map(style=>Object.freeze({id:'motion.'+style,category:'motion',factory:'createResident',parameters:Object.freeze({style}),usage:'Locomotion profile'})),
 Object.freeze({id:'trainer',category:'footwear',factory:'createTrainerGeometry',parameters:Object.freeze({side:'left',scale:1}),usage:'Mirrored running shoes with outsole contact data'})
])
