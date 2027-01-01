import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ResourceTracker } from '@arcforge2/gpu';
import { instancesWGSL } from '../src/geometry.js';
import { IndexRangeCuller, indexRangeBounds, prepareIndexRanges, indexRangeWGSL, rangeTriangles } from '../src/index-ranges.js';

function blocks(centres, last=13) {
  const p=[], ix=[];
  for(let i=0;i<centres.length;i++){
    const x=centres[i], first=p.length/3;
    p.push(x-.1,-.12,0,x+.1,-.12,0,x,.14,-.11);
    for(let j=0;j<(i===centres.length-1?last:rangeTriangles);j++)ix.push(first,first+1,first+2);
  }
  const g=new T.BufferGeometry().setIndex(ix);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.afIndexRanges={padding:.18,mask:3};
  return g;
}

// Independent CPU reference for a single indirect command. Test the same
// positive support point rule on transformed planes for several instances.
function clip(g,frustum,instances) {
  const boxes=indexRangeBounds(g);
  const m=rangeTriangles*3;
  let first=g.index.count,last=0;
  for(const transform of instances){
    const planes=frustum.planes.map(p=>{
      const row=new T.Vector4(...p.normal.toArray(),p.constant+g.afIndexRanges.padding);
      return row.applyMatrix4(transform.clone().transpose());
    });
    for(let i=0;i<boxes.length/8;i++){
      const start=i*8;
      if(planes.every(p=>{
        const q=new T.Vector4(
          boxes[start+(p.x>=0?4:0)],boxes[start+(p.y>=0?5:1)],boxes[start+(p.z>=0?6:2)],1);
        return q.dot(p)>=0;
      })){
        first=Math.min(first,i*m);
        last=Math.max(last,Math.min(g.index.count,(i+1)*m));
      }
    }
  }
  return last===0?[0,0]:[first,last-first];
}

test('index windows enclose the full union, keep internal gaps and partial tails and preserve padded edges',()=>{
  const g=blocks([-7,-3,2,5,11]);
  const cam=new T.OrthographicCamera(-1,1,1,-1,.01,30);
  cam.position.set(0,0,2);cam.updateMatrixWorld();
  const frustum=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse));
  const x=v=>new T.Matrix4().makeTranslation(v,0,0);
  const width=rangeTriangles*3;
  assert.deepEqual(clip(g,frustum,[x(0)]),[0,0]);
  assert.deepEqual(clip(g,frustum,[x(3),x(-5)]),[width,width*3]);
  assert.deepEqual(clip(g,frustum,[x(-11)]),[width*4,39]);
  assert.deepEqual(clip(g,frustum,[x(-.749)]),[width*2,width]);
  assert.deepEqual(clip(g,frustum,[x(-.699)]),[0,0]);
  // A triangle with no interior vertex still spans the frustum.
  const p=g.attributes.position;
  p.setX(0,-8);p.setX(1,9);p.setX(2,9);
  assert.deepEqual(clip(g,frustum,[x(0)]),[0,width]);
  const matrix=new T.Matrix4().makeShear(.17,.2,.1,-.6,.2,-.4).scale(new T.Vector3(.65,2,1.1));
  for(let i=-30;i<30;i++){
    matrix.setPosition(i*.066,.08,-.4);
    const [first,count]=clip(g,frustum,[matrix]);
    for(let vertex=0;vertex<p.count;vertex++){
      const pt=new T.Vector3().fromBufferAttribute(p,vertex).applyMatrix4(matrix);
      pt.x+=.1*Math.sin(i*1.43);
      if(frustum.containsPoint(pt)){
        const start=Math.floor(vertex/3)*width;
        assert.ok(start>=first && start<first+count);
      }
    }
  }
});

test('range builder rejects non-finite points and includes every index even across source seams',()=>{
  const g=blocks([-10,-4,3]);
  const ix=g.index.array;
  ix[rangeTriangles*3-1]=7;
  const values=indexRangeBounds(g);
  assert.equal(values.length,3*8);
  assert.equal(values[4],g.attributes.position.getX(7));
  assert.equal(values[0],g.attributes.position.getX(0));
  ix[0]=555;
  assert.throws(()=>indexRangeBounds(g),/invalid indexed/);
});

