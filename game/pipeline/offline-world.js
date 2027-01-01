import * as T from 'three'
import {openStaticWorld} from '@arcforge2/compiler/world'
import {worldSchema,bindStaticWorld} from './offline.js'
import {streetPrimitives,nameBatch,disposeBuilt,shadowPatch} from '../library/kit.js'
import {propMaterial} from '../library/surfaces.js'
import {balustrade} from '../estuary/ribbon.js'
import {shrubMaterial} from '../estuary/joining/shrubs.js'
import {suite} from '../estuary/architecture/glazing.js'
import {shopGlass as showroom} from '../estuary/architecture/showroom.js'
import {streetLabels} from '../estuary/brand.js'
import {roofFace} from '../estuary/north/upper-skin.js'
import {blockWall,shopGlass} from '../shops/blocks/skin.js'
import {coating} from '../shops/blocks/mascot.js'
import {screenMaterial} from '../shops/blocks/screens.js'
import {weeklyScreen} from '../shops/avenue/crest.js'
import {checkoutScreen} from '../shops/avenue/mobile.js'
import {shelfSign} from '../shops/avenue/reading.js'
import {printStock} from '../../assets/street/print.js'
import {letterSet,channelFace,glowTube} from '../../assets/street/letters.js'
import {postcardAtlas} from '../../assets/street/almanac.js'
import {programmeAtlas} from '../../assets/street/program.js'
import {covers} from '../../assets/street/editions.js'
import {loam} from '../../assets/foliage/bark.js'
import {leafSurface} from '../../assets/foliage/sprigs.js'
import {finish} from './finish.js'
import {landmarkMaterial} from './offline-landmarks.js'
import {relief} from '../estuary/heart/retail.js'

