import assert from 'node:assert/strict'
import test from 'node:test'
import {WorldWriter,openWorld,compileInstances,openInstances,StaticWorldCompiler,openStaticWorld} from '@arcforge2/compiler/world'

const identity={source:'seed=811 / v2',schema:'example/test-v1'}
const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const rgb=new Float32Array([1,.5,2])
const equalBits=(a,b)=>assert.deepEqual(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),new Uint8Array(b.buffer,b.byteOffset,b.byteLength))

test('world pages preserve all channels, unaligned embeddings and safe copies',()=>{
 const writer=new WorldWriter(identity)
 const source=[Uint8Array,Int8Array,Uint8ClampedArray,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array].map(C=>new C([3,-0,1e-8,1e5,-8]).subarray(1))
 writer.add('店面/2',{uv:[.125,.5]},source)
 assert.throws(()=>writer.add('店面/2',{}),/duplicate/)
 assert.throws(()=>writer.add('bad',{payload:rgb}),/plain JSON/)
 const bytes=writer.finish({levels:3})
 const reader=openWorld(bytes,identity)
 assert.equal(reader.validate(),1)
 assert.equal(reader.info.levels,3)
 assert.equal(reader.read('missing'),null)
 const page=reader.read('店面/2')
 assert.deepEqual(page.streams,source)
 assert.ok(page.streams.every(a=>a.buffer===bytes.buffer))
 const copy=reader.read('店面/2',{copy:true})
 assert.notEqual(copy.streams[0].buffer,bytes.buffer)
 copy.streams[0][0]=55
 assert.deepEqual(reader.read('店面/2').streams,source)
 const outer=new Uint8Array(bytes.length+8)
 outer.set(bytes,3)
 const shifted=openWorld(outer.subarray(3,3+bytes.length))
 assert.deepEqual(shifted.read('店面/2').streams,source)
})

test('stale source, schema, truncated archive and independently damaged page',()=>{
 const writer=new WorldWriter(identity)
 writer.add('a',{},[rgb]);writer.add('b',{},[rgb])
 const data=writer.finish()
 assert.throws(()=>openWorld(data,{source:'old'}),/stale/)
 assert.throws(()=>openWorld(data,{schema:'old'}),/schema/)
 assert.throws(()=>openWorld(data.subarray(0,data.length-1)),/size/)
 const bad=data.slice()
 bad[24]^=1
 assert.throws(()=>openWorld(bad),/checksum/)
 data[data.length-1]^=1
 const reader=openWorld(data)
 assert.deepEqual(reader.read('a').streams[0],rgb)
 assert.throws(()=>reader.read('b'),/checksum/)
 assert.throws(()=>reader.validate(),/checksum/)
})

test('dictionary compression preserves signed zeros, HDR metadata and partial range boundaries',()=>{
 for(const keys of [1,255,256,257,800]){
   const n=keys*3+5,matrices=new Float32Array(16*n),colors=new Float32Array(3*n)
   for(let i=0;i<n;i++){
      const k=i%keys
      matrices.set(matrix,i*16)
      matrices[i*16]=k
      matrices[i*16+5]=k%2?-0:0
      matrices[i*16+12]=i*.09121
      colors.set([k,k+1,-(k%2)],i*3)
   }
   const parts=compileInstances(matrices,colors)
   assert.ok(parts.reduce((sum,p)=>sum+p.byteLength,0)<matrices.byteLength)
   assert.equal(parts[2].BYTES_PER_ELEMENT,keys<=256?1:2)
   const reader=openInstances(parts),out=new Float32Array(16*(n-2)),tint=new Float32Array(3*(n-2))
   reader.copy(1,out,tint)
   equalBits(out,matrices.subarray(16,-16))
   equalBits(tint,colors.subarray(3,-3))
   assert.throws(()=>reader.copy(n,out,tint),/Invalid/)
   if(keys<255){parts[2][0]=254;assert.throws(()=>openInstances(parts),/Invalid/)}
 }
})

test('projective matrices keep their fourth row, including negative zero',()=>{
 const projective=new Float32Array(matrix)
 projective[3]=-0;projective[7]=.0321
 const result=new Float32Array(16)
 openInstances(compileInstances(projective,rgb)).copy(0,result,new Float32Array(3))
 equalBits(projective,result)
})

test('static compiler interns mesh payloads across levels and keeps physical bounds and sockets separate',()=>{
 const makeMesh=()=>({attributes:{position:{array:new Float32Array([0,0,0,1,0,0,0,1,0]),itemSize:3}},
  index:new Uint16Array([0,1,2]),meta:{kind:'face'}})
 const batch={material:'office',matrices:new Float32Array(matrix),colors:rgb,bounds:[0,0,0,1,-1,-1,-1,1,1,1]}
 const writer=new StaticWorldCompiler(identity)
 writer.addCell('parcel/2',[{...batch,geometry:makeMesh()}],{door:1},[new Float64Array([1e-11,.602])])
 writer.addCell('parcel/1',[{...batch,geometry:makeMesh()},{...batch,geometry:'unit',bounds:null}])
 const world=openStaticWorld(writer.finish(),identity)
 assert.equal(world.validate(),3)
 assert.deepEqual(world.counts,{batches:3,cells:2,geometries:1,instances:3})
 assert.deepEqual([...world.keys()],['parcel/2','parcel/1'])
 const a=world.readCell('parcel/2'),b=world.readCell('parcel/1')
 assert.equal(a.meta.door,1)
 assert.equal(a.batches[0].geometry,b.batches[0].geometry)
 assert.deepEqual([...a.batches[0].bounds],batch.bounds)
 assert.deepEqual(a.extras[0],new Float64Array([1e-11,.602]))
 assert.equal(b.batches[1].geometry,'unit')
 assert.equal(b.batches[1].bounds,null)
 assert.equal(b.batches[1].start,1)
 assert.deepEqual(world.geometry(a.batches[0].geometry).index,makeMesh().index)
 const wrong=makeMesh()
 wrong.index[1]=100
 assert.throws(()=>writer.addCell('invalid',[{...batch,geometry:wrong}]),/index/)
 assert.throws(()=>writer.addCell('invalid',[{...batch,geometry:'@1'}]),/reserved/)
})
