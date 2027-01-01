import {Color} from 'three';
import {tex,kernel,set,upload,dispatch} from '../../../renderer/native/device.js';
import {staticWorld,flatten} from './world.js';
import {Lattice,tuning,qualityLevels} from './lattice.js';
import {bytesPerProbe} from './shared.js';
import {trace} from './trace.js';
import {gather} from './gather.js';
import {WorldLattice,worldHeader,worldStride} from './strata.js';
import {regionalTrace} from './regional.js';

const now=()=>performance.now();
const round=v=>Math.round(v*1000)/1000;
const shade=new Color();
const devicePipelines=new WeakMap();
function vector(a,defaultRGB){
  if(Array.isArray(a))return a;
  if(a?.isColor)return a.toArray();
  return a==null?defaultRGB:shade.set(a).toArray();
}

/**
 * A moving, world-aligned irradiance cache. Attach to a WebGPU renderer
 * after CSM and G-buffer creation. No readbacks or game logic.
 * @param {GPUDevice} device
 * @param {object} options quality high/medium/low/off, gain, groundY (or
 * false), groundColor, minOpenness, size, pitch, span, refresh, warm, limit.
 */
export function createIrradiance(device,options={}){
 let active=allocate(device,options);
 let last=null;
 return {
   resize(t,frame,sky){
     const q=frame.quality;
     if(last&&last!==q&&qualityLevels[q]&&options.quality!=='off'&&options.followQuality!==false){
       const changed=allocate(device,{...options,quality:q});
       changed.useWorld(active.currentWorld());
       active.dispose();active=changed;
     }
     last=q;
     active.resize(t,frame,sky);
   },
   setWorld:geometry=>active.setWorld(geometry),
   update:(frame,city)=>active.update(frame,city),
   encode:(encoder,frame,t,timer)=>active.encode(encoder,frame,t,timer),
   get field(){return active.field;},
   get worldControl(){return active.worldControl;},
   get world(){return active.world;},
   get view(){return active.view;},
   get texture(){return active.texture;},
   reset:()=>active.reset(),
   stats:()=>active.stats(),
   dispose:()=>active.dispose()
 };
}

