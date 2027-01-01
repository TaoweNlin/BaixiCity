// node --no-maglev --test --test-concurrency=1 qa/raid_trigger*.mjs
// No renderer or pointer capture. Use the shipped player, mesh transforms,
// posture pipeline, weapon clocks, trace, cover motor and physical colliders.
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene} from 'three'
import {Space} from '@arcforge2/physics'
import {makeCombat} from '../game/tps/combat.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {actor,walkStep} from '../game/client/ground.js'
import {FLOOR,checkpoints,makeSolids} from '../game/raid/quay/plan.js'
import {createInteraction} from '../assets/character/residents/interaction.js'
import {createCityHero} from '../game/actors/city-hero.js'
import {loadout} from '../game/tps/loadout.js'
import {switchSeconds} from '../game/tps/trigger.js'

const ids=loadout.map(w=>w.id),dt=1/60,zero={fwd:0,side:0}
function rig(){
 const hero=createCityHero(),gestures=createInteraction(hero)
 const a=actor()
 const cam=new PerspectiveCamera(60,16/9,.01,250),scene=new Scene()
 const world={combatSpace:new Space(),cast:(a,b,pad)=>world.combatSpace.cast(a,b,{pad}),near:()=>world.combatSpace}
 world.move=(...args)=>world.combatSpace.move(...args)
 const view={pitch:0,yaw:0},rounds=[]
 let now=0
 const g=makeCombat({hero,a,scene,cam,world,look:{},camera:{view},events:{sound(){},note(){}},time:()=>now})
 const s=g.state
 s.raid={active:true,playing:true,weapons:ids,trace(){return null},round(hit){
   assert.equal(s.trigger.phase,'ready');assert.ok(s.trigger.boreDeg<=s.weaponTolerance)
   assert.ok(!s.blocked&&s.weaponAligned&&!s.wallStop&&!s.coverBreach&&!s.coverTracking)
   rounds.push({at:now,axis:s.trigger.boreDeg,kind:hit.body?.kind});return {damage:0}
 }}
 function step(n=1,input=zero){
   while(n--){
     const motion=g.step(dt,input,now+=dt)
     if(!s.raid.cover?.update(dt,motion,input))walkStep(a,motion,dt,world,view.yaw)
     hero.root.position.set(a.x,a.y,a.z);hero.root.rotation.set(0,a.yaw,0,'YXZ')
     g.place(dt)
     gestures.update(dt,{mode:a.mode,clock:s.clock,side:s.side,forward:s.forward,speed:s.speed,turn:a.turn,
          beforeGrip:g.before,afterGrip:g.after})
     g.finish()
   }
 }
 const tap=()=>{g.handle('fireDown');g.handle('fireUp')}
 function until(f,limit=65){
   for(let i=0;i<=limit;i++){if(f())return i;step()}
   assert.fail('Timeout '+s.id+' '+JSON.stringify(s.trigger))
 }
 async function load(id){
   s.raid.weapons=[id,...ids.filter(x=>x!==id)]
   await g.boot();step(91)
 }
 function dispose(){g.exit();g.props.dispose();gestures.dispose();hero.dispose()}
 return {hero,world,a,view,s,g,rounds,load,step,tap,until,dispose}
}

