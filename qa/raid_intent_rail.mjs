import assert from 'node:assert/strict'
import {test} from 'node:test'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {makeSolids,markers,point} from '../game/raid/quay/plan.js'
import {stanceProfile as P} from '../game/raid/cover/profile.js'
import {wallPoint} from '@arcforge2/gameplay'
import {openSide,home,port,available} from '../game/raid/cover/field.js'

function fixture({hz=60,low=false,aim=true,people=[],solids=makeSolids(),spawn=low?markers.start:point(5.31,6.17)}={}){
 const arena=makeArena({},solids,{west:696,east:818,north:86,south:118,y:.32})
 const a={...spawn,speed:0,grounded:true,vx:0,vz:0,vy:0,phase:0,mode:'idle'}
 const view={yaw:a.yaw,pitch:0}
 const notes=[],cancels=[]
 const s={shoulder:1,held:false,sighted:false,queuedShot:false,draw:1,reload:-1,swap:-1,cancelTrigger:r=>cancels.push(r)}
 const c=makeCover({arena,a,view,s,people,notice:n=>notes.push(n)})
 function run(frames=1,controls={}){
   const input={side:0,fwd:0,sprint:false,...controls}
   for(let i=0;i<frames;i++){
     const {x,z}=a
     c.update(1/hz,input)
     assert.ok(arena.clear(a.x,a.z,.309),'actor overlaps a solid')
     assert.ok(Math.hypot(x-a.x,z-a.z)<7.2/hz,'root teleported')
     if(c.held?.auto){
       assert.equal(c.held.cross.phase,'move')
       assert.ok(!c.held.ready,'gun opened during crossing')
     }
   }
 }
 c.toggle();run(hz*1.36)
 const q=c.held
 assert.equal(q.mode,'post');assert.equal(q.low,low)
 if(aim){s.sighted=true;run(hz)}
 const down=()=>c.side('shoulderDown'),up=()=>c.side('shoulderUp')
 const confirm=()=>{down();run(Math.ceil((q.cross?.hold??P.shoulderHold)*hz));up()}
 return {arena,a,s,q,c,notes,cancels,people,run,down,up,confirm}
}
for(const hz of [30,60,120]){
 test(hz+' Hz high wall: a tap changes the lens only, explicit hold then crosses once',()=>{
   const {q,c,s,a,run,down,up}=fixture({hz})
   assert.ok(q.ready&&q.side===-1)
   const {x,z}=a
   const before=Math.ceil(P.shoulderHold*hz)-1
   down();run(before)
   assert.ok(q.cross.progress>.8&&q.cross.progress<1)
   assert.ok(q.cross.anchor.z>z+2.6&&q.cross.remaining>2.6)
   assert.equal(q.auto,0)
   up();up();run(hz)
   assert.equal(s.shoulder,1)
   assert.equal(q.side,-1);assert.equal(q.facing,-1)
   assert.ok(Math.hypot(a.x-x,a.z-z)<1e-5,'tap moved the actor')
   down();run(before);down();run(1)
   assert.equal(q.auto,1)
   assert.equal(q.cross.dir,1)
   up();run(2.1*hz)
   assert.ok(q.ready&&q.peek>.99&&q.side===1&&q.edge<.06)
   assert.equal(q.cross,null);assert.equal(q.auto,0)
   assert.equal(s.shoulder,1)
   assert.ok(a.z-z>2.7)
   c.side('shoulder');run(hz)
   assert.ok(q.side===1&&s.shoulder===-1)
   down();run(hz*2.5);up();run(hz*.5)
   assert.ok(q.side===-1&&s.shoulder===-1&&q.ready)
   assert.ok(Math.hypot(a.x-x,a.z-z)<.003)
 })
 test(hz+' Hz low wall: holding Q cannot travel or turn a high peek into a side port',()=>{
   const {q,s,a,run,down,up}=fixture({hz,low:true})
   assert.equal(q.port,'top')
   const {x,z}=a,side=q.side
   down();run(hz);up();run(hz*.8)
   assert.equal(q.side,side);assert.equal(s.shoulder,-side)
   assert.ok(q.port==='top'&&q.ready)
   assert.ok(Math.hypot(a.x-x,a.z-z)<.001)
 })
}
test('guarded move stays sheltered and can still turn a corner with E',()=>{
 const {q,c,s,run,confirm}=fixture({aim:false})
 const f=q.face
 confirm()
 assert.equal(q.auto,1)
 for(let i=0;i<107;i++){run();assert.ok(!q.ready&&!q.exposure)}
 assert.ok(q.side===1&&q.edge>.38&&q.edge<.41&&s.shoulder===1)
 assert.equal(c.offer?.kind,'corner')
 c.action();run(94)
 assert.ok(q.face!==f&&q.mode==='post'&&!q.cross)
})
test('guarded move can acquire aim safely at the opposite end',()=>{
 const {q,s,run,confirm}=fixture({aim:false})
 confirm();run(21);s.sighted=true;run(103)
 assert.ok(q.ready&&q.peek>.99&&q.side===1)
})
test('Q, release, swap, reload, knockdown, walk and sprint all revoke a committed order',()=>{
 for(const cause of ['second','release','aim','reload','swap','downed','manual','sprint','detach']){
   const {q,c,s,cancels,run,down,up,confirm}=fixture()
   confirm();run(43)
   assert.ok(q.auto&&q.along<0)
   let controls={}
   if(cause==='second'){down();up()}
   if(cause==='release')c.side('shoulderCancel')
   if(cause==='aim')s.sighted=false
   if(cause==='reload')s.reload=.2
   if(cause==='swap')s.swap=.1
   if(cause==='downed')s.downed=true
   if(cause==='manual')controls.side=-1
   if(cause==='sprint')controls={sprint:true,side:1}
   if(cause==='detach')c.toggle()
   run(1,controls)
   assert.equal(q.auto,0,cause)
   assert.equal(q.cross,null,cause)
   assert.deepEqual(cancels,['transfer'],cause)
   run(64,controls)
   if(cause==='sprint'||cause==='detach')assert.equal(c.held,null)
   else assert.ok(q.along<.3,cause+' continued moving')
   if(cause==='manual')assert.ok(q.along< -1.2&&q.ready)
 }
})
test('a cancelled hold and its delayed keyup do not leak into the next post',()=>{
 const {s,c,q,down,up,run}=fixture()
 const side=s.shoulder
 down();run(13);c.side('shoulderCancel');up();run(29)
 assert.ok(!q.auto&&!q.cross&&!q.shoulderHeld&&s.shoulder===side)
 down();run(9);c.toggle();run(23);s.sighted=false;c.toggle();run(85);up()
 assert.ok(c.held!==q&&!c.held.auto&&s.shoulder===side)
})
test('dropping aim during the preview or after picking it up in transit cancels travel',()=>{
 for(const aiming of [true,false]){
   const {s,q,down,up,run,confirm}=fixture({aim:aiming})
   if(aiming){down();run(11)}
   else{confirm();run(9);s.sighted=true;run(5)}
   s.sighted=false;run(36);up();run(36)
   assert.ok(!q.cross&&!q.auto&&!q.shoulderHeld&&q.along<0)
 }
})
test('the route is refused for occupants before and after confirmation',()=>{
 const people=[]
 const {s,q,notes,confirm,down,run,up}=fixture({people})
 const m={alive:true,...wallPoint(q.face,.7,q.radius)}
 people.push(m)
 down();run(6);assert.equal(q.cross.reason,'occupied')
 run(20);up()
 assert.ok(!q.auto&&!q.cross&&notes.length===1&&q.side===s.shoulder)
 m.alive=false;confirm();run(24)
 assert.ok(q.auto)
 m.alive=true;run()
 assert.ok(!q.auto&&!q.cross&&notes.length===2)
})
test('a newly sealed muzzle or a destroyed support invalidates a pending order',()=>{
 for(const destroyed of [false,true]){
   const solids=makeSolids()
   const seal={id:'seal',x:703.21,z:110.881,y:.32,w:1.6,d:.62,h:2.4,yaw:0,cover:false,active:false}
   solids.push(seal)
   const {q,c,run,down,up,arena}=fixture({solids})
   down();run(8)
   if(destroyed)q.box.active=false
   else seal.active=true
   arena.sync()
   run(21);up();run(48)
   assert.ok(!q.auto&&!q.cross)
   if(destroyed)assert.equal(c.held,null)
   else assert.ok(c.held&&q.along< -1.2)
 }
})

