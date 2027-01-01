import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry,CylinderGeometry,ExtrudeGeometry,Shape } from 'three'
import { PassIndexPool, ShadowIndexPool } from '../src/shadow-index.js'
import { SceneStreams } from '../src/geometry.js'

function pack(g) {
  const attr=g.attributes.position
  const out=new Float32Array(attr.count*8)
  for(let j=0;j<attr.count;j++){
    out.set([attr.getX(j),attr.getY(j),attr.getZ(j),17+j,j/13,j/71,-j,.7],8*j)
  }
  return out
}
function bits(bytes,v) {
  return new Uint32Array(bytes.buffer,bytes.byteOffset+v*32,3)
}
function check(pool,geometry) {
  const vertex=geometry.attributes.position.count
  const source=pack(geometry)
  const original=geometry.index?.array??Uint32Array.from({length:vertex},(_,i)=>i)
  const result=pool.compile(source,original,vertex)
  assert(result)
  assert.equal(result.index.constructor,original.constructor)
  assert.equal(result.index.length,original.length)
  for(let i=0;i<original.length;i++)assert.deepEqual(bits(source,result.index[i]),bits(source,original[i]))
  return result
}
test('bit-exact caster positions preserve topology, draw offsets and ordering on hard seams',()=>{
  const pool=new ShadowIndexPool()
  assert.equal(check(pool,new BoxGeometry(1,2,3)).merged,16)
  check(pool,new CylinderGeometry(.1,.12,1,12))
  const shape=new Shape()
  shape.moveTo(0,0);shape.lineTo(1,0);shape.lineTo(2,1);shape.lineTo(.1,2);shape.closePath()
  check(pool,new ExtrudeGeometry(shape,{bevelSegments:2}))
  const raw=new Uint32Array(8*7+1),u=raw.subarray(1)
  u[8]=0x80000000;u[16]=0x7fc00008;u[24]=0x7fc00009;u[32]=0x7fc00008
  const arr=new Uint16Array([0,1,2,3,4,5])
  assert.deepEqual(pool.compile(u,arr,7).index,new Uint16Array([0,1,2,3,2,0]))
  assert.equal(pool.compile(u,new Uint16Array([0,1,8]),7),null)
  assert.equal(pool.compile(u,new Uint16Array([0,1,2]),7),null)
  assert.equal(pool.compile(u,arr,7,31),null)
})
test('bounded hash table resists collisions and arbitrary non-power-of-two meshes',()=>{
  const pool=new ShadowIndexPool({minReuse:0})
  for(let n=4;n<=4096;n+=37){
    const raw=new Uint32Array(8*n)
    for(let j=0;j<n;j++){
      const k=j%Math.floor(n*.74)
      raw.set([k*67108864,k*16777216,k*524288],8*j)
    }
    const index=Uint32Array.from({length:n},(_,i)=>n-1-i)
    const alt=pool.compile(raw,index,n)
    assert(alt)
    for(let i=0;i<n;i++)assert.deepEqual(bits(raw,alt.index[i]),bits(raw,index[i]))
  }
})
function stub(pool){
  const d={createBuffer({size}){
    const bytes=new ArrayBuffer(size)
    return {size,bytes,getMappedRange(){return bytes},unmap(){},destroy(){this.destroyed=true}}
  },queue:{writeBuffer(buffer,offset,src){new Uint8Array(buffer.bytes).set(new Uint8Array(src.buffer,src.byteOffset,src.byteLength),offset)}}}
  return Object.assign(Object.create(SceneStreams.prototype),{d,materials:{passIndices:pool,indexStages:{shadow:2,shell:4},shadowPolicy:7},
    geo:new Map(),geoBytes:0,pack:{pack},useIndirect:true,viewBinds:[{}, {}, {}],commands:{buffer:{}},indirectDraws:0})
}
test('static upload, dynamic version change and teardown keep recorded bindings valid',()=>{
  const pool=new ShadowIndexPool({maxBytes:72}),owner=stub(pool),g=new BoxGeometry(1,1,1)
  const mesh=owner.resources(g)
  assert.equal(pool.stats.bytes,72)
  assert.equal(owner.geoBytes,mesh.vb.size+mesh.ib.size)
  const page=mesh.passIndex
  assert.equal(page.ib,mesh.ib)
  assert.equal(page.ib.size,144)
  assert.equal(page.offset,72)
  assert.deepEqual(page.ib.bytes.slice(0,72),g.index.array.buffer)
  assert.notDeepEqual(page.ib.bytes.slice(0,72),page.ib.bytes.slice(72))
  const key=page.ib
  const second=new BoxGeometry()
  assert.equal(owner.resources(second).passIndex,null)
  g.attributes.position.setX(6,.33)
  g.attributes.position.needsUpdate=true
  assert.equal(owner.resources(g),mesh)
  assert.equal(page.ib,key)
  assert.deepEqual(page.ib.bytes.slice(0,72),page.ib.bytes.slice(72))
  g.attributes.position.needsUpdate=true
  owner.resources(g)
  assert.equal(pool.stats.invalidated,1)
  second.dispose();g.dispose()
  assert(key.destroyed)
  assert.equal(owner.geoBytes,0)
  assert.equal(pool.stats.bytes,0)
  assert.equal(pool.stats.meshes,0)
})
test('shared geometry changes index only for static shadows, never masked, moving or compiled draws',()=>{
  const pool=new ShadowIndexPool(),owner=stub(pool),g=new BoxGeometry(),geo=owner.resources(g)
  const pass={log:[],setPipeline(value){this.current=value},setBindGroup(){},setVertexBuffer(){},
   setIndexBuffer(value,fmt,region=0,size=0){this.ib=value;this.region=region;this.size=size},
   drawIndexedIndirect(buffer,offset){this.log.push([this.current,this.ib,offset,this.region,this.size])},
   drawIndexed(count,n,start){this.log.push([this.current,this.ib,start,this.region,this.size])}}
  const draw=(index,indexStages,shadowLayers)=>({index,geo,n:1,shadows:true,start:0,length:36,mat:{indexStages,shadow:'original',surface:'color',coverageDepth:'depth',shadowLayers}})
  const groups=[draw(0,6,['a','b','c']),draw(1,0,null),draw(2,0,null),draw(3,2,['a','b','c'])]
  owner.record(pass,'shadow',2,groups)
  assert.deepEqual(pass.log,[['c',geo.ib,60,72,72],['original',geo.ib,160,0,72],['original',geo.ib,260,0,72],['c',geo.ib,360,72,72]])
  pass.log.length=0
  owner.record(pass,'shell',0,groups)
  assert.deepEqual(pass.log.map(a=>a[3]),[72,0,0,0])
  pass.log.length=0
  owner.useIndirect=false
  owner.record(pass,'shadow',1,groups)
  assert.deepEqual(pass.log.map(a=>a[3]),[72,0,0,72])
  owner.useIndirect=true
  pass.log.length=0
  owner.record(pass,'opaque',2,groups)
  for(const [p,ib,,offset] of pass.log){assert.equal(ib,geo.ib);assert.equal(p,'color');assert.equal(offset,0)}
  pass.log.length=0
  const compiled=geo.compiled={vb:geo.vb,ib:{},format:geo.format}
  owner.record(pass,'shadow',1,groups)
  for(const [,ib] of pass.log)assert.equal(ib,compiled.ib)
  g.dispose()
})
test('different stage layouts may require extra attributes and aligned Uint16 slices',()=>{
  const normal=new PassIndexPool({minReuse:0,preserveWords:[3]})
  const uv=new PassIndexPool({minReuse:0,preserveWords:[4,5]})
  const packed=new Uint32Array(32)
  packed[3]=99;packed[11]=98;packed[19]=99;packed[27]=98
  packed[4]=7;packed[12]=7;packed[20]=6;packed[28]=8
  const idx=new Uint16Array([0,1,2])
  assert.deepEqual(normal.compile(packed,idx,4).index,new Uint16Array([0,1,0]))
  assert.deepEqual(uv.compile(packed,idx,4).index,new Uint16Array([0,0,2]))
  assert.throws(()=>new PassIndexPool({preserveWords:[-1]}),RangeError)
  const owner=stub(normal),g=new BoxGeometry()
  const page=normal.prepare(owner,g,packed,idx,4)
  assert.equal(page.offset,8)
  assert.deepEqual(new Uint16Array(page.ib.bytes),new Uint16Array([0,1,2,0,0,1,0,0]))
  normal.invalidate(owner,page)
  assert.deepEqual(new Uint16Array(page.ib.bytes),new Uint16Array([0,1,2,0,0,1,2,0]))
  page.ib.destroy();normal.forget(page);g.dispose()
})
