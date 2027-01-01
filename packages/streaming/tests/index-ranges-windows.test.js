import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ResourceTracker } from '@arcforge2/gpu';
import { SceneStreams, instancesWGSL } from '../src/geometry.js';
import { IndexRangeCuller, rangeTriangles, prepareIndexRanges } from '../src/index-ranges.js';
import { orderedWindowWGSL } from '../src/index-ranges-windows.js';

function fixture() {
  const calls=[],tracker=new ResourceTracker();
  const device={
    createBuffer:({size,label})=>({size,label,dead:false,destroy(){this.dead=true;}}), createShaderModule:()=>({}),
    createComputePipeline:()=>({getBindGroupLayout:()=>({})}),
    createBindGroup:d=>d,queue:{writeBuffer(){}}
  };
  const pass={setPipeline(){},setBindGroup(){},dispatchWorkgroups(...args){calls.push(args)},
    drawIndexedIndirect(buffer,off){calls.push(off)}};
  const culler=new IndexRangeCuller(device,{tracker,instancesWGSL});
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0],3));
  g.setIndex(new T.BufferAttribute(Uint16Array.from({length:180003},(_,i)=>i%3),1));
  g.afIndexRanges={padding:.18,mask:3,compactInstances:true,prepared:prepareIndexRanges(g)};
  const ring=Array.from({length:37},(_,index)=>({geo:{g},start:0,length:g.index.count,index}));
  const stream={ring,opaque:ring,arena:{},models:{},visible:{},commands:{},frusta:{},
    bundleEpoch:0,bundles:new Map()};
  return {tracker,calls,culler,pass,g,ring,stream};
}

test('ordered windows require explicit opt-in, stable slot identity and current geometry',()=>{
  const {tracker,calls,culler:c,pass,g,ring,stream}=fixture();
  c.prepare(stream);
  const bytes=c.stats.bytes;
  assert.equal(c.windows,null);
  c.splitWindows=true;
  stream.bundles.set('cached',true);
  c.prepare(stream);
  assert.equal(stream.bundles.size,0);
  assert.equal(c.stats.windows.groups,32);
  assert.equal(c.stats.bytes,bytes+10752);
  assert.ok(c.windows.record(pass,ring[0],1));
  assert.deepEqual(calls,[80,100,120,140]);
  for(const layer of [2,3,4])assert.equal(c.windows.record(pass,ring[1],layer),false);
  assert.equal(c.windows.record(pass,ring[32],0),false);
  stream.bundles.set('cached',true);
  c.prepare(stream);
  assert.equal(stream.bundles.size,1);
  assert.equal(c.stats.windows.uploads,1);
  c.encode(pass);
  assert.deepEqual(calls.slice(-2),[[37,2],[128,2]]);
  // A replacement at the same ring index must not reuse stale bundle offsets.
  const prior=ring[0];
  ring[0]={...prior};stream.bundleEpoch++;
  c.prepare(stream);
  assert.equal(stream.bundles.size,0);
  assert.equal(c.windows.record(pass,prior,0),false);
  assert.equal(c.windows.record(pass,ring[0],0),true);
  const old=c.windows;
  g.afIndexRanges.compactInstances=false;
  c.prepare(stream);
  assert.equal(c.windows,null);
  assert.equal(old.record(pass,ring[0],0),false);
  assert.equal(old.stats.groups,0);
  c.splitWindows=false;
  c.prepare(stream);
  assert.equal(c.stats.bytes,bytes);
  assert.equal(c.windows,null);
  c.dispose();
  assert.equal(tracker.stats().totalCount,0);
});

