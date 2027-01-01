import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {compileCover,wallPoint} from '@arcforge2/gameplay'
import {edgeRoute,bind,home,port} from '../game/raid/cover/field.js'
import {makeSolids,markers} from '../game/raid/quay/plan.js'
import {wrap} from '@arcforge2/core'
const pi=Math.PI
const make=(id='box',x=0,z=0,h=2.21,w=3,d=2.16,yaw=0)=>({id,x,z,h,w,d,yaw,y:0,active:true,cover:true,kind:h<1.46?'low':'high'})
export function stage(solids=[make()],spawn={x:-2.12,y:0,z:-.47,yaw:pi/2},fps=60,bounds={west:-42,east:42,north:-41,south:41,y:0}){
 const arena=makeArena({},solids,bounds)
 const a={speed:0,grounded:true,vx:0,vz:0,vy:0,phase:0,mode:'idle',...spawn}
 const view={yaw:a.yaw,pitch:0}
 const s={shoulder:1,held:false,sighted:false,queuedShot:false,draw:1,reload:-1,swap:-1}
 const notes=[]
 const ctrl=makeCover({arena,a,view,s,notice:n=>notes.push(n)})
 const samples=[]
 function run(n=1,values={}){
   const input={fwd:0,side:0,sprint:false,...values}
   for(let i=0;i<n;i++){
    const prev={...a}
    ctrl.update(1/fps,input)
    assert.ok(Number.isFinite(a.x+a.z+a.yaw))
    assert.ok(arena.clear(a.x,a.z,.309),JSON.stringify([a.x,a.z,ctrl.held?.state]))
    assert.ok(Math.hypot(a.x-prev.x,a.z-prev.z)<7.19/fps,'root teleported')
    if(!ctrl.held)continue
    const c=ctrl.held
    assert.ok(c.blind>=-1e-6&&c.peek>=-1e-6&&c.peek+c.blind<1.0001)
    samples.push([c.state,c.along,c.side,c.facing,c.edge,c.peek,c.slide,c.port])
   }
   return ctrl.held
 }
 const settle=()=>{ctrl.toggle();return run(fps*1.18)}
 return {arena,ctrl,run,settle,notes,view,s,a,samples}
}
test('authoring: seams merge, doors and stacks do not create invisible faces',()=>{
 const a=make('left',0,0,1.063,1.26,1.22),b=make('right',0,1.33,1.063,1.26,1.22)
 const g=compileCover([a,b,{...a,id:'roof',y:2},{...b,id:'fuel',cover:false}])
 const side=g.owners.get(a).find(f=>f.nx>.99)
 assert.equal(side.members.length,2)
 assert.equal(g.owners.size,2)
 assert.ok(g.adjacent(side,+1).box===b)
 assert.ok(g.adjacent(side,-1).box===a)
})
test('authoring: all four normals on a rotated prop support a real turn',()=>{
 const angle=pi*.183,b=make('rotated',1,3,2.15,4.25,3.18,angle)
 const {arena}=stage([b])
 for(const f of arena.coverGraph.edges)for(const sign of [-1,1]){
   const p=bind(f,home(f)*sign)
   const leg=edgeRoute(arena,p,sign)
   assert.ok(leg&&leg.curve.length>9)
   const q=stage([b],{...p.anchor,y:0,yaw:p.yaw})
   q.settle();assert.equal(q.ctrl.offer?.kind,'corner')
   q.ctrl.action();q.run(94)
   assert.equal(q.ctrl.held.face.key,leg.end.face.key)
   assert.ok(Math.abs(wrap(q.view.yaw-leg.end.yaw))<.05)
 }
})
for(const hz of [30,60,120]){
 test(hz+'Hz: corner approach, reverse, blind, sprint and buffered input',()=>{
  const h=stage([make()],{x:-3.42,y:0,z:-.92,yaw:pi/2},hz)
  const c=h.settle();assert.equal(c.side,-1)
  h.s.sighted=true;h.run(hz*.74)
  assert.ok(c.peek>.99&&c.ready&&c.port==='side')
  h.ctrl.side('shoulderDown');h.run(hz*.36);h.ctrl.side('shoulderUp');h.run(hz*1.85)
  assert.ok(c.side>0&&c.peek>.99&&c.edge<.075)
  h.s.sighted=false;h.run(hz*.56)
  assert.ok(c.edge>.35&&c.peek<.005)
  h.s.held=true;h.run(hz*.6);assert.ok(c.blind>.99)
  h.s.held=false;h.run(hz*.6)
  h.run(hz*.28,{sprint:true,side:1});assert.ok(!h.ctrl.held)
 })
 test(hz+'Hz: crouch centre, over top and either side share one physical post',()=>{
   const h=stage([make('low',0,0,1.063,1.04,5)],{x:-3.64,z:0,y:0,yaw:pi/2},hz)
   const c=h.settle()
   for(const side of [1,-1]){
    h.s.sighted=true;h.run(hz*.51)
    assert.ok(c.port==='top'&&c.peek>.99)
    h.s.sighted=false;h.run(hz*.42)
    h.run(hz*1.84,{side});h.run(hz*.38)
    assert.ok(c.edge>=.395&&c.edge<.44)
    h.s.sighted=true;h.run(hz*.76)
    assert.ok(c.port==='side'&&c.peek>.99&&c.side===side)
    h.s.sighted=false;h.run(hz*.55);h.run(hz*1.14,{side:-side});h.run(hz*.25)
   }
 })
}
test('a long wall protects the player in the middle: aim alone cannot auto-travel',()=>{
 const h=stage([make('cargo',0,0,2.7,2.5,9.3)])
 const c=h.settle(),z=h.a.z
 h.s.sighted=true;h.run(122);h.s.held=true;h.run(33)
 assert.ok(Math.abs(h.a.z-z)<.002)
 assert.equal(c.peek+c.blind,0)
 h.run(173,{side:1});assert.ok(c.peek>.96)
 h.s.reload=.27;h.run(16)
 assert.equal(c.peek,0);assert.ok(!c.ready)
})
test('a solid extension seals the muzzle side, clearing it reopens the position',()=>{
 const h=stage([make(),{...make('seal',-.65,-1.48,2.3,1.55,.77),cover:false}])
 const c=h.settle();h.s.sighted=true;h.run(60)
 assert.equal(c.peek,0);assert.ok(c.stopReason)
 h.arena.solids[1].active=false;h.arena.sync();h.run(61)
 assert.ok(c.peek>.99)
 h.arena.solids[0].active=false;h.arena.sync();h.run()
 assert.equal(h.ctrl.held,null)
})
test('real pier: find and travel to another physical cover, cancel or lose a destroyed destination',()=>{
 for(const stop of ['finish','cancel','destroy']){
  const h=stage(makeSolids(),markers.start,60,{west:696,east:818,north:86,south:118,y:.32})
  const c=h.settle()
  assert.equal(c.box.id,'quay.a.stop');assert.equal(h.ctrl.offer?.kind,'rush')
  const target=h.ctrl.offer.end.box
  h.ctrl.action();h.run(18);assert.equal(h.ctrl.held.mode,'rush')
  if(stop==='cancel')h.ctrl.toggle()
  if(stop==='destroy'){target.active=false;h.arena.sync()}
  h.run(212)
  if(stop!=='finish')assert.equal(h.ctrl.held,null)
  else assert.ok(h.ctrl.held?.box===target&&h.ctrl.held?.mode==='post')
 }
})


