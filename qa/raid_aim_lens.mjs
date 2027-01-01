// Replay the F7 low-post reticle check with the actual optics, practice plates
// and pier colliders. No rendering device, pointer lock or window is required.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {damp,lerp,wrap} from '@arcforge2/core'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {makeSolids} from '../game/raid/quay/plan.js'
import {createRange,stations} from '../game/raid/cover/range.js'
import {shoulder} from '../game/tps/shoulder.js'
import {makeTrace} from '../game/tps/trace.js'
import {arsenal} from '../game/tps/loadout.js'

function station({id='02',hz=60,aspect=1440/810,index=0}={}){
 const a={...stations[index].start,speed:0,phase:0,grounded:true,vx:0,vy:0,vz:0,mode:'idle'}
 const view={yaw:a.yaw,pitch:.022}
 const s={id,active:true,shoulder:1,weapon:arsenal[id],draw:1,sprint:0,aim:0,reload:-1,swap:-1,distance:0}
 const world={},cam=new PerspectiveCamera(56,aspect,.08,200),hero={driver:{},root:new Group()}
 const arena=makeArena(world,makeSolids(),{west:696,east:818,north:86,south:118,y:.32})
 arena.enter()
 world.cast=arena.segment
 const range=createRange({scene:new Group()})
 range.choose(index)
 const lens=shoulder({hero,a,world,cam,camera:{view}},s)
 const trace=makeTrace({hero,a,world},range,lens,s)
 lens.reset()
 hero.root.position.copy(a)
 const dt=1/hz
 function tick(n=1){
   for(let i=0;i<n;i++){
     s.aim=lerp(s.aim,s.ads?1:0,damp(s.ads?17:21,dt))
     lens.tick(dt)
     const hit=range.trace(lens.eye,lens.axis,125)
     s.distance=trace.occluder(lens.eye,lens.axis,hit?.distance??5)?.t??hit?.distance??0
     lens.render()
   }
 }
 function input(dx,dy){
   const travel=lens.read({dx,dy,dz:0,manual:true})
   view.yaw=wrap(view.yaw-travel.dx);view.pitch+=travel.dy
 }
 function centre(p){
   for(let i=0;i<30;i++){
     const delta=p.clone().sub(lens.eye)
     const yaw=wrap(Math.atan2(delta.x,delta.z)-Math.atan2(lens.axis.x,lens.axis.z))
     const pitch=Math.atan2(-delta.y,Math.hypot(delta.x,delta.z))+Math.asin(lens.axis.y)
     const scale=lerp(.82,s.weapon.scope?.164:.5,s.aim)
     input(-yaw/scale,pitch/scale)
     tick()
   }
 }
 function offset(p){
   const ndc=p.clone().project(cam)
   return Math.hypot(ndc.x*405*aspect,ndc.y*405)
 }
 tick(hz*2)
 return {s,a,range,world,view,cam,lens,trace,centre,input,tick,offset,arena}
}
test('low post, three plates, 1440 × 810, original replay cadence',()=>{
 const {s,range,tick,offset,centre}=station()
 const distances=[12.84572,18.46698,12.34815]
 for(const i of [1,0,2]){
   const p=range.targets[i].center
   centre(p)
   assert.ok(offset(p)<.001)
   const start=s.distance
   assert.ok(Math.abs(start-distances[i])<.005)
   s.ads=true
   let peak=0
   for(let j=0;j<33;j++){tick();peak=Math.max(peak,offset(p))}
   const zoom=offset(p)
   centre(p)
   s.shoulder*=-1;tick(53)
   const side=offset(p)
   s.shoulder*=-1;tick(58);s.ads=false;tick(80)
   const recover=offset(p)
   console.log({i,start,peak,zoom,side,recover})
   assert.ok(peak<5&&side<1&&recover<1)
 }
})
test('scoped, narrow and high-rate lenses hold an arbitrary off-centre sample',()=>{
 for(const spec of [{id:'36',hz:30},{id:'41',hz:90,aspect:.71},{id:'08',hz:120},{id:'09',hz:60}]){
   const {s,range,tick,offset,centre,lens}=station(spec)
   const target=range.targets[1]
   const p=target.center.clone().add(new Vector3(0,.127,0))
   centre(p);s.ads=true;tick(1)
   // The plate moves after sampling. Its new centre and even its existence
   // must have no influence on the view.
   target.center.y+=.25;tick(3);target.alive=false;tick(spec.hz)
   assert.ok(offset(p)<1)
   assert.ok(lens.eye.distanceTo(p)>10)
 }
})
test('manual input, movement, muzzle obstruction and camera collision cancel an optical move',()=>{
 for(const change of ['input','walk','wall','boom','cover','barrel','recoil']){
   const {s,a,range,tick,centre,world,input,view,lens}=station()
   centre(range.targets[1].center);s.ads=true;tick(2)
   if(change==='input')input(.007,-.004)
   if(change==='walk')a.speed=.8
   if(change==='wall')s.wallStop=true
   if(change==='boom')world.cast=()=>({t:.44})
   if(change==='cover')s.cover={weight:.5}
   if(change==='barrel')s.blocked=true
   if(change==='recoil')lens.impulse(1,.8)
   const {yaw,pitch}=view
   tick(30)
   assert.ok(Math.abs(view.yaw-yaw)+Math.abs(view.pitch-pitch)<1e-9,change)
   if(change==='boom')assert.ok(s.cameraDistance<.45)
 }
})
test('inside shoulder retains the exposed side and the current wall blocks the sight',()=>{
 for(const id of ['02','36']){
   const {s,a,view,arena,cam,tick,lens,trace}=station({index:1,id})
   const ctrl=makeCover({a,s,view,arena})
   const run=count=>{
     while(count--){ctrl.update(1/60,{fwd:0,side:0,sprint:false});tick()}
   }
   ctrl.toggle();run(84)
   s.sighted=s.ads=true;run(72)
   const x=a.x,z=a.z,side=s.cover.side
   assert.ok(s.cover.ready&&s.cover.port==='side')
   const before=s.cameraDistance
   ctrl.side('shoulderDown');ctrl.side('shoulderUp');run(40)
   assert.ok(s.cameraDistance>before+.8&&cam.fov>52&&!s.scope)
   assert.ok(s.shoulder===-side&&s.cover.side===side&&Math.hypot(a.x-x,a.z-z)<.001)
   const outline=new Vector3(a.x,a.y+1.42,a.z).addScaledVector(lens.right,side*.37).project(cam)
   assert.ok(Math.abs(outline.x)<.75&&Math.abs(outline.y)<.75)
   trace.muzzle.set(x+1,a.y+1.39,z+side*.3)
   const result=trace.resolve()
   assert.ok(result.blocked&&result.reason==='sight')
   ctrl.side('shoulderDown');ctrl.side('shoulderUp');run(64)
   assert.ok(Math.abs(s.cameraDistance-before)<.012)
   assert.ok(!trace.resolve().blocked)
 }
})
test('steering once during a shoulder swap releases the camera until the next swap',()=>{
 const {s,range,tick,centre,view,input}=station()
 centre(range.targets[0].center)
 s.shoulder=-1;tick(3)
 input(.014,-.002)
 const {yaw,pitch}=view
 tick(45)
 assert.ok(Math.abs(view.yaw-yaw)+Math.abs(view.pitch-pitch)<1e-9)
})
test('a dispersed shot may hit solid cover, but a blocked centre or near muzzle cannot fire',()=>{
 const panel={x:-.2,y:0,z:2.37,w:.14,d:.125,h:2.6,id:'edge',active:true,kind:'high'}
 const world={},arena=makeArena(world,[panel],{west:-20,east:20,north:-20,south:20,y:0})
 arena.enter()
 const lens={eye:new Vector3(-.71,1.46,-1.5),axis:new Vector3(0,0,1),right:new Vector3(-1,0,0),up:new Vector3(0,1,0)}
 const state={id:'36',cover:{box:panel}}
 const trace=makeTrace({world,a:{y:0},hero:{}},{trace:()=>null},lens,state)
 trace.muzzle.set(0,1.45,0)
 assert.equal(trace.resolve().blocked,false)
 assert.equal(trace.resolve(.08).blocked,true)
 const contact=trace.resolve(.08,0,true)
 assert.ok(contact.wall&&contact.obstruction&&!contact.blocked&&!contact.hit)
 assert.equal(contact.body,panel)
 assert.ok(contact.point.z>2.30&&contact.point.z<2.32)
 trace.muzzle.set(-.19,1.45,2.22)
 assert.equal(trace.resolve(.08,0,true).blocked,true)
})
