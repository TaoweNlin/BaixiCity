import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {SceneStreams} from '../src/geometry.js'
import {fixedInstances} from '../src/traversal.js'
import {sealDrawPage,unsealDrawPage,sealTierPage,unsealTierPage,DrawDirectory} from '../src/resident.js'

function fixture(cached) {
  const writes = [], device = {
    createBuffer: ({size,label}) => ({size,label,getMappedRange: () => new ArrayBuffer(size), unmap(){}, destroy(){}}),
    createShaderModule: () => ({}), createBindGroup: () => ({}),
    createComputePipeline: () => ({getBindGroupLayout: () => ({})}),
    queue: {writeBuffer(b,offset,array,start,length){writes.push([b.label,offset,length])}}
  }
  const pack = {
    pack: g => new Uint8Array(g.attributes.position.count * 32),
    instances: (_m,_c,n) => new Float32Array(n*20)
  }
  const mat={key:'brick',order:0,sort:0,live:true,visible:true,cast:false,reflectable:true}
  const s=new SceneStreams(device,pack,{resolve:()=>mat},null,{}, {bench:true,residentPages:cached,validatePages:true})
  const cam=new T.PerspectiveCamera(60,16/9,.1,900)
  const frame={history:false,quality:'high',width:1080,height:720,eye:cam.position,cam,proj:cam.projectionMatrix,
    prevVP:new T.Matrix4(),planes:Array.from({length:4},()=>new Float32Array(24)),
    settings:{shadows:true},tide:{enabled:false,planes:new Float32Array(24),opt:[1]},uniform:{},roofs:{}}
  const scene=new T.Scene(),src=new T.BoxGeometry()
  const roots=Array.from({length:3},(_,j)=>{
    const g=new T.Group()
    const f=g.userData.afTransit={weight:0,cap:1},band={word:0,flags:4096}
    for(let i=0;i<8;i++){
      const mesh=new T.InstancedMesh(src,mat,i===1?515+i+j:2+i)
      mesh.castShadow=i%2===0
      mesh.receiveShadow=i%3===1
      mesh.userData.afTransit=f;mesh.userData.afBand=band
      g.add(mesh)
    }
    fixedInstances(g)
    sealDrawPage(g)
    scene.add(g)
    return g
  })
  const spare=new T.InstancedMesh(src,mat,1)
  scene.add(spare)
  const read=()=>{
    writes.length=0
    s.collect(scene,frame,{range:{}})
    const table=s.resident?.directory, all=[]
    for(let i=0;i<s.jobCount;i++){
      let job
      if(!table||i<s.pageInfo[0])job=s.jobs.slice(i*8,i*8+8)
      else {
        const cursor=i-s.pageInfo[0]
        let lo=0,hi=s.pageInfo[1]
        while(lo<hi){
          const mid=(lo+hi)>>>1
          if(table.table[4*mid]<=cursor)lo=mid+1
          else hi=mid
        }
        const p=lo*4
        const at=((cursor+table.table[p+1])>>>0)*8
        job=table.slab.slice(at,at+8)
        job[2]+=table.table[p+2];job[7]=table.table[p+3]
        if(!s.pageInfo[2])job[4]&=~8
      }
      const slot=job[2]*20
      all.push([job[0],job[1],...job.slice(3),...s.modelStore.slice(slot,slot+20)])
    }
    return [s.metric.sources,s.metric.active,s.metric.characters, Array.from(s.plans.slice(0,s.batchCount*4)),all.sort((x,y)=>x[0]-y[0])]
  }
  return {s,scene,roots,frame,read,writes}
}

test('resident pages reproduce dynamic GPU jobs, shadows, bands, history and fade intervals',()=>{
 const a=fixture(true),b=fixture(false)
 assert.throws(()=>sealDrawPage(new T.Group()),TypeError)
 for(let t=0;t<56;t++){
   for(const {frame,roots:[x,y,z]} of [a,b]){
     frame.history=t!==0&&t!==27
     frame.tide.enabled=t>=5&&t<25
     x.children[0].userData.afBand.word=t*735
     y.userData.afTransit.weight=t>=3&&t<9?.46:0
     y.userData.afTransit.cap=t===4?.71:1
     x.visible=t!==6&&t!==7
     z.visible=t<11||t>34
     if(t===9)x.children[3].visible=false
     if(t===10)x.children[3].visible=true
     if(t===12)x.children[0].count--
     if(t===14)fixedInstances(x)
     if(t===18)unsealDrawPage(y)
     if(t===19)sealDrawPage(y)
     if(t===21)y.children[2].instanceMatrix.needsUpdate=true
     if(t===25)x.children[0].dispose()
     if(t===26)x.children[0].geometry.dispose()
     if(t===40){y.children[5].layers.set(3);sealDrawPage(y)}
     if(t===44){y.children[5].layers.set(0);sealDrawPage(y)}
     if(t===47){x.children[0].castShadow=false;sealDrawPage(x)}
   }
   assert.deepEqual(a.read(),b.read(),'frame '+t)
   if(t===2||t===55){
      assert.equal(a.s.metric.residentPages,3)
      assert.equal(a.s.metric.residentItems,24)
      assert.equal(a.s.metric.jobBytes,3*16+32)
      assert.ok(!a.writes.some(r=>r[0]==='Resident visibility jobs'))
   }
 }
 a.s.dispose();b.s.dispose()
 assert.equal(a.s.resident.pages.size,0)
})

