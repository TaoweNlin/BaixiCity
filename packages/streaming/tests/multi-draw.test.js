import test from 'node:test';
import assert from 'node:assert/strict';
import {ResourceTracker} from '@arcforge2/gpu';
import {MultiDraw,multiDrawFormat,multiDrawWGSL,multiDrawScan,multiDrawScatter} from '../src/multi-draw.js';

// The mock observes the exact buffers that would be bound. No device or
// shader transpilation is needed for the independent indexed-draw replay.
function fixture(options={}){
  const tracker=new ResourceTracker(),calls=[],uploads=[];
  const device={
    createBuffer:({size,label,usage})=>({size,label,usage,bytes:new Uint8Array(size),getMappedRange(){},unmap(){},destroy(){this.released=true;}}),
    createShaderModule:({code})=>({code}),
    createComputePipeline:({label})=>({label,getBindGroupLayout:()=>({})}),
    createBindGroup:d=>d,
    queue:{writeBuffer(buffer,offset,data,first,count){
      uploads.push(buffer.label);
      const start=data.byteOffset+first*data.BYTES_PER_ELEMENT;
      buffer.bytes.set(new Uint8Array(data.buffer,start,count*data.BYTES_PER_ELEMENT),offset);
    }},
  };
  const c=new MultiDraw(device,{tracker,vertexCapacity:8192,indexCapacity:12288,maxParts:512,...options});
  const material=detailed=>({live:true,clear:false,detailed,bind:{},multi(){return detailed?'relief':'plain';}});
  const plain=material(false),detail=material(true);
  const stream={opaque:[],ring:[],bundleEpoch:0,useIndirect:true,
    commands:{buffer:device.createBuffer({size:204800,label:'source draws'})},assets:{neutral:{}}};
  function add(i,mat=plain,n=1){
    const index=i*2+1,vertices=5+i%4;
    const q={g:{},vertices,channels:0,count:9,released:false};
    const ib=i%2?new Uint16Array([2,1,0,2,3,4,4,1,0]):new Uint32Array([1,2,0,4,1,3,2,3,4]);
    const vertex=new Uint8Array(vertices*32+9).subarray(5,5+vertices*32);
    for(let j=0;j<vertex.length;j++)vertex[j]=(i*33+7*j)&255;
    const b={key:'q'+i,index,mat,geo:q,n,start:i%2?3:0,length:6,ib:ib.slice(),vb:vertex.slice()};
    assert.equal(c.capture(q,vertex,ib),true);
    // A transient heap may be overwritten before the atlas is assembled.
    vertex.fill(0);ib.fill(0);
    stream.ring[index]=b;stream.opaque.push(b);
    return b;
  }
  const pass={};
  for(const name of ['setPipeline','setBindGroup','dispatchWorkgroups','setVertexBuffer','setIndexBuffer','drawIndexedIndirect'])
    pass[name]=(...args)=>calls.push([name,...args]);
  return {c,stream,calls,uploads,pass,plain,detail,add,device,tracker};
}
const asU32=b=>new Uint32Array(b.bytes.buffer);

