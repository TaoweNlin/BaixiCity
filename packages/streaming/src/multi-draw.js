import {kernel,set,upload} from '@arcforge2/gpu';
import {multiDrawScan,multiDrawScatter} from './multi-draw-wgsl.js';
export {multiDrawFormat,multiDrawWGSL,multiDrawScan,multiDrawScatter} from './multi-draw-wgsl.js';

const U=typeof GPUBufferUsage==='undefined'?{VERTEX:32,INDEX:16,STORAGE:128,INDIRECT:256}:GPUBufferUsage;
const within=(value,min,max)=>Math.max(min,Math.min(max,value|0));
const sameList=(a,b)=>{
  if(a===b)return true;
  if(!a||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
};

// This class is deliberately optional. It consumes the final packed streams
// from SceneStreams.resources, after any exact vertex remapping. It never
// changes SceneStreams.ring, the original command buffer or the slot bank.
// Only a contiguous sequence of compatible opaque draws can be substituted.
export class MultiDraw {
  constructor(device,{tracker=null,scope='streaming:multi-draw',maxVertices=4096,maxIndices=8192,
    vertexCapacity=1048576,indexCapacity=2097152,maxParts=4096,minRun=4,
    vertexBudget=65536,indexBudget=131072,retainFrames=12,enabled=true}={}){
    this.device=device;
    this.tracker=tracker;
    this.scope=scope;
    const limit=device.limits??{};
    this.enabled=enabled&&(limit.maxStorageBuffersPerShaderStage??8)>=5&&
      (limit.maxVertexAttributes??16)>=7&&(limit.maxVertexBuffers??8)>=2;
    const maxBuffer=Math.min(1<<30,limit.maxBufferSize??268435456);
    const maxStorage=Math.min(maxBuffer,limit.maxStorageBufferBindingSize??134217728);
    this.vertexCapacity=within(vertexCapacity,1,Math.min(maxBuffer/32,maxStorage/8));
    this.indexCapacity=within(indexCapacity,3,maxStorage/4);
    this.maxVertices=within(maxVertices,1,Math.min(65535,this.vertexCapacity));
    this.maxIndices=within(maxIndices,3,Math.min(65535,this.indexCapacity));
    this.maxParts=within(maxParts,2,Math.min(65535,limit.maxComputeWorkgroupsPerDimension??65535));
    this.minRun=within(minRun,2,Math.min(64,this.maxParts));
    this.vertexBudget=within(vertexBudget,this.maxVertices,this.vertexCapacity);
    this.indexBudget=within(indexBudget,this.maxIndices,this.indexCapacity);
    this.retainFrames=within(retainFrames,0,120);
    this.data=new WeakMap();
    this.invalidated=new WeakSet();
    this.live=new Map();
    this.parts=new Uint32Array(this.maxParts*4);
    this.packets=new Uint32Array(this.maxParts*4);
    this.byMaterial=new Map();
    this.free=[];
    this.nextSlot=0;
    this.watch=[];
    this.heads=new Map();
    this.runs=[];
    this.planSerial=0;
    this.recheck=false;
    this.buffers=[];
    this.epoch=-1;
    this.serial=0;
    this.recycled=-91;
    this.generation=0;
    this.vEnd=this.iEnd=0;
    this.opaque=null;
    this.dirty=false;
    this.stats={groups:0,members:0,saved:0,vertices:0,indices:0,bytes:0,touched:0,uploads:0,
      builds:0,retained:0,atlasVertices:0,atlasIndices:0,waiting:false,resets:0};
  }

  // Capture on first upload. Data can point into a Wasm scratch heap so
  // snapshot the bytes while they still describe this particular geometry.
  capture(q,packed,index){
    if(!this.enabled||this.disposed||!q||q.channels!==0||q.g?.afSlices||q.g?.afIndexRanges||
       q.vertices<1||q.vertices>this.maxVertices||q.count>this.maxIndices||q.count<3||
       !ArrayBuffer.isView(packed)||packed.byteLength!==q.vertices*32||
       !(index instanceof Uint16Array||index instanceof Uint32Array)||index.length!==q.count)return false;
    for(let i=0;i<index.length;i++)if(index[i]>=q.vertices)return false;
    const vb=new Uint8Array(packed.buffer,packed.byteOffset,packed.byteLength).slice();
    if(this.invalidated.delete(q)||this.data.get(q)?.seen===this.stats.builds||!this.stats.members)this.dirty=true;
    this.data.set(q,{id:++this.generation,vb,index:index.slice(),seen:-1});
    return true;
  }

  forget(q){
    if(this.data.get(q)?.seen===this.stats.builds)this.dirty=true;
    if(this.data.delete(q))this.invalidated.add(q);
  }

  allocate(){
    if(this.vertices)return;
    const d=this.device;
    this.scan=kernel(d,'Ordered multi-draw prefix',multiDrawScan);
    this.scatter=kernel(d,'Ordered multi-draw indices',multiDrawScatter);
    const reserve=(name,bytes,flags)=>{
      const label='Opaque multi-draw / '+name;
      const b=upload(d,label,bytes,flags);
      if(this.tracker)this.tracker.track('buffer',b,b.size,this.scope,label);
      this.buffers.push(b);
      this.stats.bytes+=b.size;
      return b;
    };
    this.vertices=reserve('native primary',this.vertexCapacity*32,U.VERTEX);
    this.source=reserve('source indices',this.indexCapacity*4,U.STORAGE);
    this.output=reserve('visible indices',this.indexCapacity*4,U.STORAGE|U.INDEX);
    this.identities=reserve('slot and local corner',this.vertexCapacity*8,U.STORAGE|U.VERTEX);
    this.ids=reserve('parts',this.parts.byteLength,U.STORAGE);
    this.directory=reserve('packets',this.packets.byteLength,U.STORAGE);
    this.ranks=reserve('offsets',this.parts.byteLength,U.STORAGE);
    this.merged=reserve('draw records',this.maxParts*20,U.STORAGE|U.INDIRECT);
    this.copyBind=set(d,this.scatter.getBindGroupLayout(0),
      [this.ids,this.ranks,this.source,this.output,this.identities],'Multi-draw scatter');
    this.vertexStage=new Uint8Array(this.vertexBudget*32);
    this.indexStage=new Uint32Array(this.indexBudget);
    // Identity is stable for as long as the rendering buffers stay bound.
    this.page={vb:this.vertices,ib:this.output,format:'uint32',compiled:null};
  }

  // A batch can disappear during a pan and be registered again later. Reuse
  // its original immutable bytes. A different generation or material key gets
  // a distinct vertex range, so the live slot writes never race.
  reserve(g){
    const q=g.geo,source=this.data.get(q);
    source.seen=this.stats.builds;
    const key=g.key??g;
    let loc=this.live.get(key);
    if(loc&&loc.id===source.id&&loc.first===g.start&&loc.count===g.length)return loc;
    const v=q.vertices,n=g.length;
    if(this.vEnd+v>this.vertexCapacity||this.iEnd+n>this.indexCapacity){
      this.full=true;
      return null;
    }
    if(this.vUpload+v>this.vertexBudget||this.iUpload+n>this.indexBudget){
      this.stats.waiting=true;
      return null;
    }
    const vi=this.vEnd,ii=this.iEnd;
    this.vertexStage.set(source.vb,this.vUpload*32);
    for(let i=0;i<n;i++)this.indexStage[this.iUpload+i]=source.index[g.start+i]+vi;
    this.iUpload+=n;this.vUpload+=v;
    this.iEnd+=n;this.vEnd+=v;
    loc={id:source.id,first:g.start,count:n,vi,ii};
    this.live.set(key,loc);
    return loc;
  }

  eligible(g,stream){
    const q=g.geo,m=g.mat;
    return g.n<=1&&!m.clear&&m.live!==false&&typeof m.multi==='function'&&
      !q.released&&!q.compiled&&!q.drawRangeOverride&&!q.g?.afIndexRanges&&!q.g?.afSlices&&
      (!m.detailed||!!stream.assets?.neutral&&(!q.bind||q.bind===stream.assets.neutral))&&
      g.start>=0&&g.length>=3&&g.start+g.length<=q.count&&g.length%3===0&&
      stream.ring[g.index]===g&&this.data.has(q);
  }

  // Each material owns persistent indirect slots. Inserting a shop early
  // in the list must not invalidate every subsequent render bundle.
  proxy(mat,pipe,neutral){
    let row=this.byMaterial.get(mat);
    if(!row){
      row={slots:[],used:0};
      this.byMaterial.set(mat,row);
    }
    const k=row.used++,prev=row.slots[k];
    if(prev&&prev.multi===pipe&&prev.neutral===neutral)return prev;
    const index=prev?.index??this.free.pop()??this.nextSlot++;
    return row.slots[k]={geo:this.page,index,mat,multi:pipe,neutral,
      n:1,fixedCount:0,mask:31};
  }

  rebuild(stream){
    const list=stream.opaque,s=this.stats;
    this.heads.clear();this.planSerial=this.serial;this.recheck=false;
    this.list=list;
    this.epoch=stream.bundleEpoch;
    this.dirty=false;
    s.builds++;s.waiting=false;
    this.full=false;
    this.iUpload=this.vUpload=0;
    const iStart=this.iEnd,vStart=this.vEnd;
    const out=[];
    let groups=0,members=0,vertices=0,indices=0;
    let firstPart=this.maxParts,firstGroup=this.maxParts;
    for(let i=0;i<list.length;){
      const b=list[i],mat=b.mat;
      if(this.maxParts-members<this.minRun||!this.eligible(b,stream)){out.push(b);i++;continue;}
      let end=i+1;
      const cap=Math.min(i+64,i+this.maxParts-members,list.length);
      while(end<cap&&list[end].mat===mat&&this.eligible(list[end],stream))end++;
      if(end-i<this.minRun){
        while(i<end)out.push(list[i++]);
        continue;
      }
      const pipe=mat.multi();
      if(!pipe){
        this.retry=true;
        while(i<end)out.push(list[i++]);
        continue;
      }
      this.allocate();
      const start=members,first=indices,oldVertices=vertices;
      let k=i;
      for(;k<end;k++){
        const g=list[k],loc=this.reserve(g);
        if(!loc)break;
        const j=members*4;
        if(members<firstPart&&(members>=this.watch.length||this.watch[members]!==g||
            this.parts[j]!==g.index*5||this.parts[j+1]!==loc.ii||this.parts[j+2]!==loc.vi||
            this.parts[j+3]!==(((g.length<<16)|g.geo.vertices)>>>0)))firstPart=members;
        this.parts[j]=g.index*5;
        this.parts[j+1]=loc.ii;
        this.parts[j+2]=loc.vi;
        this.parts[j+3]=(g.length<<16)|g.geo.vertices;
        this.watch[members++]=g;
        vertices+=g.geo.vertices;
        indices+=g.length;
      }
      if(members-start>=this.minRun){
        const offset=groups*4,packet=this.proxy(mat,pipe,mat.detailed?stream.assets.neutral:null);
        if(groups<firstGroup&&(groups>=this.runs.length||this.packets[offset]!==start||
           this.packets[offset+1]!==members-start||this.packets[offset+2]!==first||
           this.packets[offset+3]!==packet.index))firstGroup=groups;
        this.packets[offset]=start;
        this.packets[offset+1]=members-start;
        this.packets[offset+2]=first;
        this.packets[offset+3]=packet.index;
        const run=this.runs[groups]??={};
        run.slot=packet;run.start=start;run.n=members-start;run.indices=indices-first;
        run.vertices=vertices-oldVertices;run.seen=0;
        this.heads.set(b,run);
        out.push(packet);groups++;
        i=k;
      }else{
        members=start;indices=first;vertices=oldVertices;
      }
      while(i<end)out.push(list[i++]);
    }
    this.watch.length=members;
    this.runs.length=groups;
    for(const [mat,row] of this.byMaterial){
      while(row.slots.length>row.used)this.free.push(row.slots.pop().index);
      if(!row.used)this.byMaterial.delete(mat);
      row.used=0;
    }
    if(this.vUpload){
      this.device.queue.writeBuffer(this.vertices,vStart*32,this.vertexStage,0,this.vUpload*32);
      this.device.queue.writeBuffer(this.source,iStart*4,this.indexStage,0,this.iUpload);
      s.uploads++;
    }
    if(firstPart<members)this.device.queue.writeBuffer(this.ids,firstPart*16,this.parts,firstPart*4,(members-firstPart)*4);
    if(firstGroup<groups)this.device.queue.writeBuffer(this.directory,firstGroup*16,this.packets,firstGroup*4,(groups-firstGroup)*4);
    s.groups=groups;s.members=members;s.saved=members-groups;
    s.indices=indices;s.vertices=vertices;
    s.atlasVertices=this.vEnd;s.atlasIndices=this.iEnd;
    s.touched=this.vUpload*32+this.iUpload*4+(Math.max(0,members-firstPart)+Math.max(0,groups-firstGroup))*16;
    if(!groups)this.opaque=list;
    else if(!sameList(this.opaque,out))this.opaque=out;
    // Recycle after long travel, never on a single frame's visibility.
    // The original list covers every item during bounded repopulation.
    if(this.full&&(vertices<this.vEnd*.57||indices<this.iEnd*.57)&&this.serial-this.recycled>90){
      this.recycle=true;
    }
  }

  // Changes outside a retained run must not re-stage the rest of the city.
  // Validate the complete contiguous sequence, not just its endpoints. A
  // damaged run immediately reverts to individual draws and cannot read a
  // recycled slot in the GPU prefix. Restitch periodically during a pan.
  retain(stream){
    const list=stream.opaque,watch=this.watch,s=this.stats,out=[];
    let members=0,groups=0,indices=0,vertices=0;
    for(let i=0;i<list.length;){
      const b=list[i],run=this.heads.get(b);
      if(run&&i+run.n<=list.length&&(!b.mat.detailed||run.slot.neutral===stream.assets?.neutral)){
        let j=0;
        for(;j<run.n;j++){
          const g=list[i+j],q=g.geo;
          if(watch[run.start+j]!==g||g.n>1||q.released||q.compiled||q.drawRangeOverride||
             (q.bind&&g.mat.detailed&&q.bind!==run.slot.neutral)||stream.ring[g.index]!==g)break;
        }
        if(j===run.n){
          run.seen=this.serial;out.push(run.slot);i+=j;
          members+=j;groups++;indices+=run.indices;vertices+=run.vertices;
          continue;
        }
      }
      out.push(b);i++;
    }
    if(members<watch.length*.69)return false;
    let changed=false;
    for(let j=0;j<this.runs.length;j++){
      const run=this.runs[j],k=j*4+3;
      const word=(run.slot.index|(run.seen===this.serial?0:0x80000000))>>>0;
      if(this.packets[k]!==word){this.packets[k]=word;changed=true;}
    }
    if(changed){
      this.device.queue.writeBuffer(this.directory,0,this.packets,0,this.runs.length*4);
      s.touched=this.runs.length*16;
    }
    if(!sameList(this.opaque,out))this.opaque=out;
    this.list=list;this.recheck=true;
    s.groups=groups;s.members=members;s.saved=members-groups;s.indices=indices;s.vertices=vertices;
    s.retained++;
    return true;
  }

  prepare(stream){
    const s=this.stats;
    if(!this.enabled||this.disposed||stream.useIndirect===false){
      this.opaque=stream.opaque;s.groups=s.members=s.saved=0;this.dirty=true;
      return;
    }
    this.serial++;s.touched=0;
    if(this.recycle){
      this.recycle=false;
      this.recycled=this.serial;
      this.live.clear();this.vEnd=this.iEnd=0;
      this.dirty=true;s.resets++;
    }
    const fresh=this.dirty||s.waiting||this.epoch!==stream.bundleEpoch||
      (this.retry&&this.serial%12===0);
    const reuse=this.serial-this.planSerial<this.retainFrames;
    let change=fresh||this.list!==stream.opaque||this.recheck&&!reuse;
    if(!change){
      const watch=this.watch;
      for(let j=0;j<watch.length;j++){
        const b=watch[j],q=b.geo;
        if(b.n>1||q.released||q.compiled||q.drawRangeOverride||
          (b.mat.detailed&&q.bind&&q.bind!==stream.assets?.neutral)||stream.ring[b.index]!==b){
          change=true;break;
        }
      }
    }
    if(change&&(fresh||!reuse||!this.runs.length||!this.retain(stream))){
      this.retry=false;this.rebuild(stream);
    }
    if(s.groups&&this.before!==stream.commands.buffer){
      this.before=stream.commands.buffer;
      this.scanBind=set(this.device,this.scan.getBindGroupLayout(0),
        [this.before,this.ids,this.directory,this.ranks,this.merged],'Multi-draw prefix');
    }
  }

  encode(pass){
    if(!this.stats.groups)return;
    pass.setPipeline(this.scan);
    pass.setBindGroup(0,this.scanBind);
    pass.dispatchWorkgroups(this.runs.length);
    pass.setPipeline(this.scatter);
    pass.setBindGroup(0,this.copyBind);
    pass.dispatchWorkgroups(this.watch.length);
  }

  record(pass,g,neutral){
    pass.setPipeline(g.multi);
    pass.setBindGroup(1,g.mat.bind);
    if(g.mat.detailed)pass.setBindGroup(2,g.neutral??neutral);
    pass.setVertexBuffer(0,this.vertices);
    pass.setVertexBuffer(1,this.identities);
    pass.setIndexBuffer(this.output,'uint32');
    pass.drawIndexedIndirect(this.merged,g.index*20);
  }

  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    for(const b of this.buffers){
      if(this.tracker)this.tracker.release(b);
      else b.destroy();
    }
    this.buffers.length=this.watch.length=this.free.length=0;
    this.runs.length=0;this.heads.clear();
    this.byMaterial.clear();
    this.live.clear();this.data=new WeakMap();
    this.list=this.opaque=this.page=this.before=this.scanBind=this.copyBind=null;
    this.vertices=this.source=this.output=this.identities=this.ids=this.directory=this.ranks=this.merged=null;
    this.parts=this.packets=this.vertexStage=this.indexStage=null;
    this.stats.groups=this.stats.members=this.stats.saved=this.stats.bytes=0;
  }
}
