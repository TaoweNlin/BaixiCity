// No GPU: verify the integrated graph order and exceptions independently of
// the low-level command encoder tests.
import assert from 'node:assert/strict'
import test from 'node:test'
import {ResourceTracker} from '@arcforge2/gpu'
import {WaterPlane} from '../game/renderer/native/water-plane.js'
import {createCityGraph} from '../game/renderer/native/city-graph.js'

const noop=()=>{}
test('city checks the same frame after MRT and before the mirror, including a camera cut',()=>{
 const order=[]
 const encoder={beginRenderPass({label,depthStencilAttachment:d}){
    if(label==='Geometry / MRT')order.push('depth.'+d.depthLoadOp)
    return {end:noop,setBindGroup:noop}
 }}
 const streams={collect:noop,encode:()=>order.push('cull'),draw:(_,pass)=>order.push(pass),living:[],envelopes:[1]}
 const water={prepare:noop,checkConsumers:()=>order.push('check'),encode:()=>order.push('mirror')}
 const frame={settings:{debug:0,shadows:true},cam:{userData:{}}}
 const light={bake:noop,update:noop,encode:noop,solar:{encode:noop}},stage={encode:noop,prepare:noop,record:noop,setWorld:noop,update:noop}
 const pipeline=createCityGraph({timer:null},{
    scene:{},frame,water,streams,light,sky:stage,assets:stage,bank:stage,materials:stage,probe:stage,enclosure:stage,feet:stage,
    screen:{encode:()=>order.push('gloss')},character:{shadow:noop},effects:stage,spray:stage,rain:stage,air:stage,
    temporal:stage,display:stage,generator:stage
 })
 pipeline.resize({w:301,h:173,gbuf:[1,2,3,4]},null,[1,2,3])
 pipeline.encode(encoder,{})
 assert.deepEqual(order,['cull','shadow','shadow','shadow','shell','depth.load','opaque','check','mirror','gloss','clear'])
 order.length=0
 frame.skipEnvelope=true
 frame.settings.shadows=false
 pipeline.encode(encoder,{})
 assert.deepEqual(order,['cull','depth.clear','opaque','check','mirror','gloss','clear'])
})
test('rear, debug and disabled paths retain the original mirror draws; restore reowns all resources',()=>{
 const gpu=()=>({resources:new ResourceTracker(),device:{
    createShaderModule:x=>x,createComputePipeline:x=>x,createBuffer:d=>({...d,destroy:noop})
 }})
 const a=gpu(),b=gpu(),water=new WaterPlane(a)
 assert.equal(a.resources.stats().totalCount,3)
 const frame={settings:{debug:0}}
 let scans=0
 water.consumers.encode=()=>{scans++;return true}
 const check=()=>water.checkConsumers(null,null,{planarCommands:()=>({})},null,frame)
 assert.equal(check(),false)
 water.enabled=true;water.opt[1]=.5
 assert.equal(check(),true)
 water.rear=true
 assert.equal(check(),false)
 water.rear=false;water.opt[1]=-1
 assert.equal(check(),false)
 water.opt[1]=.1;frame.settings.debug=19
 assert.equal(check(),false)
 frame.settings.debug=0;frame.settings.planarConsumers=false
 assert.equal(check(),false)
 assert.equal(scans,1)
 water.restore(b)
 assert.equal(a.resources.stats().totalCount,0)
 assert.equal(b.resources.stats().totalCount,3)
 water.dispose();water.dispose()
 assert.equal(b.resources.stats().totalCount,0)
})
