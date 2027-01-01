import {test} from 'node:test'
import assert from 'node:assert/strict'
import {impulse,makeResponse} from '../game/raid/hostile/response.js'
import {exchangeDuration} from '../game/tps/trigger.js'
const actor={x:0,z:0},gun={x:0,z:-1},p={x:.15,z:.12}
const samples=(part='torso',meta={},dir=gun,point=p)=>{
 const r=makeResponse()
 impulse(r,0,actor,part,point,dir,48,meta)
 r.step(.05)
 return r
}
test('normal contact, retained plate and plate release have distinct response',()=>{
 const bare=samples(),guard=samples('torso',{absorbed:19}),broken=samples('torso',{broken:true,absorbed:2})
 assert.ok(bare.pitch.x<guard.pitch.x&&bare.pitch.x<-.6)
 assert.equal(bare.heavy.x,0)
 assert.ok(broken.heavy.x>.77)
 assert.ok(broken.pitch.x<bare.pitch.x)
 assert.ok(samples('arm',{disrupted:true}).heavy.x>.8)
})
test('reverse angle, left arm and right arm are signed; stationary target stays still on first contact',()=>{
 const r=makeResponse()
 impulse(r,0,actor,'arm',p,gun,31)
 assert.equal(r.arm.x,0)
 const a=samples('arm'),b=samples('arm',{},gun,{x:-.15,z:.12})
 assert.equal(a.arm.x,-b.arm.x);assert.equal(a.torsion.x,-b.torsion.x)
 assert.equal(samples().pitch.x,-samples('torso',{},{x:0,z:1}).pitch.x)
 assert.equal(samples('leg').arm.x,0);assert.ok(samples('leg').leg.x>.6)
 assert.equal(samples('head').leg.x,0);assert.ok(samples('head').skull.x>.6)
})
test('temporal response is independent of the display refresh; automatic fire is bounded',()=>{
 const a=samples('torso',{broken:true}),b=samples('torso',{broken:true})
 for(let i=0;i<20;i++)a.step(1/120)
 for(let i=0;i<5;i++)b.step(1/30)
 for(const k of ['pitch','arm','leg','heavy','recover','torsion'])assert.ok(Math.abs(a[k].x-b[k].x)<1e-9)
 for(let i=0;i<120;i++){
    impulse(a,0,actor,'arm',p,gun,168,{disrupted:true})
    a.step(1/60)
    for(const s of Object.values(a))if(s?.cap)assert.ok(Number.isFinite(s.x)&&Math.abs(s.x)<=s.cap)
 }
 for(let i=0;i<150;i++)a.step(1/60)
 for(const s of Object.values(a))if(s?.cap)assert.equal(s.x,0)
})
test('every loadout can hand off on an exact 60 Hz tick; 41 always draws quicker',()=>{
 for(const from of ['02','08','09','36','41']){
    for(const to of ['02','08','09','36','41']){
      if(from===to)continue
      const n=exchangeDuration(from,to)
      assert.ok(n<1.05&&Math.abs(30*n-Math.round(n*30))<1e-7)
      if(from!=='41'&&to!=='41')assert.ok(n>exchangeDuration(from,'41'))
    }
 }
})
