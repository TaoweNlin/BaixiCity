import * as T from 'three'
import {
  tileCullingWGSL as bins, createDirectLightingWGSL, createUplandLightWGSL,
  makeLTC, maxLights, tile, maxPerTile
} from '@arcforge2/lighting'
import {SkyTransfer} from './transfer.js'
import {GroundPages} from './ground-pages.js'
import {readGround} from './ground-field.js'
import {uplandLight} from './landform.js'
import {reliefBounds,solarProjection} from './sky-view.js'
import {sunColumns} from './solar-disc.js'
import {SolarMap} from './solar-map.js'
import {LocalShadowAtlas,localShadowWGSL} from './local-shadow.js'
import {districtLightingWGSL} from '../../pipeline/district-light.js'
import {foliageLighting} from '../../actors/research/foliage/index.js'
import {kernel,set,upload,dispatch} from './device.js'
export {lightFunctions} from '@arcforge2/lighting'

// ArcForge 2.0's factory assumes the terrain atlas and the solar frustum
// share a height range. They differ here. Match the full generated module
// rather than rewriting float literals or changing the solar projection.
function cityLighting(){
 const program=createDirectLightingWGSL({
   solarProjection,foliageLighting,groundFieldWGSL:readGround,
   sunColumnsWGSL:sunColumns(18,19,'envSampler'),
   districtWGSL:districtLightingWGSL(24),localShadowWGSL
 })
 const defaultTerrain=createUplandLightWGSL({...reliefBounds,maxHeight:solarProjection.altitudeTop})
 if(!program.includes(defaultTerrain))throw Error('Incompatible ArcForge terrain sampler')
 return program.replace(defaultTerrain,()=>uplandLight)
}
export const lighting=cityLighting()

