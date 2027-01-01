// Growth prototypes, crown and bark recipes shared by the main thread and workers.
// A tree is two geometry batches plus optional earth/shadow. A bed follows local X.
import {MeshLambertMaterial,MeshStandardMaterial,DoubleSide} from 'three'
import {Build,disposeBuilt} from '../street/kit.js'
import {species} from './botany.js'
import {arbor} from './arbor.js'
import {plantBed} from './understory.js'
export {species,scaffold,cookTree,bakeTreePacket,installTree,PlantMesh} from './botany.js'
export {cookUnderstory,plantBed} from './understory.js'
export {arbor,sprays,scatter} from './arbor.js'
export {sapwood,loam} from './bark.js'
export {leafSurface,branchTexture} from './sprigs.js'
export {soil} from './fallen.js'

const names={elm:'榆树',golden:'金叶树',camphor:'香樟',cherry:'樱花树',weeping:'垂枝樱',
 hydrangea:'绣球花丛',hedge:'绿篱',wild:'野生灌木',sedge:'莎草',flower:'混合花带'}
const treeArgs=Object.freeze(['seed','size','lod','x','y','z','yaw','collision','pit','materials'])
const bedArgs=Object.freeze(['seed','size','lod','x','y','z','yaw','length','depth','mulch','materials'])
export const foliageCatalog=Object.freeze(Object.entries(names).map(([id,name])=>{
 const tree=Object.hasOwn(species,id)
 return Object.freeze({id,name,category:tree?'tree':'bed',params:tree?treeArgs:bedArgs,
  usage:tree?'Tree with a shared growth scaffold, crown and bark':'Seeded planting strip in metres'})
}))

// For CPU-only inspection we can build the exact same instances without drawing
// atlases. The browser never uses these material stand-ins.
let inspection
function materialsFor(options){
 if(typeof document!=='undefined')return options.materials
 inspection??={
   bark:new MeshStandardMaterial({name:'arbor/sapwood',vertexColors:true,roughness:.962}),
   leaves:new MeshLambertMaterial({name:'枝梢 · 透射与散射',vertexColors:true,side:DoubleSide,alphaTest:.314}),
   soil:new MeshStandardMaterial({name:'arbor/soil',vertexColors:true,roughness:.94})
 }
 return options.materials?{...inspection,...options.materials}:inspection
}
export function placePlant(builder,id,options={}){
 const k=id==='tea'?'camphor':id==='gold'?'golden':id
 if(!Object.hasOwn(names,k))throw RangeError('Unknown planting '+id)
 const {x=0,y=0,z=0,yaw=0,size=1,seed=1,lod=0,length=2.17,depth=1}=options
 if(![x,y,z,yaw,size,length,depth].every(Number.isFinite)||size<=0||length<=0||depth<=0||
    !Number.isSafeInteger(seed)||!Number.isInteger(lod)||lod<0||lod>2)throw RangeError('Invalid plant parameters')
 const b=x||y||z||yaw?builder.at(x,y,z,yaw):builder
 const make=Object.hasOwn(species,k)?arbor:plantBed
 make(b,{...options,kind:k},materialsFor(options))
 return builder
}
export function createPlant(id,options={}){
 const result=placePlant(new Build(),id,options).finish({name:options.name??id})
 let disposed=false
 // Instance buffers belong to the placement. Geometries and atlases belong to
 // their shared species/variant cache and are reused by the next placement.
 return {...result,dispose(){
    if(disposed)return
    disposed=true
    disposeBuilt(result.root)
 }}
}
