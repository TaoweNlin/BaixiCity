// CPU-only checks. Browser captures are made separately with the GPU mutex.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Matrix4,Vector3,Texture} from 'three'
import {RenderGraph,DEFAULT_PASS_IDS} from '@arcforge2/render-graph'
import {EngineDevice,ResourceTracker} from '@arcforge2/gpu'
import {makeLTC} from '@arcforge2/lighting'
import {createCityGraph} from '../game/renderer/native/city-graph.js'
import {TextureBank} from '../game/renderer/native/textures.js'
import {Targets} from '../game/renderer/native/targets.js'
import {ColorVolume} from '../game/renderer/native/color.js'
import {ContactLight} from '../game/renderer/native/contact.js'
import {lighting} from '../game/renderer/native/lighting.js'

const noop=()=>{}
function recorder(){
 const writes=[],hashes=[],live=new Set(),device={
  features:new Set(),addEventListener:noop,removeEventListener:noop,destroy:noop,
  queue:{
   writeBuffer(b,start,data,off,n){writes.push(data.slice(off,off+n))},
   writeTexture(dst,data){hashes.push(createHash('sha256').update(data).digest('hex'))},
   copyExternalImageToTexture:noop
  },
  createSampler:()=>({}),createBindGroup:v=>v,
  createBuffer:resource,createTexture:resource,
  createShaderModule:v=>v,createRenderPipeline:()=>({getBindGroupLayout:()=>({})})
 }
 function resource(v){
   const r={...v,createView:()=>({owner:r}),destroy(){assert(live.delete(r),'resource destroyed twice')}}
   live.add(r)
   return r
 }
 return {device,writes,hashes,live}
}

test('ArcForge 2.1 executes the city passes once, retaining dynamic switches and imported targets',()=>{
 const {device,live}=recorder(),resources=new ResourceTracker()
 const events=[],taps=[],tap=name=>()=>events.push(name)
 const timer={stamp:name=>taps.push(name)}
 const context={getCurrentTexture:()=>({createView:()=>({})})}
 const frame={settings:{shadows:true,debug:0},cam:{userData:{}}}
 const encoder={beginRenderPass(descriptor){
   const {label}=descriptor
   if(label==='Geometry / MRT')events.push('z-'+descriptor.depthStencilAttachment.depthLoadOp)
   return {end:noop,setBindGroup:noop}
 }}
 const actor={},city={fx:{},giRevision:1}
 const services={
   scene:{},frame,
   sky:{encode:tap('sky')},water:{prepare:tap('water-selector'),checkConsumers:tap('water-consumers'),encode:tap('water')},
   assets:{record:tap('pages')},streams:{
     collect:tap('collect'),encode:tap('visibility'),draw:(p,mode)=>events.push(mode),
     living:[1],envelopes:[1]
   },
   bank:{prepare:tap('mips')},materials:{prepare:tap('material')},
   light:{solar:{encode:tap('solar')},bake:tap('bake'),update:tap('lights'),encode:tap('direct')},
   probe:{setWorld:tap('world'),update:tap('updateGI'),encode:tap('gi')},
   enclosure:{setWorld:tap('scene'),update:tap('updateReflection'),encode:tap('radiance')},
   feet:{encode:tap('feet')},screen:{encode:tap('screen')},
   character:{fringe:tap('fringe'),draw:tap('character'),shadow:tap('rig-shadow')},
   effects:{encode:(e,t,f,m,fx)=>{assert.equal(fx,city.fx);events.push('effects')}},
   spray:{encode:(e,t,f,m,w,a)=>{assert.equal(a,actor);events.push('spray')}},
   rain:{encode:tap('rain')},air:{encode:tap('air')},
   temporal:{encode(){events.push('taa');return 2}},
   display:{encode(e,t,v,m,f,k){assert.equal(k,2);events.push('present')}}
 }
 const pipeline=createCityGraph({device,resources,timer,context},services),{graph}=pipeline
 assert(graph instanceof RenderGraph)
 const resize=(w,h)=>{
   const t=new Targets(device,w,h,{resources})
   assert.equal(t.compact,false)
   assert.equal(t.halfResIndirect,false)
   const total=live.size
   pipeline.resize(t,{},[1,2,3])
   const schedule=DEFAULT_PASS_IDS.filter(k=>k!=='water-planar')
   schedule.splice(schedule.indexOf('geometry-mrt')+1,0,'water-consumers','water-planar')
   assert.deepEqual(graph.compiled.order,schedule)
   assert.deepEqual(graph.compiled.culled,[])
   assert.equal(graph.compiled.pool.physicalCount,0)
   assert.equal(live.size,total)
   assert.equal(graph.inspectResource('depth').owner,t.depthTex)
   return t
 }
 let targets=resize(1440,810)
 const first=graph.compiled
 pipeline.encode(encoder,city,actor)
 assert.deepEqual(events,[
  'sky','water-selector','pages','collect','solar','world','scene','bake','updateGI','updateReflection',
  'mips','material','lights','visibility','shadow','rig-shadow','shadow','rig-shadow','shadow','rig-shadow',
  'shell','z-load','opaque','water-consumers','water','radiance','direct','gi','screen','feet','fringe','character',
  'clear','effects','spray','rain','air','taa','present'
 ])
 assert.deepEqual(taps,['shadow0','shadow1','shadow2','blocksZ','geometry','actors','forward'])
 events.length=taps.length=0
 frame.skipEnvelope=true;frame.settings.shadows=false;frame.settings.debug=4
 pipeline.encode(encoder,city,actor)
 assert.equal(graph.compiled,first)
 assert(!events.includes('world')&&!events.includes('fringe')&&!events.includes('clear'))
 assert(events.includes('z-clear'))
 assert.deepEqual(taps,['geometry'])
 targets.dispose()
 targets=resize(1920,1080)
 city.giRevision++
 events.length=0
 frame.settings.debug=0
 pipeline.encode(encoder,city,actor)
 assert(events.includes('world')&&events.includes('character'))
 graph.dispose()
 targets.dispose()
 assert.equal(live.size,0)
 assert.equal(resources.countScope(),0)
})

