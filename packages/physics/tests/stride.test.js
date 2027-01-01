import test from 'node:test'
import {capsules} from '../src/human/contact.js'
import assert from 'node:assert/strict'
import {makeSkeleton,humanProfile,createStrideMotor,admissible,envelopes} from '../src/index.js'

const neutral={forward:0,side:0,up:0,turn:0,pace:.3}
test('an articulated response conserves segment lengths and the loaded shoe after an impulse',()=>{
 const rig=makeSkeleton(humanProfile()),motor=createStrideMotor(rig),d=rig.profile
 const start=rig.zeros()
 start[1]=d.neutral-.025
 for(const s of ['R','L']){
    const {byName:B}=rig
    start[B['thigh'+s].first]=.236
    start[B['shin'+s].first]=.478
    start[B['foot'+s].first+1]=-.242
 }
 admissible(rig,start);rig.fk(start)
 const contacts=['R','L'].map(s=>{
    const b=rig.byName['foot'+s]
    return {body:b.id,position:b.pos.clone(),rotation:b.q.clone(),weight:4380,orient:395,support:true}
 })
 const lo=rig.zeros(),hi=rig.zeros()
 let flex=0
 for(let i=0;i<90;i++){
    const q=motor.solve(start.slice(),contacts,1/60,i===2?{...neutral,up:42,side:11}:neutral)
    envelopes(rig,q,lo,hi)
    q.forEach((v,j)=>assert(v>=lo[j]-1e-6&&v<=hi[j]+1e-6))
    flex=Math.max(flex,Math.abs(q[1]-start[1]))
    for(const c of contacts){
       const b=rig.byName[c.body]
       assert(b.pos.distanceTo(c.position)<.0003)
       assert(Math.abs(b.pos.distanceTo(b.parent.pos)-d.shin)<1e-7)
       assert(Math.abs(b.parent.pos.distanceTo(b.parent.parent.pos)-d.thigh)<1e-7)
    }
 }
 assert(flex>.0004&&flex<.06)
 assert(Math.abs(motor.q[1]-start[1])<.0001)
 assert(Math.abs(motor.mass.mass-d.mass)<.06)
})
test('reset forgets the motion of the last path, including the previous inertial frame',()=>{
 const rig=makeSkeleton(humanProfile()),motor=createStrideMotor(rig)
 const q=rig.zeros();q[1]=.914
 const sample=()=>motor.solve(q.slice(),[],1/60,neutral).slice()
 const first=sample()
 motor.solve(q.slice(),[],1/60,{...neutral,forward:18,turn:50})
 const impulse=motor.goal.slice()
 assert.notDeepEqual(impulse,q)
 motor.reset()
 assert.deepEqual(sample(),first)
})

test('a two-link gaze keeps its combined comfort cone and does not rescale the cervical chain',()=>{
 const rig=makeSkeleton(humanProfile()),motor=createStrideMotor(rig)
 const {neck,head,chest}=rig.byName
 const q=rig.zeros(),rad=Math.PI/180
 q[1]=rig.profile.neutral-.04
 for(const hz of [30,60,120]){
    motor.reset()
    for(const s of [1,-1,1]){
       q[neck.first]=s*30*rad;q[head.first]=s*43*rad
       q[neck.first+1]=-19*rad;q[head.first+1]=8*rad
       for(let i=0;i<hz*.37;i++){
          motor.solve(q.slice(),[],1/hz,neutral)
          assert.ok(head.q.angleTo(chest.q)<=51*rad)
          assert.ok(Math.abs(head.pos.distanceTo(neck.pos)-head.offset.length())<1e-7)
       }
    }
 }
})
test('a rocker contact is applied at the tread when a tool occupies both hands',()=>{
 const rig=makeSkeleton(humanProfile()),motor=createStrideMotor(rig)
 const {footR:foot,thighR:hip}=rig.byName,q=rig.zeros()
 q[1]=rig.profile.neutral-.074;q[hip.first]=.395
 q[rig.byName.shinR.first]=.791;q[foot.first+1]=-.396
 rig.fk(q)
 const origin=foot.pos.clone(),rotation=foot.q.clone(),local=rig.profile.sole[2].clone()
 const point=local.clone().applyQuaternion(rotation).add(origin)
 const cloud=rig.profile.sole
 const normal=origin.clone().set(0,1,0),floor=origin.y+Math.min(...cloud.map(v=>v.y))
 const contact={body:foot.id,position:point,local,weight:14100,scale:[1,0,1]}
 const f={body:foot.id,position:origin,rotation,weight:151,orient:15,contact,support:true,
   plane:{cloud,normal,height:floor,strength:46200,unilateral:false}}
 const hands=['handR','handL'].map(id=>({body:id,position:rig.byName[id].pos.clone(),weight:100}))
 for(let i=0;i<48;i++){
   q[1]=rig.profile.neutral-.074+.009*Math.sin(i*.14)
   motor.solve(q.slice(),[f,contact,...hands],1/60,neutral)
   const focus=local.clone().applyQuaternion(foot.q).add(foot.pos)
   assert.ok(Math.hypot(focus.x-point.x,focus.z-point.z)<.0004)
   const height=foot.pos.y+Math.min(...cloud.map(v=>v.clone().applyQuaternion(foot.q).y))
   assert.ok(Math.abs(height-floor)<.0005)
 }
})

test('a guided object translates with its grip without applying the palm rotation twice',()=>{
 const rig=makeSkeleton(humanProfile()),q=rig.zeros()
 q[1]=rig.profile.neutral
 rig.fk(q)
 const contacts=capsules(rig)
 for(const side of ['R','L']){
    const wrist=rig.byName['hand'+side],fore=rig.byName['fore'+side]
    const guidance=wrist.q.clone().identity()
    const grip=wrist.pos.clone().set(0,-.038,0)
    const handle=rig.point(wrist,grip)
    const middle=wrist.pos.clone().lerp(fore.pos,.64)
    const centre=middle.clone().sub(handle)
    centre.x+=.025
    const item={body:wrist.id,at:grip,guidance,mass:0,clearance:1,shapes:[
        {from:centre,to:centre,radius:.019,only:new Set([fore.id])}
    ]}
    const rows=()=>{
       const hits=[]
       contacts((a,p,n,g,b,other,load)=>{
         if(load&&g<0)hits.push([a.id,b.id,g,other.clone()])
       },item,true)
       return hits
    }
    const near=rows()
    assert.ok(near.length)
    for(const [a,b,g,p] of near){
       assert.equal(a,fore.id);assert.equal(b,wrist.id)
       assert.ok(p.distanceTo(handle)<1e-8)
    }
    guidance.setFromAxisAngle(middle.clone().set(0,0,1),Math.PI)
    assert.equal(rows().length,0)
    guidance.identity();item.clearance=0
    assert.equal(rows().length,0)
 }
})