test('layers, capacity, slot moves and stale captures across disable, empty scene and next device',()=>{
  const {tracker,calls,culler:c,pass,g,ring,stream}=fixture();
  c.splitWindows=true;
  c.prepare(stream);
  const original=c.windows,oldOutput=original.output,firstBind=original.bind;
  const stage=original.pipe;
  const v=ring[0];
  const other={};
  const makeBank=()=>{
    const affected={groups:[v]},safe={groups:[other]};
    return {activeList:ring,runs:[affected,safe],anchors:new Map([[v,affected],[other,safe]])};
  };
  const bank=makeBank(),mirror=makeBank(),shell=makeBank();
  stream.bundles.set('opaque0',bank);
  stream.bundles.set('tide0',mirror);
  stream.bundles.set('shell0',shell);
  g.afIndexRanges.mask=12;
  c.prepare(stream);
  assert.equal(bank.activeList,null);
  assert.equal(bank.anchors.has(v),false);
  assert.equal(bank.anchors.has(other),true);
  assert.equal(mirror.activeList,ring);
  assert.equal(shell.activeList,ring);
  assert.equal(c.stats.windows.layers,4);
  for(const layer of [0,1])assert.equal(c.windows.record(pass,v,layer),false);
  assert.equal(c.windows.record(pass,v,3),true);
  assert.deepEqual(calls.slice(-4),[240,260,280,300]);
  c.encode(pass);
  assert.deepEqual(calls.at(-1),[128,4]);
  g.afIndexRanges.mask=1;
  stream.visible.buffer={};
  c.prepare(stream);
  c.encode(pass);
  assert.deepEqual(calls.at(-1),[128,1]);
  assert.notEqual(c.windows.bind,firstBind);
  assert.equal(c.windows.output,oldOutput);
  assert.equal(c.windows.record(pass,v,3),false);
  stream.opaque=ring.slice().reverse();
  c.prepare(stream);
  assert.equal(c.windows.record(pass,v,0),false);
  assert.equal(c.windows.record(pass,ring[36],0),true);
  assert.deepEqual(calls.slice(-4),[0,20,40,60]);
  stream.opaque=[];
  c.prepare(stream);
  const before=calls.length;
  c.encode(pass);original.encode(pass);
  assert.equal(calls.length,before);
  assert.ok(oldOutput.dead);
  assert.equal(c.windows,null);
  stream.opaque=ring;
  c.prepare(stream);
  assert.equal(c.windows.pipe,stage);
  assert.notEqual(c.windows.output,oldOutput);
  assert.equal(c.windows.stats.uploads,1);
  assert.equal(c.windows.record(pass,v,0),true);
  const resumed=c.windows.output;
  c.splitWindows=false;
  c.prepare(stream);
  assert.ok(resumed.dead);
  assert.equal(c.windows,null);
  c.splitWindows=true;
  c.prepare(stream);
  const third=c.windows.output;
  assert.notEqual(third,resumed);
  c.dispose();c.dispose();
  assert.ok(third.dead);
  c.prepare(stream);
  assert.equal(c.windows,null);
  assert.equal(tracker.stats().totalCount,0);
  const otherDevice=fixture();
  otherDevice.culler.splitWindows=true;
  otherDevice.culler.prepare(otherDevice.stream);
  assert.notEqual(otherDevice.culler.windows.pipe,stage);
  otherDevice.culler.dispose();
  assert.equal(otherDevice.tracker.stats().totalCount,0);
});

test('incomplete, remapped, merged, sliced and morphed records keep their original submission',()=>{
  const {culler:c,pass,g,ring,stream}=fixture();
  stream.opaque=[ring[0]];
  c.splitWindows=true;
  c.prepare(stream);
  for(const [obj,key,value] of [
    [ring[0].geo,'compiled',{}],[ring[0].geo,'drawRangeOverride',{}],
    [ring[0].geo,'released',true],[ring[0],'multi',true],[g,'afSlices',[{}]],
    [g.morphAttributes,'position',[{}]],[g.drawRange,'start',3],[g.drawRange,'count',3],
    [g.afIndexRanges,'mask',0],[g.afIndexRanges,'padding',NaN]
  ]){
    const previous=obj[key],old=c.windows;
    obj[key]=value;
    c.prepare(stream);
    assert.equal(c.windows,null,key);
    assert.equal(old.record(pass,ring[0],0),false,key);
    obj[key]=previous;
    c.prepare(stream);
    assert.equal(c.windows.record(pass,ring[0],0),true,key);
  }
  g.attributes.position.needsUpdate=true;
  c.prepare(stream);
  assert.equal(c.windows,null);
  assert.equal(c.stats.pending,1);
  c.prepare(stream);
  assert.equal(c.windows.stats.groups,1);
  c.dispose();
});

