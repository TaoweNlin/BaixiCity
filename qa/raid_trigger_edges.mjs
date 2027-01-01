// Unit boundaries independent of rendering, driven by the simulation clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {Space} from '@arcforge2/physics'
import {loadout} from '../game/tps/loadout.js'
import {makeTrigger,switchSeconds} from '../game/tps/trigger.js'
import {makeTrace} from '../game/tps/trace.js'

function setup(weapon=loadout[0],q=null){
 const s={weapon,id:weapon.id,draw:1,prop:{root:new Group()},cover:q,swap:-1,reload:-1}
 const gun=makeTrigger(s)
 const press=()=>{gun.down();gun.up()}
 return {s,gun,press,tick:(dt=1/60)=>gun.tick(dt,{side:0})}
}
const post=()=>({mode:'post',face:{key:'a'},box:{active:true},exposure:0,ready:false})
const discarded=s=>{assert.ok(!s.fireIntent&&!s.queuedShot&&!s.trigger.pending&&!s.trigger.buffered&&!s.trigger.burst)}
for(const action of ['swap','reload'])test(action+' buffers precisely one new edge for the last 100 ms of all five weapons',()=>{
 for(const w of loadout)for(const hz of [30,60,120])for(const lead of [.150,.1005,.100,.083,.016]){
   const {s,gun,press,tick}=setup(w)
   s[action]=1-lead/(action==='swap'?switchSeconds:w.cycle)
   press();press()
   if(lead>.1){discarded(s);continue}
   assert.ok(s.queuedShot&&s.trigger.buffered&&s.trigger.pending)
   for(let i=0;i<Math.ceil(lead*hz);i++)tick(1/hz)
   s[action]=-1
   assert.ok(s.fireIntent)
   let rounds=0
   while(s.fireIntent&&rounds<6){gun.consume(w.clip-++rounds);tick(1/hz)}
   assert.equal(rounds,w.burst||1)
   discarded(s)
 }
})
test('abort, obstruction, interrupted action, transfer, face replacement, down and pause invalidate old shots',()=>{
 const actions=[
   ({gun})=>gun.reset(),({gun})=>gun.clear(),({gun})=>gun.cancel(),
   ({s})=>s.id='09',({s})=>s.cancelTrigger('transfer'),
   ({s})=>s.cover=null,({s})=>s.cover=post(),({s})=>s.cover.face={key:'b'},
   ({s})=>s.cover.box.active=false,({s})=>s.cover.mode='release',({s})=>s.cover.mode='rush',
   ({s})=>s.cover.mode='corner',({s})=>s.cover.auto=1,
   ({s})=>s.downed=true,({s})=>s.raid={active:true,playing:false}
 ]
 for(const cancel of actions)for(const type of ['tap','burst','hold']){
   const ctx=setup(loadout[type==='burst'?1:0],post()),{s,gun,press,tick}=ctx
   if(type==='hold')gun.down()
   else press()
   if(type==='burst')gun.consume(29)
   assert.ok(s.fireIntent)
   cancel(ctx);tick()
   discarded(s)
 }
})
test('a short blind press lasts for acquisition, then expires, with no indefinite burst after tracking',()=>{
 const {s,gun,press,tick}=setup(loadout[1],post())
 press();tick(.626);assert.ok(s.fireIntent)
 s.cover.face={key:'a'};tick(.01);assert.ok(s.fireIntent)
 gun.consume(29);assert.equal(s.trigger.burst,2)
 tick(.19);discarded(s)
 press();tick(.84);discarded(s)
 s.sighted=true;press();gun.aimUp();discarded(s)
 s.cover.exposure=1;gun.down();s.coverTracking=true;gun.up();discarded(s)
})
test('holding a traverse never promotes a released click to a delayed shot',()=>{
 const {s,gun,tick,press}=setup(loadout[4],post())
 press();s.cover.auto=1;tick();discarded(s)
 press();tick();discarded(s)
 gun.down();tick();assert.ok(s.fireIntent&&!s.queuedShot)
 s.cover.auto=0;tick();assert.ok(s.fireIntent)
 gun.consume(14);discarded(s)
})
test('auto continues only under pressure, queued taps cannot survive a new manual reload',()=>{
 const {s,gun,press,tick}=setup()
 gun.down();gun.consume(0);gun.reload(true)
 assert.ok(s.fireIntent&&!s.queuedShot)
 gun.up();discarded(s)
 press();gun.reload(false);discarded(s)
 gun.down();gun.reload(false);discarded(s)
 gun.down();gun.consume(0);gun.reload(true)
 s.reload=.6;tick();gun.clear();discarded(s)
})
test('the final world transform can veto alignment, even when the pose reports ready',()=>{
 const {s,gun}=setup()
 const holder=new Group()
 holder.add(s.prop.root)
 const axis=new Vector3(0,0,1)
 assert.equal(gun.aligned(axis),false)
 s.weaponAligned=true
 assert.equal(gun.aligned(axis),true)
 holder.rotation.y=3*Math.PI/180
 assert.equal(gun.aligned(axis),false)
 assert.ok(Math.abs(s.trigger.boreDeg-3)<.0001)
 s.weaponTolerance=4;assert.equal(gun.aligned(axis),true)
 holder.scale.z=0;assert.equal(gun.aligned(axis),false)
})