// Reconstruct the visible index stream from the generated GPU tables using
// a serial prefix, then visit the group members in reverse scatter order.
// Each corner must call the original shader with identical input bytes.
function verify(f,visible){
  const {c,stream}=f;
  const source=asU32(stream.commands.buffer);
  const input=[],result=[];
  for(const b of stream.opaque){
    const j=b.index*25;
    source[j]=b.length;source[j+1]=visible(b)?1:0;source[j+2]=b.start;source[j+3]=0;
    source[j+4]=(0x93000301+b.index)>>>0;
    if(source[j+1])for(let k=b.start;k<b.start+b.length;k++){
      input.push([source[j+4],b.ib[k],...b.vb.slice(32*b.ib[k],32*b.ib[k]+32)]);
    }
  }
  const before=source.slice(),atlas=asU32(c.source),directory=asU32(c.directory),parts=asU32(c.ids);
  const records=new Map(),owners=new Map(),commands=new Map();
  for(let gi=0;gi<c.runs.length;gi++){
    const [first,count,start,ordinal]=directory.slice(4*gi,4*gi+4);
    if(ordinal&0x80000000)continue;
    assert.ok(!commands.has(ordinal));
    let dst=start;
    const jobs=[];
    for(let j=first;j<first+count;j++){
      const [cmd,src,vertex,packed]=parts.slice(j*4,j*4+4);
      assert.equal(cmd%5,0);
      const n=source[5*cmd+1]?source[5*cmd]:0;
      assert.equal(source[5*cmd],packed>>>16);
      jobs.push({src,dst,n,slot:source[5*cmd+4],vertex,vertices:packed&65535});
      dst+=n;
    }
    for(const job of jobs.reverse()){
      if(!job.n)continue;
      for(let k=0;k<job.n;k++){
        const at=job.dst+k;
        assert.ok(!records.has(at));
        records.set(at,atlas[job.src+k]);
      }
      for(let k=0;k<job.vertices;k++){
        const at=job.vertex+k;
        assert.ok(!owners.has(at));
        owners.set(at,[job.slot,k]);
      }
    }
    const draw=[];
    for(let k=start;k<dst;k++){
      const v=records.get(k);
      draw.push([...owners.get(v),...c.vertices.bytes.slice(v*32,v*32+32)]);
    }
    commands.set(ordinal,draw);
  }
  assert.equal(commands.size,c.stats.groups);
  for(const g of c.opaque){
    if(g.multi)result.push(...commands.get(g.index));
    else if(visible(g))for(let k=g.start;k<g.start+g.length;k++){
      result.push([source[g.index*25+4],g.ib[k],...g.vb.slice(32*g.ib[k],32*g.ib[k]+32)]);
    }
  }
  assert.deepEqual(result,input);
  assert.deepEqual(before,source);
}

test('primary input fetch keeps the same layout, local corners and slot ownership',()=>{
  const primary={arrayStride:32};
  assert.deepEqual(multiDrawFormat([primary])[1].attributes,[{shaderLocation:5,offset:0,format:'uint32'}]);
  const layout=multiDrawFormat([primary],true);
  assert.equal(layout[0],primary);assert.equal(layout[1].arrayStride,8);
  assert.deepEqual(layout[1].attributes[1],{shaderLocation:6,offset:4,format:'uint32'});
  const code='struct Input { @builtin(instance_index) slot:u32, } @vertex fn main(a:Input,@builtin(vertex_index) corner:u32){let x=slots[a.slot];}';
  const next=multiDrawWGSL(code);
  assert.match(next,/@location\(5\) slot:u32/);
  assert.match(next,/@location\(6\) corner:u32/);
  assert.match(next,/slots\[a.slot\]/);
  assert.throws(()=>multiDrawWGSL(code.replace('corner','unrelated')),/Unrecognised/);
  assert.throws(()=>multiDrawWGSL(''),/Expected/);
  assert.throws(()=>multiDrawFormat([{arrayStride:28}]),/primary/);
  assert.ok(!multiDrawScan.includes('atomicAdd'));
  assert.match(multiDrawScatter,/vec2u\(job.w,i\)/);
});

