import {kernel,set,upload} from '@arcforge2/gpu';

// A second, optional pass over large *already selected* ranges. No vertex,
// index or visible-slot data is emitted or moved. Each indirect command keeps
// the same firstInstance the original draw would have used for that slot.
const capacity=32, windows=4, layers=4, commandBytes=20;
export const minimumWindowIndices=180000;
const U=typeof GPUBufferUsage==='undefined'?{COPY_SRC:4,UNIFORM:64,STORAGE:128,INDIRECT:256}:GPUBufferUsage;

// Both levels of SceneStreams' bundle cache matter: a changed activeList
// forces a new walk, while forgetting just the affected anchors prevents
// that walk from reusing a stale indirect buffer or offset inside a run.
// Keep unrelated streets, shells and reflection runs intact during a pan.
function invalidate(stream,previous,next) {
  const banks=stream?.bundles;
  if(!banks?.size)return;
  const changed=b=>previous?.get(b)!==next?.get(b);
  for(const [key,bank] of banks){
    if(typeof key!=='string'||!Array.isArray(bank?.runs)||!(bank.anchors instanceof Map)){
      banks.clear();return;
    }
    if(key.startsWith('tide')||key.startsWith('shell'))continue;
    for(const run of bank.runs){
      if(!run.groups.some(changed))continue;
      bank.activeList=null;
      bank.anchors.delete(run.groups[0]);
    }
  }
}

export function orderedWindowWGSL(instancesWGSL,step){
 return instancesWGSL+/* wgsl */`
struct Volume { planes:array<vec4f,24>, }
struct Jobs { data:array<vec4u,32>, }
struct Box { lo:vec4f, hi:vec4f, }
struct Cmd { count:u32, instances:u32, start:u32, baseVertex:i32, first:u32, }
@group(0) @binding(0) var<uniform> volume:Volume;
@group(0) @binding(1) var<storage,read> items:array<Item>;
@group(0) @binding(2) var<storage,read> models:array<Model>;
@group(0) @binding(3) var<storage,read> slots:array<Slot>;
@group(0) @binding(4) var<storage,read> commands:array<Cmd>;
@group(0) @binding(5) var<uniform> jobs:Jobs;
@group(0) @binding(6) var<storage,read> boxes:array<Box>;
@group(0) @binding(7) var<storage,read_write> pieces:array<Cmd>;
var<workgroup> planes:array<vec4f,6>;
var<workgroup> reverseFirst:atomic<u32>;
var<workgroup> lastEnd:atomic<u32>;
const clusterIndices=${step}u;
fn inside(box:Box)->bool{
  for(var j=0u;j<6u;j++){
    let p=planes[j];
    let support=select(box.lo.xyz,box.hi.xyz,p.xyz>=vec3f(0.));
    if(dot(p.xyz,support)+p.w<0.){return false;}
  }
  return true;
}
@compute @workgroup_size(64)
fn work(@builtin(workgroup_id) id:vec3u,@builtin(local_invocation_index) lane:u32){
  let job=jobs.data[id.x>>2u];
  let part=id.x&3u;
  let src=commands[job.x*5u+id.y];
  let per=4u/clamp(src.instances,1u,4u);
  let instance=part/per;
  let begin=max(src.start/clusterIndices,job.z*(part%per)/per);
  let end=min((src.start+src.count+clusterIndices-1u)/clusterIndices,job.z*(part%per+1u)/per);
  let split=(job.w&(1u<<id.y))!=0u && src.instances<=4u;
  let live=split&&instance<src.instances&&src.count>0u&&end>begin;
  if(lane==0u){
    atomicStore(&reverseFirst,0u);atomicStore(&lastEnd,0u);
  }
  if(live&&lane<6u){
    let slot=slots[src.first+instance];
    let item=items[slot.source];
    let plane=volume.planes[id.y*6u+lane];
    let p=transpose(models[slot.parent&1048575u].matrix)*plane;
    let pad=boxes[job.y].lo.w*length(plane.xyz);
    planes[lane]=item.r0*p.x+item.r1*p.y+item.r2*p.z+vec4f(0.,0.,0.,p.w+pad);
  }
  workgroupBarrier();
  if(live){
    var a=0u;var b=0u;
    for(var j=begin+lane;j<end;j+=64u){
      if(inside(boxes[job.y+j])){a=max(a,job.z-j);b=j+1u;}
    }
    if(b!=0u){atomicMax(&reverseFirst,a);atomicMax(&lastEnd,b);}
  }
  workgroupBarrier();
  if(lane==0u){
    let offset=(id.x>>2u)*16u+id.y*4u+part;
    var result:Cmd;
    let last=atomicLoad(&lastEnd);
    if(!split&&part==0u){
       result=src;
    }else if(last>0u){
       let first=max(src.start,(job.z-atomicLoad(&reverseFirst))*clusterIndices);
       let stop=min(src.start+src.count,last*clusterIndices);
       result=Cmd(stop-first,1u,first,src.baseVertex,src.first+instance);
    }
    pieces[offset]=result;
  }
}`;
}