function allocate(device,options){
 const d=device,config=tuning(options),grid=new Lattice(config);
 const params=new Float32Array(28),u32=new Uint32Array(params.buffer),i32=new Int32Array(params.buffer);
 const lumens=new Float32Array(8*Math.max(1,config.lights));
 const buffers=[];
 const storage=(label,bytes,kind=GPUBufferUsage.STORAGE)=>{
   const b=upload(d,'Irradiance / '+label,bytes,kind);
   buffers.push(b);return b;
 };
 const configBuffer=storage('volume',params.byteLength,GPUBufferUsage.UNIFORM);
 const probeBuffer=storage('probes',bytesPerProbe*config.count,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC);
 const jobBuffer=storage('scroll',16*config.count);
 const boundsBuffer=storage('static hierarchy',32*(config.limit*2-1));
 const panelsBuffer=storage('local surfaces',64*(config.limit+48));
 const lampsBuffer=storage('local lights',lumens.byteLength);
 const nearBytes=buffers.reduce((s,b)=>s+b.size,0);
 const wide=new WorldLattice(options.quality);
 const worldControl=storage('regions',worldHeader,GPUBufferUsage.UNIFORM);
 const survey=storage('city cells',wide.count*worldStride);
 const queue=storage('regional jobs',wide.capacity*16);
 const history=storage('previous near light',probeBuffer.size);
 const linear=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'});
 const buildStart=now();
 if(!devicePipelines.has(d)){
   devicePipelines.set(d,{
     updatePipeline:kernel(d,'世界辐照度 · 离屏追踪',trace),
     gatherPipeline:kernel(d,'世界辐照度 · 遮挡查询',gather),
     regionalPipeline:kernel(d,'街区与城域 · 辐照度',regionalTrace)
   });
 }
 const {updatePipeline,gatherPipeline,regionalPipeline}=devicePipelines.get(d);
 let regionGroup=null,solar=null,skySource=null,reliefVersion=-1,previousClock=-1;
 let regionalReset=true,conditionKey=null,historyValid=false,nearOrigin=null;
 let regionalCPU=0,uploaded=0,copied=0;
 let lastCloud=0,lastWet=0,relight=0;
 let world=null,tree=null,origin=null,reset=true,lightState=null,localKeys=null;
 const radius=.56*Math.max(...config.pitch.map((p,i)=>p*config.size[i]))+config.span+10;
 let output=null,view=null,width=0,height=0,traceGroup=null,gatherGroup=null;
 let lampState=new Map();
 let fallbackSky=null,fallbackShadow=null,usingCSM=false,dead=false,enabled=false,cleared=false,nJobs=0;
 const stats={
   quality:options.quality??'medium',shape:config.size.slice(),pitch:config.pitch.slice(),
   probes:config.count,taps:options.quality==='low'?4:8,maxDistance:config.span,setupCPUms:round(now()-buildStart),
   sourceCount:0,localCount:0,nodeCount:0,capped:0,initialized:0,warmFrames:0,
   built:0,shifted:0,lights:0,traceRays:0,revision:0,pending:0,nearBytes,
   staticBytes:buffers.reduce((s,b)=>s+b.size,0)
 };
 function useWorld(next){
   if(!next)return;
   world=next;
   stats.sourceCount=world.list.length;
   stats.waterRegions=world.regions.length;
   // A streamed chunk outside the working region cannot change current
   // lighting. Keep the cache intact, including the rolling update phase.
   if(origin&&localKeys){
     const near=world.local(...origin,radius,config.limit);
     if(near.picks.length===tree.n&&near.holes.length===tree.holes&&
        near.picks.every(b=>localKeys.has(b.key))&&near.holes.every(b=>localKeys.has(b.key))){
       stats.capped=near.rejected;
       stats.reused=(stats.reused||0)+1;
       return;
     }
   }
   tree=null;origin=null;localKeys=null;reset=true;
 }
 function setWorld(geometry={}){
   const start=now();
   useWorld(staticWorld(geometry));
   stats.extractCPUms=round(now()-start);
 }
 function resize(t,frame,sky){
   if(dead)throw Error('Irradiance cache disposed');
   const w=Math.ceil(t.w/2),h=Math.ceil(t.h/2);
   if(!output||width!==w||height!==h){
     output?.destroy();width=w;height=h;
     output=tex(d,'Irradiance / extra diffuse and openness',w,h,'rgba16float',{store:true,copy:true,render:false});
     view=output.createView();
   }
   usingCSM=!!(frame.shadowMap&&frame.shadowSampler);
   if(!usingCSM&&!fallbackShadow){
     // The standalone path uses BVH visibility for the sun. WebGPU still
     // requires a compatible depth array and sampler in the bind group.
     fallbackShadow={
       tex:tex(d,'Irradiance / no CSM',1,1,'depth32float',{layers:3}),
       sampler:d.createSampler({compare:'less-equal'})
     };
   }
   const shadow=usingCSM?frame.shadowMap:fallbackShadow.tex;
   const cmp=usingCSM?frame.shadowSampler:fallbackShadow.sampler;
   if(!sky?.irradianceView&&!fallbackSky){
     fallbackSky=tex(d,'Irradiance / frame ambient',1,1,'rgba8unorm',{render:false});
   }
   const irradiance=sky?.irradianceView??fallbackSky.createView();
   skySource=sky;
   regionGroup=null;solar=null;
   const common=[frame.uniform,configBuffer,probeBuffer];
   traceGroup=set(d,updatePipeline.getBindGroupLayout(0),
     [...common,jobBuffer,boundsBuffer,panelsBuffer,lampsBuffer,shadow.createView({dimension:'2d-array'}),cmp,
       irradiance,worldControl,history,linear,sky?.sunView??irradiance,sky?.cloudMotion??worldControl]);
   gatherGroup=set(d,gatherPipeline.getBindGroupLayout(0),
     [...common,t.normal,t.depth,view,worldControl,survey,t.emission??t.normal]);
   stats.outputBytes=w*h*8;stats.size=[w,h];stats.shadowQueries=usingCSM;
   cleared=false;
 }
 function updateRegions(frame,requested,condition,changes){
   const start=now();
   regionalCPU=uploaded=copied=0;
   const source=frame.localLight?.solar;
   const usable=!!(requested&&frame.settings?.worldGI!==false&&options.worldGI!==false&&
     source?.heightView&&source?.slopeView&&source?.view&&source?.cacheView&&skySource?.sunView&&skySource?.cloudMotion);
   if(usable&&solar!==source){
     solar=source;
     regionGroup=set(d,regionalPipeline.getBindGroupLayout(0),[
       frame.uniform,configBuffer,survey,queue,boundsBuffer,panelsBuffer,lampsBuffer,linear,
       solar.heightView,solar.view,solar.cacheView,worldControl,solar.slopeView,skySource.sunView,skySource.cloudMotion]);
   }
   const version=source?.counters?.reliefUpdates??0;
   if(usable!==wide.active){reset=true;historyValid=false;}
   if(!usable&&!wide.active)return;
   const invalidate=conditionKey!==condition||version!==reliefVersion||regionalReset;
   conditionKey=condition;reliefVersion=version;regionalReset=false;
   const moving=frame.time!==previousClock&&!frame.night;
   previousClock=frame.time;
   // Lamp changes are local. A moved BVH or a newly completed storefront
   // also retires local material samples without invalidating the city.
   const local=[];
   if(usable&&wide.active&&!invalidate){
     if(nearOrigin!==origin){
       for(const [x,y,z] of [nearOrigin,origin])local.push({x,y,z,reach:37});
     }else if(changes.length>8)local.push({...frame.eye,reach:37});
     else local.push(...changes);
   }
   nearOrigin=origin;
   const jobs=wide.update(frame.eye,usable,invalidate,moving||relight>0,local);
   wide.control[3]=+(historyValid&&!reset&&!relight);
   d.queue.writeBuffer(worldControl,0,wide.params);
   if(jobs)d.queue.writeBuffer(queue,0,wide.jobs,0,jobs*4);
   uploaded=wide.params.byteLength+jobs*16;
   regionalCPU=round(now()-start);
 }
 function rebuild(x,y,z){
   const start=now();
   // Hysteresis keeps the tree independent of camera rotation and avoids
   // rebuilding a complete city whenever one probe column rolls into view.
   const local=world.local(x,y,z,radius,config.limit);
   tree=flatten(local.picks,local.holes,true);
   localKeys=new Set([...local.picks,...local.holes].map(b=>b.key));
   origin=[x,y,z];
   d.queue.writeBuffer(boundsBuffer,0,tree.nodes);
   d.queue.writeBuffer(panelsBuffer,0,tree.surfaces);
   stats.localCount=tree.n;stats.tilted=tree.tilted;stats.capped=local.rejected;stats.nodeCount=tree.count;
   stats.treeCPUms=round(now()-start);stats.built++;
 }
 function updateLamps(frame,city){
   const sources=city?.nearbyLamps?.(city.anchors,frame.eye,config.span+34,city.giRevision)??city?.anchors??world.anchors;
   let n=0;
   const nearby=[],next=new Map();
   const {x,y,z}=frame.eye;
   for(const lamp of sources){
     if(lamp.name!=='light'||!Number.isFinite(lamp.power)||!(lamp.power>0)||!(lamp.reach>0))continue;
     const dist=(lamp.x-x)**2+(lamp.y-y)**2+(lamp.z-z)**2;
     if(!(dist<(config.span+lamp.reach+34)**2))continue;
     nearby.push({lamp,dist});
   }
   if(nearby.length>config.lights)nearby.sort((a,b)=>a.dist-b.dist);
   for(const {lamp} of nearby){
     if(n>=config.lights)break;
     const power=lamp.power*(frame.night?.914:frame.evening?.418:.17);
     const c=vector(lamp.color,[1,1,1]);
     lumens.set([lamp.x,lamp.y,lamp.z,lamp.reach,c[0]*power,c[1]*power,c[2]*power,0],n*8);
     const key=[lamp.x,lamp.y,lamp.z,lamp.reach].map(v=>Math.round(v*2)).join('/')+
       '/'+c.map(v=>Math.round(Math.log2(1+v*power)*16)).join('/');
     next.set(key,{x:lamp.x,y:lamp.y,z:lamp.z,reach:lamp.reach});
     n++;
   }
   if(n)d.queue.writeBuffer(lampsBuffer,0,lumens,0,n*8);
   const changed=[];
   for(const [key,value] of next)if(!lampState.has(key))changed.push(value);
   for(const [key,value] of lampState)if(!next.has(key))changed.push(value);
   lampState=next;stats.lights=n;
   return changed;
 }
 function update(frame,city){
   if(dead)throw Error('Irradiance cache disposed');
   const start=now();
   enabled=options.quality!=='off'&&options.enabled!==false&&frame.settings?.gi!==false;
   nJobs=0;
   if(!enabled){
     updateRegions(frame,false,null,[]);
     if(!cleared){u32[7]=0;d.queue.writeBuffer(configBuffer,0,params);}
     reset=true;stats.enabled=false;stats.updated=0;stats.traceRays=0;
     return;
   }
   if(!world)setWorld(city||{});
   const {x,y,z}=frame.eye;
   if(!origin||Math.max(Math.abs(x-origin[0]),Math.abs(y-origin[1]),Math.abs(z-origin[2]))>9.5)rebuild(x,y,z);
   const condition=(frame.grade??(frame.night?'night':frame.evening?'gold':'day'))+'/'+(frame.settings?.shadows!==false);
   const cloud=frame.weather?.cloud??0,wet=frame.weather?.wet??0;
   if(lightState!==condition){
     reset=true;lightState=condition;lastCloud=cloud;lastWet=wet;relight=0;
   }else if(Math.abs(cloud-lastCloud)>.195||Math.abs(wet-lastWet)>.268){
     // Reuse geometry. Retire the old lighting over one bounded sweep,
     // without allocating a second atlas or restarting every cloud frame.
     lastCloud=cloud;lastWet=wet;relight=config.count;
   }
   const changed=updateLamps(frame,city);
   updateRegions(frame,true,condition,changed);
   if(reset)historyValid=false;
   const shifted=grid.scroll(x,y,z,reset);
   reset=false;cleared=false;
   nJobs=grid.batch(changed,wide.active&&relight>0);
   if(nJobs)d.queue.writeBuffer(jobBuffer,0,grid.jobs,0,nJobs*4);
   const lamps=stats.lights;
   i32.set([...grid.origin,grid.epoch],0);
   u32.set([...config.size,options.quality==='low'?2:1],4);
   params.set([...config.pitch,config.heightOffset??.713],8);
   params.set([config.groundY===false?0:config.groundY??-.136,config.span,
               config.gain??.886,config.minOpenness??.52],12);
   u32.set([tree.n,tree.count,tree.holes,lamps],16);
   params.set([...vector(config.groundColor,[.147,.159,.173]),+(config.groundY!==false)],20);
   params.set([wide.active&&relight?0:changed.length?.094:(config.history??.337),config.normalBias??.179,config.fade??2.76,+usingCSM],24);
   relight=Math.max(0,relight-nJobs);
   d.queue.writeBuffer(configBuffer,0,params);
   stats.enabled=true;stats.shifted=shifted;stats.updated=nJobs;stats.traceRays=nJobs*32;
   stats.initialized=config.count-grid.remaining;stats.pending=grid.remaining;stats.warmFrames=grid.warmed;
   stats.revision=grid.epoch;stats.updateCPUms=round(now()-start);
 }
 function encode(encoder,frame,t,timer){
   if(!traceGroup||!gatherGroup)throw Error('Irradiance.resize(t, frame, sky) must precede encode');
   if(!enabled&&cleared)return;
   if(enabled&&nJobs){
     // Read a frozen prior solution, never the neighbour being written
     // concurrently by another workgroup. Epoch rejection handles cuts.
     if(wide.control[3]){
       encoder.copyBufferToBuffer(probeBuffer,0,history,0,probeBuffer.size);
       copied=probeBuffer.size;
     }
     const pass=encoder.beginComputePass({label:'Probe transport',timestampWrites:timer?.stamp?.('probeTrace')});
     pass.setPipeline(updatePipeline);pass.setBindGroup(0,traceGroup);
     pass.dispatchWorkgroups(nJobs);pass.end();
     historyValid=wide.active;
   }
   if(wide.active&&wide.updated){
     const pass=encoder.beginComputePass({label:'Regional diffuse transport',timestampWrites:timer?.stamp?.('worldGI')});
     pass.setPipeline(regionalPipeline);pass.setBindGroup(0,regionGroup);
     pass.dispatchWorkgroups(Math.ceil(wide.updated/64));pass.end();
   }
   const sample=encoder.beginComputePass({label:'Probe interpolation',timestampWrites:timer?.stamp?.('probeGather')});
   sample.setPipeline(gatherPipeline);sample.setBindGroup(0,gatherGroup);
   dispatch(sample,width,height);sample.end();
   if(!enabled)cleared=true;
 }
 function dispose(){
   if(dead)return;
   dead=true;
   for(const b of buffers)b.destroy();
   output?.destroy();fallbackShadow?.tex.destroy();fallbackSky?.destroy();world=null;tree=null;
   output=null;view=null;traceGroup=null;gatherGroup=null;regionGroup=null;solar=null;skySource=null;
 }
 return {resize,update,encode,setWorld,dispose,worldControl,
   field:{buffer:probeBuffer,uniform:configBuffer,get enabled(){return enabled;}},
   get world(){return world;},useWorld,currentWorld:()=>world,
   get view(){return view;},
   get texture(){return output;},
   reset(){reset=true;regionalReset=true;},
   stats:()=>({...stats,worldGI:{...wide.stats(),bytes:stats.staticBytes-nearBytes,
     historyBytes:history.size,copiedBytes:copied,uploadBytes:uploaded,updateCPUms:regionalCPU,relightPending:relight,
     jobBytes:wide.updated*16,groups:Math.ceil(wide.updated/64)}})};
}