test('four spans keep every source-visible cluster, partial tails and instance ordering',()=>{
  const step=rangeTriangles*3;
  const code=orderedWindowWGSL(instancesWGSL,step);
  assert.equal(code.match(/workgroupBarrier\(\)/g).length,2);
  assert.doesNotMatch(code.slice(code.indexOf('@compute')),/\breturn\b[\s\S]*workgroupBarrier\(\)/);
  assert.match(code,/src\.first\+instance/);
  assert.match(code,/!split&&part==0u/);
  let seed=462273;
  for(let n=1;n<=4;n++)for(let ranges=1;ranges<=122;ranges++){
    const count=(ranges-1)*step+93;
    const rows=Array.from({length:n},()=>Array.from({length:ranges},()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed%5===1;
    }));
    let last=-1,end=0;
    const p=Math.floor(4/n),seen=rows.map(a=>a.map(()=>false));
    for(let slot=0;slot<4;slot++){
      const k=Math.floor(slot/p);
      if(k>=n)continue;
      const lo=Math.floor(ranges*(slot%p)/p),hi=Math.floor(ranges*(slot%p+1)/p);
      const keep=rows[k].slice(lo,hi);
      if(!keep.includes(true))continue;
      const first=lo+keep.indexOf(true),stop=lo+keep.lastIndexOf(true)+1;
      assert.ok(k>last||k===last&&first*step>=end);
      end=Math.min(stop*step,count);last=k;
      assert.ok(end>first*step&&end<=count);
      for(let j=first;j<stop;j++)seen[k][j]=true;
    }
    for(let k=0;k<n;k++)for(let i=0;i<ranges;i++)if(rows[k][i])assert.ok(seen[k][i]);
  }
});

test('SceneStreams replays updated commands alongside multi-draw, resident pages and reflection bundles',()=>{
  const {g,culler}=fixture();culler.dispose();
  const queue=[],dead=new Set(),sends=[];
  function pass(records){
    return {
      setBindGroup(){},setPipeline(){},setVertexBuffer(){},setIndexBuffer(){},end(){},
      dispatchWorkgroups(...args){sends.push(args);},
      drawIndexedIndirect(buffer,offset){records.push({buffer,offset});},
      executeBundles(bundles){for(const group of bundles)records.push(...group);},
      finish(){return records;}
    };
  }
  const device={
    createBuffer:({size,label})=>{
      const buf={size,label,getMappedRange:()=>new ArrayBuffer(size),unmap(){},destroy(){dead.add(buf);}};
      return buf;
    },
    createComputePipeline:()=>({getBindGroupLayout:()=>({})}),
    createShaderModule:()=>({}),createBindGroup:()=>({}),
    createRenderBundleEncoder:()=>pass([]),queue:{writeBuffer(){}}
  };
  const pack={pack:g=>new Uint8Array(g.attributes.position.count*32),
    instances:(_m,_c,n)=>new Float32Array(n*20)};
  const mat={key:'tree',sort:0,order:0,visible:true,live:true,cast:true,reflectable:true,
    surface:{},mirror:()=>({}),shadow:{},bind:{}};
  const scene=new T.Scene(),mesh=new T.InstancedMesh(g,mat,3);
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  const stream=new SceneStreams(device,pack,{resolve:()=>mat},null,{},
    {bench:true,indexRanges:true,residentPages:true,multiDraw:true,packetMasks:true});
  const cam=new T.PerspectiveCamera(61,1.78,.05,2800);
  const frame={history:false,quality:'high',width:1440,height:810,eye:cam.position,cam,
    proj:cam.projectionMatrix,prevVP:new T.Matrix4(),planes:Array.from({length:4},()=>new Float32Array(24)),
    settings:{shadows:true,bundles:true},tide:{enabled:true,planes:new Float32Array(24),opt:[1],uniform:{}},
    uniform:{},roofs:{}};
  const ranges={},encoder={beginComputePass:()=>pass([])};
  function frameCheck(on,mask){
    frame.settings.splitWindows=on;g.afIndexRanges.mask=mask;
    stream.collect(scene,frame,{range:ranges});stream.encode(encoder);
    frame.history=true;
    for(let i=0;i<5;i++){
      queue.length=0;
      stream.draw(pass(queue),i===0?'opaque':i===4?'tide':'shadow',i>=1&&i<=3?i-1:0);
      const replaces=on&&i<4&&!!(mask&(1<<i));
      assert.equal(queue.length,replaces?4:1,'layer '+i);
      for(let j=0;j<queue.length;j++){
        const {buffer,offset}=queue[j];
        assert.ok(!dead.has(buffer),'bundle retained a retired command buffer');
        assert.equal(buffer,replaces?stream.rangeCuller.windows.output:stream.commands.buffer);
        assert.equal(offset,replaces?i*80+j*20:i*20);
      }
    }
  }
  for(const [on,mask] of [[false,3],[true,3],[true,3],[true,9],[true,8],[true,0],[true,15],[false,15],[true,5]]){
    frameCheck(on,mask);
  }
  frame.settings.bundles=false;frameCheck(true,1);
  frame.settings.bundles=true;frameCheck(true,1);
  assert.ok(sends.some(([w,h])=>w===4&&h===4));
  assert.equal(stream.multi.stats.members,0);
  stream.dispose();
});
