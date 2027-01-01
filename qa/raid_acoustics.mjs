import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeFootfalls,soleClip} from '../game/raid/footfalls.js'

test('one cue per actual touchdown, none emitted from idle, sustained contact, a fallen actor or a remote runner',()=>{
 const feet=[0,1].map(i=>({planted:false,world:new Vector3(-2+i,0,0)}))
 const m={x:0,z:0,y:0,alive:true,citizen:941,speed:0}
 const out=[],listener={x:0,y:0,z:3}
 let wall=false
 const update=makeFootfalls({
    arena:{segment:()=>wall?{body:{ref:{h:2.4}}}:null},
    rig:{inspect:()=>({h:{travel:{step:feet}}})},emit:e=>out.push(e),listener,
    spatial:(pos,gain)=>({gain,pan:pos.x*.25})
 })
 update([m],0)
 const step=(t,mask)=>{feet[0].planted=!!(mask&1);feet[1].planted=!!(mask&2);update([m],t)}
 step(.1,3);step(.2,2)
 m.speed=3.5;step(.4,1);step(.7,1)
 assert.equal(out.length,1)
 assert.ok(out[0].pan<0&&out[0].name==='sole'&&out[0].foot===0)
 wall=true;step(.8,2)
 assert.equal(out[1].foot,1)
 assert.ok(out[1].gain<out[0].gain*.5)
 listener.z=24;step(1.2,1);listener.z=3
 m.alive=false;step(1.5,2)
 assert.equal(out.length,2)
})
test('each equipment produces three distinct bounded, tail-faded variations from code',()=>{
 const prints=new Set()
 for(const name of ['sole','kit','plated']){
   for(let i=0;i<3;i++){
      const x=soleClip(name,24000,i)
      assert.ok(x.every(v=>Number.isFinite(v)&&Math.abs(v)<1.001))
      assert.ok(x.at(-1)===0&&x[0]===0)
      const e=x.reduce((sum,s)=>sum+s*s,0)/x.length
      assert.ok(e>.00004&&e<.13)
      prints.add(e)
   }
 }
 assert.equal(prints.size,9)
})


import {coverFoley,contactSound} from '../game/raid/cover/sound.js'
import {Quaternion} from 'three'
test('wall foley counts actual contacts and suppresses idle movement',()=>{
 const leg=()=>({ankle:new Vector3(0,.086,0),q:new Quaternion()})
 const hero={pose:{left:leg(),right:leg()},profile:{soleMM:[[0,86],[100,86]]}}
 const events=[],a={speed:1.76},sound=coverFoley({hero,a,emit:e=>events.push(e)})
 const q={box:{kind:'crate'},side:1,low:true,exposure:0,mode:'attach'}
 sound.tick(q,0)
 q.mode='post';sound.tick(q,.38);sound.tick(q,.49)
 hero.pose.right.ankle.y+=.058;sound.tick(q,.6)
 hero.pose.right.ankle.y-=.058;sound.tick(q,.68)
 a.speed=0;q.exposure=.44;sound.tick(q,1.02)
 hero.pose.left.ankle.y+=.037;sound.tick(q,1.4)
 hero.pose.left.ankle.y-=.037;sound.tick(q,1.5);sound.tick(q,2.28)
 assert.deepEqual(events.map(e=>e.name),['wallCloth','wallTimber','sole','wallCloth'])
})
test('concrete, wood, cabinet and fabric produce distinct bounded transients',()=>{
 const hash=new Set()
 for(const name of ['wallConcrete','wallCloth','wallPanel','wallTimber'])for(const i of [0,1,2]){
   const a=contactSound(name,24000,i)
   assert.ok(a.every(Number.isFinite)&&a[0]===0&&a.at(-1)===0)
   const rms=Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)
   assert.ok(rms>.006&&rms<.25)
   hash.add(rms)
 }
 assert.equal(hash.size,12)
})
