import * as T from 'three'
import {openDevice,tex,set} from './device.js'
import {createCityGraph} from './city-graph.js'
import {loadKernels} from './kernels.js'
import {TextureBank} from './textures.js'
import {WaterPlane} from './water-plane.js'
import {Frame} from './frame.js'
import {SurfacePages} from '../streaming/index.js'
import {Materials,layouts} from './surfaces.js'
import {SceneStreams} from './geometry.js'
import {DirectLight} from './lighting.js'
import {ContactLight} from './contact.js'
import {Air} from './air.js'
import {ScreenLight} from './screen.js'
import {Temporal} from './temporal.js'
import {Display} from './display.js'
import {ResolutionBudget} from './resolution-budget.js'
import {FrameGenerator} from './frame-generation.js'
import {createTyreSpray} from '../../fleet/research/spray/index.js'
import {NativeEffects} from '../../effects/webgpu.js'
import {Precipitation} from './rain.js'
import {Targets} from './targets.js'
import {createIrradiance} from '../../shops/research/irradiance/index.js'
import {createRadiance} from '../../fleet/research/radiance/index.js'
import {createSky} from '@arcforge2/atmosphere'
import {cloudDomain} from './solar-disc.js'
import {createCharacterPass} from '../../actors/research/index.js'
const limits={high:4467000,medium:2290000,low:940000}
const allowed=['high','medium','low']
export async function createNative(canvas,params={}){
 const {quality='high',night=false,measure=false,inspect=false,onLost,settings={}}=params
 const deviceState=await openDevice(canvas,{measure,onLost})
 try{
    return await createResources(canvas,params,deviceState,quality,night,inspect,settings)
 }catch(e){deviceState.dispose();throw e}
}
async function createResources(canvas,params,deviceState,quality,night,inspect,settings){
 const {device:d,format,errors,timer,resources,capabilities}=deviceState
 const report={vendor:capabilities.vendor,architecture:capabilities.architecture,format,enabled:capabilities.enabledFeatures}
 const scene=params.resume?.scene??new T.Scene(),cam=params.resume?.cam??new T.PerspectiveCamera(54,1,.058,13980)
 scene.fog??=new T.FogExp2(0xa2caff,.0046)
 const options=params.resume?.options??{taa:true,debug:0,splitWindows:true,forms:true,bakedAssets:true,reflectionHistory:true,worldGI:true,transfer:true,virtualGround:true,parallax:true,layers:true,localShadows:true,regionLight:1,regionGrade:1,shadows:true,ao:true,gi:true,volume:true,reflections:true,bloom:true,adapt:true,exposure:.819,...settings}
 const pack=await loadKernels()
 const bank=new TextureBank(d,{resources}),binding=layouts(d),materials=new Materials(d,bank,binding)
 const character=createCharacterPass(d,{motion:true,fringe:true,seed:settings.materialSeed,stableRows:true})
 const streams=new SceneStreams(d,pack,materials,character,binding.world)
 const assets=streams.assets=new SurfacePages(d,binding.detail,streams,{library:character.library,seed:settings.materialSeed,persist:settings.cache!==false})
 materials.detail=true
 streams.debug=inspect
 const frame=new Frame(d,scene,cam,options,quality)
 const water=frame.tide=new WaterPlane(deviceState)
 const rain=new Precipitation(d,{resources}),spray=createTyreSpray(d),effects=new NativeEffects(d)
 const sky=createSky(d,{quality,resources,cloudBounds:cloudDomain,width:quality==='low'?1024:quality==='high'?4096:2048,cloudWidth:quality==='high'?4096:2048,updateScale:quality==='high'?1.41:1})
 const enclosure=createRadiance(d,{quality})
 const probe=createIrradiance(d,{quality,minOpenness:.295,groundColor:[.213,.179,.149],gain:1.08})
 const feet=new ContactLight(d,resources),air=new Air(d,bank,resources),screen=new ScreenLight(d,bank),temporal=new Temporal(d,bank),light=new DirectLight(d,quality,resources),display=new Display(d,format,bank,resources)
 const generator=new FrameGenerator(deviceState,inspect)
 const pipeline=createCityGraph(deviceState,{generator,scene,frame,sky,water,assets,streams,bank,materials,light,probe,enclosure,feet,screen,character,effects,spray,rain,air,temporal,display})
 const budget=new ResolutionBudget()
 let profile=quality,targets=null,clearGroup,shadowSize=0,shadows=[]
 let cpu=0,lastCpu=0
 function resize(width=innerWidth,height=innerHeight,fixedSize=false){
  if(!Number.isFinite(width)||!Number.isFinite(height)){width=innerWidth;height=innerHeight}
  cam.aspect=width/height;cam.updateProjectionMatrix()
  const lite=profile==='low'&&!!options.mobileLite
  if(lite!==!!options.lite){
    if(lite){
      options.beforeLite={volume:options.volume,reflections:options.reflections,localShadows:options.localShadows,parallax:options.parallax}
      options.volume=options.reflections=options.localShadows=options.parallax=false
    }else{
      Object.assign(options,options.beforeLite)
      delete options.beforeLite
    }
    budget.reset()
  }
  options.lite=frame.lite=cam.userData.bxLite=lite
  const nativeRatio=fixedSize?1:Math.min(Math.max(1,devicePixelRatio||1),profile==='high'?1.6:profile==='medium'?1.18:.88,Math.sqrt(limits[profile]/Math.max(1,width*height)))
  frame.resolutionScale=lite&&!fixedSize?budget.ratio(width,height,nativeRatio):1
  const pr=nativeRatio*frame.resolutionScale
  const w=Math.max(4,Math.round(width*pr)),h=Math.max(4,Math.round(height*pr))
  const ss=lite?512:profile==='high'?2048:profile==='medium'?1536:1024
  const layers=frame.shadowCount=lite?1:3
  if(targets&&targets.w===w&&targets.h===h&&ss===shadowSize)return
  canvas.width=w;canvas.height=h;frame.reset()
  if(ss!==shadowSize){
    if(frame.shadowMap)resources.release(frame.shadowMap)
    shadowSize=ss
    frame.shadowMap=resources.track('texture',tex(d,'稳定方向光阴影',ss,ss,'depth32float',{layers}),ss*ss*layers*4,'shadow','shadow-csm')
    frame.shadowSampler=d.createSampler({label:'PCF',compare:'less-equal',magFilter:'linear',minFilter:'linear'})
    shadows=Array.from({length:layers},(_,layer)=>frame.shadowMap.createView({dimension:'2d',baseArrayLayer:layer,arrayLayerCount:1}))
  }
  targets?.dispose()
  const t=targets=new Targets(d,w,h,{resources})
  water.resize(t,frame);light.resize(t,frame,sky);probe.resize(t,frame,sky);enclosure.resize(t,frame,sky);screen.resize(t,frame,sky,probe,enclosure)
  clearGroup=set(d,binding.clear,[sky.view,sky.sampler,t.shaded,enclosure.view,enclosure.uniform,t.range,t.depth,t.normal,light.lights,light.grid])
  effects.resize(t,frame);spray.resize(t,frame);rain.resize(t,frame);feet.resize(t,frame);air.resize(t,frame,light,sky);temporal.resize(t,frame);display.resize(t,frame)
  generator.resize(t,frame)
  pipeline.resize(t,clearGroup,shadows)
 }
 // The local up vector is shared. Yaw the light into the coordinate
 // system of an isolated room without affecting the outdoor camera.
 const outdoorSun=new T.Vector3()
 function draw(city,hero,a,clock){
  const start=performance.now()
  if(errors.length)throw Error(errors[0].slice(0,1024))
  const t=targets
  frame.scene=city.renderRoot??scene
  rain.prepare(city,frame)
  const cover=city.climate?.cloud??0
  if(Math.abs(cover-(frame.cloud||0))>.036||cover===0&&frame.cloud){
    sky.setWeather({coverage:.552+.44*cover,windSpeed:14.4+6.329*cover,exposure:1.-cover*.307})
    frame.cloud=cover
  }
  cam.userData.distortion=!!(city.fx?.visible&&city.fx.active&&!options.debug)
  const localSun=city.localSun&&!frame.night&&!frame.evening
  if(localSun){
    outdoorSun.copy(frame.sun)
    frame.sun.fromArray(city.localSun).normalize()
  }
  try{
    frame.prepare(t.w,t.h,clock,shadowSize,a)
    timer.begin()
    const e=d.createCommandEncoder({label:'白汐 '+frame.frameIndex})
    frame.profiler=timer
    pipeline.encode(e,city,a)
    const after=timer.finish(e)
    d.queue.submit([e.finish()]);assets.submitted();after?.();streams.sample()
    frame.end()
  }finally{
    if(localSun)frame.sun.copy(outdoorSun)
  }
  lastCpu=performance.now()-start
  cpu=frame.frameIndex<=2?lastCpu:.913*cpu+.087*lastCpu
 }
 function stats(){
  const geom=streams.stats()
  return {backend:'WebGPU',...report,errors:errors.length,quality:profile,width:canvas.width,height:canvas.height,frame:frame.frameIndex,
     geometries:streams.geo.size,textures:bank.items.size,rearView:!!water.rear,waterPlane:water.enabled&&!water.rear?[water.w,water.h,water.opt[0]]:null,draws:streams.groups.length+(water.enabled?streams.tideGroups.length:0)+(options.shadows?streams.shadowGroups.length*shadows.length:0),tris:geom.triangles?.[0]||0,
     assets:assets.stats(),transfer:light.transfer.stats(),virtualGround:light.pages.stats(),reflections:screen.gloss.stats?.(),form:materials.forms.stats(),solar:light.solar.counters,drops:rain.total,spray:spray.stats(),fx:effects.stats(),geometric:geom,lights:light.summary,actor:character.stats(),probes:probe.stats(),radiance:enclosure.stats(),sky:sky.stats(),texturesMiB:bank.bytes/1048576,targetsMiB:(targets.bytes+air.bytes)/1048576,wasmKiB:pack.size()/1024,
     surfaces:{parallax:options.parallax,layers:options.layers,localShadows:options.localShadows&&options.shadows,
       library:character.library.stats()},districtLight:frame.regions?.status(),
     performance:{lite:frame.lite,scale:frame.resolutionScale,shadowCount:frame.shadowCount,shadowSize,
       shadowBytes:shadowSize*shadowSize*shadows.length*4,volume:options.volume,reflections:options.reflections,adaptive:budget.stats()},
     generation:generator.stats(),timings:timer.snapshot(),cpuSubmit:Math.round(cpu*100)/100}
 }
 let retired=false
 function dispose(){
  if(retired)return
  retired=true
  try{
    generator.dispose()
    pipeline.graph.dispose()
    if(frame.shadowMap)resources.release(frame.shadowMap)
    targets?.dispose()
    temporal.dispose();screen.dispose()
    for(const e of [effects,spray,rain,water,enclosure,feet,display,light,air,probe,character,assets,streams,materials,sky,frame,bank])e.dispose()
  }finally{deviceState.dispose()}
 }
 frame.switchTime(night);resize()
 return {scene,cam,renderer:{domElement:canvas,getDrawingBufferSize:a=>a.set(canvas.width,canvas.height)},
  draw,resize,stats,dispose,options,native:{budget,generator,device:d,timer,graph:pipeline.graph,resources,frame,effects,sky,probe,enclosure,streams,assets,errors,get targets(){return targets}},
  choose(mode,lite=options.mobileLite){if(allowed.includes(mode)){options.mobileLite=!!lite;profile=mode;frame.quality=mode;resize()}},switchTime:v=>frame.switchTime(v),
  get grade(){return frame.grade},get night(){return frame.night},get quality(){return profile},get frame(){return frame.frameIndex}}
}
