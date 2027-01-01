// CPU-only audit. Samples the surveyed thresholds, checks packing against
// an independent WGSL-equivalent evaluator and exercises the real Frame
// with a host buffer spy. No graphics device or browser is opened.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDirectLightingWGSL} from '@arcforge2/lighting'
import {createDisplayWGSL} from '@arcforge2/post'
import {DistrictLight} from '../game/pipeline/district-light.js'
import {volumes,bevels} from '../game/pipeline/district-palettes.js'
import {arrival} from '../game/estuary/xinghua/arrival.js'
import {Frame} from '../game/renderer/native/frame.js'
import {lighting} from '../game/renderer/native/lighting.js'
import {tone} from '../game/renderer/native/display.js'
import {headerSize,cellSize} from '../game/pipeline/district-shader.js'

const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<=eps,a+' != '+b)
const location=(x,y,z)=>({x,y,z})
const places=[
 ['xinghua',arrival.x,1.6,arrival.z],['bookshop',456.078,1.6,-37.113],
 ['market',407.089,1.6,-86.732],['inlet',215,5.1,64],
 ['coast',-458.8,1.6,70.81],['coast',1185.537,1.6,-64.862],
 ['harbour',683.917,1.6,22.639],['forest',-221.28,28,-805.49],
 ['forest',-718,314,-2247],['forest',3112,447,-2629],
 ['cbd',1716,1.6,-906.574],['cbd',1619,1.6,-1402],
 ['city',1716,860,-964]
]
const r=new DistrictLight()
const phases=['day','gold','night']
for(const [id,x,y,z] of places){
  for(const phase of phases){
    const sample=r.sample(x,y,z,phase)
    assert.equal(sample.dominant,id,[x,y,z]+' '+phase)
    near(sample.neutral+Object.values(sample.weights).reduce((a,b)=>a+b,0),1)
    for(const key of ['sky','ground','local','lows','highs']){
      assert.ok(sample[key].every(g=>g>.8&&g<1.3),key)
    }
  }
}
for(const [x,z] of [[445,-43],[454.527,-49]]){
  const q=r.sample(x,1.6,z)
  near(q.weights.bookshop,.5)
  near(q.weights.xinghua,.5)
}
assert.equal(r.sample(445.6,1,-24.3).weights.bookshop,undefined)
assert.equal(r.sample(468.1,1.6,-48.31).weights.bookshop,undefined)
assert.equal(r.sample(457,4.4,-35.61).weights.bookshop,undefined)
assert.equal(r.sample(457,.04,-35.61).dominant,'bookshop')
assert.ok(r.sample(1716,613,-964).weight<.15)
const city=r.sample(1716,1.6,-964,'day')
assert.ok(city.sky[2]>city.sky[0])
const room=r.sample(456,1.6,-37,'day')
assert.ok(room.ground[0]>room.ground[2]&&room.direct<1)
assert.notEqual(room.local[0],r.sample(456,1.6,-37,'night').local[0])
assert.ok(r.sample(456,1.6,-37,'day',1).direct>room.direct)

// Sample the binary uniform, independent of the CPU shape evaluator.
function packedLight(data,x,y,z){
  const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  let remaining=1
  const gains=Array(10).fill(1)
  for(let j=0;j<data[2];j++){
    const i=headerSize+j*cellSize
    const [x0,z0,x1,z1,e,top,end,base]=data.subarray(i,i+8)
    let d=Math.min(x-x0,z-z0,x1-x,z1-z)
    if(data[i+19]>.5)for(let b=20;b<headerSize;b+=4)d=Math.min(d,x*data[b]+z*data[b+1]+data[b+2])
    const amount=ramp(-e,e,d)*ramp(base-.5,base,y)*(1-ramp(top,end,y))*remaining*data[i+15]
    const offsets=[11,8,9,10,12,13,14,16,17,18]
    offsets.forEach((off,k)=>gains[k]+=data[0]*amount*data[i+off])
    remaining-=amount
  }
  return gains
}
let checked=0,peakDelta=0,maxActive=0
for(const phase of phases){
  const field=new DistrictLight()
  for(const route of [
    t=>[441+t*30,1.6,-43],t=>[454.527,1.6,-53+t*34],t=>[446+t*14,1.6,-24.4],
    t=>[456,1.6+t*4,-37],t=>[1716,1+t*790,-964],
    t=>[443,1.6,-196+t*343],t=>[-889+1433*t,1.6,57]
  ]){
    let last
    for(let i=0;i<=480;i++){
      const [x,y,z]=route(i/480)
      const data=field.prepare(location(x,y,z),phase,1/60,.34)
      const sample=field.sample(x,y,z,phase,.34)
      const expected=[sample.direct,...sample.sky,...sample.ground,...sample.local]
      const packed=packedLight(data,x,y,z)
      expected.forEach((v,j)=>near(packed[j],v,2e-5))
      assert.ok(data.every(Number.isFinite))
      assert.equal(field.used,headerSize+data[2]*cellSize)
      maxActive=Math.max(maxActive,data[2])
      if(last)peakDelta=Math.max(peakDelta,...packed.map((v,j)=>Math.abs(v-last[j])))
      last=packed
      checked++
    }
  }
}
assert.ok(peakDelta<.03,peakDelta)
assert.equal(headerSize,20+bevels.length*4)
assert.equal(r.data.length,headerSize+cellSize*volumes.length)

