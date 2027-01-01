// Full CPU parity of instantiated batches, with either this project's source
// recipes or a read-only baseline directory passed as --baseline=../19.5.
// No browser, window, capture or GPU. Canvas painters and font appearance are
// intentionally not benchmarked by this test.
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {ensureWorld21} from '../tools/world21.mjs'
import {openStaticWorld} from '@arcforge2/compiler/world'
import {createStaticWorld} from '../game/pipeline/offline-world.js'
import {finishSteps} from '../game/pipeline/approach.js'
import {upperSkin} from '../game/estuary/north/upper-skin.js'
import {avenues} from '../game/estuary/avenues.js'
import {drawing} from '../game/estuary/plan.js'
import {disposeBuilt} from '../game/library/kit.js'

try{os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const sourceRoot=process.argv.find(s=>s.startsWith('--baseline='))?.slice(11)
const from=sourceRoot?pathToFileURL(path.resolve(sourceRoot,'game')+'/'):new URL('../game/',import.meta.url)
const unit=name=>import(new URL(name,from))
const {Build}=await unit('library/kit.js')
const {house}=await unit('estuary/frontage.js')
const {shopSteps,walls}=await unit('shops/avenue/building.js')
const {readingRoom}=await unit('estuary/xinghua/room.js')
const {upperSkin:oldRoof}=await unit('estuary/north/upper-skin.js')
const {avenues:oldShops}=await unit('estuary/avenues.js')
const {drawing:oldPlan}=await unit('estuary/plan.js')
const {contact}=await unit('estuary/build.js')
const {walls:newWalls}=await import('../game/shops/avenue/building.js')
const {contact:newContact}=await import('../game/estuary/build.js')
const {source,schema,path:filename,stats}=await ensureWorld21()
const bytes=fs.readFileSync(filename)
const models=createStaticWorld(bytes,source)
const index=openStaticWorld(bytes,{source,schema})
const oldHouses=new Map(oldPlan.houses.map(h=>[h.id,h]))
const newHouses=new Map(drawing.houses.map(h=>[h.id,h]))

// Exercise the real shape construction branches in both versions. Synthetic
// alpha only stands in for OS font rasterization. Glyph geometry names
// retain each title; the font rasterizer is covered by the browser check.
const noop=()=>{},gradient=()=>({addColorStop:noop})
const context=new Proxy({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 getImageData:(x,y,w,h)=>{
    const data=new Uint8ClampedArray(w*h*4)
    for(let j=5;j<39;j++)for(let i=6;i<29;i++)data[(j*w+i)*4+3]=255
    return {data}
 },
 createLinearGradient:gradient,createRadialGradient:gradient,measureText:s=>({width:s.length*8})
},{get:(o,k)=>o[k]??noop})
const saved=[globalThis.document,globalThis.Path2D]
globalThis.document={createElement(){return {getContext:()=>context}}}
globalThis.Path2D=class {}
const room={anchors:[],store:o=>o,cells:{static:noop,add:o=>o}}
const counts={cells:0,batches:0,instances:0,rooftopSamples:0,colliders:0,anchors:0,fronts:0,openings:0,bays:0,glyphBatches:0}
const shapes=new WeakMap()
function identical(x,y,tag){
 assert.equal(x.constructor.name,y.constructor.name,tag)
 assert.equal(x.byteLength,y.byteLength,tag)
 assert.ok(Buffer.from(x.buffer,x.byteOffset,x.byteLength).equals(Buffer.from(y.buffer,y.byteOffset,y.byteLength)),tag)
}
function sameShape(a,b,tag){
 if(shapes.get(a)===b)return
 assert.deepEqual([a.type,a.name,!!a.afRigid,a.groups],[b.type,b.name,!!b.afRigid,b.groups],tag)
 assert.deepEqual(Object.keys(a.attributes),Object.keys(b.attributes),tag)
 for(const [k,x] of Object.entries(a.attributes)){
    const y=b.attributes[k]
    assert.deepEqual([x.itemSize,x.normalized],[y.itemSize,y.normalized],tag)
    identical(x.array,y.array,tag+' '+k)
 }
 assert.equal(!!a.index,!!b.index,tag)
 if(a.index)identical(a.index.array,b.index.array,tag+' indices')
 shapes.set(a,b)
}
const describe=m=>[m.type,m.name,m.color?.toArray(),m.roughness,m.metalness,m.transparent,m.depthWrite,m.vertexColors,
 m.bxNativeSurface,m.userData.finish,m.userData.bxEstuarySurface?.id,m.userData.bxEstuarySurface?.params,m.map?.name,m.map?.image?.width,m.map?.image?.height]
function compare(a,b,key){
 assert.ok(b,key)
 assert.equal(a.root.name,b.root.name,key)
 assert.equal(a.root.children.length,b.root.children.length,key)
 assert.equal(a.root.afSurvey,b.root.afSurvey,key)
 assert.deepEqual(a.colliders,b.colliders,key)
 assert.deepEqual(a.anchors,b.anchors,key)
 for(let i=0;i<a.root.children.length;i++){
    const x=a.root.children[i],y=b.root.children[i],tag=key+' #'+i+' '+x.name
    assert.deepEqual([x.name,x.count,x.castShadow,x.receiveShadow],[y.name,y.count,y.castShadow,y.receiveShadow],tag)
    assert.deepEqual(describe(x.material),describe(y.material),tag)
    identical(x.instanceMatrix.array,y.instanceMatrix.array,tag+' matrix')
    identical(x.instanceColor.array,y.instanceColor.array,tag+' colour')
    sameShape(x.geometry,y.geometry,tag)
    if(!x.boundingBox)x.computeBoundingBox()
    if(!y.boundingBox)y.computeBoundingBox()
    assert.ok(x.boundingBox.equals(y.boundingBox),tag+' box')
    assert.ok(x.boundingSphere.equals(y.boundingSphere),tag+' sphere')
    if(x.material.name==='signage.channel')counts.glyphBatches++
    counts.batches++;counts.instances+=x.count
 }
 counts.cells++
 counts.anchors+=a.anchors.length;counts.colliders+=a.colliders.length
}
let read
function original(key,h,lod){
 if(key.startsWith('harumi.'))return read(lod)
 const site=oldShops.lookup(h)?.site
 const b=site?Build.buffered():new Build()
 if(site){for(const _ of shopSteps(b,site,lod)){}}
 else house(b,h,lod)
 return b.finish({name:h.id+' · '+h.name+' / '+lod})
}
function restored(key,h,lod){return finishSteps(models.load(key,lod,h,avenues.lookup(h)?.site))}
function observe(ms){
 const sorted=ms.slice().sort((a,b)=>a-b)
 return {samples:ms.length,medianMs:+sorted[ms.length>>1].toFixed(3),p95Ms:+sorted[Math.ceil(ms.length*.95)-1].toFixed(3),totalMs:+ms.reduce((s,n)=>s+n,0).toFixed(1)}
}
try{
 for(const _ of models.warm(avenues.byId)){}
 assert.ok(models.stats.glyphs>20)
 assert.equal(models.stats.restored,0)
 room.cells.add=o=>{read=o.make;return o}
 readingRoom(room,oldShops.byId.get('DY050').site)
 const street=[]
 for(const [id,branch] of oldShops.byId){
   const first={contacts:[],anchors:[]},other={contacts:[],anchors:[]}
   walls(first,branch.site,contact)
   newWalls(other,avenues.byId.get(id).site,newContact)
   assert.deepEqual(first,other,id+' shop hull')
   counts.colliders+=first.contacts.length;counts.anchors+=first.anchors.length
   for(const edge of branch.site.edges)if(edge.shop){
      counts.fronts++;counts.bays+=edge.bays.filter(v=>!v.post).length
      if(edge.open)counts.openings++
   }
 }
 for(const key of index.keys()){
   const page=index.readCell(key),{id,lod}=page.meta,h=newHouses.get(id)
   const a=original(key,oldHouses.get(id),lod),b=restored(key,h,lod)
   compare(a,b,key)
   const tri=page.extras[0]
   if(tri)for(let i=0;i<tri.length;i+=9){
      const x=(tri[i]+tri[i+3]+tri[i+6])/3,z=(tri[i+2]+tri[i+5]+tri[i+8])/3
      assert.equal(oldRoof(x,z,Infinity),upperSkin(x,z,Infinity),key+' roof')
      counts.rooftopSamples++
   }
   if(page.meta.street&&lod<2)street.push([key,id,lod])
   disposeBuilt(a.root);disposeBuilt(b.root)
 }
 assert.equal(counts.rooftopSamples,stats.roofTriangles)
 for(const k of ['cells','instances','batches'])assert.equal(counts[k],stats[k],k)
 assert.equal(models.stats.failures,0)
 assert.equal(counts.openings,2)
 const plain=[],packed=[]
 for(let pass=0;pass<4;pass++)for(const [key,id,lod]of street){
    for(const first of [pass%2===0,pass%2!==0]){
       const start=performance.now()
       const obj=first?original(key,oldHouses.get(id),lod):restored(key,newHouses.get(id),lod)
       ;(first?plain:packed).push(performance.now()-start)
       disposeBuilt(obj.root)
    }
 }
 console.log(JSON.stringify({reference:sourceRoot?'baseline':'source',counts,bytes:bytes.length,failures:models.stats.failures,primedGlyphs:models.stats.glyphs,
    cpuOnly:{scope:'street LOD 0/1, warm recipe + instantiate, no GPU or font/atlas timing',source:observe(plain),compiled:observe(packed)}},null,2))
}finally{
 for(const [i,k] of ['document','Path2D'].entries()){
   if(saved[i]===undefined)delete globalThis[k]
   else globalThis[k]=saved[i]
 }
}
