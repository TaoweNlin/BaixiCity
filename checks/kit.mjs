import {assetCatalog,createAsset,assetInfo,materials,geometry,prepareGeometry} from '@arcforge-kit/urban'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createLampIndex} from '../game/pipeline/lamp-index.js'
import {isolateKernelBytes} from '@arcforge2/streaming/surface-pages'
const root=fileURLToPath(new URL('../assets/',import.meta.url))
const allowed=new Set(['.js','.json','.md'])
for(const name of readdirSync(root,{recursive:true,withFileTypes:true})){
 if(!name.isFile())continue
 const file=resolve(name.parentPath,name.name)
 assert([...allowed].some(x=>file.endsWith(x)),relative(root,file))
 if(!file.endsWith('.js'))continue
 const src=readFileSync(file,'utf8')
 assert(!/data:[^;]{1,50};base64,|\b(?:fetch|atob|XMLHttpRequest|WebSocket)\s*\(/.test(src),file)
 for(const [,id] of src.matchAll(/^\s*(?:import|export)\s*(?:(?:[^"'\n]*?)\bfrom\s+|\(\s*)?['"]([^'"\n]+)['"]/gm)){
   if(id.startsWith('.'))assert(!relative(root,resolve(dirname(file),id)).startsWith('..'),file+' -> '+id)
   else assert(/^(?:three(?:\/|$)|@arcforge2\/(?!sdk-))/.test(id),id)
 }
}
assert.equal(assetCatalog.length,80)
assert.equal(assetCatalog.filter(s=>s.requiresTemplate).length,6)
assert.equal(new Set(assetCatalog.map(s=>s.key)).size,assetCatalog.length)
assert.throws(()=>createAsset('character.pilot'),/template/)
assert.throws(()=>createAsset('unknown'))
assert.equal(assetInfo('fleet.coupe').dimensions.l,4.612)
const wasm=readFileSync(new URL('../packages/wasm/kernels/stream.wasm',import.meta.url))
await prepareGeometry(wasm)
const car=createAsset('fleet.coupe',{seed:1}),peer=createAsset('fleet.coupe',{seed:1,color:0x2234aa})
assert(geometry.hasSubdivision())
assert(car.root&&car.root!==peer.root)
assert.equal(car.lod.levels.length,3)
const findBody=v=>v.lod.levels[0].object.getObjectByName('BX base')
assert.equal(findBody(car).geometry,findBody(peer).geometry)
assert.notEqual(findBody(car).material,findBody(peer).material)
car.dispose();peer.update(.016,{speed:7});peer.dispose()
const floor=createAsset('surface.asphalt')
assert(floor.normalMap.isDataTexture&&floor.roughnessMap.isDataTexture&&floor.map.image.width===512)
assert.equal(createAsset('surface.asphalt'),floor)
materials.clearSurfaces()
const scene=createAsset('street.bench',{seed:4})
assert(scene.root.children.length)
scene.dispose()
const tree=createAsset('foliage.weeping',{seed:5,lod:2})
assert(tree.root.children.length)
tree.dispose()

// Allocation regression: two small subarrays must not clone a full game.
const store=new Uint8Array(2000000)
const bits=store.subarray(800,1800);bits[0]=43
const packet=structuredClone(isolateKernelBytes(bits))
assert.equal(packet.buffer.byteLength,1000);assert.equal(packet[0],43)

// The broad phase may only exclude lamps already out of exact range.
const grid=createLampIndex()
const lamps=Array.from({length:500},(_,i)=>({name:'light',x:i*11%200-135,y:i%12,z:i*93%330-91,reach:3+i%13}))
for(let step=0;step<60;step++){
  const eye={x:step*6-120,y:3,z:Math.sin(step*.14)*121}
  const test=p=>(eye.x-p.x)**2+(eye.y-p.y)**2+(eye.z-p.z)**2<=(104+p.reach)**2
  assert.deepEqual(grid(lamps,eye,104).filter(test),lamps.filter(test))
}
console.log('80 catalog entries, isolated imports, shared road meshes, procedural PBR, tree, street, light indexing and worker buffers OK')