// Time and observer response converge with a fixed time constant, not a
// fixed amount per frame. A cut to another district picks up its look now.
const origin=location(441,1.6,-43),door=location(450,1.6,-43)
function walk(fps){
 const f=new DistrictLight()
 f.prepare(origin,'day',0)
 let last=0
 for(let i=0;i<fps;i++){
   const d=f.prepare(door,'night',1/fps)
   assert.ok(d[3]>=last&&d[3]-last<=.21)
   last=d[3]
 }
 const settled=f.data[headerSize+11]
 near(settled+1,f.sample(450,1.6,-43).direct,.0002)
 assert.ok(last>.998)
 f.prepare(location(1716,1.6,-964),'night',1/fps)
 near(f.data[3],0)
 near(f.data[4]+1,f.sample(1716,1.6,-964).lows[0],.0002)
 return last
}
near(walk(30),walk(144))
r.tune('bookshop',{weight:.3,direct:.857,lows:[1.08,1,.95]},'night')
near(r.sample(450,1.6,-43,'night').weights.bookshop,.3)
near(r.sample(450,1.6,-43,'day').weights.bookshop,1)
assert.throws(()=>r.tune('bookshop',{direct:.87,local:[NaN,1,1]}))
assert.throws(()=>r.tune('bad-id',{weight:0}))
assert.throws(()=>r.tune('market',{unknown:1}))
near(r.sample(450,1.6,-43,'day').direct,room.direct)
r.reset('bookshop')
near(r.sample(450,1.6,-43,'night').weights.bookshop,1)
r.settings.regionLight=0
assert.deepEqual(r.sample(450,1.6,-43).sky,[1,1,1])
assert.notEqual(r.sample(450,1.6,-43).contrast,1)
r.settings.regionGrade=0
assert.deepEqual(r.sample(450,1.6,-43).lows,[1,1,1])
r.settings.regionLight=1
assert.notDeepEqual(r.sample(450,1.6,-43).sky,[1,1,1])

// Verify generated binding slots, neutral standalone engine and ordering.
for(const [source,binding] of [[tone,13],[lighting,24]]){
 const slot=source.match(new RegExp('@binding\\('+binding+'\\)','g'))
 assert.equal(slot?.length,1)
 assert.match(source,/var<uniform> district:DistrictField/)
}
for(const channel of ['sky','ground','direct','local'])assert.ok(lighting.includes('*region.'+channel))
assert.ok(!createDisplayWGSL().includes('DistrictField'))
assert.ok(!createDirectLightingWGSL().includes('DistrictField'))
assert.ok(tone.indexOf('gradeLinear(exposed')<tone.indexOf('textureSampleLevel(cube'))
assert.ok(tone.includes('if(z<1.e-9){return c;}'))

const writes=new Map(),destroyed=new Set()
const device={createBuffer:info=>({...info,destroy(){destroyed.add(this)}}),
 queue:{writeBuffer(buffer,offset,data,start=0,count=data.length){
   assert.equal(offset,0);assert.ok(count*4<=buffer.size)
   writes.set(buffer,data.slice(start,start+count))
 }}}
const cam=new T.PerspectiveCamera(54,1,.058,13980)
cam.position.set(441,1.6,-43)
const prefs={shadows:true,ao:true,gi:true,reflections:true,bloom:true,debug:0,regionLight:1.35,regionGrade:.6}
const frame=new Frame(device,new T.Scene(),cam,prefs,'high')
frame.prepare(640,360,1,2048)
assert.deepEqual(Array.from(frame.data.subarray(252)),[1,1,1,0])
assert.equal(writes.get(frame.uniform).length,256)
assert.equal(writes.get(frame.districtUniform).length,frame.regions.used)
near(writes.get(frame.districtUniform)[0],1.35)
near(writes.get(frame.districtUniform)[1],.6)
const sky=frame.data.slice(152,163)
prefs.parallax=prefs.layers=prefs.shadows=false
prefs.regionLight=prefs.regionGrade=0
frame.prepare(640,360,1.016,2048)
assert.deepEqual(Array.from(frame.data.subarray(252)),[0,0,0,0])
assert.deepEqual(frame.data.slice(152,163),sky)
assert.equal(frame.regions.data[0],0)
assert.equal(frame.regions.data[1],0)
frame.dispose()
assert.ok(destroyed.has(frame.districtUniform)&&destroyed.has(frame.uniform))
console.log(JSON.stringify({places:places.length,phases,checked,peakDelta,maxActive,bytes:r.data.byteLength}))
