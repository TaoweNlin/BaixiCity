import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3 as V} from 'three'
import {createStepPlanner,createReference,projectHuman,readHuman} from '../src/index.js'
import {humanProfile,makeSkeleton,createHumanDriver,admissible} from '@arcforge2/physics'
function make(options={}){
 const d=humanProfile(options)
 const plan=createStepPlanner(d),body=createHumanDriver(d,createReference)
 const k=body.rig,B=k.byName,m=body.sim
 const drive=(goal,env,dt=1/60)=>body.step(h=>plan.plan(goal,h,m.record),dt,env)
 return {plan,body,k,B,m,d,drive}
}
const diff=(a,b)=>Math.max(...Array.from(a,(v,i)=>Math.abs(v-b[i])))
test('anatomical projection and inverse agree for the full shoulder, radial roll and wrists',()=>{
 const k=makeSkeleton(humanProfile()),q=k.zeros()
 for(let j=0;j<28;j++){
   for(let i=3;i<q.length;i++)q[i]=1.16*Math.sin(11.514*i+.309*j)
   q[1]=.742
   for(const side of ['L','R']){
     q[k.joint('shin'+side,'flex')]=j*.083
     q[k.joint('fore'+side,'flex')]=.033+j*.081
     q[k.joint('arm'+side,'flex')]=.14+j*.081
   }
   admissible(k,q);k.fk(q)
   const p=projectHuman(k,q,{})
   const rev=readHuman(k,p)
   assert.ok(diff(q,rev)<1e-6,'inverse drift '+diff(q,rev))
 }
})
test('30/60/120 Hz input paths produce the same physical state at common timestamps',()=>{
 let ref
 for(const hz of [30,60,120]){
   const {drive,k,m}=make()
   const timeline=[]
   for(let j=0;j<hz*4;j++){
      if(j===hz)m.push('chest',new V(5,0,7))
      drive(j<hz?{}:j<hz*2?{crouch:.88}:j<hz*3?{heading:1.42}:{heading:0},{},1/hz)
      if((j+1)%(hz/30)===0)timeline.push(m.state.q.slice())
      assert.ok(k.byName.pelvis.pos.y>.37&&m.record.assist.length()===0)
   }
   if(!ref)ref=timeline
   for(let j=0;j<ref.length;j++)assert.ok(diff(ref[j],timeline[j])<1e-7)
 }
})
test('one planner retargets three builds without per-action bone offsets',()=>{
 for(const d of [
    {mass:46,thigh:.407,shin:.411,upper:.241,lower:.228,hip:.078,shoulder:.117},
    {mass:57,thigh:.438,shin:.469,upper:.251,lower:.255,hip:.083,shoulder:.1215},
    {mass:73,thigh:.473,shin:.495,upper:.296,lower:.281,hip:.102,shoulder:.153}
 ]){
    const {drive,plan,k,m,B}=make(d)
    for(const [goal,length] of [[{},38],[{crouch:.82},89],[{},74],[{heading:1.21},176],[{},198],
      [{side:'L',target:new V(d.shoulder+.088,d.shin+d.thigh+.465,.418)},133],[{},155]]){
       for(let j=0;j<length;j++){
          drive(goal,{})
          assert.ok((m.record.plan?.rootResidual||0)<1e-6)
          assert.ok(m.motor.slice(0,6).every(v=>v===0))
          assert.ok(B.pelvis.pos.y>.415&&k.com.length()<2.1)
          for(const t of ['L','R']){
             assert.ok(Math.abs(B['shin'+t].pos.distanceTo(B['foot'+t].pos)-d.shin)<1e-6)
             assert.ok(Math.abs(B['arm'+t].pos.distanceTo(B['fore'+t].pos)-d.upper)<1e-6)
          }
       }
    }
    assert.ok(plan.travel>=2)
    assert.ok(Math.abs(m.record.normal-9.81*d.mass)<8)
 }
})
test('pressure shifts under asymmetric loads, and motor limits share a contact solution',()=>{
 const {m,k,B,drive}=make()
 const hand=(side,mass)=>({body:'hand'+side,mass,at:new V(0,-.068,.01)})
 const goal={hands:{R:{position:new V(-.201,1.292,.452)},L:{position:new V(.201,1.292,.452)}}}
 for(let t=0;t<100;t++)drive(goal)
 const values=[]
 let saturated=0
 for(const [l,r] of [[0,3.5],[3.5,0],[5,5]]){
   for(let t=0;t<131;t++){
      drive(goal,{load:[hand('L',l),hand('R',r)]})
      if(m.record.plan?.saturated)saturated++
      for(let i=6;i<k.dims;i++)assert.ok(Math.abs(m.motor[i])<=m.controller.capacity[i]+1e-6)
   }
   values.push(m.record.pressure.x)
   assert.ok(Math.abs(m.record.normal-(57+l+r)*9.81)<4)
 }
 assert.ok(values[0]<values[1]-.004)
 m.push('chest',new V(6.3,0,9.1))
 for(let t=0;t<85;t++){
    drive(goal,{load:[hand('L',5),hand('R',5)]},1/120)
    if(m.record.plan?.saturated)saturated++
    assert.ok(m.motor.subarray(0,6).every(v=>v===0))
    assert.ok(B.pelvis.pos.y>.42)
 }
 assert.ok(saturated>0)
})