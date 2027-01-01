// Sight, sound and lane discipline using the same solid/trace implementation
// as a live encounter. The movement harness separately exercises the rigs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeSignals} from '../game/raid/ai/signals.js'
import {makeArena} from '../game/raid/core/arena.js'
import {difficulties,wave} from '../game/raid/mission.js'
import {makeSolids} from '../game/raid/quay/plan.js'
import {reserveEntry} from '../game/raid/ai/entry.js'
const bounds={west:696,east:818,north:86,south:118,y:.32}
function cell(){
 const wall={x:707.5,y:.32,z:102,w:1.5,h:3,d:5,active:true}
 const arena=makeArena({},[wall],bounds)
 const player=new Vector3(700,.32,102)
 const gun={stats:{shots:0},reload:-1}
 const fields={hitZones:Array.from({length:15},()=>new Vector3())}
 const people=[]
 function guard(x,z,extra={}){
   const yaw=-Math.PI*.5
   const m={alive:true,wake:0,zone:0,x,y:.32,z,yaw,gaze:yaw,head:new Vector3(x,1.91,z),
    lastHit:-100,visible:false,seenAt:-100,intel:-100,blocked:0,focus:0,aim:0,
    lastSeen:new Vector3(),observed:new Vector3(),track:new Vector3(),...extra}
   people.push(m)
   return m
 }
 const net=makeSignals({arena,fields,gun,people,player,rand:()=>.25})
 net.reset(0,0)
 function step(t){
   for(let k=0;k<15;k++){
     fields.hitZones[k].copy(player)
     fields.hitZones[k].y+=k===0?1.61:k>6?.38:1.28
   }
   net.update(t,1/60,fields.hitZones[1],difficulties[0])
 }
 return {wall,arena,player,guard,step,net,gun}
}
test('a teammate receives a delayed report, then loses the trail behind closed cover',()=>{
 const {wall,arena,player,guard,step,net}=cell()
 const near=guard(715,102),scout=guard(715,111)
 step(.05)
 assert.ok(!near.visible&&scout.visible)
 assert.ok(scout.acquire>.3)
 assert.ok(near.intel<0)
 scout.alive=false
 step(.15)
 assert.ok(near.intel<0)
 step(.346)
 assert.equal(net.time,.05)
 assert.equal(near.observed.z,102)
 assert.equal(near.observed.x,700)
 player.z+=2.9
 step(.60);step(1.03)
 assert.ok(!near.visible)
 assert.equal(near.observed.z,102)
 wall.active=false;arena.sync();step(1.17)
 assert.ok(near.visible)
 assert.equal(near.observed.z,104.9)
})
test('unseen reload is private, a shot gives an approximate position with a short delay',()=>{
 const {player,guard,step,gun,net}=cell()
 const near=guard(715,102),far=guard(740,102)
 step(.2)
 gun.stats.shots++;gun.reload=.12;step(.27)
 assert.ok(near.heard&&!near.visible&&!far.heard)
 assert.ok(net.reload<0&&near.intel<0)
 step(.35)
 assert.ok(near.intel<0)
 player.x=702
 step(.47)
 assert.equal(near.intel,.27)
 assert.ok(Math.abs(near.observed.x-700)<1&&near.observed.x!==700)
 assert.ok(far.intel<0)
 step(1.25)
 assert.ok(!near.heard&&!near.visible)
 assert.equal(near.intel,.27)
})
test('rear sector has a blind spot and a teammate can deny a line of fire',()=>{
 const {guard,step,net}=cell()
 const shooter=guard(705,102,{yaw:Math.PI/2,gaze:Math.PI/2})
 step(.1);assert.ok(!shooter.visible)
 shooter.yaw=shooter.gaze=-Math.PI/2;step(.23)
 assert.ok(shooter.visible)
 const friend=guard(703,102)
 const from=new Vector3(705,1.62,102),to=new Vector3(700,1.42,102)
 assert.ok(net.friendly(shooter,from,to))
 friend.z+=.75
 assert.ok(!net.friendly(shooter,from,to))
})
test('each reinforcement can enter outside a player contact radius on a clear point',()=>{
 const arena=makeArena({},makeSolids(),bounds)
 for(let z=0;z<3;z++){
  const wave1=wave(z,1)
  for(const point of wave1){
    const people=wave(z,0).map(a=>({...a,alive:true}))
    const player=new Vector3(point.x,.32,point.z)
    const eye=player.clone();eye.y+=1.6
    for(const q of wave1){
      const m=reserveEntry(q,z,arena,player,people,eye,new Vector3(1,0,0))
      const dist=n=>Math.hypot(n.x-m.x,n.z-m.z)
      assert.ok(dist(player)>=7.44)
      assert.ok(arena.clear(m.x,m.z,.43))
      assert.ok(people.every(n=>dist(n)>=2.24))
      people.push({...m,alive:true})
    }
  }
 }
})

