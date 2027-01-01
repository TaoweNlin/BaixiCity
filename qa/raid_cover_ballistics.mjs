import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Group} from 'three'
import {makeTrace} from '../game/tps/trace.js'
import {makeArena} from '../game/raid/core/arena.js'
import {capsule} from '../game/raid/core/capsule.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const panel=(id,x,y,z,w,h,d)=>({id,x,y,z,w,h,d,kind:'low',cover:true,active:true})
const config={west:-30,east:30,north:-30,south:30,y:0}
export function bench(bodies,prop=null){
 const world={},hero={root:new Group()},a=V()
 const arena=makeArena(world,bodies,config);arena.enter()
 const lens={eye:V(-.71,1.477,-1.76),axis:V(0,0,1),right:V(-1),up:V(0,1)}
 const range={trace:()=>null}
 const state={id:'02',cover:{weight:1,face:{members:[{box:bodies[0]}]}},prop:prop??{
   root:new Group(),muzzle:V(0,0,.78),stock:V(0,0,-.25),casing:V(0,0,.055)}}
 if(!prop)state.prop.root.position.set(-.28,1.238,.16)
 const trace=makeTrace({world,a,hero},range,lens,state)
 return {state,trace,lens,arena,range}
}
test('ray enters a moving forearm between joints, including the parallel and degenerate cases',()=>{
 const hull={a:V(0,1,-.4),b:V(0,1,.4),size:.07}
 assert.ok(Math.abs(capsule(V(-1,1,0),V(1),hull)-.93)<1e-7)
 assert.equal(capsule(V(0,1,.13),V(0,0,1),hull),0)
 assert.ok(Math.abs(capsule(V(0,1,-1),V(0,0,1),hull)-.53)<1e-7)
 hull.b.copy(hull.a)
 assert.ok(Math.abs(capsule(V(0,1,-1),V(0,0,1),hull)-.53)<1e-7)
 assert.equal(capsule(V(-1,2,0),V(1),hull),Infinity)
})
test('the stock is behind a thin post even when the muzzle, sight and receiver are clear',()=>{
 const wall=panel('lip',-.28,0,.036,.18,2.4,.051)
 const {trace,state,arena}=bench([wall])
 trace.preview()
 assert.equal(state.obstruction,'barrel')
 assert.equal(state.cover.clearGun,false)
 assert.equal(state.cover.barrel,'lip')
 wall.active=false;arena.sync();trace.preview()
 assert.equal(state.cover.clearGun,true)
 assert.equal(state.blocked,false)
})
test('an oblique shot cannot exit through a different member of a continuous wall',()=>{
 const rail=panel('rail',.9,0,.5,1.88,1.7,.26)
 const tip=panel('tip',-.244,0,1.19,.28,1.68,.11)
 const {trace,state}=bench([rail,tip])
 state.cover.face.members.push({box:tip})
 trace.preview()
 assert.equal(state.cover.clearGun,true)
 assert.equal(state.blocked,true)
 assert.equal(state.obstruction,'muzzle')
})
test('a sight trained into the current wall does not let an offset barrel shoot around it',()=>{
 const lip=panel('screen',-.715,0,.603,.118,1.85,.126)
 const {trace,state}=bench([lip])
 trace.preview()
 assert.equal(state.cover.clearGun,true)
 assert.equal(state.blocked,true)
})
test('a remote crate intercepts the muzzle ray even when the camera sees a target',()=>{
 const lip=panel('side',.98,0,.63,1.9,2.11,.186)
 const crate=panel('wood',-.36,0,2.84,.195,1.8,.23)
 crate.kind='crate'
 const {trace,state,range,arena}=bench([lip,crate])
 const target={id:'centre'}
 range.trace=(from,dir,max)=>{
   const distance=(10-from.z)/dir.z
   if(distance>max||distance<0)return null
   return {target,distance,point:from.clone().addScaledVector(dir,distance)}
 }
 trace.preview()
 const shot=trace.resolve()
 assert.equal(shot.body,crate)
 assert.equal(shot.material,'wood')
 assert.equal(shot.hit,null)
 assert.ok(shot.obstruction)
 assert.equal(state.blocked,false)
 crate.active=false;arena.sync()
 trace.preview()
 const clean=trace.resolve()
 assert.equal(clean.hit.target,target)
 assert.ok(clean.point.distanceTo(V(-.71,1.477,10))<.00001)
 assert.ok(clean.muzzle.distanceTo(V(-.28,1.238,.94))<.00001)
 assert.ok(clean.dir.x<0&&clean.dir.y>0)
})