test('only opted-in, ready, complete draws enter the GPU window table and bindings follow stream growth',()=>{
  const tracker=new ResourceTracker(), calls=[], writes=[];
  const device={
    createBuffer:({size})=>({size,getMappedRange(){},unmap(){},destroy(){}}),
    createShaderModule:()=>({}),
    createComputePipeline:()=>({getBindGroupLayout:()=>({})}),
    createBindGroup:d=>d,
    queue:{writeBuffer(b,off,data,start,n){writes.push(data.slice(start,start+n))}},
  };
  const pass={setPipeline(){},setBindGroup(){},dispatchWorkgroups(...a){calls.push(a)}};
  const c=new IndexRangeCuller(device,{tracker,instancesWGSL,work:2});
  const g=blocks([1,2,3]), raw=blocks([4,5]);
  delete raw.afIndexRanges;
  const batch=(g,index)=>({geo:{g},index,start:0,length:g.index.count});
  const ring=[batch(raw,0),batch(g,1)];
  const stream={ring,opaque:ring,arena:{},models:{},visible:{},commands:{},bundleEpoch:0,frusta:{}};
  c.prepare(stream);c.encode(pass);
  assert.equal(calls.length,0);
  assert.equal(c.stats.pending,1);
  c.prepare(stream);c.encode(pass);
  assert.deepEqual(calls,[[1,2]]);
  assert.deepEqual([...writes[0]],[1,0,3,3]);
  assert.equal(writes[1][3],Math.fround(.18));
  const firstBind=c.bind;
  stream.arena.buffer={};
  c.prepare(stream);
  assert.notEqual(c.bind,firstBind);
  assert.equal(c.stats.uploads,1);
  g.attributes.position.needsUpdate=true;
  c.prepare(stream);c.encode(pass);
  assert.equal(c.stats.groups,0);
  c.prepare(stream);c.encode(pass);
  assert.equal(c.stats.compiled,2);
  ring[1].geo.drawRangeOverride={start:0,length:3};
  c.prepare(stream);
  assert.equal(c.stats.groups,0);
  ring[1].geo.drawRangeOverride=null;
  g.afIndexRanges.mask=1;
  c.prepare(stream);c.encode(pass);
  assert.deepEqual(calls.at(-1),[1,1]);
  g.setDrawRange(12,64);
  c.prepare(stream);
  assert.equal(c.stats.groups,0);
  const prepared=blocks([-12,1,14,19]);
  const bundle=prepareIndexRanges(prepared);
  prepared.afIndexRanges.prepared=structuredClone(bundle,{transfer:[bundle.boxes.buffer]});
  prepared.afIndexRanges.compactInstances=true;
  ring[1]=batch(prepared,1);
  stream.bundleEpoch++;
  c.prepare(stream);
  assert.equal(c.stats.pending,0);
  assert.equal(c.stats.prepared,1);
  assert.deepEqual([...writes.at(-2)],[1,0,4,19]);
  prepared.attributes.position.needsUpdate=true;
  c.prepare(stream);
  assert.equal(c.stats.pending,1);
  assert.equal(c.stats.prepared,1);
  c.dispose();c.dispose();
  assert.equal(c.stats.bytes,0);
  assert.equal(tracker.stats().totalCount,0);
  const wgsl=indexRangeWGSL(instancesWGSL);
  assert.equal(wgsl.match(/workgroupBarrier\(\)/g).length,2);
  assert.match(wgsl,/n<=32u/);
  assert.equal(wgsl.includes('commands[cmd].first='),false);
  assert.match(wgsl,/instances=countOneBits\(mask\)/);
  assert.ok(wgsl.indexOf('storageBarrier()')<wgsl.indexOf('slots[first+rank]='));
});

test('stable slot compaction preserves every selected index and ownership word including bit 31',()=>{
  function verify(n,mask){
    const slots=Array.from({length:n},(_,i)=>({source:500-i*12,parent:((i<<26)|(62-i)<<20|i)>>>0}));
    const expected=slots.filter((_,i)=>(mask&(1<<i))!==0);
    const snapshot=slots.slice();
    for(let lane=n-1;lane>=0;lane--){
      const bit=1<<lane;
      if((mask&bit)===0)continue;
      let rank=0;
      for(let k=mask&(bit-1);k;k&=k-1)rank++;
      if(rank!==lane)slots[rank]=snapshot[lane];
    }
    assert.deepEqual(slots.slice(0,expected.length),expected);
  }
  for(let n=1;n<=8;n++)for(let mask=0;mask<(1<<n);mask++)verify(n,mask);
  for(const mask of [0xffffffff,0xff000100,0x80000000,0x00000001,0xa50f3001,0x55aa55aa])verify(32,mask);
  let seed=367;
  for(let j=0;j<128;j++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    verify(32,seed);
  }
});