test('a wide blind round strikes the near face, never the target behind it',()=>{
 // Reproduce the long 36 rifle's sampled cone at the end of a high wall.
 const box={id:'panel',x:0,y:0,z:0,w:3.92,d:2.82,h:2.28},space=new Space()
 space.addBox(box).ref=box
 const lens={eye:new Vector3(-3.8,1.61,2.3),axis:new Vector3(1,0,0),
     right:new Vector3(0,0,1),up:new Vector3(0,1,0)}
 const s={id:'36',cover:{box},raid:{active:true,trace:(o,v)=>({
   distance:75,point:o.clone().addScaledVector(v,75),target:'behind'
 })}}
 const trace=makeTrace({world:{combatSpace:space}},null,lens,s)
 trace.muzzle.set(-1.281,1.487,1.572)
 const dx=-.069377306,dy=.026968993
 assert.equal(trace.resolve().hit.target,'behind')
 assert.equal(trace.resolve(dx,dy).blocked,true)
 const hit=trace.resolve(dx,dy,true)
 assert.ok(hit.wall&&hit.obstruction&&!hit.blocked&&!hit.hit)
 assert.equal(hit.body,box)
 assert.ok(Math.abs(hit.point.z-1.412)<1e-5)
 assert.ok(hit.muzzle.distanceTo(hit.point)>2)
 trace.muzzle.z=1.418
 assert.equal(trace.resolve(dx,dy,true).blocked,true)
})

test('traversal keeps pressure only, never a released click or an old burst',()=>{
 for(const weapon of loadout)for(const exit of ['held','release','swap','down','pause','stop','aborted']){
   const {s,gun,tick}=setup(weapon)
   s.traversal={kind:'vault',phase:.25,lock:true}
   gun.down();tick()
   discarded(s)
   if(exit==='release')gun.up()
   if(exit==='swap')s.id='new'
   if(exit==='down')s.downed=true
   if(exit==='pause')s.raid={active:true,playing:false}
   if(exit==='stop')gun.reset()
   if(exit==='aborted')s.traversal.cancel=.55
   s.traversal.lock=false;tick()
   if(exit==='held'){
      assert.ok(s.held&&s.fireIntent&&!s.queuedShot)
      gun.up();tick()
   }
   discarded(s)
 }
 const {s,gun,tick}=setup(loadout[1])
 gun.down();gun.consume(29);assert.equal(s.trigger.burst,2)
 s.traversal={kind:'evade',lock:true};tick()
 s.traversal=null;tick()
 discarded(s)
})
test('a deliberate held shot can follow manual travel but cannot outlive a release',()=>{
 const {gun,s,tick}=setup(loadout[0],{...post(),edge:1.8})
 gun.down();tick();gun.middle()
 assert.ok(s.held&&s.fireIntent&&!s.queuedShot)
 s.cover.edge=.61;tick()
 assert.ok(s.fireIntent)
 gun.up();tick()
 discarded(s)
})
