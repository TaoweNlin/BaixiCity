import test from 'node:test'
import assert from 'node:assert/strict'
import {InstanceHost,compileCampaign,createCampaign,GateCourse} from '../src/index.js'
test('cancel during preparation, late result release and re-entry do not clobber the newer scene',async()=>{
  let ready,scene='home',events=[]
  const host=new InstanceHost({capture:()=>scene,restore:s=>{scene=s;events.push('return')}})
  host.register('slow',({scope,signal})=>{
    scope.defer(()=>events.push('cancel'))
    return new Promise(resolve=>{ready=()=>{assert.ok(signal.aborted);resolve({mount(){scene='bad'},dispose(){events.push('late')}})}})
  })
  host.register('other',()=>({mount(){scene='ready'},dispose(){events.push('exit')}}))
  const late=host.enter('slow');assert.ok(host.busy)
  assert.ok(!await host.enter('other'));assert.ok(host.leave())
  await host.enter('other');ready();assert.ok(!await late)
  assert.equal(scene,'ready');assert.equal(host.id,'other')
  host.leave();assert.equal(scene,'home')
  assert.deepEqual(events,['cancel','late','exit','return'])
  assert.equal(host.leave(),false)
})
test('failed setup restores the parent exactly once, also on the next visit',async()=>{
  let parent=10,count=0
  const host=new InstanceHost({capture:()=>parent,restore:v=>{parent=v;count++}})
  host.register('example',({payload})=>({
     mount({scope}){parent=3;scope.defer(()=>{parent=0});if(payload.bad)throw Error('cancelled')},
     dispose(){parent=-1}
  }))
  await assert.rejects(()=>host.enter('example',{bad:true}))
  assert.equal(parent,10);assert.equal(count,1)
  for(let n=0;n<4;n++){
    assert.equal(await host.enter('example'),true);assert.equal(parent,3)
    host.leave();assert.equal(parent,10)
  }
  host.dispose();assert.equal(count,5)
  await assert.rejects(()=>host.enter('example'))
})
test('prerequisites are validated and enforced in the runtime',()=>{
  const action={type:'activate',target:'hall'}
  const item=id=>({id,stages:[{id:'start',goals:[{id:'go',on:action.type,target:'hall'}]}]})
  const data={id:'kit',targets:['hall'],missions:[item('intro'),{...item('trial'),requires:['intro']}]}
  const c=createCampaign(compileCampaign(data))
  assert.ok(!c.isAvailable('trial'));assert.ok(!c.accept('trial'))
  c.accept('intro');c.signal(action);assert.ok(c.isAvailable('trial'))
  assert.ok(c.accept('trial'))
  data.missions[0].requires=['trial']
  assert.throws(()=>compileCampaign(data),/circular/)
  data.missions[0].requires=['missing']
  assert.throws(()=>compileCampaign(data),/unknown/)
})
test('course respects actor continuity, reset and return-side guidance',()=>{
  const g=new GateCourse([{id:'target',x:0,y:1,z:0,normal:{x:0,y:0,z:2},radius:4}],{maxStep:3})
  const p=z=>({x:1,y:1,z})
  assert.equal(g.sample('target',p(-2)),null);assert.equal(g.sample('target',p(2)),null)
  assert.ok(g.approach('target',p(2)).z<0)
  g.sample('target',p(-1));assert.ok(g.sample('target',p(1)).inside)
  g.sample('target',p(-1));g.sample('target',p(0),false)
  assert.equal(g.sample('target',p(1)),null)
})
