import test from 'node:test'
import assert from 'node:assert/strict'
import {Scope} from '@arcforge2/core'
import {compileCampaign,createCampaign,createJournal,WorldRegistry,TriggerSet,gateCrossing} from '../src/index.js'
const create=()=>({
  id:'demo',revision:1,hz:20,targets:['home','depot','pine','owl'],
  missions:[{id:'parcel',record:'time',reward:{first:40,repeat:5,bonus:20,when:[{key:'travel',op:'gt',value:100}]},stages:[
    {id:'collect',items:{book:1},goals:[{id:'collect',on:'get',target:'home'}]},
    {id:'send',timer:{limit:80,expiry:'bonus'},items:{book:-1},checkpoint:true,goals:[{id:'deliver',on:'leave',target:'depot',when:[{key:'item.book',op:'eq',value:1}]}]}
  ]},{id:'album',record:'score',stages:[
    {id:'photos',saveEach:true,goals:[{id:'one',on:'see',target:'pine'},{id:'two',on:'see',target:'owl',when:[{key:'framed',op:'truthy'}]}]},
    {id:'submit',checkpoint:true,goals:[{id:'return',on:'talk',target:'home'}]}
  ]},{id:'race',recovery:'checkpoint',stages:[
    {id:'ready',goals:[{id:'start',on:'start',target:'home'}]},
    {id:'laps',timer:{limit:40,expiry:'fail'},goals:[{id:'lap',on:'cross',target:'depot',count:2}]}
  ]}]
})
const store=()=>{let m=new Map();return {m,getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}}
const def=compileCampaign(create())
const get={type:'get',target:'home'},leave={type:'leave',target:'depot'},start={type:'start',target:'home'},cross={type:'cross',target:'depot'}
test('catalog rejects bad content at authoring time, never freezes the editable source',()=>{
  const malformed=[
    d=>{d.missions[0].id='constructor'}, d=>{d.targets.push('home')},
    d=>{d.missions[0].stages[0].goals[0].target='ghost'},d=>{d.missions[0].stages[0].next='collect'},
    d=>{d.missions[0].stages[1].next='send'},d=>{d.missions[0].stages[0].next='done'},
    d=>{d.missions[0].stages[1].timer.limit=0},d=>{d.missions[0].reward.first=-30},
    d=>{d.missions[0].stages[1].goals[0].id='collect'},d=>{d.missions[0].stages[1].items.book='1'}
  ]
  for(const f of malformed){const d=create();f(d);assert.throws(()=>compileCampaign(d),undefined,f.toString())}
  const d=create(),c=compileCampaign(d)
  d.missions[0].id='other'
  assert.throws(()=>{c.byId.parcel.stages.pop()})
  assert.equal(c.byId.parcel.id,'parcel')
})
test('first / repeat / timed bonus / record / inventory are one transaction before notification',()=>{
  const storage=store(),world=createCampaign(def,{storage}),events=[]
  world.on(e=>{events.push(e);if(e.type==='completed')assert.equal(createCampaign(def,{storage}).points,e.balance)})
  assert.equal(world.accept('unknown'),false);assert.ok(world.accept('parcel'));assert.ok(!world.accept('album'))
  assert.equal(world.signal(leave),false)
  assert.ok(world.signal(get));assert.equal(world.run.items.book,1)
  assert.equal(world.tick(37),undefined)
  world.measure('travel',60);world.measure('travel',42,true)
  assert.ok(world.signal(leave));assert.ok(!world.signal(leave));assert.equal(world.points,60)
  assert.equal(world.run,null);assert.equal(events.at(-1).ticks,37)
  assert.ok(world.accept('parcel'));world.signal(get);world.tick(94)
  world.measure('travel',165);assert.ok(world.signal(leave));assert.equal(world.points,65)
  assert.equal(world.records.parcel.best.ticks,37);assert.equal(world.records.parcel.clears,2)
  assert.equal(world.records.parcel.bonuses,1)
})
test('lifetime, event receipts, hard time limit, stale async events and checkpoint recovery',()=>{
  const storage=store(),a=createCampaign(def,{storage});let cleaned=0
  a.accept('race');a.scope.defer(()=>cleaned++);a.signal(start);a.tick(14)
  const stale={...cross,instance:a.run.instance,epoch:a.epoch}
  assert.ok(a.signal({...cross,key:'lapA'}));assert.ok(!a.signal({...cross,key:'lapA'}));assert.ok(!a.signal(stale))
  const restored=createCampaign(def,{storage});assert.equal(restored.stage.id,'ready')
  a.tick(26);assert.equal(a.status,'failed');assert.equal(a.run.failure,'timeout')
  assert.equal(cleaned,1);assert.equal(a.remaining,0)
  assert.ok(!a.signal(cross));assert.ok(a.retry());assert.ok(a.signal(start))
  assert.ok(!a.signal({...cross,instance:stale.instance}))
  a.tick(3);a.signal(cross);a.tick(9);a.signal(cross);assert.equal(a.records.race.best.ticks,12)
  a.accept('parcel');a.signal(get);a.tick(46);a.retry()
  assert.equal(a.run.items.book,1);assert.equal(a.remaining,80)
  a.abandon();assert.equal(a.status,'idle');assert.ok(!a.retry());a.dispose()
  assert.ok(!a.accept('race'))
})
test('any order, predicate and atomic media, checkpoint every shot',()=>{
  const world=createCampaign(def),media='data:image/jpeg;base64,YWJj'
  const owl={type:'see',target:'owl',media}
  world.accept('album')
  assert.ok(!world.signal(owl));assert.deepEqual(world.album,{})
  assert.throws(()=>world.signal({...owl,data:{framed:true},media:'data:text/html,something'}))
  assert.ok(world.signal({...owl,data:{framed:true}}));world.retry()
  assert.equal(world.album.owl,media);assert.equal(world.pending[0].target,'pine')
  assert.ok(!world.signal({...owl,data:{framed:true}}));world.signal({target:'pine',type:'see',media})
  assert.equal(world.stage.id,'submit');world.measure('score',900)
  world.signal({target:'home',type:'talk'});assert.equal(world.records.album.best.score,900)
})
test('conditional exits and any-mode use the same graph interpreter in the SDK',()=>{
  const d=create();d.missions[0].stages[0].mode='any';d.missions[0].stages[0].goals.push({id:'alt',on:'help',target:'home'})
  d.missions[0].stages[0].next=[{to:'done',when:{key:'skip',op:'truthy'}},{to:'send'}]
  const a=createCampaign(compileCampaign(d));a.accept('parcel')
  a.signal({type:'help',target:'home',data:{skip:true}});assert.equal(a.status,'idle')
  a.accept('parcel');a.signal(get);assert.equal(a.stage.id,'send')
})
test('portable journal, broken newest slot, optional persistence and version migration',()=>{
  const storage=store(),a=createCampaign(def,{storage})
  a.accept('parcel');a.signal(get);a.tick(21);a.flush()
  const save=a.exportData()
  storage.m.set('af2:campaign:demo:0','incomplete')
  const b=createCampaign(def,{storage})
  assert.ok(b.persistence.recovered);assert.equal(b.stage.id,'send')
  b.importData(save);assert.equal(b.remaining,59)
  const d=create();d.revision=2
  const c=createCampaign(compileCampaign(d));assert.throws(()=>c.importData(save))
  const upgraded=createCampaign(compileCampaign(d),{migrate:(p,revision)=>({...p,revision})})
  upgraded.importData(save);assert.equal(upgraded.run.items.book,1)
  const p=JSON.parse(JSON.parse(save).payload)
  p.run.graph.currentNode='absent'
  assert.throws(()=>b.importData(createJournal('demo').exportData(p)));assert.equal(b.remaining,59)
  assert.throws(()=>b.importData('incomplete'));assert.equal(b.remaining,59)
  const broken=createCampaign(def,{storage:{getItem(){throw Error('denied')},setItem(){throw Error('denied')}}})
  broken.importData(save);assert.equal(broken.persistence.mode,'memory');assert.ok(broken.signal(leave))
  assert.equal(broken.points,40)
})
test('bound streamed object does not outlive its scope or erase a later replacement',()=>{
  const map=new WorldRegistry().define('poi',{x:1}),a=new Scope(),b=new Scope()
  map.bind('poi',{x:2},a);map.bind('poi',{x:3},b);a.dispose();assert.equal(map.get('poi').x,3)
  b.dispose();assert.equal(map.get('poi').x,1);assert.throws(()=>map.define('poi',{}))
  const ts=new TriggerSet().add('door',{kind:'cylinder',center:[1,1,2],radius:1,height:2},{once:true,events:['onInteract']})
  assert.equal(ts.sample('door',[1,3,2],true).inside,false)
  assert.deepEqual(ts.sample('door',[1,0,2],true).firedEvents,['onInteract'])
  assert.deepEqual(ts.sample('door',[1,0,2],true).firedEvents,[])
  ts.reset();assert.equal(ts.sample('door',[1,1,2],true).firedEvents.length,1)
})
test('swept plane is direction sensitive and immune to tunneling and fast travel',()=>{
  const g={x:1,y:2,z:4,normal:{x:0,y:0,z:1},radius:2}
  const a={x:-2,y:2,z:3},b={x:4,y:2,z:5}
  assert.equal(gateCrossing(a,b,g).centered,true)
  assert.equal(gateCrossing(a,b,g,2),null);assert.equal(gateCrossing(b,a,g),null)
  assert.equal(gateCrossing({...a,y:5},{...b,y:5},g).inside,false)
})

