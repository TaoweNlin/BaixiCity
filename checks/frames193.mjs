import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from 'three'
import {FrameGenerator} from '../game/renderer/native/frame-generation.js'
import {ResolutionBudget} from '../game/renderer/native/resolution-budget.js'
import {preferences} from '../game/client/preferences.js'

test('Mobile: target full renders, ignore pauses; bounded downscale and gradual recovery',()=>{
 const b=new ResolutionBudget()
 let clock=0
 const feed=(n,dt,pair=false)=>{for(let i=0;i<n;i++)b.sample(clock+=dt,pair)}
 feed(90,1000/30,true)
 assert.equal(b.scale,1)
 feed(1,800);feed(3,60);b.pause()
 assert.equal(b.changes,0)
 feed(60,44)
 assert.equal(b.level,1)
 feed(270,50,true)
 assert.equal(b.scale,.72)
 assert(b.ratio(320,568,.88)*320*.88>=239.999)
 b.pause();feed(85,16.66)
 assert.equal(b.scale,.72)
 feed(3900,16.66)
 assert.equal(b.scale,1)
 feed(280,1000/30,true);assert.equal(b.scale,1)
 b.reset();assert.equal(b.changes,0)
})

test('Settings accept two independent toggles and preserve uncapped user values',()=>{
 const s={quality:'low',mobileLite:true,frameGen:false,frameMeter:true,crowds:2,cars:2,reach:13980,localShadows:true,parallax:true,musicTrack:8,other:97}
 const p=preferences('test',{getItem:key=>key==='test.preferences.1'?JSON.stringify(s):null})
 delete s.other;assert.deepEqual(p,s)
})
const noop=()=>{}
function fixture(){
 const track=[]
 const pass={setBindGroup:noop,setPipeline:noop,draw:noop,dispatchWorkgroups:noop,end:noop}
 const encoder={beginRenderPass({label}){track.push(label);return pass},beginComputePass({label}){track.push(label);return pass},clearBuffer:noop,finish:noop}
 const device={createCommandEncoder:()=>encoder,queue:{writeBuffer:noop,submit:noop}}
 const engine={device,format:'bgra8unorm',context:{getCurrentTexture:()=>({createView:()=>({})})}}
 const g=new FrameGenerator(engine)
 const f={cam:{fov:54},vp:new Matrix4(),prevVP:new Matrix4(),frameIndex:0,history:true,grade:'day',dt:1/30,
  eye:new Vector3(),axis:new Vector3(0,0,1),settings:{taa:true,debug:0}}
 const targets={w:256,h:144}
 const output={encode:()=>track.push('world')}
 g.resize(targets,f)
 g.enabled=g.ready=true
 g.pipe={};g.binding={groups:[{},{}],colour:[{},{}],matrix:new Matrix4(),values:new Float32Array(16)}
 const tick=(allowed=true,dt=1/60)=>{
   if(!g.presentOrArm(allowed,dt)){g.encode(output,encoder,targets,{stamp:noop},f,1+(f.frameIndex%2));f.frameIndex++}
   return g.last
 }
 return {g,f,track,tick}
}

test('Generated and native frames alternate without a second simulation or history write',()=>{
 const {g,track,tick}=fixture()
 assert.equal(tick(),'seed')
 for(let n=0;n<60;n++){
   assert.equal(tick(),'generated')
   assert.equal(tick(),'native')
 }
 assert.equal(g.real,61);assert.equal(g.stats().output,121)
 assert.equal(track.filter(x=>x==='Interpolate / half').length,60)
 assert.equal(track.filter(x=>x==='world').length,61)
 assert.equal(g.dropped,0)
})
test('No interpolation across cuts, lost history, debug, time changes or long pauses',()=>{
 const {g,f,tick}=fixture()
 tick();assert.equal(tick(),'generated')
 assert.equal(tick(false),'direct');assert.equal(g.dropped,1)
 assert.equal(tick(),'seed');f.axis.set(1,0,0);assert.equal(tick(),'seed')
 f.eye.x+=80;assert.equal(tick(),'seed')
 f.grade='night';assert.equal(tick(),'seed')
 f.history=false;assert.equal(tick(),'seed')
 f.settings.debug=3;assert.equal(tick(),'direct')
 f.settings.debug=0;f.history=true;assert.equal(tick(),'seed')
 assert.equal(tick(true,.1),'direct');assert.equal(tick(),'seed')
 f.settings.taa=false;assert.equal(tick(),'direct')
 assert.equal(g.pending,false)
 g.dispose();assert.equal(g.bytes,0)
})
test('Unavailable async WebGPU pipeline degrades to normal frames, without allocating history',async()=>{
 const d={pushErrorScope:noop,popErrorScope:async()=>null,createShaderModule:()=>({}),createComputePipelineAsync:()=>Promise.reject(Error('driver rejected')),createRenderPipelineAsync:()=>Promise.resolve({})}
 const g=new FrameGenerator({device:d,format:'rgba8unorm'})
 const warn=console.warn
 try{console.warn=noop;g.enable(true);await g.warming}finally{console.warn=warn}
 assert.match(g.error,/driver rejected/)
 assert.equal(g.presentOrArm(true,.016),false)
 assert.equal(g.bytes,0);g.dispose()
})