test('stable compaction preserves draw order, slot and raw vertex bytes across hidden, sparse and full passes',()=>{
  const f=fixture(),{c,stream,pass,calls,uploads,tracker}=f;
  for(let i=0;i<139;i++)f.add(i,i<68?f.plain:f.detail);
  c.prepare(stream);c.encode(pass);
  assert.equal(c.stats.members,139);
  assert.equal(c.stats.groups,4);
  assert.equal(c.stats.saved,135);
  assert.deepEqual(calls.filter(r=>r[0]==='dispatchWorkgroups'),[['dispatchWorkgroups',4],['dispatchWorkgroups',139]]);
  const packets=c.opaque.slice(),saved=c.opaque,uploadCount=uploads.length;
  for(const visible of [()=>false,()=>true,b=>b.index%3===1,b=>b.index%31===3])verify(f,visible);
  c.prepare(stream);
  assert.equal(c.opaque,saved);
  assert.equal(uploadCount,uploads.length);
  assert.equal(c.stats.touched,0);
  const bind=c.scanBind;
  stream.commands.buffer=f.device.createBuffer({size:204800});
  c.prepare(stream);assert.notEqual(bind,c.scanBind);
  assert.deepEqual(packets,c.opaque);
  for(const g of c.opaque){
    assert.ok(g.n&&g.fixedCount===0&&g.mask===31&&g.geo);
    c.record(pass,g,stream.assets.neutral);
  }
  assert.equal(calls.filter(r=>r[0]==='setBindGroup'&&r[1]===2).length,2);
  assert.deepEqual(calls.filter(r=>r[0]==='drawIndexedIndirect').map(r=>r[2]),[0,20,40,60]);
  c.dispose();c.dispose();
  assert.equal(tracker.stats().totalCount,0);
  assert.equal(c.stats.bytes,0);
});

test('a changed batch never enters the wrong packet after recycling, compilation or an instance-count change',()=>{
  const f=fixture(),{c,stream}=f;
  for(let i=0;i<16;i++)f.add(i,f.detail);
  c.prepare(stream);
  const old=c.opaque[0],mid=stream.opaque[7];
  mid.n=2;c.prepare(stream);
  assert.equal(c.stats.members,15);
  assert.equal(c.opaque[1],mid);
  assert.equal(c.opaque[0],old);
  mid.n=1;stream.bundleEpoch++;c.prepare(stream);
  assert.equal(c.stats.members,16);
  mid.geo.compiled={};c.prepare(stream);
  assert.equal(c.opaque[1],mid);
  mid.geo.compiled=null;mid.geo.bind={};stream.bundleEpoch++;c.prepare(stream);
  assert.equal(c.opaque[1],mid);
  mid.geo.bind=null;stream.bundleEpoch++;c.prepare(stream);
  assert.equal(c.stats.members,16);
  mid.geo.drawRangeOverride={start:1,length:3};c.prepare(stream);
  assert.equal(c.opaque[1],mid);
  mid.geo.drawRangeOverride=null;stream.bundleEpoch++;c.prepare(stream);
  stream.ring[mid.index]={};c.prepare(stream);
  assert.equal(c.opaque[1],mid);
  stream.ring[mid.index]=mid;stream.bundleEpoch++;c.prepare(stream);
  c.forget(mid.geo);c.prepare(stream);
  assert.equal(c.opaque[1],mid);
  assert.equal(c.capture(mid.geo,mid.vb,mid.ib),true);
  c.prepare(stream);
  assert.equal(c.stats.members,16);
  verify(f,b=>b.index%7===1);
  stream.useIndirect=false;c.prepare(stream);
  assert.equal(c.opaque,stream.opaque);
  assert.equal(c.stats.groups,0);
  c.dispose();
});

test('bounded staging keeps the original draws in place until all bytes can be served',()=>{
  const f=fixture({maxVertices:8,maxIndices:12,vertexBudget:21,indexBudget:27}),{c,stream}=f;
  for(let i=0;i<31;i++)f.add(i);
  for(let t=0;t<20;t++){
    c.prepare(stream);
    assert.ok(c.stats.touched<=21*32+27*4+16*(31+8));
    assert.equal(c.opaque.filter(g=>!g.multi).length+c.stats.members,31);
    if(!c.stats.waiting)break;
  }
  assert.equal(c.stats.members,31);
  assert.ok(c.stats.uploads>=8);
  assert.equal(c.stats.waiting,false);
  verify(f,b=>b.index%4===1);
  c.dispose();
});

