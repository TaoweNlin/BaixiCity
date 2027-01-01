import assert from 'node:assert/strict'
import {createCampaign,GateCourse} from '@arcforge2/gameplay'
import {compileCampaign} from '@arcforge2/sdk-gameplay'
import {program,campaignDefinition,covers,locations,subjects,gates,HZ,policyFor} from '../game/contracts/catalog.js'
import {waybill,stations,beamAt,crossesBeam} from '../game/contracts/depot/layout.js'

assert.deepEqual(compileCampaign(campaignDefinition),program)
assert.deepEqual(program.ids,Object.keys(covers))
for(const id of program.ids){
  const cover=covers[id]
  for(const word of ['title','client','kind','pitch','rule','action'])assert.ok(cover[word]?.every(Boolean))
  for(const stage of program.byId[id].stages){
    for(const goal of stage.goals){
      const t=locations[goal.target]
      assert.ok(t&&t.name.length===2&&[t.x,t.y,t.z,t.radius].every(Number.isFinite))
    }
  }
}
const data=new Map()
const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
let c=createCampaign(program,{storage})
const reload=()=>{c.dispose();c=createCampaign(program,{storage})}
const send=(type,target,extra={})=>c.signal({type,target,instance:c.run?.instance,epoch:c.epoch,...extra})
const ok=(...args)=>assert.ok(send(...args),JSON.stringify(args))
assert.equal(c.accept('relay'),false)
c.accept('parcel')
assert.ok(!send('handoff','dispatch'));ok('talk','desk');ok('handoff','desk')
assert.equal(c.run.items.proof,1)
c.measure('riding',103.14);c.tick(61);reload()
assert.equal(c.remaining,150*HZ-61);assert.equal(c.run.items.proof,1)
ok('handoff','dispatch')
assert.equal(c.points,240)
reload();assert.equal(c.points,240)
assert.ok(!send('handoff','dispatch'))
assert.ok(c.isAvailable('relay'))
c.accept('parcel');ok('talk','desk');ok('handoff','desk');c.measure('riding',123);c.measure('assisted',1)
ok('handoff','dispatch')
assert.equal(c.points,305)
c.accept('frames')
for(const id of [...subjects].reverse()){
  const evt={media:'data:image/jpeg;base64,YWJj',add:{score:95},data:{visible:1}}
  assert.ok(!send('capture',id,{...evt,data:{visible:0}}))
  ok('capture',id,evt)
  assert.ok(!send('capture',id,evt))
  reload()
}
assert.equal(c.run.metrics.score,285)
assert.equal(Object.keys(c.album).length,3)
ok('handoff','desk');assert.equal(c.points,595)
c.accept('current');ok('launch','launch')
assert.ok(policyFor('gate.2').travel===false)
assert.ok(!send('pass','gate.3'))
c.tick(HZ*90);assert.equal(c.status,'failed')
reload();assert.equal(c.status,'failed')
assert.ok(c.retry());assert.equal(c.stage.id,'launch')
ok('launch','launch')
const path=new GateCourse(gates)
for(const g of gates){
  const n=g.normal
  path.reset({x:g.x-n.x,y:g.y,z:g.z-n.z})
  const hit=path.sample(g.id,{x:g.x+n.x,y:g.y,z:g.z+n.z})
  assert.ok(hit?.centered)
  c.tick(167)
  ok('pass',g.id,{add:{centred:1}})
}
assert.equal(c.records.current.best.ticks,1670)
assert.equal(c.points,985)
c.accept('relay')
ok('enter','freight');reload()
assert.equal(c.stage.id,'arrival')
ok('enter','freight')
assert.equal(c.stage.id,'sort')
assert.ok(!send('cross','hatch'))
const order=waybill(c.run.instance)
assert.equal(order.length,stations.length)
assert.deepEqual(order,waybill(c.run.instance))
const t=beamAt(1.09)
assert.ok(crossesBeam(t-.01,t+.01,.04,t,t))
assert.ok(!crossesBeam(t-.01,t+.01,1,t,t))
for(const s of order){
  assert.ok(!send('route',s.id,{data:{valid:false}}))
  ok('route',s.id,{data:{valid:true}});c.tick(188)
}
assert.equal(c.stage.id,'dispatch')
ok('cross','hatch')
reload()
assert.equal(c.points,1445)
assert.deepEqual(Object.keys(c.records),program.ids)
assert.equal(c.status,'idle')
const exported=c.exportData()
const blank=createCampaign(program)
blank.importData(exported)
assert.deepEqual(blank.records,c.records)
assert.throws(()=>blank.importData(exported.slice(0,-1)))
assert.deepEqual(blank.records,c.records)
console.log('PASS · four contracts, authoring/runtime parity, checkpoints, timers, progression, trigger timing, milestones and portable saves')
