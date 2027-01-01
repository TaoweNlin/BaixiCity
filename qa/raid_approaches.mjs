import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {makeArena,makeNavigator} from '../game/raid/core/arena.js'
import {makeQuay} from '../game/raid/quay/index.js'
import {point,X0,Z0,LENGTH,WIDTH,FLOOR,apronPlan} from '../game/raid/quay/plan.js'
import {byStation,reinforcement} from '../game/raid/tactics.js'
import {makeCover} from '../game/raid/core/cover.js'
import {stations} from '../game/raid/cover/range.js'
const q=makeQuay()
const arena=makeArena({},q.solids,{west:X0,east:X0+LENGTH,north:Z0-WIDTH/2,south:Z0+WIDTH/2,y:FLOOR})
arena.enter()
const nav=makeNavigator(arena)
test('training stations enter their labelled faces and clear a real corner',()=>{
 for(const [i,{start}] of stations.entries()){
   const s={active:true,draw:1,shoulder:1,reload:-1,swap:-1},view={yaw:start.yaw,pitch:0}
   const a={...start,vx:0,vz:0,speed:0,turn:0},c=makeCover({arena,a,view,s})
   const step=(n,side=0)=>{for(let j=0;j<n;j++)c.update(1/60,{side,fwd:0,sprint:false})}
   step(2);c.toggle();step(72)
   const q=c.held
   assert.equal(q.mode,'post')
   assert.equal(q.box.id,['quay.a.stop','quay.a.substation','quay.packing.1'][i])
   assert.equal(q.face.members.length,i===2?2:1)
   assert.equal(q.exposure,0)
   step(66,-1);step(20)
   const before=a.yaw
   assert.equal(c.offer.kind,'corner')
   c.action();step(96)
   assert.ok(c.held.mode==='post'&&Math.abs(Math.cos(a.yaw-before))<.01&&arena.clear(a.x,a.z,.312))
 }
})
test('B07 / activation only from the accessible side of each switch',()=>{
 for(const p of [apronPlan.link,apronPlan.winch]){
   for(const d of [.476,.932,1.32]){
     const pose=point(p.s-d,p.r)
     assert.ok(byStation(pose,p)&&arena.clear(pose.x,pose.z,.336))
   }
   for(const pose of [point(p.s+.23,p.r),point(p.s-.49,p.r+1.83),point(p.s-1.77,p.r)])assert.ok(!byStation(pose,p))
 }
})
test('B07 / on-time, jammed, delayed and emergency patrols all progress once',()=>{
 for(const zone of [0,1]){
   const q={zone,remaining:1,wave:0,entered:6}
   const healthy=reinforcement(q,{sentAt:14},14)
   const lost=reinforcement(q,{lostAt:13},14)
   assert.equal(healthy.reason,'called')
   assert.ok(lost.reason==='lost'&&lost.in-healthy.in>=3)
   assert.equal(reinforcement(q,{sentAt:12,lostAt:13},14).reason,'called')
   assert.equal(reinforcement(q,{phase:'calling'},13),null)
   assert.equal(reinforcement(q,{phase:'interrupted'},30).reason,'relief')
   q.remaining=0
   assert.ok(reinforcement(q,{lostAt:6},7).in<4)
   q.extraAt=16;assert.equal(reinforcement(q,{sentAt:7},10),null)
   q.extraAt=0;q.wave=1;assert.equal(reinforcement(q,{sentAt:7},20),null)
 }
})
test('B07 / sight opens continuously, support and person routes change once, reset reverses the lift',t=>{
 const cargo=q.lift.box,west=point(15.51,cargo.r),east=point(20.536,cargo.r)
 const passage=()=>arena.freePath(west.x,west.z,east.x,east.z,.359)
 const blocked=h=>!!arena.segment(new Vector3(west.x,FLOOR+h,west.z),new Vector3(east.x,FLOOR+h,east.z),0)
 const grid=()=>nav.route(west,east)
 for(let trial=0;trial<2;trial++){
   assert.ok(cargo.active&&!passage()&&blocked(.37)&&blocked(1.65)&&!blocked(4.1))
   assert.ok(arena.coverGraph.owners.has(cargo))
   assert.ok(grid().length>1)
   assert.ok(q.lift.raise()&&!q.lift.raise())
   arena.sync(true)
   const rev=arena.revision
   assert.ok(!arena.coverGraph.owners.has(cargo))
   const unlock={}
   for(let i=1;i<155;i++){
     q.tick(1/60,i/60);arena.sync()
     if(!blocked(.37)&&!unlock.low)unlock.low=i
     if(!blocked(1.65)&&!unlock.high)unlock.high=i
     if(passage()&&!unlock.walk)unlock.walk=i
     assert.equal(blocked(.37),cargo.lift<=.37)
     assert.equal(blocked(1.65),cargo.lift<=1.65)
     assert.equal(passage(),cargo.lift>=1.926)
     assert.equal(blocked(cargo.lift+1.27),true)
   }
   t.diagnostic(JSON.stringify(unlock))
   assert.ok(unlock.low<unlock.high&&unlock.high<unlock.walk)
   assert.equal(arena.revision,rev+1)
   assert.equal(grid().length,1)
   assert.ok(!cargo.active&&blocked(4.1)&&!blocked(1.69)&&passage())
   q.reset();arena.sync(true)
 }
})
test.after(()=>q.dispose())