test('capsule caps, one-shot interaction and invalid geometry',()=>{
 const volumes=new TriggerSet().add('capsule',{kind:'capsule',center:[0,2,0],radius:1,height:4})
 assert.equal(volumes.sample('capsule',[0,4,0]).inside,true)
 assert.equal(volumes.sample('capsule',[.95,3.95,0]).inside,false)
 assert.throws(()=>volumes.add('bad',{kind:'sphere',center:[0,0,0],radius:-1}))
})
test('a failing disposal is observable and does not roll back the committed game event',()=>{
 const c=createCampaign(def)
 let reported=0,completed=0
 c.onCleanupError(()=>reported++)
 c.on(e=>{if(e.type==='completed')completed++})
 c.accept('parcel')
 c.scope.defer(()=>{throw Error('cleanup')})
 c.signal(get);assert.ok(c.signal(leave))
 assert.equal(reported,1);assert.equal(completed,1);assert.equal(c.points,40)
})
test('an unaccepted event cannot add score and a receipt remains idempotent after reloading',()=>{
 const storage=store(),c=createCampaign(def,{storage})
 c.accept('race');c.signal(start)
 assert.ok(!c.signal({...get,add:{score:9}}));assert.deepEqual(c.run.metrics,{})
 assert.ok(c.signal({...cross,add:{score:10},key:'one'}))
 assert.ok(!c.signal({...cross,add:{score:10},key:'one'}));assert.equal(c.run.metrics.score,10)
 c.abandon();c.accept('parcel');c.signal({...get,key:'ticket'})
 const saved=createCampaign(def,{storage})
 assert.ok(!saved.signal({...leave,key:'ticket'}));assert.equal(saved.points,0)
})