test('the player can still select a lens during manual movement without arming a later route',()=>{
 const {q,s,down,up,run}=fixture({aim:false})
 down();run(6,{side:-1});run(20);up();run(22)
 assert.equal(q.side,-1);assert.equal(s.shoulder,1);assert.equal(q.auto,0)
})
test('a rail beyond normal transfer range cannot accept a crossing order',()=>{
 const machine=makeSolids().find(m=>m.id==='quay.a.substation')
 const long={...machine,x:708,z:102,d:18}
 const {q,down,up,run,notes}=fixture({solids:[long],spawn:point(8.5,-8.45)})
 const initial=q.along
 down();run(8)
 assert.equal(q.cross.reason,'far')
 assert.equal(q.cross.hold,P.longHold)
 run(120);up()
 assert.ok(!q.cross&&!q.auto&&q.ready&&notes.length===1)
 assert.ok(Math.abs(q.along-initial)<.002)
})
test('both directions of every usable high wall at the real pier are swept before and during transfer',t=>{
 const arena=makeArena({},makeSolids(),{west:696,east:818,north:86,south:118,y:.32})
 const edges=arena.coverGraph.edges.filter(f=>!f.low&&openSide(arena,f,1)&&openSide(arena,f,-1))
 const tally={short:0,long:0,blocked:0,unavailableStart:0}
 for(const f of edges)for(const dir of [-1,1]){
   const start=home(f)*dir
   if(!available(arena,f,start)){tally.unavailableStart++;continue}
   const a={...wallPoint(f,start,P.high.offset),yaw:f.yaw,y:.32,vx:0,vz:0,speed:0,phase:0,grounded:true}
   const s={shoulder:dir,held:false,sighted:false,queuedShot:false,draw:1,reload:-1,swap:-1}
   const c=makeCover({arena,a,view:{yaw:a.yaw,pitch:0},s,route:()=>[]})
   const name=f.key+' / '+dir
   function run(n){
     for(let i=0;i<n;i++){
       const {x,z}=a
       c.update(1/60,{side:0,fwd:0,sprint:false})
       assert.ok(arena.clear(a.x,a.z,.309),name+' overlaps a solid')
       assert.ok(Math.hypot(a.x-x,a.z-z)<7.2/60,name+' teleported')
       if(c.held?.auto)assert.ok(!c.held.ready,name+' can fire while moving')
     }
   }
   c.toggle();run(72);s.sighted=true;run(65)
   const q=c.held
   assert.ok(q?.face===f&&q.ready&&q.side===dir,name+' cannot acquire start')
   const pos=q.along
   c.side('shoulderDown')
   const r=q.cross,distance=Math.abs(r.along-pos)
   const kind=distance>P.shortRail?'long':'short'
   assert.equal(r.hold,kind==='long'?P.longHold:P.shoulderHold,name)
   run(Math.ceil(r.hold*60)-1)
   assert.ok(q.cross===r&&q.auto===0&&Math.abs(q.along-pos)<.002,name+' moved before confirmation')
   run(1);c.side('shoulderUp')
   if(r.reason){
      run(72)
      assert.ok(!q.cross&&!q.auto&&Math.abs(q.along-pos)<.002,name+' accepted a blocked route')
      tally.blocked++
      continue
   }
   assert.ok(q.auto===-dir&&r.phase==='move',name+' failed to confirm')
   run(Math.ceil((1.63+distance/P.traverse)*60))
   assert.ok(q.ready&&q.side===-dir&&!q.auto&&q.edge<.064,name+' failed to arrive')
   tally[kind]++
 }
 t.diagnostic(JSON.stringify(tally))
 assert.ok(tally.short>0&&tally.long>0&&tally.blocked>0)
})
