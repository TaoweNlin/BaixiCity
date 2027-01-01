import test from 'node:test'
import assert from 'node:assert/strict'
import {createOperation,loadoutFor,wave,battalions,ID} from '../game/raid/mission.js'
import {makeArena,makeNavigator} from '../game/raid/core/arena.js'
import {makeSolids,markers,X0,Z0,FLOOR} from '../game/raid/quay/plan.js'
import {findCover} from '../game/raid/core/cover.js'
function store(){
 const v=new Map()
 return {getItem:key=>v.get(key)??null,setItem:(k,x)=>v.set(k,x),removeItem:k=>v.delete(k)}
}
function clearArea(op,i){
 const target=i?'warehouse':'patrol'
 for(let j=0;j<2;j++)for(const m of wave(i,j)){
   assert.ok(op.send('down',target,m.id))
   assert.equal(op.send('down',target,m.id),false)
 }
 assert.ok(op.send('decode','console')===!!i)
 assert.ok(op.send('cross',i?'gateB':'gateA'))
}
test('one deployment has two distinct rifles, a sidearm and seventeen stable identities',()=>{
 for(const pair of [null,['02','02'],['41','09'],['08','09','36'],['91','99']])assert.deepEqual(loadoutFor(pair),['02','36','41'])
 assert.deepEqual(loadoutFor(['09','08']),['09','08','41'])
 const team=battalions.flatMap((z,i)=>z.flatMap((_,j)=>wave(i,j)))
 assert.equal(team.length,17);assert.equal(new Set(team.map(m=>m.id)).size,17)
 assert.equal(team.filter(o=>o.rank==='boss').length,1)
 assert.equal(team.filter(o=>o.rank==='elite').length,3)
})
test('a cross-room retry rejects stale actions, restores the checkpoint and preserves prior deaths',()=>{
 const storage=store()
 let op=createOperation(storage)
 assert.ok(op.start())
 assert.ok(!op.send('upload','recorder'))
 clearArea(op,0)
 const serial=op.game.run.instance
 op.game.fail('down')
 op=createOperation(storage)
 assert.equal(op.game.status,'failed')
 op.start(true)
 assert.equal(op.game.run.metrics.revives,1)
 assert.equal(op.game.stage.id,'shed')
 assert.equal(op.game.signal({type:'down',target:'warehouse',instance:serial}),false)
 op.game.tick(120)
 op.game.flush()
 op=createOperation(storage)
 assert.ok(op.start(true));assert.equal(op.game.run.metrics.revives,1)
 clearArea(op,1)
 assert.equal(op.zone,2)
 assert.ok(op.send('secure','quay'));assert.equal(op.game.stage.id,'captain')
 assert.ok(!op.send('upload','recorder'))
 assert.ok(op.send('eliminate','boss'))
 assert.equal(op.game.stage.id,'record')
 assert.ok(op.send('upload','recorder'))
 assert.ok(!op.send('upload','recorder'))
 assert.equal(op.settlement.bonus,false)
 assert.equal(op.settlement.paid,1200)
 const next=createOperation(storage)
 next.start();clearArea(next,0);clearArea(next,1)
 next.send('eliminate','boss');next.send('secure','quay');next.send('upload','recorder')
 assert.equal(next.settlement.bonus,true);assert.equal(next.settlement.paid,700)
 assert.equal(next.game.records[ID].clears,2)
 assert.equal(next.game.points,1900)
})
test('a fallback memory campaign still works with denied storage',()=>{
 const deny=()=>{throw Error('unavailable')}
 const op=createOperation({getItem:deny,setItem:deny,removeItem:deny})
 op.start();clearArea(op,0)
 assert.ok(op.checkpoint(true))
 assert.equal(op.zone,1)
})
test('shutters, collateral and movement share the same reversible collision layer',()=>{
 const world={},solids=makeSolids()
 const arena=makeArena(world,solids,{west:X0,east:X0+122,north:Z0-16,south:Z0+16,y:FLOOR})
 const nav=makeNavigator(arena)
 arena.enter()
 assert.equal(findCover(arena,markers.start,markers.start)?.box.id,'quay.a.stop')
 for(const i of [0,1]){
    const start=markers.checkpoints[i],to=markers.checkpoints[i+1]
    assert.equal(nav.route(start,to).length,0)
    const g=solids.find(o=>o.kind==='gate'&&o.gateIndex===i)
    g.active=false;arena.sync();assert.ok(nav.route(start,to).length)
 }
 assert.ok(nav.route(markers.checkpoints[2],markers.exit).length)
 for(const p of solids.filter(o=>o.kind==='crate'||o.kind==='barrel')){
   assert.ok(!arena.clear(p.x,p.z,.16))
   p.active=false;arena.sync()
   assert.ok(arena.clear(p.x,p.z,.1))
 }
 arena.leave();assert.equal(world.combatSpace,null)
})