test('live gun poses, firing modes, reload and swap edge windows',async t=>{
 const prior=globalThis.document
 globalThis.document={body:{dataset:{},removeAttribute(){}}}
 const {g,s,a,world,view,rounds,load,step,tap,until,dispose}=rig()
 t.after(()=>{dispose();if(prior)globalThis.document=prior;else delete globalThis.document})
 const report=[]
 for(const w of loadout){
   await load(w.id)
   const count=w.burst||1
   assert.equal(s.draw,1)
   tap()
   const hip=until(()=>s.stamp>0,10)
   const angle=rounds.at(-1).axis
   if(w.id==='02')assert.ok(hip===3||hip===4,'02 hip '+hip)
   step(68)
   assert.equal(s.stamp,count,w.id+' short tap')
   g.handle('aimDown');step(29)
   assert.equal(s.trigger.ready,true,w.id+' ADS')
   g.handle('fireDown');step()
   assert.equal(s.stamp,count+1,w.id+' aimed first tick')
   step(32);g.handle('fireUp');g.handle('aimUp')
   const expected=w.auto?1+Math.floor(32*dt/w.rate):count
   assert.equal(s.stamp,count+expected,w.id+' held')
   g.handle('reload')
   const stamp=s.stamp
   until(()=>(1-s.reload)*w.cycle<=.15,150)
   tap();assert.equal(s.queuedShot,false)
   until(()=>(1-s.reload)*w.cycle<=5*dt)
   g.handle('fireDown');step();g.handle('fireUp')
   assert.equal(s.trigger.buffered,true)
   assert.equal(s.trigger.phase,'wait');assert.equal(s.trigger.reason,'reload')
   until(()=>{if(s.reload<0)return true;assert.equal(s.stamp,stamp);return false})
   const reload=until(()=>s.stamp>stamp,9)
   step(21);assert.equal(s.stamp,stamp+count,w.id+' reload')
   assert.equal(s.queuedShot,false)
   report.push({id:w.id,hip,angle:+angle.toFixed(3),reload})
 }
 for(const w of loadout){
   const stamp=s.stamp
   g.handle(String(s.raid.weapons.indexOf(w.id)+1))
   await g.props.preload(w.id)
   until(()=>s.loading||s.swap>=.5,45)
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(s.id,w.id)
   until(()=>(1-s.swap)*(s.exchange||switchSeconds)<=.15)
   tap();assert.equal(s.queuedShot,false)
   until(()=>(1-s.swap)*(s.exchange||switchSeconds)<=5*dt)
   g.handle('fireDown');step();g.handle('fireUp')
   assert.equal(s.trigger.buffered,true)
   assert.equal(s.trigger.phase,'wait');assert.equal(s.trigger.reason,'swap')
   until(()=>{if(s.swap<0)return true;assert.equal(s.stamp,stamp);return false})
   const swap=until(()=>s.stamp>stamp,10)
   step(21);assert.equal(s.stamp,stamp+(w.burst||1),w.id+' swap')
   report.find(r=>r.id===w.id).swap=swap
 }
 t.diagnostic(JSON.stringify(report))
 await load('02')
 let space=world.combatSpace
 const front={id:'front',x:0,y:0,z:.58,w:3,d:.18,h:2.4}
 space.addBox(front)
 step();assert.ok(!s.fireIntent&&s.blocked&&s.trigger.phase==='blocked')
 tap();step(5);assert.ok(s.blocked&&!s.queuedShot)
 space.removeBox('front');step(18);assert.equal(s.stamp,0)
 for(const kind of ['barrel','crate']){
   const body=space.addBox({...front,z:1.54});body.ref={kind}
   g.handle('aimDown');step(23);tap();step()
   assert.equal(rounds.at(-1).kind,kind)
   space.removeBox('front');g.handle('aimUp')
 }
 const bounds={west:-20,east:20,north:-20,south:20,y:0}
 for(const low of [true,false]){
   const solid={x:0,y:0,z:0,w:low?1.04:3.92,d:low?4.43:2.82,h:low?1.063:2.28,kind:low?'low':'high',id:'panel',active:true,cover:true}
   const arena=makeArena(world,[solid],bounds)
   arena.enter()
   Object.assign(a,actor({x:-solid.w/2-2.53,z:low?.193:-.792,yaw:Math.PI/2}))
   Object.assign(view,{yaw:a.yaw,pitch:0})
   s.cover=null;s.raid.cover=makeCover({a,view,arena,s})
   await load('02')
   s.raid.cover.toggle();step(85)
   assert.equal(s.cover?.mode,'post')
   g.handle('fireDown');step();g.handle('fireUp')
   assert.equal(s.trigger.phase,'wait')
   const first=1+until(()=>s.stamp>0,48)
   assert.ok(s.cover.ready&&s.cover.clearGun&&s.cover.blind>=.954)
   t.diagnostic((low?'low':'high')+' blind first step '+first+' angle '+s.trigger.boreDeg.toFixed(3))
   step(62);assert.equal(s.stamp,1)
   if(!low){
     g.handle('aimDown');step(68)
     assert.ok(s.trigger.ready)
     g.handle('shoulderDown');g.handle('shoulderUp');step(50)
     assert.ok(s.blocked&&s.trigger.phase==='blocked'&&s.obstruction==='sight')
     g.handle('fireDown');step();g.handle('fireUp')
     assert.ok(!s.queuedShot&&!s.fireIntent)
     g.handle('shoulderDown');g.handle('shoulderUp');step(51)
     assert.ok(s.trigger.ready&&s.stamp===1)
     g.handle('aimUp');step(45)
   }
   tap();step(3);s.raid.cover.toggle();step(50)
   assert.ok(!s.cover&&!s.queuedShot&&s.stamp===1)
   s.raid.cover=null
 }
 const stress=[]
 for(const w of loadout){
   world.combatSpace=new Space()
   Object.assign(view,{yaw:.47,pitch:.053})
   Object.assign(a,actor({yaw:view.yaw}))
   await load(w.id)
   const sprint={fwd:1,side:0,sprint:true}
   step(48,sprint);assert.ok(a.speed>5)
   tap()
   let brake=0
   while(!s.stamp&&brake<15){step(1,sprint);brake++}
   assert.ok(s.stamp>0,w.id+' sprint tap '+JSON.stringify(s.trigger))
   step(73);g.handle('aimDown');step(27)
   const count=w.burst||1
   assert.equal(s.stamp,count)
   g.handle('fireDown');view.yaw-=1.07;step();g.handle('fireUp')
   assert.equal(s.stamp,count,w.id+' flick fired on unaligned bore')
   step(32)
   assert.equal(s.stamp,count,w.id+' flick left a pending round')
   assert.ok(s.trigger.ready)
   const modes=[]
   for(const low of [true,false]){
     const solid={x:0,y:0,z:0,w:low?1.04:3.92,d:low?4.43:2.82,h:low?1.063:2.28,kind:low?'low':'high',id:'panel',active:true,cover:true}
     const arena=makeArena(world,[solid],bounds)
     arena.enter()
     Object.assign(a,actor({x:-solid.w/2-2.53,z:low?-.193:.792,yaw:Math.PI/2}))
     Object.assign(view,{yaw:a.yaw,pitch:0})
     s.cover=null;s.raid.cover=makeCover({a,view,arena,s})
     await load(w.id)
     s.raid.cover.toggle();step(83)
     tap()
     const first=until(()=>s.stamp>0,48)
     step(78);assert.equal(s.stamp,count,w.id+' blind count')
     g.handle('aimDown');step(70)
     assert.ok(s.trigger.ready,w.id+' cover aim '+JSON.stringify(s.trigger))
     g.handle('fireDown');step();assert.equal(s.stamp,count+1,w.id+' cover ADS')
     step(32);g.handle('fireUp')
     const expected=w.auto?1+Math.floor(32*dt/w.rate):count
     assert.equal(s.stamp,count+expected,w.id+' cover pattern')
     modes.push(first)
     s.raid.cover.detach(true);s.raid.cover=null
   }
   stress.push({id:w.id,brake,blind:modes})
 }
 t.diagnostic(JSON.stringify(stress))
 // Replay real tail edges across each cancellation boundary, including
 // obstacles that disappear before the item finishes changing hands.
 world.combatSpace=new Space()
 Object.assign(a,actor());Object.assign(view,{yaw:0,pitch:0})
 for(const cause of ['release','barrier','switch','pause','down']){
   await load('02');tap();step(13)
   assert.equal(s.stamp,1);g.handle('reload')
   until(()=>(1-s.reload)*s.weapon.cycle<=5*dt,130)
   tap();step();assert.ok(s.trigger.buffered)
   if(cause==='release')g.release()
   if(cause==='barrier')world.combatSpace.addBox(front)
   if(cause==='pause')s.raid.playing=false
   if(cause==='down')s.downed=true
   if(cause==='switch')g.handle('2')
   step()
   assert.ok(!s.queuedShot&&!s.trigger.buffered&&!s.fireIntent,cause)
   if(cause==='switch'){
     until(()=>s.loading||s.swap>=.5,45)
     await new Promise(resolve=>setImmediate(resolve))
     until(()=>s.swap<0)
   }
   world.combatSpace.removeBox('front');s.raid.playing=true;s.downed=false
   step(37);assert.equal(s.stamp,1,cause+' delayed fire')
 }
 // Unstowing from the open city is an intentional longer gesture. Its
 // single tap remains distinct from the short reload/swap grace period.
 await load('41');s.raid.active=false
 g.handle('back');step(30);assert.ok(s.stocked)
 tap();step(51)
 assert.equal(s.stamp,1);assert.ok(!s.queuedShot)
 g.handle('fireDown');g.exit()
 assert.ok(!s.fireIntent&&!s.queuedShot&&!s.held)
})

