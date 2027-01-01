import { kernel, set, upload } from '@arcforge2/gpu';
import { OrderedWindows, minimumWindowIndices } from './index-ranges-windows.js';

// Immutable, complete indexed triangle lists only. A range spans consecutive
// source indices, never a rearrangement of the asset. In particular there is
// no vertex welding, triangle sorting or sub-pixel simplification.
export const rangeTriangles = 2048;
const step = rangeTriangles * 3;
const STORAGE = typeof GPUBufferUsage === 'undefined' ? 0x80 : GPUBufferUsage.STORAGE;
const bytesFor = n => 2 ** Math.ceil(Math.log2(Math.max(256,n)));

function beginRanges(g,acceptPrepared=false) {
  const p = g.attributes?.position, i = g.index;
  if (!p || !i || p.itemSize !== 3 || p.normalized || p.isInterleavedBufferAttribute ||
      !(p.array instanceof Float32Array) || i.itemSize !== 1 || i.normalized ||
      !(i.array instanceof Uint32Array || i.array instanceof Uint16Array) ||
      !i.count || i.count % 3 || g.morphAttributes?.position || g.afSlices) return null;
  const count = Math.ceil(i.count / step);
  const prepared=acceptPrepared&&g.afIndexRanges?.prepared;
  if (prepared && p.version===0 && i.version===0 && prepared.step===step &&
      prepared.vertexCount===p.count && prepared.indexCount===i.count &&
      prepared.boxes instanceof Float32Array && prepared.boxes.length===8*count &&
      prepared.boxes.every(Number.isFinite)) {
    return { p,i,pv:0,iv:0,count,cursor:count,boxes:prepared.boxes };
  }
  return { p, i, pv:p.version, iv:i.version, count, cursor:0, boxes:new Float32Array(count * 8) };
}

function advanceRanges(job, limit) {
  const p = job.p.array, ix = job.i.array, boxes = job.boxes;
  const end = Math.min(job.count, job.cursor + limit);
  for (let j=job.cursor; j<end; j++) {
    const last = Math.min(ix.length, (j+1)*step);
    let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity;
    for (let k=j*step; k<last; k++) {
      const off=ix[k]*3, x=p[off], y=p[off+1], z=p[off+2];
      ax=Math.min(ax,x); ay=Math.min(ay,y); az=Math.min(az,z);
      bx=Math.max(bx,x); by=Math.max(by,y); bz=Math.max(bz,z);
    }
    if (!Number.isFinite(ax+ay+az+bx+by+bz)) { job.failed=true; return; }
    const at=j*8;
    boxes[at]=ax; boxes[at+1]=ay; boxes[at+2]=az;
    boxes[at+4]=bx; boxes[at+5]=by; boxes[at+6]=bz;
  }
  job.cursor=end;
}

export function indexRangeBounds(geometry) {
  const job=beginRanges(geometry);
  if (!job) throw TypeError('Index ranges require XYZ float32 and a full triangle index');
  advanceRanges(job,job.count);
  if (job.failed) throw RangeError('Non-finite or invalid indexed vertex');
  return job.boxes;
}

// Worker-safe, directly transferable result. No graphics device is needed.
export function prepareIndexRanges(geometry) {
  const boxes=indexRangeBounds(geometry);
  return {step,vertexCount:geometry.attributes.position.count,indexCount:geometry.index.count,boxes};
}