// City-owned sources include tiled storefronts, vehicle headlamps, rain,
// distant metro emitters and the finite-cone budget used by volumetric air.
const beamVolume=new T.Sphere(),acrossTail=new T.Vector3()
const color=new T.Color(),pos=new T.Vector3(),dir=new T.Vector3()
const byDistance=(a,b)=>a.order-b.order
export class DirectLight{
 constructor(d,quality,resources){
  this.ltc=makeLTC(d)
  this.solar=new SolarMap(d,quality)
  const filter=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
  this.transfer=new SkyTransfer(d,this.solar.heightView,filter,quality,resources)
  this.pages=new GroundPages(d)
  this.local=new LocalShadowAtlas(d,quality,resources)
  this.d=d;this.data=new Float32Array(4+16*maxLights);this.n=new Uint32Array(this.data.buffer,0,4)
  this.lights=upload(d,'Point field',this.data.byteLength,GPUBufferUsage.STORAGE)
  this.program=kernel(d,'Direct, hemispheric and local lights',lighting)
  this.tile=kernel(d,'Tiled local lights',bins)
 }
 update(frame,city,pairs=[],living=[]){
  const d=this.data,eye=frame.eye
  const active=this.active||(this.active=[]),pool=this.pool||(this.pool=[])
  const cones=this.cones||(this.cones=[])
  cones.length=0
  let n=0,spots=0,roads=0,neons=0,panels=0,ribbons=0
  let owner=null,source=null
  function add(x,y,z,range,r,g,b,type=0,lx=0,ly=-1,lz=0,outer=0,inner=1,scatter=1,across=0,below=0){
   const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,sq=dx*dx+dy*dy+dz*dz
   if(sq>(104+range)*(104+range))return
   const item=pool[n]||(pool[n]={v:new Float32Array(16),order:0})
   active[n++]=item
   item.owner=owner;item.key=source
   const t=item.v
   t[0]=x;t[1]=y;t[2]=z;t[3]=range
   t[4]=r;t[5]=g;t[6]=b;t[7]=type
   t[8]=lx;t[9]=ly;t[10]=lz;t[11]=outer
   t[12]=inner;t[13]=scatter;t[14]=across;t[15]=below
   item.order=sq/(range*range+4.)
   if(type===1||type===2){
      beamVolume.center.set(x,y,z);beamVolume.radius=range
      if(frame.frustum.intersectsSphere(beamVolume)){
        item.distance=sq;cones.push(item)
      }
   }else if(type===3)panels++
   else if(type===4)ribbons++
   if(type===2)spots++
   if(type===1)roads++
  }
  function panel(l,c,power,w,h,down){
    const yaw=l.yaw||0,x=Math.sin(yaw),z=Math.cos(yaw),y=Math.sin(down)
    const out=Math.cos(down),energy=power/Math.max(.172,w*h)
    add(l.x,l.y,l.z,l.reach,c.r*energy,c.g*energy,c.b*energy,3,x*out,-y,z*out,w*.5,z,0,-x,h*.5)
  }
  // One-frame emitters share the deferred and character light grids.
  // They never enter the world GI cache or allocate new shadow views.
  for(const flash of [city.tpsEmitters,city.raidEmitters])if(flash?.count){
   for(let i=0;i<flash.count;i++){
    const p=flash.pool[i],v=frame.night?.63:frame.evening?.78:1
    const k=p.power*v,was=n
    add(p.x,p.y,p.z,p.reach,p.r*k,p.g*k,p.b*k,0,0,-1,0,0,1,.14)
    if(n>was)active[n-1].order=-1+i*.01
   }
  }
  const fixtures=city.nearbyLamps?.(city.anchors,eye,104,city.giRevision)??city.anchors??[]
  for(const lamp of city.raidFixtures?fixtures.concat(city.raidFixtures):fixtures){
   if(lamp.name!=='light'||!lamp.power||!lamp.reach)continue
   const dx=lamp.x-eye.x,dy=lamp.y-eye.y,dz=lamp.z-eye.z,limit=104+lamp.reach
   if(dx*dx+dy*dy+dz*dz>limit*limit)continue
   const fx=lamp.fixture
   const road=fx==='street'||fx==='arterial'
   const dt=lamp.interior?1:frame.night?1:Math.max((frame.weather?.cloud||0)*(road?.19:.45),frame.evening?.378:road||fx==='neon'?.0:.119)
   if(!dt)continue
   let power=lamp.power*dt
   source=lamp
   const c=color.set(lamp.color)
   if(road){
     const tilt=lamp.tilt??.12,yaw=lamp.yaw||0
     const axis=Math.sin(tilt)
     power*=fx==='arterial'?5.75:5.443
     add(lamp.x,lamp.y,lamp.z,lamp.reach,c.r*power,c.g*power,c.b*power,1,
       axis*Math.sin(yaw),-Math.cos(tilt),axis*Math.cos(yaw),.501,.866,2.475)
   }else{
     if(fx==='neon'){
       power*=lamp.secondary?1.257:1.748
       neons++
     }
     if(fx==='neon'||fx==='showcase'){
       const glass=fx==='showcase'
       panel(lamp,c,power*(glass?1.93:2.29),lamp.width||(glass?2.722:1.39),
         lamp.height||(glass?1.18:.486),glass?.497:.309)
     }else if(fx==='canopy'){
       panel(lamp,c,power*1.31,lamp.width||1.753,.639,1.357)
     }else add(lamp.x,lamp.y,lamp.z,lamp.reach,c.r*power,c.g*power,c.b*power,0,0,-1,0,0,1,.627)
   }
  }
  const metro=city.district?.metro
  source=null
  if(metro?.emitters&&(frame.night||frame.evening||frame.weather?.cloud>.62)){
     const value=frame.night?1:frame.evening?.427:.243
     for(const p of metro.emitters(eye)){
        if(p.tint){
           const c=color.set(p.tint),power=value*(p.wide?238:162)
           add(p.x,p.y,p.z,p.wide?22.369:17.6,c.r*power,c.g*power,c.b*power,1,0,-1,0,.329,.887,2.161)
        }else{
           const c=color.set(p.color),power=value*p.power
           if(p.width)panel(p,c,power*2.162,p.width,p.height,.359)
           else add(p.x,p.y,p.z,p.reach,c.r*power,c.g*power,c.b*power,0,0,-1,0,0,1,.831)
        }
     }
  }
  for(const sockets of pairs){
    owner=sockets
    if(sockets.tail&&sockets.width>.052&&(sockets.enabled||sockets.brake)){
       source=sockets.tail
       const m=sockets.tail.matrixWorld
       pos.setFromMatrixPosition(m)
       dir.set(0,-.206,-1).transformDirection(m)
       acrossTail.set(1,0,0).transformDirection(m)
       const value=(sockets.enabled?6.71:0)+sockets.brake*19.87
       add(pos.x,pos.y,pos.z,6.219,value,.012*value,.0061*value,4,
         dir.x,dir.y,dir.z,sockets.width*.5,acrossTail.x,acrossTail.y,acrossTail.z,.063)
    }
    if(!sockets.enabled)continue
    const power=frame.night?243:frame.evening?173:64
    for(let k=0;k<2;k++){
     const socket=k?sockets.left:sockets.right
     if(!socket)continue
     source=socket
     pos.setFromMatrixPosition(socket.matrixWorld)
     dir.set(0,0,1).transformDirection(socket.matrixWorld)
     pos.addScaledVector(dir,.04)
     add(pos.x,pos.y,pos.z,20.39,power*.694,power*.887,power,2,dir.x,dir.y,dir.z,.794,.968,1.741,.301,.147)
    }
  }
  // Negative scattering marks ONLY the nearest visible fixtures. The
  // volume pass excludes them, so an emitter cannot contribute twice.
  cones.sort((a,b)=>a.distance-b.distance)
  const analytic=Math.min(20,cones.length)
  for(let i=0;i<analytic;i++)cones[i].v[13]*=-1
  active.length=n
  active.sort(byDistance)
  const used=Math.min(maxLights,n)
  this.n[0]=used
  let airBits=0
  for(let j=0;j<used;j++){
    const a=active[j].v
    d.set(a,4+j*16)
    if(a[7]<2.5&&a[13]<0)airBits|=1
    if(a[7]<=2.5&&a[13]>=0)airBits|=2
  }
  this.n[1]=0x41495231;this.n[2]=airBits
  this.d.queue.writeBuffer(this.lights,0,d,0,4+16*used)
  const localShadows=this.local.update(frame,city,pairs,living,this.world,active,used)
  this.summary={count:used,projectors:spots,lanterns:roads,neon:neons,rectangles:panels,tailbars:ribbons,analyticCones:analytic,dropped:Math.max(n-used,0),localShadows}
 }
 resize(t,frame,sky){
  this.local.resize(frame.lite?'off':frame.quality)
  this.grid?.destroy()
  this.grid=upload(this.d,'Tile lights',Math.ceil(t.w/tile)*Math.ceil(t.h/tile)*(1+maxPerTile)*4,GPUBufferUsage.STORAGE)
  this.tileGroup=set(this.d,this.tile.getBindGroupLayout(0),[frame.uniform,this.lights,this.grid])
  this.main=set(this.d,this.program.getBindGroupLayout(0),[frame.uniform,t.base,t.normal,t.emission,t.depth,frame.shadowMap.createView({dimension:'2d-array'}),
    frame.shadowSampler,sky.view,sky.irradianceView,sky.sampler,t.direct,this.lights,this.grid,t.indirect,this.solar.view,this.solar.cacheView,this.solar.heightView,this.ltc.createView({dimension:'2d-array'}),sky.sunView,sky.cloudMotion,this.solar.slopeView,this.transfer.view,this.pages.view,this.pages.tags,
    frame.districtUniform,this.local.view,this.local.views,this.local.point])
 }
 bake(e,frame,timer,world){
  this.world=world
  const last=timer.samples?.at(-1)
  const busy=last?.total>17||frame.dt>.035||!!frame.cam.userData.driverView
  this.transfer.encode(e,frame,timer,this.solar.counters.reliefUpdates,busy)
  this.pages.encode(e,frame,timer,world,this.transfer,busy)
 }
 encode(e,t,tm){
  this.local.encode(e,tm)
  const bin=e.beginComputePass({label:'Light grid',timestampWrites:tm.stamp('lighting')})
  bin.setPipeline(this.tile);bin.setBindGroup(0,this.tileGroup);dispatch(bin,t.w,t.h,tile);bin.end()
  const light=e.beginComputePass({label:'Direct lighting',timestampWrites:tm.stamp('lighting')})
  light.setPipeline(this.program);light.setBindGroup(0,this.main);dispatch(light,t.w,t.h);light.end()
 }
 dispose(){this.local.dispose();this.pages.dispose();this.transfer.dispose();this.ltc.destroy();this.solar.dispose();this.lights.destroy();this.grid?.destroy()}
}
