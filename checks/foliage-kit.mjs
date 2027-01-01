import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cookTree,bakeTreePacket,installTree,species} from '../game/pipeline/botany.js'
import {cookUnderstory} from '../game/pipeline/understory.js'
import {branchTexture} from '../game/pipeline/sprigs.js'
import {sapwood,loam} from '../game/actors/research/foliage/bark.js'
import {foliageCatalog,createPlant,cookTree as sharedTree,cookUnderstory as sharedBed} from '../assets/foliage/index.js'
assert.equal(sharedTree,cookTree)
assert.equal(sharedBed,cookUnderstory)
const hash=createHash('sha256')
const include=a=>hash.update(JSON.stringify(a))
const shape=g=>{
  include([g.name,g.boundingSphere.radius,g.boundingSphere.center.toArray(),g.afGrowth])
  for(const a of [...Object.values(g.attributes),g.index]){
    include([a.array.constructor.name,a.itemSize,a.normalized])
    hash.update(a.array)
  }
}
const table=[]
for(const kind of Object.keys(species)){
 const seed=kind==='weeping'?0:1
 const levels=kind==='cherry'?[0,1,2]:[2]
 for(const lod of levels){
    const t=cookTree(kind,seed,lod)
    for(const g of [t.bark,t.leaves]){
      const meta=g.afGrowth
      assert.equal(meta.radius,kind==='weeping'?7.48:6.428)
      assert.equal(meta.resolve(lod),g)
      shape(g)
    }
    include(t.spec);include(t.counts)
    table.push([kind,lod,t.counts.triangles])
 }
}
for(const kind of ['sedge','hedge','wild','hydrangea']){
 const g=cookUnderstory(kind,2,1)
 assert.equal(g.afGrowth.resolve(1),g)
 assert.deepEqual(g.afGrowth.bounds,[0,.326,0,.825])
 shape(g)
}
const geometryDigest=hash.digest('hex')
// Frozen from the migrated project's pre-extraction recipe, including afGrowth bounds.
assert.equal(geometryDigest,'47a0a703abe5dbe0943a72e647f5c4d74fbbe3e17849f370ea888d34b972d5d9')
// Capture generated bark pixels, masks and leaf drawing commands. Node does not
// rasterise antialiased vector strokes or stand in for the browser pixel test.
const paint=createHash('sha256')
const call=(...args)=>paint.update(JSON.stringify(args))
let pixels
const ctx=new Proxy({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData:({data})=>{paint.update(data);pixels=data},
 getImageData:()=>({data:pixels}),
 createRadialGradient:(...a)=>{call('gradient',...a);return {addColorStop:call}},
 createLinearGradient:(...a)=>{call('linear',...a);return {addColorStop:call}}
},{get:(o,k)=>o[k]??((...a)=>call(k,...a)),set:(_,k,v)=>{call(k,v);return true}})
const oldDocument=globalThis.document
globalThis.document={createElement(){return {getContext:()=>ctx}}}
try{
 for(const m of [sapwood(false),sapwood(true),loam()]){
    call(m.name,m.color.toArray(),m.roughness,m.vertexColors)
    paint.update(m.normalMap.image.data)
    if(m.roughnessMap)paint.update(m.roughnessMap.image.data)
 }
 assert.equal(branchTexture().image.width,1024)
}finally{
 if(oldDocument===undefined)delete globalThis.document
 else globalThis.document=oldDocument
}
const paintDigest=paint.digest('hex')
assert.equal(paintDigest,'62aca25b4d8876f332aac1a947b3ff3fd6f19da1e49249c7e10649d155309e63')

// Isolate the sender cache as in a real worker, then exercise the actual zero-copy
// transfer list, including one-time installation and cache ownership.
const worker=await import('../assets/foliage/botany.js?packet-test')
const {packet,transfer}=worker.bakeTreePacket('weeping',0,1)
const moved=structuredClone(packet,{transfer})
assert.equal(transfer.length,10)
assert(transfer.every(buffer=>buffer.byteLength===0))
const installed=installTree(moved)
assert.equal(installed,cookTree('weeping',0,1))
assert.equal(installTree(moved),null)
for(const part of ['leaves','bark']){
 const g=installed[part]
 assert.equal(g.attributes.position.array,moved[part].attrs[0])
 assert.equal(g.afGrowth.radius,7.48)
 assert.equal(g.afGrowth.resolve(2),cookTree('weeping',0,2)[part])
}
for(const {id,category}of foliageCatalog){
 const p=createPlant(id,{seed:1,lod:2,x:5,z:6,yaw:.22,mulch:true,pit:false})
 assert(p.root.children.length>0)
 assert(p.root.children.some(o=>o.geometry.afGrowth))
 if(category==='tree'){
   assert.equal(p.colliders.length,1)
   assert.equal(p.colliders[0].species,id)
   assert.equal(p.colliders[0].x,5)
 }
 p.dispose()
}
console.log('Foliage assets',JSON.stringify({table,geometryDigest,paintDigest,ids:foliageCatalog.length,transferred:transfer.length}))
