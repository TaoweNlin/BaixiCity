// CPU parity only. Compare the generated Three geometry and collision sockets,
// not rendered pixels. Canvas lettering is covered by the separate in-game capture.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const project=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../game/',import.meta.url)
const script=name=>import(new URL(name,project))
const noop=()=>{}
const ctx=new Proxy({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})
},{get:(o,k)=>o[k]??noop})
const previous=globalThis.document
globalThis.document={createElement(){return {getContext:()=>ctx}}}
const data=JSON.parse(readFileSync(new URL('estuary/drawing.json',project)))
const {Build}=await script('library/kit.js')
const {tenants}=await script('estuary/xinghua/shops.js')
const {parcel}=await script('shops/avenue/layout.js')
const {buildShop,walls}=await script('shops/avenue/building.js')
const cache=new WeakMap()
function shape(g){
 if(cache.has(g))return cache.get(g)
 const hash=createHash('sha256')
 for(const name of Object.keys(g.attributes).sort()){
  const a=g.getAttribute(name)
  assert(a.array.every(Number.isFinite))
  hash.update(name).update(a.array)
 }
 if(g.index)hash.update(g.index.array)
 const h=hash.digest('hex');cache.set(g,h)
 return h
}
const hash=createHash('sha256')
const counts={shops:0,fronts:0,bays:0,doors:0,batches:0,instances:0,colliders:0,anchors:0}
for(const h of data.houses){
 if(!tenants.has(h.id))continue
 const p=parcel(h,tenants.get(h.id))
 const t={contacts:[],anchors:[]},body=[]
 walls(t,p,(_,box)=>body.push(box))
 hash.update(JSON.stringify([t,body]))
 counts.shops++;counts.colliders+=t.contacts.length;counts.anchors+=t.anchors.length
 for(const e of p.edges)if(e.shop){
   counts.fronts++
   counts.bays+=e.bays.filter(q=>!q.post).length
   if(e.open)counts.doors++
 }
 for(const lod of [2,1,0]){
   const b=new Build()
   buildShop(b,p,lod)
   if(lod===0&&h.id==='DY058'&&Build.buffered){
      const compact=Build.buffered()
      buildShop(compact,p,lod)
      const full=b.finish().root,actual=compact.finish().root
      assert.equal(actual.children.length,full.children.length)
      for(let i=0;i<full.children.length;i++){
        const x=full.children[i],y=actual.children[i]
        assert.deepEqual(x.instanceMatrix.array,y.instanceMatrix.array)
        assert.deepEqual(x.instanceColor.array,y.instanceColor.array)
        assert.equal(shape(x.geometry),shape(y.geometry))
      }
      // Keep the original combined digest over every tier and storefront.
      buildShop(b,p,lod)
   }
   for(const {geo,mat,m,c} of b.batches.values()){
      counts.batches++;counts.instances+=m.length
      const transforms=new Float32Array(m.length*16)
      m.forEach((item,i)=>item.toArray(transforms,16*i))
      assert(transforms.every(Number.isFinite))
      hash.update(shape(geo)).update(transforms).update(JSON.stringify([mat.name,c]))
   }
 }
}
if(previous===undefined)delete globalThis.document
else globalThis.document=previous
const digest=hash.digest('hex')
console.log({...counts,digest})
// Frozen 17.1 data. This is an equality check for this migration only.
assert.equal(digest,'b37c421ecc88bf2433c81fb599aa4d0b8afaad848774f63f722f8d65dd907996')