test('malformed, custom, auxiliary, clear, tiny, ranged or not-yet-ready streams retain their own commands',()=>{
  const f=fixture(),{c,stream}=f;
  assert.equal(c.capture({channels:4},new Uint8Array(),new Uint32Array()),false);
  assert.equal(c.capture({vertices:2,channels:0,count:3},new Uint8Array(64),new Uint16Array([0,1,2])),false);
  for(let i=0;i<13;i++)f.add(i);
  const a=stream.opaque;
  a[0].mat={...f.plain,clear:true};
  a[1].geo.g.afIndexRanges={};
  a[2].mat={...f.plain,multi:undefined};
  a[3].geo.g.afSlices={};
  a[4].geo.released=true;
  a[6].length=5;
  a[8].geo.compiled={};
  f.plain.multi=()=>null;
  c.prepare(stream);assert.equal(c.opaque,a);
  f.plain.multi=()=>true;
  for(let j=0;j<12;j++)c.prepare(stream);
  assert.equal(c.stats.members,4);
  c.dispose();
});

test('an interrupted run cannot gather a recycled draw and every other material retains its bundle address',()=>{
  const f=fixture({retainFrames:5}),{c,stream}=f;
  const mats=Array.from({length:8},()=>({...f.plain}));
  for(let i=0;i<96;i++)f.add(i,mats[Math.floor(i/12)]);
  c.prepare(stream);
  const before=c.opaque.slice(),index=15,removed=stream.opaque[index];
  assert.equal(before.length,8);
  // The source command is valid again at the same address, but belongs
  // to a different mesh. Its former packet must ignore it completely.
  stream.ring[removed.index]={...removed,key:'replacement'};
  stream.opaque=stream.opaque.slice();
  stream.opaque[index]=stream.ring[removed.index];
  c.prepare(stream);
  const directory=asU32(c.directory);
  assert.equal(c.stats.retained,1);
  assert.equal(c.stats.groups,7);
  assert.equal(c.stats.members,84);
  assert.equal(directory[7]>>>31,1);
  assert.equal(c.opaque[1+3],stream.ring[removed.index]);
  assert.equal(c.opaque.filter(b=>!b.multi).length,12);
  assert.ok(c.opaque.filter(b=>b.multi).every(b=>before.includes(b)));
  assert.match(multiDrawScan,/packet.w&2147483648u/);
  assert.match(multiDrawScan,/merged\[packet.w&2147483647u\]/);
  verify(f,b=>b.index%5!==1);
  // Force a re-stitch with the first material removed. All subsequent
  // command byte offsets, including the repaired packet, are unchanged.
  stream.opaque=stream.opaque.slice(12);
  stream.bundleEpoch++;
  c.prepare(stream);
  assert.equal(c.opaque.length,7);
  for(let j=0;j<7;j++){
    assert.equal(c.opaque[j],before[j+1]);
    assert.equal(directory[4*j+3],before[j+1].index);
  }
  verify(f,b=>b.index%7!==3);
  c.dispose();
});

test('atlas recycling, material eviction and budget exhaustion always leave every object represented',()=>{
  const f=fixture({vertexCapacity:98,indexCapacity:96,maxParts:24,minRun:3}),{c,stream}=f;
  for(let scene=0;scene<11;scene++){
    stream.opaque=[];
    const mat={...f.plain};
    for(let j=0;j<12;j++)f.add(scene*12+j,mat);
    stream.bundleEpoch++;
    for(let frame=0;frame<3;frame++){
      c.prepare(stream);
      assert.equal(c.opaque.filter(g=>!g.multi).length+c.stats.members,12);
      assert.ok(c.stats.atlasVertices<=98);
      assert.ok(c.stats.atlasIndices<=96);
      for(const b of c.opaque)if(b.multi)assert.ok(b.index<c.maxParts);
    }
  }
  assert.ok(c.stats.resets>0);
  c.dispose();
});