// One group per existing indirect draw and view. The compute pass reads the
// GPU-selected instances after LOD selection. A span can leave the draw only
// if EVERY instance misses it. The visible middle is contiguous, so original
// vertex/index buffers, draw count, firstInstance, instance order, material,
// temporal ownership, culling mode and coverage all remain intact.
export const indexRangeWGSL = instancesWGSL => instancesWGSL + /* wgsl */ `
struct RangeView { planes:array<vec4f,24>, }
struct RangeDraw { count:u32, instances:u32, start:u32, baseVertex:i32, first:u32, }
struct RangeBox { lo:vec4f, hi:vec4f, }
@group(0) @binding(0) var<uniform> volume:RangeView;
@group(0) @binding(1) var<storage,read> items:array<Item>;
@group(0) @binding(2) var<storage,read> models:array<Model>;
@group(0) @binding(3) var<storage,read_write> slots:array<Slot>;
@group(0) @binding(4) var<storage,read_write> commands:array<RangeDraw>;
@group(0) @binding(5) var<storage,read> batches:array<vec4u>;
@group(0) @binding(6) var<storage,read> boxes:array<RangeBox>;
var<workgroup> planes:array<vec4f,192>;
var<workgroup> selected:array<Slot,32>;
var<workgroup> witnessed:atomic<u32>;
var<workgroup> firstRev:atomic<u32>;
var<workgroup> lastEnd:atomic<u32>;
fn rangeIntersects(b:RangeBox,offset:u32)->bool{
 for(var k=0u;k<6u;k++){
   let p=planes[offset+k];
   let support=select(b.lo.xyz,b.hi.xyz,p.xyz>=vec3f(0.));
   if(dot(p.xyz,support)+p.w<0.){return false;}
 }
 return true;
}
@compute @workgroup_size(64)
fn work(@builtin(workgroup_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
 let job=batches[gid.x];
 let layer=gid.y;
 let cmd=job.x*5u+layer;
 let n=commands[cmd].instances;
 let first=commands[cmd].first;
 let useRange=(job.w&(1u<<layer))!=0u&&n>0u&&n<=32u;
 let compact=useRange&&n>1u&&(job.w&16u)!=0u;
 if(lane==0u){
    atomicStore(&firstRev,0u);atomicStore(&lastEnd,0u);atomicStore(&witnessed,0u);
 }
 if(useRange){
   for(var index=lane;index<n*6u;index+=64u){
     let s=slots[first+index/6u];
     if(index%6u==0u){selected[index/6u]=s;}
     let item=items[s.source];
     let plane=volume.planes[layer*6u+index%6u];
     // Transform the plane, not the box. Supports skew and non-uniform
     // scale, with a separate world-space budget for vertex deformation.
     let p=transpose(models[s.parent&1048575u].matrix)*plane;
     let pad=boxes[job.y].lo.w*length(plane.xyz);
     planes[index]=item.r0*p.x+item.r1*p.y+item.r2*p.z+vec4f(0.,0.,0.,p.w+pad);
   }
 }
 // Each draw owns disjoint slots. Finish all storage reads before any
 // lane writes them back, including on partially occupied workgroups.
 storageBarrier();
 workgroupBarrier();
 if(useRange){
   var hitMask=0u;
   var a=0u;
   var b=0u;
   for(var j=lane;j<job.z;j+=64u){
     let box=boxes[job.y+j];
     var keep=false;
     for(var k=0u;k<n;k++){
       let bit=1u<<k;
       if(keep&&((hitMask&bit)!=0u||!compact)){continue;}
       if(rangeIntersects(box,k*6u)){
         hitMask|=bit;
         keep=true;
       }
     }
     if(keep){a=max(a,job.z-j);b=j+1u;}
   }
   if(b>0u){atomicMax(&firstRev,a);atomicMax(&lastEnd,b);}
   if(compact&&hitMask!=0u){atomicOr(&witnessed,hitMask);}
 }
 workgroupBarrier();
 if(compact&&lane<n){
   let mask=atomicLoad(&witnessed);
   let bit=1u<<lane;
   // Stable rank keeps depth ties and the complete LOD ownership word.
   let rank=countOneBits(mask&(bit-1u));
   if((mask&bit)!=0u&&rank!=lane){slots[first+rank]=selected[lane];}
   if(lane==0u){commands[cmd].instances=countOneBits(mask);}
 }
 if(lane==0u&&useRange){
   let last=atomicLoad(&lastEnd);
   if(last==0u){
     commands[cmd].count=0u;
   }else{
     let start=(job.z-atomicLoad(&firstRev))*${step}u;
     let end=min(last*${step}u,commands[cmd].count);
     commands[cmd].start+=start;
     commands[cmd].count=end-start;
   }
 }
}`;

/**
 * A geometry opts in with afIndexRanges={padding,mask}. Padding must bound
 * all position deformation in world metres plus a rounding margin. Mask
 * bits 0..3 select the primary view and three shadow layers. Opt in to
 * compactInstances only for shaders using slot identity (not a numerical
 * instance index) for shading and stochastic effects. Never enabled
 * on mirrored draws or direct draws. The complete list remains valid during
 * background compilation, after edits and for batches larger than 32.
 */
export class IndexRangeCuller {
  constructor(device,{tracker=null,scope='streaming:ranges',instancesWGSL,work=24}={}) {
    this.device=device;
    this.instancesWGSL=instancesWGSL;
    this.step=step;
    this.splitWindows=false;
    this.windows=null;
    this.tracker=tracker;
    this.scope=scope;
    this.work=Math.max(1,work|0);
    this.cache=new WeakMap();
    this.candidates=[];
    this.objects=[];
    this.jobs=[];
    this.info=new Uint32Array(0);
    this.bounds=new Float32Array(0);
    this.stats={groups:0,ranges:0,layers:0,compiled:0,prepared:0,pending:0,bytes:0,uploads:0};
    this.pipe=kernel(device,'Conservative indexed ranges',indexRangeWGSL(instancesWGSL));
  }

  release(buffer) {
    if (!buffer) return;
    this.stats.bytes-=buffer.size;
    if (this.tracker) this.tracker.release(buffer);
    else buffer.destroy();
  }

  write(key,values,words) {
    let b=this[key];
    if (!b || b.size<words*4) {
      this.release(b);
      const label='Index ranges / '+key;
      this[key]=b=upload(this.device,label,bytesFor(words*4),STORAGE);
      if (this.tracker) this.tracker.track('buffer',b,b.size,this.scope,label);
      this.stats.bytes+=b.size;
    }
    this.device.queue.writeBuffer(b,0,values,0,words);
  }