test('a sprint carried into approach does not eject the player until the modifier is re-armed',()=>{
 const h=stage([make()],{x:-5.22,y:0,z:.11,yaw:pi/2,vx:5})
 h.ctrl.toggle()
 h.run(94,{sprint:true,fwd:1})
 assert.equal(h.ctrl.held?.mode,'post')
 h.run(6)
 h.run(16,{side:-1,sprint:true})
 assert.equal(h.ctrl.held,null)
})
test('moving away from an aimed edge cannot repeatedly snap to the original side',()=>{
 for(const dir of [-1,1]){
   const h=stage([make('tall',0,0,2.15,3,3.6)],{x:-2.37,y:0,z:1.35*dir,yaw:pi/2})
   const q=h.settle()
   h.s.sighted=true;h.run(69)
   assert.ok(q.peek>.99&&q.side===dir)
   h.run(155,{side:-dir})
   assert.ok(q.side===-dir&&q.along*dir< -1.67&&q.peek>.96,'stuck on departing side')
   const sequence=h.samples.filter((v,i,l)=>v[0]!==l[i-1]?.[0]).map(v=>v[0])
   assert.equal(sequence.filter(x=>x==='retract').length,1,'peek feedback loop')
 }
})
test('an interrupted edge change never leaks the pending firing port into the movement state',()=>{
 const h=stage()
 const q=h.settle()
 h.s.sighted=true;h.run(65);h.ctrl.side('shoulderDown')
 h.run(22);h.ctrl.side('shoulderUp');h.run(24)
 h.s.sighted=false;h.run(61)
 assert.equal(q.auto,0);assert.equal(q.port,null)
 assert.equal(q.ready,false);assert.equal(q.peek+q.blind,0)
 assert.ok(q.edge>=.368)
 h.run(35,{fwd:-1})
 assert.equal(h.ctrl.held,null)
})
test('loss of a neighbouring crate shortens a rail without teleporting the player',()=>{
 const a=make('one',0,0,1.08,1.44,1.29),b=make('two',0,1.39,1.08,1.44,1.29)
 const h=stage([a,b],{x:-2.32,z:.2,y:0,yaw:pi/2})
 const q=h.settle()
 assert.equal(q.face.members.length,2)
 const z=h.a.z
 b.active=false;h.arena.sync()
 h.run()
 assert.ok(q.box===a&&q.face.members.length===1&&h.ctrl.held===q)
 assert.ok(Math.abs(h.a.z-z)<.011)
})
test('a changed spawn discards the old motion constraint before movement',()=>{
 const h=stage()
 h.settle();h.a.x=-11
 h.run()
 assert.equal(h.ctrl.held,null)
 assert.equal(h.a.x,-11)
})


test('the guarding side stays put until the next player command',()=>{
 const h=stage([make()],{x:-3,y:0,z:.88,yaw:pi/2})
 const q=h.settle(),previous=q.side,pos=h.a.z
 h.ctrl.side('guard');h.run(183)
 assert.equal(q.side,-previous)
 assert.ok(Math.abs(h.a.z-pos)<.003)
 h.s.sighted=true;h.run(64)
 assert.ok(q.peek>.98&&q.side===previous)
})
