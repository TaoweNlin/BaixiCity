// Real patrol rigs and gun mounts. Only the player's path is synthetic.
// No DOM, renderer, network, game save or exported gameplay state.
import assert from 'node:assert/strict'
import {Scene,Vector3,Group,Quaternion} from 'three'
import {setup} from '../output/hostile/setup.js'
import {makeHostiles} from '../game/raid/hostile/index.js'
import {makeSquad} from '../game/raid/squad.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeHealth} from '../game/raid/core/health.js'
import {makeVolley} from '../game/raid/core/volley.js'
import {makeQuay} from '../game/raid/quay/index.js'
import {FLOOR,X0,Z0,markers} from '../game/raid/quay/plan.js'
import {wave,difficulties} from '../game/raid/mission.js'
import {arsenal} from '../game/tps/loadout.js'
import {reserveEntry} from '../game/raid/ai/entry.js'
import {reinforcement} from '../game/raid/tactics.js'
import {raySphere} from '@arcforge2/physics'
const dt=1/60
const v=(...u)=>new Vector3(...u),noop=()=>{}
const bounds={west:X0,east:X0+122,north:Z0-16,south:Z0+16,y:FLOOR}
const rigScene=new Scene(),quay=makeQuay(),arena=makeArena({},quay.solids,bounds)
const rig=makeHostiles({scene:rigScene,ground:FLOOR,solids:quay.solids.filter(q=>!q.rayOnly)})
const hero={root:new Group()}
const people=[],player=Object.assign(v(),{vx:0,vz:0}),gun={stats:{shots:0},reload:-1}
function target(duck=0){
 hero.root.position.copy(player)
 const p=hero.pose={}
 const cut=duck*.704
 p.head=v(0,1.57-cut,0);p.chest=v(0,1.27-cut,0);p.waist=v(0,1.06-cut,0)
 p.base=v(0,.91-cut*.85,0)
 for(const s of [-1,1]){
   p[s===1?'left':'right']={hip:v(0,.91-.8*cut,.09*s),knee:v(.11,.5-.36*cut,.111*s),
     ankle:v(0,.076,.146*s),q:new Quaternion()}
   p[s===1?'a':'o']={sh:v(0,1.32-cut,.18*s),elbow:v(.12,1.08-cut,.22*s),hand:v(.32,1.19-cut,.086*s)}
 }
}
const stats={}
let clock=0,seed=67307,zone=0
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const events=[],shots=[],cues=[],messages=[]
const announce=text=>messages.push([clock,text])
const feedback={enemyFlash:noop,impact:noop,streak:noop,warning:noop,blast:noop,
 beam:(a,b)=>events.push([clock,'beam',a.distanceTo(b)]),
 deploy:(a,b,k)=>{assert.ok(k>=0&&k<=1&&a.distanceTo(b)<51);events.push([clock,'ranging'])}}
const game={status:'active',measure:(k,n)=>{stats[k]=(stats[k]||0)+n}}
const cue=(name,m)=>cues.push([clock,name,m?.id])
const health=makeHealth({a:player,s:gun,arena,people,rig,quay,feedback,game,cue,voice:noop,view:{yaw:0},
   notice:announce,rand,death:noop,down:noop,now:()=>clock,exposure:fn=>fields.exposure(fn)})
const fields=makeVolley({arena,hero,a:player,rand,feedback,damageObject:health.damageObject,
  damagePlayer:health.damagePlayer,explode:health.explode,sound:cue})
const launch=fields.launch
fields.launch=(m,p,policy,predict)=>{
  assert.ok(m.visible||m.suppress,'blind shot without memory')
  if(!m.visible)assert.equal(predict,false)
  assert.ok(m.speed<.367)
  shots.push([clock,m.id,m.action,m.visible,p.clone(),predict])
  launch(m,p,policy,predict)
}
const squad=makeSquad({arena,people,rig,player,fields,gun,voice:noop,announce,rand})
const state=()=>people.map(m=>[m.id,m.role,m.action,m.stance,m.job,m.visible,+m.hp,
      +(m.x-X0).toFixed(1),+(m.z-Z0).toFixed(1),m.burst,m.reserve,m.intel.toFixed(2)])