// The archive stores logical IDs. The same factories still own all shader
// overrides, atlases, day/night transitions, colour space and device recovery.
const factories={
 balustrade,shrub:()=>shrubMaterial,showroom,blockWall,shopGlass,coating,
 weeklyScreen,checkoutScreen,channelFace:()=>channelFace,glowTube,
 postcardAtlas,programmeAtlas,covers,loam,shadowPatch
}
function material(key,h,site,bindings){
 if(Array.isArray(key)){
    const [type,arg,style]=key
    if(type==='suite')return suite(arg,style)
    if(type==='finish')return finish(arg)
    if(type==='shelf')return shelfSign(arg)
    return landmarkMaterial(key)
 }else if(key[0]===':')return propMaterial(key.slice(1))
 else if(key==='streetLabels')return streetLabels(h)
 else if(key==='printStock')return printStock(site)
 else if(key==='screen')return bindings.screen??screenMaterial()
 else if(key==='leaves')return bindings.nursery?.leaves??leafSurface()
 else if(Object.hasOwn(factories,key))return factories[key]()
 throw Error('Unknown static material '+key)
}
function bounds(target,v){
 const box=target.boundingBox=new T.Box3()
 box.min.fromArray(v,4);box.max.fromArray(v,7)
 const sphere=target.boundingSphere=new T.Sphere()
 sphere.center.fromArray(v,0);sphere.radius=v[3]
}
function shapeResolver(reader,bindings){
 const cache=new Map()
 return key=>{
   if(Array.isArray(key)){
      if(bindings.glyph)return bindings.glyph(...key)
      return key[2]?relief(key[0]):letterSet(key[0],key[1])
   }
   if(key[0]!=='@'){
     if(!Object.hasOwn(streetPrimitives,key))throw Error('Unknown primitive '+key)
     return streetPrimitives[key]
   }
   const cached=cache.get(key)?.deref()
   if(cached)return cached
   const {meta,attributes,index}=reader.geometry(key),g=new T.BufferGeometry()
   const [name,type,rigid,groups,volume]=meta
   g.name=name;g.type=type
   if(rigid)g.afRigid=true
   for(const [id,a] of Object.entries(attributes))g.setAttribute(id,new T.BufferAttribute(a.array,a.itemSize,a.normalized))
   if(index)g.setIndex(new T.BufferAttribute(index,1))
   for(const [start,count,slot] of groups)g.addGroup(start,count,slot)
   bounds(g,volume)
   cache.set(key,new WeakRef(g))
   return g
 }
}
function publishRoof(h,lod,triangles){
 if(!(triangles instanceof Float64Array)||triangles.length%9)throw Error('Invalid roof surface')
 const emit=roofFace(h.id,lod)
 for(let k=0;k<triangles.length;k+=9)emit(triangles.subarray(k,k+3),triangles.subarray(k+3,k+6),triangles.subarray(k+6,k+9))
}
export function createStaticWorld(data,source,bindings={}){
 const reader=openStaticWorld(data,{schema:worldSchema,source}),shape=shapeResolver(reader,bindings)
 const stats={...reader.counts,bytes:data.byteLength,restored:0,restoredInstances:0,failures:0,reading:0,street:0,ms:0,glyphs:0,warmMs:0}
 const invalid=new Set()
 // These are the only expensive shapes the archive cannot predict from a
 // seed alone. Warm the user's real typeface from every arrival direction.
 // Never activate a cell, add a shadow caster, or register a higher roof.
 function *warm(shops){
    let start=performance.now()
    for(const [id,shapes,materials] of reader.info.arrival){
       const site=shops.get(id)?.site
       for(const key of shapes){shape(key);stats.glyphs++}
       for(const key of materials)material(key,site?.h,site,bindings)
       const now=performance.now()
       if(now-start>48){
          stats.warmMs+=now-start
          yield [55,'雕刻街区立体店招']
          start=performance.now()
       }
    }
    stats.warmMs+=performance.now()-start
 }
 function *load(key,lod,h,site){
    if(!reader.has(key)||invalid.has(key))return null
    const root=new T.Group()
    let complete=false,start=performance.now()
    try{
       const {meta,batches,instances,extras}=reader.readCell(key)
       if(meta.id!==h.id||meta.lod!==lod||!!meta.street!==!!site)throw Error('Mismatched static parcel')
       root.name=meta.name
       let work=0
       for(const batch of batches){
          const {count,geometry}=batch
          const g=shape(geometry),m=material(batch.material,h,site,bindings)
          // A zero-count constructor avoids writing an identity transform for
          // every instance immediately before replacing all of them.
          const mesh=new T.InstancedMesh(g,m,0)
          mesh.count=count
          const mm=new Float32Array(count*16),cc=new Float32Array(count*3)
          instances.copy(batch.start,mm,cc)
          mesh.instanceMatrix=new T.InstancedBufferAttribute(mm,16)
          mesh.instanceColor=new T.InstancedBufferAttribute(cc,3)
          nameBatch(mesh)
          if(batch.bounds)bounds(mesh,batch.bounds)
          else mesh.computeBoundingSphere() // client font resolved above
          root.add(mesh)
          work+=count+28
          if(site&&(work>=448||!batch.bounds)){
             stats.ms+=performance.now()-start
             yield
             start=performance.now();work=0
          }
       }
       const {colliders,anchors}=meta
       root.userData.colliders=colliders;root.userData.anchors=anchors
       // Commit gameplay side effects only after the complete renderable
       // exists. Cancelled warmups must never modify collision resolution.
       if(extras.length)publishRoof(h,lod,extras[0])
       if(meta.reading){root.afSurvey=true;stats.reading++}
       else if(site)stats.street++
       stats.restored++
       stats.restoredInstances+=instances.count
       stats.ms+=performance.now()-start
       complete=true
       return {root,colliders,anchors,custom:meta.custom}
    }catch(error){
       invalid.add(key);stats.failures++
       console.warn('Static parcel reverted to source',key,error)
       return null
    }finally{
       if(!complete)disposeBuilt(root)
    }
 }
 return {stats,load,warm}
}
export function installStaticWorld(data,source){
 try{bindStaticWorld(createStaticWorld(data,source))}
 catch(error){bindStaticWorld(null);console.warn('Rebuilding world from source',error)}
}
