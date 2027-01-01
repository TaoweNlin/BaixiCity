// Verify the exact code paths issued by the material cache. Uses no GPU.
// For shader compilation and time, run qa/surface21.py on both builds.
import * as T from 'three'
import assert from 'node:assert/strict'
import {propMaterial,clearSurfaces,isOpaqueSurfaceMap,surfaceSpecs} from '../assets/surfaces/surfaces.js'

globalThis.location=new URL('file:///index.html?mat21=1#audit')
const {Materials}=await import('../game/renderer/native/surfaces.js')
const {detailedWorld,worldWGSL,finishGBuffer,tideOutput}=await import('../game/renderer/native/mesh.wgsl.js')
const {surfaceRecipe,finishPath}=await import('../game/renderer/native/detail-pass.js')
const {materialVariant,specializeSurface}=await import('../game/renderer/native/material-variants.js')
globalThis.location=new URL('file:///index.html?mat21=0#audit')
const baseline=await import('../game/renderer/native/material-variants.js?disabled')
globalThis.location=new URL('file:///index.html')
const production=await import('../game/renderer/native/material-variants.js?production')
delete globalThis.location
const {createOpaqueDepth}=await import('@arcforge2/materials/opaque-depth')
const gpu={createShaderModule:module=>module,createRenderPipeline:desc=>desc}
const bank=Object.assign(Object.create(Materials.prototype),{
  detail:true,programs:new Map(),layout:{},d:gpu,shadows:{},rigidDepth:createOpaqueDepth(gpu,{},null,[])
})
const taps=code=>code.match(/texture(?:Sample\w*|Load)\(.+?\)/g)
const names=['aggregate','bricks','granite','sandstone','curb','fairface','guide','alert','mark','ceramic','paint','linen']
const families=new Map(),keys=new Set(),geo=new T.BoxGeometry()
let n=0
for(const [j,name] of names.entries())for(const channels of [0,1,4])for(const highway of [false,true])for(const seaside of [false,true]){
 const m=new T.MeshStandardMaterial({roughness:.64})
 m.name=highway?'road / '+name:name
 m.userData={surface:name,seaside}
 const o=new T.Mesh(geo,m),d=bank.describe(o,m)
 const path=finishPath(d,m)
 const v=materialVariant(d,m,channels,path,surfaceRecipe)
 assert(v,name+' '+d.id)
 assert.deepEqual(production.materialVariant(d,m,channels,path,surfaceRecipe),v)
 assert.equal(baseline.materialVariant(d,m,channels,path,surfaceRecipe),null)
 assert.equal(v.mineral,j<9)
 assert(!materialVariant(d,m,channels,path,surfaceRecipe,v.mineral?'plain':'road'))
 for(const exclude of [{dynamic:()=>0},{transparent:true},{customVertex:'custom'},{mode:1},{masks:1},{shade:2}]){
   assert(!materialVariant({...d,...exclude},m,channels,path,surfaceRecipe))
 }
 const src=(path?detailedWorld[channels]:worldWGSL[channels])+d.wgsl+finishGBuffer[path]
 const dst=specializeSurface(src,v)
 assert.notEqual(src,dst)
 assert(!/undefined|NaN/.test(dst))
 assert.deepEqual(taps(src),taps(dst))
 assert(dst.includes('const id:u32='+v.recipe+'u;'))
 assert(dst.includes('||distanceM>=62.){return base;}'))
 assert.equal(src.slice(src.lastIndexOf('@fragment')),dst.slice(dst.lastIndexOf('@fragment')))
 if(v.mineral){
   if(j===0||j===8)assert(dst.includes('const highway='+highway+';'))
   if(j===0)assert(dst.includes('if('+seaside+'&&asphalt){'))
   assert(dst.includes('const id:i32='+(j+1)+';'))
   assert.equal((dst.match(/const tag:u32=0u;/g)||[]).length,2)
   assert(dst.includes('afPbrWorld('+[1,2,2,2,3,3,3,3,1][j]+'u,p,'))
   assert(dst.includes('controls.x>.0&&distanceM<'+(j===0||j===8?10:15)+'.&&viewTS.z>.075'))
 }else{
   assert(dst.includes('const options:u32=0u;'))
   assert.equal((dst.match(/const tag:u32=0u;/g)||[]).length,1)
   assert.equal(dst.includes('if(i.finish.z<0.&&i.finish.w==0.){'),channels===4)
 }
 const q=bank.make(d,m,'back',false,false,channels)
 const family=d.id+'-'+path+'-'+channels
 const mirror=worldWGSL[channels]+d.wgsl+tideOutput
 assert(q.surface.vertex.module.code.endsWith(dst))
 assert(q.mirror().vertex.module.code.endsWith(mirror))
 if(!families.has(family))families.set(family,q.order)
 assert.equal(q.order,families.get(family))
 assert.equal(new Set(families.values()).size,families.size)
 keys.add(v.key)
 n++
 m.dispose()
}
for(const name of ['metal','paint','wood','ceramic','canvas','brass','ribs','stucco'])for(const channels of [0,1,4]){
 const m=propMaterial(name),o=new T.Mesh(geo,m),d=bank.describe(o,m)
 const path=finishPath(d,m)
 const v=materialVariant(d,m,channels,path,surfaceRecipe)
 assert.equal(v.masks,39)
 const src=detailedWorld[channels]+d.wgsl+finishGBuffer[path]
 const dst=specializeSurface(src,v)
 assert(dst.includes('const options:u32=39u;'))
 assert.deepEqual(taps(src),taps(dst))
 assert.equal(src.slice(src.lastIndexOf('@fragment')),dst.slice(dst.lastIndexOf('@fragment')))
 const q=bank.make(d,m,'back',false,false,channels)
 assert(q.surface.vertex.module.code.endsWith(dst))
 assert.equal(q.order,families.get(d.id+'-'+path+'-'+channels))
 keys.add(v.key)
 n++
}
const maps=surfaceSpecs.map(({id})=>propMaterial(id))
assert(!isOpaqueSurfaceMap(null))
let pixels=0
for(const {map,roughnessMap,normalMap} of maps){
 assert(isOpaqueSurfaceMap(map))
 assert(!isOpaqueSurfaceMap(roughnessMap))
 assert(!isOpaqueSurfaceMap(normalMap))
 const {data}=map.image
 for(let i=3;i<data.length;i+=4)assert.equal(data[i],255)
 pixels+=data.length/4
 map.image.data=data.slice()
 assert(!isOpaqueSurfaceMap(map))
 map.image.data=data
 assert(isOpaqueSurfaceMap(map))
 map.mipmaps.push({data})
 assert(!isOpaqueSurfaceMap(map))
 map.mipmaps.pop()
}
const clone=maps[0].map.clone()
assert(!isOpaqueSurfaceMap(clone))
clone.dispose()
maps[1].map.needsUpdate=true
assert(!isOpaqueSurfaceMap(maps[1].map))
maps[2].map.image.data[3]=0
maps[2].map.source.needsUpdate=true
assert(!isOpaqueSurfaceMap(maps[2].map))
assert(isOpaqueSurfaceMap(maps[3].map))
clearSurfaces()
for(const {map} of maps)assert(!isOpaqueSurfaceMap(map))
geo.dispose()
console.log({combinations:n,variants:keys.size,logicalFamilies:families.size,opaqueMaps:maps.length,pixels})