test('the actual quay rail cannot cancel a low-to-ready barrel before the shot line exists',async t=>{
 const prior=globalThis.document
 globalThis.document={body:{dataset:{},removeAttribute(){}}}
 const {g,s,a,world,view,load,step,until,dispose}=rig()
 t.after(()=>{dispose();if(prior)globalThis.document=prior;else delete globalThis.document})
 const entry=checkpoints[0]
 const arena=makeArena(world,makeSolids(),{west:696,east:818,north:86,south:118,y:FLOOR})
 arena.enter()
 Object.assign(a,actor(entry),{y:FLOOR})
 Object.assign(view,{yaw:entry.yaw,pitch:.022})
 await load('02');step(69)
 const click=()=>{g.handle('fireDown');step();g.handle('fireUp');step(30)}
 click();step(115);g.handle('aimDown');step(36);click();g.handle('aimUp');step(112)
 g.handle('reload');step(Math.ceil(s.weapon.cycle*60-.0001)-5);click()
 assert.equal(s.stamp,3)
 g.handle('4');await g.props.preload('36');until(()=>s.loading||s.swap>=.5,45)
 await new Promise(resolve=>setImmediate(resolve))
 until(()=>s.swap>.913,45)
 assert.equal(s.id,'36')
 g.handle('fireDown');step();g.handle('fireUp')
 assert.ok(s.trigger.pending&&s.trigger.buffered)
 const unlock=1+until(()=>s.swap<0,7)
 const projected=g.trace.resolve()
 assert.ok(projected.obstruction&&!projected.blocked&&projected.body?.id==='quay.a.stop')
 assert.ok(s.trigger.pending&&!s.blocked&&!s.wallStop&&!s.outsideArc)
 assert.ok(s.trigger.phase==='wait'&&s.trigger.reason==='lift'&&!s.weaponAligned)
 const first=unlock+until(()=>s.stamp>3,6)
 assert.ok(s.trigger.ready&&s.weaponAligned&&s.trigger.boreDeg<=2.5&&!s.queuedShot)
 assert.equal(g.trace.resolve().obstruction,false)
 t.diagnostic(JSON.stringify({id:'36',unlock,projected:projected.body.id,first,boreDeg:+s.trigger.boreDeg.toFixed(3)}))
 step(32);assert.equal(s.stamp,4)
})