  prepare(stream) {
    if (this.disposed) return;
    const list=stream.opaque, s=this.stats;
    if (this.list!==list || this.epoch!==stream.bundleEpoch) {
      this.list=list;
      this.epoch=stream.bundleEpoch;
      this.candidates.length=0;
      for (let i=0;i<list.length;i++) {
        const b=list[i];
        if (b.geo.g.afIndexRanges) this.candidates.push(b);
      }
    }
    let budget=this.work, n=0, ranges=0, pending=0, layerMask=0, changed=false, split=false;
    for (let i=0;i<this.candidates.length;i++) {
      const b=this.candidates[i], geo=b.geo, g=geo.g, desc=g.afIndexRanges;
      if (!desc || !Number.isFinite(desc.padding) || desc.padding<0 || b.start!==0 ||
          b.length!==g.index?.count || b.length<=step || geo.compiled || geo.drawRangeOverride ||
          b.multi || g.afSlices || g.morphAttributes?.position ||
          geo.released || stream.ring[b.index]!==b || g.drawRange.start!==0 ||
          g.drawRange.count<b.length) continue;
      const mask=(desc.mask??1)&15;
      if (!mask) continue;
      let job=this.cache.get(g);
      if (!job || job.p!==g.attributes.position || job.i!==g.index ||
          job.pv!==job.p.version || job.iv!==job.i.version) {
        job=beginRanges(g,!job);
        if (!job) continue;
        this.cache.set(g,job);
        if (job.cursor===job.count) {s.compiled++;s.prepared++;}
      }
      if (job.failed) continue;
      if (job.cursor<job.count) {
        if (budget>0) {
          const start=job.cursor;
          advanceRanges(job,budget);
          budget-=job.cursor-start;
          if (job.failed) continue;
          if (job.cursor===job.count) s.compiled++;
        }
        if (job.cursor<job.count) { pending++; continue; }
      }
      const flags=mask|(desc.compactInstances?16:0);
      if(this.splitWindows&&desc.compactInstances&&b.length>=minimumWindowIndices)split=true;
      if (this.objects[n]!==b || this.jobs[n]!==job || this.info[4*n]!==b.index ||
          this.info[4*n+3]!==flags || job.padding!==desc.padding) changed=true;
      this.objects[n]=b; this.jobs[n]=job; n++;
      job.padding=desc.padding;
      ranges+=job.count; layerMask|=mask;
    }
    s.pending=pending;
    this.objects.length=this.jobs.length=n;
    if (!split&&this.windows) {
      this.windows.dispose(this);this.windows=null;delete s.windows;
    }
    if (!n) { s.groups=s.layers=s.ranges=0; return; }
    if (changed || s.groups!==n) {
      if (this.info.length<n*4) this.info=new Uint32Array(bytesFor(n*4));
      if (this.bounds.length<ranges*8) this.bounds=new Float32Array(bytesFor(ranges*8));
      let first=0;
      for (let i=0;i<n;i++) {
        const b=this.objects[i], job=this.jobs[i];
        this.info[i*4]=b.index;this.info[i*4+1]=first;
        const desc=b.geo.g.afIndexRanges;
        this.info[i*4+2]=job.count;this.info[i*4+3]=((desc.mask??1)&15)|(desc.compactInstances?16:0);
        this.bounds.set(job.boxes,first*8);
        this.bounds[first*8+3]=job.padding;
        first+=job.count;
      }
      this.write('directory',this.info,4*n);
      this.write('boxes',this.bounds,8*ranges);
      s.groups=n; s.layers=32-Math.clz32(layerMask); s.ranges=ranges; s.uploads++;
    }
    const v=this.bound;
    if (!v || v[0]!==stream.frusta || v[1]!==stream.arena.buffer || v[2]!==stream.models.buffer ||
        v[3]!==stream.visible.buffer || v[4]!==stream.commands.buffer || v[5]!==this.directory || v[6]!==this.boxes) {
      this.bound=[stream.frusta,stream.arena.buffer,stream.models.buffer,stream.visible.buffer,
        stream.commands.buffer,this.directory,this.boxes];
      this.bind=set(this.device,this.pipe.getBindGroupLayout(0),this.bound,'Conservative index windows');
    }
    if(split){
      this.windows??=new OrderedWindows(this);
      this.windows.prepare(stream,this);
      s.windows=this.windows.stats;
    }
  }

  encode(pass) {
    const {groups,layers}=this.stats;
    if (!groups) return;
    pass.setPipeline(this.pipe);
    pass.setBindGroup(0,this.bind);
    pass.dispatchWorkgroups(groups,layers);
    this.windows?.encode(pass);
  }

  dispose() {
    if(this.disposed)return;
    this.disposed=true;
    this.windows?.dispose(this);this.windows=null;delete this.stats.windows;
    this.release(this.directory); this.release(this.boxes);
    this.directory=this.boxes=this.list=this.bind=this.bound=null;
    this.candidates.length=this.objects.length=this.jobs.length=0;
    this.stats.groups=this.stats.layers=this.stats.ranges=this.stats.pending=0;
    this.cache=new WeakMap();this.info=this.bounds=this.pipe=this.windowPipe=null;
  }
}