export class OrderedWindows {
  constructor(parent){
    const d=parent.device,table=new Uint32Array(capacity*4);
    // Cache the shader for the lifetime of its device, never the commands.
    this.pipe=parent.windowPipe??=kernel(d,'Ordered instance windows',orderedWindowWGSL(parent.instancesWGSL,parent.step));
    this.table=table;
    this.directory=upload(d,'Ordered ranges / jobs',table.byteLength,U.UNIFORM);
    this.output=upload(d,'Ordered ranges / commands',capacity*layers*windows*commandBytes,U.COPY_SRC|U.STORAGE|U.INDIRECT);
    this.entries=new Map();
    for(const b of [this.directory,this.output]){
      parent.tracker?.track('buffer',b,b.size,parent.scope,'Ordered instance windows');
      parent.stats.bytes+=b.size;
    }
    this.stats={groups:0,layers:0,bytes:this.directory.size+this.output.size,uploads:0};
    this.d=d;
  }
  prepare(s,r){
    if(this.stream!==s){
      invalidate(this.stream,this.entries);
      this.entries.clear();
      this.stream=s;
    }
    const old=this.entries,table=this.table;
    let count=0,mask=0,dirty=false,changed=false;
    for(let i=0;i<r.objects.length&&count<capacity;i++){
      const b=r.objects[i],j=i*4,flags=r.info[j+3];
      if(!(flags&16)||b.length<minimumWindowIndices)continue;
      const code=(count<<4)|(flags&15);
      mask|=flags&15;
      if(old.get(b)!==code)changed=true;
      const at=4*count++;
      for(let n=0;n<4;n++){
        const value=r.info[j+n];
        if(table[at+n]!==value){table[at+n]=value;dirty=true;}
      }
    }
    if(changed||old.size!==count){
      const next=new Map();
      for(let j=0;j<count;j++)next.set(s.ring[table[4*j]],(j<<4)|(table[4*j+3]&15));
      invalidate(s,old,next);
      this.entries=next;
    }
    this.stats.groups=count;
    this.stats.layers=32-Math.clz32(mask);
    if(!count)return;
    if(dirty){
      this.d.queue.writeBuffer(this.directory,0,table,0,count*4);
      this.stats.uploads++;
    }
    if(this.source!==r.bound){
      this.source=r.bound;
      const inputs=r.bound.slice();
      inputs[5]=this.directory;inputs.push(this.output);
      this.bind=set(this.d,this.pipe.getBindGroupLayout(0),inputs,'Ordered instance windows');
    }
  }
  record(pass,b,layer){
    const code=this.entries.get(b);
    if(layer<0||layer>=layers||!(code&(1<<layer)))return false;
    const start=((code>>4)*layers+layer)*windows*commandBytes;
    for(let i=0;i<windows;i++)pass.drawIndexedIndirect(this.output,start+commandBytes*i);
    return true;
  }
  encode(pass){
    if(!this.stats.groups)return;
    pass.setPipeline(this.pipe);pass.setBindGroup(0,this.bind);
    pass.dispatchWorkgroups(this.stats.groups*windows,this.stats.layers);
  }
  dispose(r){
    if(!this.output)return;
    invalidate(this.stream,this.entries);
    r.release(this.directory);r.release(this.output);
    this.entries.clear();
    this.stats.layers=this.stats.groups=this.stats.bytes=0;
    this.source=this.bind=this.directory=this.output=this.stream=this.pipe=null;
  }
}