test('both corners / tap vs hold, measured arrival, and interrupted approach',async t=>{
 const prior=globalThis.document
 globalThis.document={body:{dataset:{},removeAttribute(){}}}
 const {g,s,a,world,view,load,step,dispose}=rig()
 t.after(()=>{dispose();if(prior)globalThis.document=prior;else delete globalThis.document})
 const solid={x:0,y:0,z:0,w:3.92,d:2.82,h:2.28,kind:'high',id:'rail',active:true,cover:true}
 const arena=makeArena(world,[solid],{west:-20,east:20,north:-20,south:20,y:0})
 arena.enter()
 const rows=[]
 await load('02')
 for(const dir of [-1,1])for(const edge of [.392,.618,.625,.626,.86,.874,.94,.995,1.024,1.41]){
   const local=edge<=.625,manual=edge>1.015
   for(const aimed of [false,true])for(const kind of ['tap',...(local?[]:manual?['hold']:['cancel','hold'])]){
     s.raid.cover?.detach(true)
     Object.assign(a,actor({x:-3.3,z:dir*(solid.d*.5-edge),yaw:Math.PI/2}))
     Object.assign(view,{yaw:a.yaw,pitch:0})
     g.release()
     s.shoulder=dir
     s.raid.cover=makeCover({a,view,arena,s})
     s.raid.cover.toggle();step(54)
     assert.equal(s.cover?.mode,'post')
     assert.ok(Math.abs(s.cover.edge-edge)<.001)
     const start=a.z,fired=s.stamp
     if(aimed)g.handle('aimDown')
     g.handle('fireDown')
     let first=0,moved=0,prepared=false
     for(let i=1;i<=65;i++){
       if(kind==='tap'&&i===2||kind==='cancel'&&i===18){
         g.handle('fireUp');if(!local)g.handle('aimUp')
       }
       step()
       if(s.cover?.exposure>.08&&Math.abs(s.cover?.slide)>.42)prepared=true
       if(s.stamp>fired&&!first){first=i;g.handle('fireUp');g.handle('aimUp')}
       moved=Math.max(moved,Math.abs(a.z-start))
       if(first&&i-first>=7)break
     }
     g.handle('fireUp');g.handle('aimUp')
     const test={dir,edge,mode:aimed?'aim':'blind',kind,first,moved:+moved.toFixed(3),prepared}
     rows.push(test)
     if(local||kind==='hold'&&!manual){
       assert.ok(first>0&&first<54&&s.stamp===fired+1,JSON.stringify(test))
       assert.ok(prepared,JSON.stringify(test))
       if(edge===.392)assert.ok(first<=(aimed?22:17),JSON.stringify(test))
     }else{
       assert.ok(!first&&s.stamp===fired,JSON.stringify(test))
       if(kind!=='cancel')assert.ok(moved<.002,JSON.stringify(test))
     }
     assert.ok(!s.held&&!s.fireIntent&&!s.queuedShot)
     if(!s.mags['02'].loaded){s.raid.cover.detach(true);await load('02')}
   }
 }
 t.diagnostic(JSON.stringify({cases:rows.length,home:rows.filter(r=>r.edge===.392),
    largestUnintendedShift:Math.max(...rows.filter(r=>r.edge>.625&&r.kind==='tap').map(r=>r.moved))}))
})