test('Device loss and disposal preserve generation ownership and unload printed signs on demand',async()=>{
 const {device,live}=recorder()
 let lose,copyCount=0,onLostCount=0
 device.lost=new Promise(res=>{lose=res})
 const adapter={info:{},features:new Set(['indirect-first-instance']),limits:{},requestDevice:async()=>device}
 const gpu={requestAdapter:async()=>adapter,getPreferredCanvasFormat:()=>'bgra8unorm'}
 const engine=await EngineDevice.create({getContext:()=>({configure:noop,unconfigure:noop})},{
  gpu,onLost(){onLostCount++},requireIndirectFirstInstance:true,canvasCopySrc:true
 })
 const bank=new TextureBank(device,{resources:engine.resources})
 const sheet=new Texture()
 Object.defineProperty(sheet.source,'data',{get(){copyCount++;return {width:8,height:8}}})
 sheet.dropPrint=()=>256
 const v=bank.get(sheet)
 const reads=copyCount
 assert.equal(bank.get(sheet),v)
 assert.equal(copyCount,reads)
 assert.equal(bank.printBytes,256)
 sheet.dispose()
 assert.equal(bank.items.size,0)
 bank.dispose()
 lose({reason:'unknown'})
 await Promise.resolve()
 assert.equal(onLostCount,1)
 engine.dispose()
 engine.dispose()
 assert.equal(live.size,0)
 assert.equal(engine.resources.countScope(),0)
})

test('Street feet use the pending local ankle palette and preserve capsule dimensions',()=>{
 const {device,writes,live}=recorder()
 const feet=new ContactLight(device)
 const ankle={name:'foot-1',matrixWorld:new Matrix4().makeTranslation(400,0,0)}
 const palette={pending:true,parent:new Matrix4().makeTranslation(3,1,7),data:[{matrix:new Matrix4()}]}
 const skeleton={bones:[ankle],bxStreetPose:palette}
 const encoder={beginRenderPass:()=>({setPipeline:noop,setBindGroup:noop,draw:(v,k)=>assert.equal(k,1),end:noop})}
 const draw=()=>feet.encode(encoder,{}, {settings:{ao:true},eye:new Vector3()},{stamp:noop},[{skeleton},{skeleton}])
 draw()
 assert.equal(writes[0].length,8)
 assert.equal(writes[0][0],3)
 ankle.matrixWorld.copy(palette.parent);palette.pending=false
 draw()
 assert.deepEqual(writes[0],writes[1])
 feet.dispose()
 assert.equal(live.size,0)
})

test('17.1 reference grade volumes, area light fit, solar projection and terrain height',()=>{
 const previous=globalThis.GPUTextureUsage
 globalThis.GPUTextureUsage??={COPY_DST:2,TEXTURE_BINDING:4}
 try{
   const {device,hashes,live}=recorder()
   const lut=new ColorVolume(device),ltc=makeLTC(device)
   assert.deepEqual(hashes,[
     '4db4572571a7fdb5d92562e39576c7520fd9692a86a228aa56c99973532e9292',
     '280613564845bf4e0354ae0c7c0d64af9cfbc74858f5cf2b3d535e322913a4cc',
     '507c04e5cf11c383c6307080be2cd7465460c6891bcb9c7bdf5a67ae6fb0d491',
     '8b15c33bd5438ab04732b916c02b0755a8835f3991b229cd2e1d07ae10073f0a'
   ])
   assert.match(lighting,/q\.w\*745\./)
   assert.match(lighting,/1330\.0+-p\.y/)
   lut.dispose();ltc.destroy()
   assert.equal(live.size,0)
 }finally{if(previous===undefined)delete globalThis.GPUTextureUsage}
})