test('slab reallocation restores untouched pages and falls back cleanly on mask changes',()=>{
 const storage={buffer:{size:32},write(a,n,off){this.last=[...a];this.buffer.size=Math.max(32,off+n*4)},dispose(){}}
 const directory={write(){},dispose(){}}
 const d=new DrawDirectory(storage,directory,1)
 const a=d.reserve(1)
 d.slab[0]=117
 d.add(a,1,0,0)
 d.flush()
 d.clearFrame()
 const b=d.reserve(6)
 d.slab[8*b]=512
 d.add(b,6,0,0)
 d.flush()
 assert.equal(storage.last[0],117)
 assert.equal(storage.last[8*b],512)
 d.free(a,1);assert.equal(d.reserve(1),a)
 d.dispose()
})

test('sealed multi-level clusters retain coverage, camera history, live range and firstInstance order',()=>{
  const a=fixture(true),b=fixture(true)
  for(const h of [a,b]){
    const horizon=new T.BoxGeometry(2,2,2)
    for(const root of h.roots){
      unsealDrawPage(root)
      for(const m of root.children){
        delete m.userData.afBand
        m.castShadow=false
        m.userData.skipTide=true
        m.userData.afForest={first:0,last:1,asset:{horizon,low:m.material}}
      }
      if(h===a)sealTierPage(root)
    }
  }
  let hits=0
  for(let t=0;t<81;t++){
    for(const h of [a,b]){
      h.frame.history=t!==0&&t!==40
      h.frame.tide.enabled=t>25
      const [x,y,z]=h.roots
      x.userData.afTransit.weight=t>10&&t<16?.3:0
      x.visible=t!==19
      y.visible=t<21||t>49
      for(const m of z.children){
        m.castShadow=t>=4&&t<53
        const r=m.userData.afForest
        r.first=t>=8&&t<43?1:0;r.last=t>55?0:1
      }
      if(t===58)x.children[0].dispose()
      if(t===60)x.children[0].geometry.dispose()
      if(t===63){fixedInstances(y);if(h===a)sealTierPage(y)}
      if(t===68)unsealTierPage(z)
    }
    assert.deepEqual(a.read(),b.read(),'frame '+t)
    hits+=a.s.metric.groupedTiers
    assert.equal(b.s.metric.groupedTiers,0)
  }
  assert.ok(hits>850,'tier page hot path executed')
  a.s.dispose();b.s.dispose()
})

test('one optical cut keeps placement pages but clears every temporal reference',()=>{
  const a=fixture(true),b=fixture(false)
  for(let i=0;i<8;i++){
    a.frame.history=b.frame.history=i!==0&&i!==5
    const first=a.s.resident.built
    assert.deepEqual(a.read(),b.read(),'frame '+i)
    if(i===5) {
      assert.equal(a.s.metric.residentItems,24)
      assert.equal(a.s.resident.built,first)
    }
  }
  a.s.dispose();b.s.dispose()
})

test('repeated terrain ranges retain slice order, frame history and exact draw interval through edits',()=>{
 const a=fixture(false),b=fixture(false)
 b.s.reuseStatic=false
 for(const f of [a,b]){
   f.scene.clear()
   const geom=new T.BoxGeometry()
   geom.afSlices=Array.from({length:6},(_,k)=>({start:k*6,count:6,sphere:new T.Sphere(new T.Vector3(k,0,0),3)}))
   const m=new T.Mesh(geom,new T.MeshBasicMaterial())
   f.terrain=m
   f.scene.add(m)
 }
 for(let i=0;i<60;i++){
   for(const f of [a,b]){
     const m=f.terrain
     f.frame.history=i!==0&&i!==42
     f.frame.tide.enabled=i>4&&i<33
     m.receiveShadow=i>6
     m.castShadow=i>7&&i<19
     m.visible=i!==20
     m.position.y=i>=30&&i<=32?.12:0
     m.userData.afBand={flags:2048,word:100+i}
     m.userData.afTransit={cap:i===10?.72:1,weight:i===13?-.18:0}
     if(i===15)m.geometry.setDrawRange(6,12)
     if(i===17)m.geometry.setDrawRange(0,Infinity)
     if(i===23)m.geometry.attributes.position.needsUpdate=true
     if(i===24)m.geometry.attributes.normal.needsUpdate=true
     if(i===27)m.material.visible=false
     if(i===28)m.material.visible=true
     if(i===48)m.geometry.afSlices.reverse()
   }
   assert.deepEqual(a.read(),b.read(),'slice frame '+i)
   if(i===38)assert.equal(a.s.metric.reusedStatic,1)
 }
 a.s.dispose();b.s.dispose()
})
