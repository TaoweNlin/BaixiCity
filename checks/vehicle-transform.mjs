// Production 17.1-to-18.0 vehicle migration fixture. Pure Node; no GPU.
import * as T from 'three'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {ModeSequence,AeroWing} from '@arcforge2/vehicles'
import {createTransformVehicle} from '../assets/fleet/transform/index.js'
import {createCourse,trial} from '../game/fleet/zhuxi/course.js'
import {Sequence} from '../game/fleet/zhuxi/sequence.js'
import {forwardSpeed,carryFraction,flarePath} from '../game/fleet/zhuxi/momentum.js'
const digest=()=>createHash('sha256')
const add=(h,values)=>{
 for(const n of values)assert.ok(Number.isFinite(n))
 h.update(Buffer.from(Float64Array.from(values,n=>Math.round(n*1e9)).buffer))
}
const env={root:{position:{x:3000,z:750},rotation:{y:0}},size:{w:2,l:4,h:1}}
const ring={land:{islands:[]},boats:{root:{children:[]}},marina:{root:{position:{x:0,z:0}},ferry:env,yacht:env}}
const a={},events={note:()=>{},sound:()=>{}},world={near:()=>({boxes:[]}),clear:()=>true,cast:()=>null,dynamic:[]}
const camera={view:{},reset(){},aim(){},read(){}},look={cam:new T.PerspectiveCamera(40,16/9,.1,1000),night:0}
const hero={root:new T.Group(),resetDynamics(){},driver:{city:{}}}
const zx=createCourse({a,hero,world,camera,look,scene:new T.Scene(),events,gestures:{update(){}},ferry:{boats:[]},ring})
const model=zx.model,geometry=digest(),motion=digest(),frames=digest(),path=digest()
assert.equal(Sequence,ModeSequence)
assert.ok(zx.seq instanceof ModeSequence)
assert.ok(model.aero instanceof AeroWing)
assert.throws(()=>createTransformVehicle({mode:9}),RangeError)
let meshes=0,verts=0,triangles=0
model.root.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry
 meshes++;verts+=g.attributes.position.count;triangles+=g.index.count/3
 geometry.update(o.material.name)
 for(const k of [g.index,...Object.keys(g.attributes).sort().map(name=>g.attributes[name])]){
   const ar=k.array
   geometry.update(Buffer.from(ar.buffer,ar.byteOffset,ar.byteLength))
 }
})
let locks=0
const changes=[[0,1],[0,2],[1,2],[1,0],[2,1],[2,0]]
for(const hz of [30,60,120]){
 const dt=1/hz
 for(const [src,dst] of changes){
   const seq=new Sequence(src),v0=src===2?41.4:src===1?21.7:14.3
   assert.ok(seq.select(dst))
   const flare=flarePath(4.9,-3.1,seq.duration)
   let v=v0,clicks=0
   for(let k=0;k<hz*3&&!seq.locked;k++){
     const carry=carryFraction(seq,false,0)
     v=forwardSpeed(v,dt,seq,dst,src===1,.45,true,false,false,carry)
     if(seq.advance(dt))clicks++
     add(motion,[v,seq.t,seq.water,seq.road,seq.air,seq.click,seq.raise,flare(seq.t)])
     if(hz===60&&(k%9===0||seq.locked)){
       model.pose({speed:v,time:k*dt,water:seq.water,air:seq.air,plant:seq.road,steer:.147,roll:.089,power:.724,travel:v*k*dt,spin:k*.34})
       model.root.updateMatrixWorld(true)
       model.root.traverse(o=>{if(o.isMesh||o.userData.channel)add(frames,[+o.visible,...o.matrixWorld.elements])})
     }
   }
   assert.equal(clicks,1)
   assert.ok(seq.locked&&seq.target===dst)
   locks+=clicks
 }
}
const partial=new Sequence(0)
for(const target of [1,2,1,0]){
 const before=[partial.water,partial.air]
 assert.ok(partial.select(target))
 assert.deepEqual([partial.water,partial.air],before)
 partial.advance(.283)
}
const signed=digest()
for(const surface of [0,1,2]){
 const seq=new Sequence(surface)
 let speed=surface===2?64:31
 for(let i=0;i<240;i++){
   const reverse=i>=115&&speed<.39,brake=i>=52&&i<202,boost=i>=205
   const settle=i/60
   speed=forwardSpeed(speed,1/60,seq,surface,surface===1,boost?.91:0,boost,brake,reverse,carryFraction(seq,false,settle))
   add(signed,[speed])
   if(i===198)assert.ok(speed<0)
 }
}
const brakes=signed.digest('hex')

globalThis.document={body:{dataset:{}}}
for(const [src,dst] of changes){
 const sea=src===1&&dst===2||src===2&&dst===1,v0=12.6
 const yaw=Math.PI/2
 trial[src]={x:-180,z:sea?368:14,yaw,y:src===2?17:0}
 zx.start(src);zx.state.speed=v0
 Object.assign(a,{vx:v0,vy:0,vz:0,speed:v0})
 zx.select(dst)
 for(let k=0;k<300;k++){
   const x=a.x,z=a.z
   zx.step(1/60,{side:.07*Math.sin(.053*k),fwd:k<50?.38:0,sprint:k<15})
   const {state:q,seq:s}=zx
   add(path,[a.x,a.y,a.z,a.yaw,q.speed,q.steer,q.roll,q.pitch,q.vertical,s.t,s.air,s.water])
   assert.ok(Math.abs(Math.hypot(a.x-x,a.z-z)*60-Math.abs(q.speed))<1e-5)
   if(s.locked&&s.target===dst)break
 }
 assert.equal(zx.seq.target,dst)
 assert.equal(zx.seq.locked,true)
}
delete globalThis.document
const got={brakes,meshes,verts,triangles,locks,geometry:geometry.digest('hex'),motion:motion.digest('hex'),poses:frames.digest('hex'),course:path.digest('hex')}
// Original 17.1 positions and velocities are rounded to 1e-9, raw vertex
// attributes and triangle order hashed without quantization or tolerance.
assert.deepEqual(got,{
 "brakes": "7384f1e6dc9251bc657c75384a30d3b932f03060ab7867292708c5fc1e29d853",
 "meshes": 505,
 "verts": 543311,
 "triangles": 422620,
 "locks": 18,
 "geometry": "532adcbee44a46a071220af37f76cdca305bf9983cfb2aabe4f8ffb7cb5f153b",
 "motion": "96797471c6011f346c4f8c84da41458a5605c0216c472983f9df86d1ec707f8b",
 "poses": "4d0714ed330c5469ded7d85c7ddafd48621abc66f0731bad6043b633f3b10656",
 "course": "5d919e85efcfee80364a49aaed1e2299b632d892707d17624075ac3c60f83836"
})
let released=0
model.root.traverse(n=>{if(n.isMesh)n.geometry.addEventListener('dispose',()=>released++)})
model.dispose()
model.dispose()
assert.ok(released>0&&released===meshes)
assert.equal(model.root.parent,null)
console.log('AF2 vehicle parity passed for',meshes,'meshes,',verts,'vertices,',triangles,'triangles,',locks,'transforms, six course changes, coasting, braking and reverse.')
