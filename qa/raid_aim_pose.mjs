// Exercise the live character, both hand solves, the authored sockets, and
// the trigger's final world-space direction check. Each press is a tap.
import assert from 'node:assert/strict'
import {Euler} from 'three'
import {s,hero,step,equip,dispose,V} from '../output/wallmotion/harness.mjs'
import {makeTrigger} from '../game/tps/trigger.js'
import {arsenal} from '../game/tps/loadout.js'
import {makeTrace} from '../game/tps/trace.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {makeSolids} from '../game/raid/quay/plan.js'
import {stations} from '../game/raid/cover/range.js'
import {wallContact} from '../game/tps/clearance.js'
import {stanceProfile} from '../game/raid/cover/profile.js'
const controls=makeTrigger(s)
const dt=1/60
const direction=()=>V(0,0,1).applyEuler(new Euler(-s.pitch,s.yaw,0,'YXZ'))
function settle({reserve=.7,sprint=0,aim=0,pitch=0,yaw=0,wall=0}={}){
 controls.reset()
 s.weapon=arsenal[s.id]
 Object.assign(s,{sprint,fireReserve:reserve,swap:-1,fire:aim,aim,sighted:!!aim,
    cover:null,wallBlend:wall,yaw,pitch,grounded:true,speed:sprint*5,forward:sprint*5})
 controls.tick(dt,{side:0})
 step({},54,dt)
}
function frame(){
 const p=hero.pose,prop=s.prop
 const ready=controls.aligned(direction())
 const stock=prop.stock.clone().applyQuaternion(prop.root.quaternion).add(prop.root.position)
 const right=p.contacts[0].centre.distanceTo(prop.root.position),left=p.contacts[1].gap
 for(const [i,c] of p.contacts.entries()){
   const arm=i?p.o:p.a
   assert.ok(Math.abs(arm.sh.distanceTo(c.elbow)-hero.grip.upper)<.0005)
   assert.ok(Math.abs(c.elbow.distanceTo(c.wrist)-hero.grip.lower)<.0005)
 }
 return {ready,deg:s.trigger.boreDeg,stock:stock.distanceTo(p.a.sh),right,left,
   a:p.contacts[0].centre.clone(),b:p.contacts[1].centre.clone()}
}
function tap(){
 controls.down(false);controls.up()
 let previous=frame(),speed=0,miss=0
 for(let i=1;i<16;i++){
   controls.tick(dt,{side:0});controls.prepare(dt,1.5,0)
   s.fire+=(1-s.fire)*(1-Math.exp(-dt*28))
   s.sprint*=Math.exp(-dt*15)
   step({speed:s.sprint*5,forward:s.sprint*5},1,dt)
   const pose=frame()
   speed=Math.max(speed,pose.a.distanceTo(previous.a)/dt,pose.b.distanceTo(previous.b)/dt)
   miss=Math.max(miss,pose.right,pose.left)
   if(pose.ready&&s.sprint<=.22){
     assert.ok(s.fireIntent,'tap expired before discharge '+s.id+' '+i)
     return {steps:i,angle:pose.deg,stock:pose.stock,miss,speed}
   }
   previous=pose
 }
 throw Error('could not lift '+s.id)
}
function posts(){
 let worst=0
 for(const low of [true,false])for(const side of [1,-1])for(const blind of [true,false]){
   const profile=low?stanceProfile.low:stanceProfile.high
   const cover={weight:1,height:low?1.063:2.4,low,side,facing:side,slide:0,peek:blind?0:1,
     blind:+blind,exposure:1,dist:profile.offset,edge:low?2:profile.reach+(blind?stanceProfile.blindInset:0),
     port:low?'top':'side'}
   step({cover,aim:cover.peek,fire:1,pitch:0,yaw:0,weaponTolerance:blind?4:2.5},12)
   assert.ok(!s.coverBreach&&s.weaponAligned&&controls.aligned(direction()),s.id+' wall '+[low,side,blind])
   worst=Math.max(worst,s.trigger.boreDeg)
 }
 return worst
}
function travel(index){
 const a={...stations[index].start,vx:0,vz:0,vy:0,speed:0,phase:0,grounded:true,mode:'idle'}
 const world={near:()=>arena.space},view={yaw:a.yaw,pitch:.022}
 const arena=makeArena(world,makeSolids(),{west:696,east:818,north:86,south:118,y:.32})
 arena.enter()
 const ctrl=makeCover({a,s,view,arena}),lens={right:V(),axis:V()}
 const trace=makeTrace({world,a,hero},{trace:()=>null},lens,s)
 settle()
 let last,rotation=0,locked=0,free=0,contact=0
 function run(n,exit=false){
  for(let i=0;i<n;i++){
    ctrl.update(dt,{fwd:+exit,side:0,sprint:exit})
    const c=s.cover
    hero.root.position.copy(a);hero.root.rotation.y=a.yaw
    lens.right.set(-Math.cos(a.yaw),0,Math.sin(a.yaw))
    lens.axis.set(Math.sin(a.yaw),0,Math.cos(a.yaw))
    const clearance=c&&(c.mode==='post'||c.mode==='corner')?0:trace.clearance()
    s.wallBlend+=(clearance-s.wallBlend)*(1-Math.exp(-dt*(clearance>s.wallBlend?31:21)))
    const p=step({actorX:a.x,actorZ:a.z,heading:a.yaw,speed:a.speed,side:-a.vz,
      turn:a.turn,forward:a.vx,sprint:c?.flight||+exit})
    const root=s.prop.root
    if(last)rotation=Math.max(rotation,root.quaternion.angleTo(last)*180/Math.PI)
    last=root.quaternion.clone()
    for(const [j,hand] of p.contacts.entries()){
      const weight=p.humanTask.lock[j]
      if(weight>.95)locked=Math.max(locked,hand.gap)
      else if(weight===0)free=Math.max(free,hand.gap)
    }
    if(c?.weight>.001){
      const wall={direction:c.side,edge:c.edge,dist:c.dist,height:c.height,lateral:c.port==='side'||!c.low}
      contact=Math.max(contact,wallContact(s.prop.shell,root.position,root.quaternion,wall))
    }
  }
 }
 ctrl.toggle();run(90)
 assert.ok(ctrl.held?.mode==='post')
 if(index===0){ctrl.action();assert.ok(ctrl.held.mode==='rush');run(145)}
 else run(25,true)
 ctrl.detach(true)
 hero.root.rotation.y=0;hero.root.position.set(0,0,0)
 step({sprint:0,wallBlend:0,speed:0,side:0,turn:0,forward:0},26)
 assert.ok(rotation<18&&locked<.003&&free>.03&&contact<.001,JSON.stringify({index,rotation,locked,free,contact}))
 return {rotation,locked,free,contact}
}
try{
 for(const id of ['02','08','09','36','41']){
   await equip(id)
   settle();const ready=tap()
   settle({reserve:.36});const relaxed=tap()
   settle({sprint:1,reserve:.36});const sprint=tap()
   settle({aim:1,pitch:.115,yaw:-.187});const ads=tap()
   assert.ok(ready.angle<.51&&ready.miss<.003,id+' ready '+JSON.stringify(ready))
   assert.ok(ads.steps===1&&ads.angle<.01,id+' aimed '+JSON.stringify(ads))
   assert.ok(sprint.steps>ready.steps&&sprint.steps<=12)
   if(id==='02')assert.ok(ready.steps>=3&&ready.steps<=4)
   settle({aim:1,wall:1})
   assert.equal(s.weaponAligned,false)
   settle({aim:1})
   step({yaw:-.73,pitch:.61})
   assert.equal(s.weaponAligned,false)
   step({},14)
   assert.ok(s.weaponAligned&&controls.aligned(direction()))
   const cover=posts()
   const transit=id==='02'||id==='36'?[travel(0),travel(1)]:null
   console.log(JSON.stringify({id,ready,relaxed,sprint,ads,cover,transit},(k,v)=>typeof v==='number'?+v.toFixed(5):v))
 }
}finally{dispose()}