function frame(duck=0,f=0){
 clock+=dt
 target(duck)
 quay.tick(dt,clock);arena.sync();health.advance(dt)
 squad.update(dt,clock,fields.body(),difficulties[f],true)
 fields.tick(dt,clock,people,true)
 for(const m of people){
   const label=m.action||m.stance
   if(m.log!==label){events.push([clock,m.id,label]);m.log=label}
   assert.ok(Number.isFinite(m.x+m.z+m.speed+m.aim+m.actionProgress))
   assert.ok(m.actionProgress>=0&&m.actionProgress<=1)
   assert.equal(m.armor,(m.kit.right?.hp||0)+(m.kit.left?.hp||0)+(m.kit.chest?.hp||0))
 }
}
function run(n,duck=0){while(n-->0)frame(duck)}
function until(fn,timeout=5,duck=0){
 const t=clock+timeout
 while(!fn()&&clock<t)frame(duck)
 assert.ok(fn(),JSON.stringify([clock,state(),events.filter(q=>q.length>2).slice(-12)]))
}
async function start(z=0){
 zone=z;clock=0;seed=67307+zone*371;people.length=0;gun.stats.shots=0;gun.reload=-1;gun.detail=null
 for(const k of Object.keys(stats))delete stats[k]
 shots.length=events.length=cues.length=messages.length=0
 squad.reset();fields.clear();rig.clear();quay.reset()
 for(let i=0;i<z;i++)quay.gate(i,true,true)
 arena.sync(true);health.reset()
 player.copy(markers.checkpoints[zone]);player.vx=player.vz=0
 target()
 const specs=wave(zone,0)
 await rig.prime(specs)
 for(const [i,spec] of specs.entries())squad.spawn(spec,zone,(z===0?.93:2.08)+i*.194)
 return people
}
function shoot(point,weapon='09',origin=player.clone().add(v(.15,1.41,.02))){
 const dir=point.clone().sub(origin).normalize()
 const ob=arena.segment(origin,point,.001)
 let hit=rig.trace(origin,dir,ob?.t??62)
 const captain=people.find(m=>m.boss)
 if(captain?.alive&&captain.charging&&captain.charge>.085){
   const core=raySphere(origin,dir,captain.muzzle,hit?.distance??ob?.t??62,.149)
   if(core)hit={actor:captain,part:'core',point:v().copy(core.point),joint:'rotor'}
 }
 const contact=hit?.point||ob?.point||point
 const record={muzzle:origin,dir,point:v().copy(contact),hit,body:ob?.body?.ref}
 gun.stats.shots++;gun.detail=record
 return health.round(record,arsenal[weapon])
}
function localShot(actor,zone,weapon='09'){
 const e=rig.inspect(actor)
 for(const h of e.hulls){
   if(!h.size||!(h.module===zone||!h.module&&h.part===zone))continue
   for(let i=0;i<24;i++){
     const theta=actor.yaw+i*Math.PI/12
     const d=v(-Math.sin(theta),0,-Math.cos(theta))
     const point=h.a.clone().lerp(h.b,.54)
     const o=point.clone().addScaledVector(d,-1.87)
     if(arena.segment(o,point,.002))continue
     const hit=rig.trace(o,d,2.2)
     if(hit?.actor===actor&&(hit.module||hit.part)===zone)return shoot(point,weapon,o)
   }
 }
 assert.fail('unreachable '+actor.id+' '+zone)
}
function reserve(disconnected){
 const out=[]
 const live=people.slice()
 const eye=player.clone().add(v(0,1.55,0))
 for(const spec of wave(zone,1)){
   const q=reserveEntry(spec,zone,arena,player,live,eye,v(1,0,0),disconnected)
   assert.ok(arena.clear(q.x,q.z,.43))
   assert.ok(Math.hypot(q.x-player.x,q.z-player.z)>=7.44)
   assert.ok(!live.some(m=>m.alive&&Math.hypot(m.x-q.x,m.z-q.z)<2.24))
   live.push({...q,alive:true});out.push(q)
 }
 return out
}
const fixed=n=>+n.toFixed(2)
async function preview(){
 for(const z of [0,1,2]){
   await start(z)
   run(712)
   console.log('zone',z,'stats',stats,'target',player.toArray(),'status',state())
   console.log('events',events.filter(a=>a.length>2).map(([t,...o])=>[fixed(t),...o]))
   console.log('rounds',shots.map(([t,id,action])=>[fixed(t),id,action]),'call',squad.network.call?.phase)
   console.log('entry',[false,true].map(flag=>reserve(flag).map(q=>[fixed(q.x-X0),fixed(q.z-Z0),q.tactic])))
 }
}
async function opening(){
 const [m,flank,radio]=await start()
 assert.deepEqual(people.map(q=>q.role),['support','flanker','radio'])
 until(()=>m.action==='deploy',2)
 const startTime=clock
 until(()=>m.action==='suppress',2)
 assert.ok(events.some(([,k])=>k==='ranging'))
 const first=shots[0][0]
 assert.ok(first-startTime>=1)
 until(()=>m.action==='belt',2)
 const reloadAt=clock
 assert.ok(flank.job==='flank'&&flank.dest&&flank.harbor.step>0,JSON.stringify(state()))
 const rounds=shots.filter(q=>q[1]===m.id)
 assert.equal(rounds.length,8)
 assert.ok(rounds.every(q=>q[2]==='suppress'&&!q[5]))
 until(()=>radio.action==='call',4)
 const call=squad.network.call
 const p=call.progress
 run(18)
 assert.ok(call.progress>p)
 until(()=>m.action!=='belt',4)
 const belt=clock-reloadAt
 assert.ok(belt>2.7)
 until(()=>call.sentAt,4)
 assert.ok(!squad.jam(clock))
 assert.equal(reinforcement({zone,remaining:3,entered:0},call,clock).reason,'called')
 assert.equal(shots.filter(q=>q[1]===radio.id&&q[0]>=call.started&&q[0]<=call.sentAt).length,0)
 assert.ok(reserve(false).some(q=>q.tactic==='right'))
 console.log('opening',{deploy:fixed(startTime),first:fixed(first),reloadAt:fixed(reloadAt),belt:fixed(belt),
     call:fixed(call.started),sent:fixed(call.sentAt),rounds:rounds.length})
}
async function sever(){
 const [gunner,flanker,radio]=await start()
 const call=squad.network.call
 until(()=>call.progress>.38,6)
 const hit=localShot(radio,'radio')
 assert.equal(hit.module,'radio')
 assert.equal(hit.moduleBroken,true)
 assert.equal(hit.hpDamage,0)
 assert.equal(hit.interrupted,true)
 assert.ok(call.lostAt&&!call.sentAt)
 assert.equal(squad.network.linked,false)
 assert.ok(!squad.jam(clock))
 assert.equal(rig.inspect(radio).hulls.find(q=>q.module==='radio').size,0)
 assert.notEqual(rig.trace(radio.kit.radio.point.clone().add(v(0,0,2)),v(0,0,-1),3)?.module,'radio')
 const late=reinforcement({zone,remaining:0,entered:0},call,clock)
 assert.equal(late.reason,'lost')
 assert.ok(late.in>3)
 run(275)
 assert.equal(call.phase,'lost');assert.equal(call.sentAt,0)
 assert.equal(squad.network.time,-100)
 assert.ok(rig.inspect(radio).rig.parts[26].scale.x<.001)
 const arriving=reserve(true)
 assert.ok(arriving.every(q=>q.z<Z0))
 for(const q of arriving)squad.spawn(q,zone,1.18)
 assert.equal(people.length,5)
 assert.equal(new Set(people.map(m=>m.id)).size,5)
 assert.ok(gunner.alive&&flanker.alive)
 console.log('radio severed',{loss:fixed(call.lostAt),entry:arriving.map(m=>[fixed(m.x-X0),fixed(m.z-Z0)])})
}
async function interruption(){
 const [,,radio]=await start()
 const call=squad.network.call
 until(()=>call.progress>.09,5)
 const a=localShot(radio,'torso','02')
 assert.ok(!a.interrupted&&radio.alive)
 run(7)
 const b=localShot(radio,'torso','02')
 assert.ok(b.interrupted&&radio.alive)
 assert.equal(call.phase,'interrupted')
 assert.ok(!call.lostAt&&!call.sentAt)
 const cut=clock
 until(()=>call.attempts===2,7)
 assert.ok(call.started-cut>=3&&radio.action==='call')
 assert.ok(squad.jam(clock));assert.ok(!squad.jam(clock))
 assert.equal(call.reason,'jam')
 assert.equal(radio.kit.radio.hp,0)
 assert.equal(radio.action,'')
 assert.ok(rig.inspect(radio).instrument)
 run(175)
 assert.equal(call.sentAt,0)
 console.log('relay retry',{interrupt:fixed(cut),retry:fixed(call.started),jam:fixed(call.lostAt)})
}
async function brokenGun(){
 const [m]=await start()
 until(()=>m.action==='deploy'&&m.actionProgress>.76,2)
 const first=shoot(m.kit.feed.point)
 assert.ok(first?.moduleBroken&&first.interrupted&&first.hpDamage===0)
 assert.ok(m.mount.disabled&&m.alive&&!m.action&&!m.burst)
 assert.equal(m.c.clip,6)
 assert.equal(m.kit.feed.hp,0)
 const at=clock
 run(550)
 const fire=shots.filter(q=>q[1]===m.id)
 assert.ok(fire.length>=2&&fire[0][0]>at+1.18)
 assert.ok(fire.every(q=>!q[2]))
 for(let i=2;i<fire.length;i++)assert.ok(fire[i][0]-fire[i-2][0]>.58)
 assert.ok(Math.hypot(m.x-X0-19.6,m.z-Z0-.12)>1)
 console.log('secondary fire',{cut:fixed(at),fired:fire.map(q=>fixed(q[0])),withdrawn:[fixed(m.x-X0),fixed(m.z-Z0)]})
}
async function blindLane(){
 const [m]=await start()
 until(()=>m.action==='deploy'&&m.actionProgress>.69,2)
 const marked=m.mount.anchor.clone()
 player.z+=1.3
 until(()=>m.action==='belt',3,1)
 assert.ok(!m.visible)
 assert.deepEqual(marked,m.mount.anchor)
 const rounds=shots.filter(q=>q[1]===m.id)
 assert.ok(rounds.length>=5)
 assert.ok(rounds.every(q=>!q[3]&&!q[5]&&q[4].distanceTo(marked)<.81))
 assert.ok(!stats.incoming)
 console.log('blind lane',{shots:rounds.length,hidden:!m.visible,incoming:stats.incoming||0})
}
async function blast(){
 const [m]=await start()
 until(()=>m.action==='deploy'&&m.actionProgress>.6,2)
 const b=arena.solids.find(q=>q.id==='quay.fuel.0')
 shoot(v(b.x,b.y+.72,b.z))
 run(8)
 assert.ok(!b.active)
 assert.ok(m.hp>0&&m.hp<m.maxHp)
 assert.ok(m.kit.chest.broken&&m.kit.feed.broken)
 assert.equal(m.mount.disabled,true)
 assert.ok(m.armor<m.maxArmor&&rig.inspect(m).fragments.length>=2)
 assert.equal(stats.equipment,1)
 console.log('central tank',{hp:m.hp,armor:m.armor,plates:stats.plates,equipment:stats.equipment})
}
async function wounded(){
 const [,m]=await start()
 until(()=>m.job==='flank'&&m.speed>2.5,3)
 const hit=localShot(m,'leg')
 assert.ok(hit.hpDamage>0&&m.legUntil-clock>3)
 const before=m.job
 run(30)
 assert.notEqual(squad.network.flanker,m)
 assert.ok(!m.dest||m.job!==before)
 assert.ok(m.legInjury>.85&&m.speed<2.2)
 console.log('leg hit',{original:before,reaction:m.job,stride:fixed(m.speed),reducedUntil:fixed(m.legUntil)})
}
async function warehouse(){
 const [,,m,r]=await start(1)
 assert.equal(m.role,'support');assert.equal(m.rank,'elite')
 until(()=>m.action==='deploy'&&m.actionProgress>.65,5)
 const contact=shoot(m.kit.chest.point)
 assert.equal(contact?.module,'chest')
 assert.equal(contact.moduleBroken,true)
 assert.equal(contact.interrupted,true)
 assert.ok(m.kit.right.hp&&m.kit.left.hp&&m.armor===64)
 assert.ok(m.kit.feed.hp)
 const call=squad.network.call
 until(()=>call.phase==='calling',3)
 const stop=localShot(r,'radio')
 assert.ok(stop.interrupted&&call.lostAt)
 const next=reserve(true)
 assert.ok(next.some(q=>q.tactic==='right'))
 until(()=>m.action==='suppress',8)
 until(()=>m.action==='belt',3)
 assert.ok(shots.some(q=>q[1]===m.id))
 console.log('warehouse',{hp:m.hp,plate:contact.absorbed,armor:m.armor,rounds:shots.filter(q=>q[1]===m.id).length})
}
async function contact(){
 await start()
 until(()=>squad.network.call?.sentAt,9)
 const [gunner,runner,radio]=people
 const n=arena.space.boxes.length
 for(const [m,q,x,z,yaw,motion,speed] of [
   [radio,[13.26,-10.25],12.63,-10.34,-1.71,true,2.5],
   [runner,[19.64,5.18],20.41,4.77,1.16,false,0],
   [radio,[1.31,3.61],.641,3.98,-1.05,true,2.5],
   [radio,[.89,3.61],.574,3.98,-1.05,true,2.5],
   [runner,[12.91,-12.16],15,-12.16,Math.PI/2,true,6.56]
 ]){
   if(m===runner){quay.lift.raise();for(let i=0;i<188;i++)quay.tick(dt,clock);arena.sync()}
   // Recreate the two contact angles reported during a live path,
   // including the cold store and pump-house corner, with real steps.
   people.length=0;people.push(m)
   player.set(X0+q[0],FLOOR,Z0+q[1]);player.vx=player.vz=0
   Object.assign(m,{alive:true,x:X0+x,z:Z0+z,yaw:yaw+Math.PI,gaze:yaw+Math.PI,aimYaw:yaw+Math.PI,
       vx:0,vz:0,stance:'guard',post:null,dest:null,path:[],pathAt:0,evadeAt:0,shotIn:.33,burst:0,
       holdUntil:0,nextPlan:clock+1.2,visible:true,aim:0,action:'',job:'standing',speed:0,
       reload:0,reserve:m.c.clip,blockedShot:0,acquire:clock+.16,ready:false})
   rig.tick(0,people,clock)
   const old=shots.length,initial=clock
   let min=100,steps=0,arrival=0
   const initialBoxes=arena.space.boxes.length
   for(let i=0;i<189;i++){
      const priorX=player.x,priorZ=player.z
      const d=motion&&i<78?speed*dt:0
      squad.walkWorld.move(player,{x:d*Math.sin(yaw),z:d*Math.cos(yaw),y:-.002},{height:1.755,radius:.31,mask:1})
      player.vx=(player.x-priorX)/dt;player.vz=(player.z-priorZ)/dt
      frame()
      const gap=Math.hypot(m.x-player.x,m.z-player.z)
      min=Math.min(min,gap)
      if(m.job==='sidestep')steps++
      if(!arrival&&gap>2.1)arrival=clock-initial
      assert.equal(arena.space.boxes.length,initialBoxes)
      const previous=Math.hypot(q[0]-x,q[1]-z)
      assert.ok(gap>=Math.min(i<21?previous:.629,.629)-.0001,'walk contact '+gap)
   }
   console.log('contact',{start:q,min:fixed(min),steps,sight:fixed(arrival),shots:shots.length-old,end:[fixed(m.x-X0),fixed(m.z-Z0)]})
   assert.ok(steps>0&&arrival>0)
   if(!motion)assert.ok(shots.length>old,'must reacquire a stationary threat')
 }
 assert.ok(n>=arena.space.boxes.length)
 for(const m of [gunner,runner,radio])rig.remove(m)
}
async function captain(){
 const [m]=await start(2)
 assert.equal(m.rank,'boss')
 assert.equal(squad.network.call,null)
 until(()=>m.charging&&m.charge>.15,11)
 const hand=m.muzzle.clone()
 const cut=shoot(hand,'36')
 assert.equal(cut?.part,'core',JSON.stringify({cut,state:state(),attack:m.attack,origin:player.toArray(),core:m.muzzle.toArray()}))
 assert.equal(cut.interrupted,true)
 assert.ok(!m.charging&&m.disabled>clock)
 assert.equal(stats.interrupts,1);assert.equal(m.armor,260)
 run(2)
 for(const key of ['left','right','chest']){
   const old=m.armor
   const hit=localShot(m,key,'36')
   assert.ok(hit.module===key&&m.armor===old-hit.absorbed)
   if(!hit.moduleBroken)localShot(m,key,'36')
   assert.ok(m.kit[key].broken)
   run(9)
 }
 assert.ok(m.alive&&!m.armor)
 assert.ok(rig.inspect(m).detached.every(Boolean))
 assert.ok(rig.inspect(m).hulls.filter(h=>h.module).every(h=>!h.size))
 const torso=localShot(m,'torso','36')
 assert.equal(torso.hpDamage,arsenal['36'].damage);assert.equal(torso.absorbed,0)
 console.log('captain',{attack:m.attack,interrupted:stats.interrupts,hp:m.hp,armor:m.armor,exposed:torso.hpDamage})
}
async function crossing(){
 const [boss,guard]=await start(2)
 const z=Z0+12.93
 player.set(X0+84,FLOOR,z)
 target()
 // This lane starts clear. Step the guard in front of the launcher
 // after discharge, so pre-shot lane selection cannot affect the test.
 boss.x=X0+95;boss.z=z;boss.aim=1;boss.pitch=0
 guard.x=X0+89;guard.z=z-1.67;guard.aim=1
 for(let i=0;i<20;i++)rig.tick(dt,people,clock+=dt)
 boss.attack='rail';boss.marked.copy(fields.body())
 const y=boss.muzzle.y+.5*(boss.marked.y-boss.muzzle.y)
 assert.ok(y>FLOOR+1&&y<FLOOR+1.66)
 assert.ok(!arena.segment(boss.muzzle,boss.marked))
 assert.equal(squad.network.friendly(boss,boss.muzzle,boss.marked),false)
 fields.special(boss,difficulties[0])
 fields.tick(dt,clock+=dt,people,true)
 assert.equal(fields.list.length,1)
 guard.z=(boss.marked.z+boss.muzzle.z)*.5
 rig.tick(dt,people,clock+=dt)
 assert.equal(squad.network.friendly(boss,boss.muzzle,boss.marked),true)
 boss.charging=true;boss.charge=.46
 for(let i=0;i<8;i++)fields.tick(dt,clock+=dt,people,true)
 assert.equal(fields.list.length,0)
 assert.ok(!stats.incoming)
 const beam=events.find(q=>q[1]==='beam')
 assert.ok(beam&&beam[2]<boss.muzzle.distanceTo(boss.marked)-3.1)
 boss.charging=false
 guard.z=z-1.67
 rig.tick(dt,people,clock+=dt)
 fields.special(boss,difficulties[0])
 for(let i=0;i<8;i++)fields.tick(dt,clock+=dt,people,true)
 assert.ok(stats.incoming>0)
 console.log('crossing shield',{occludedBeam:fixed(beam[2]),clearBeam:fixed(boss.muzzle.distanceTo(boss.marked)),clearDamage:stats.incoming})
}
await setup()
try{
 const suites={opening,sever,interruption,brokenGun,blindLane,blast,wounded,warehouse,captain,contact,crossing}
 const names=process.argv.slice(2)
 if(names.includes('preview'))await preview()
 else for(const name of names.length?names:Object.keys(suites))await suites[name]()
}finally{
 rig.dispose();quay.dispose()
}
