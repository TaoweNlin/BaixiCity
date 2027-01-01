import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { AssetFocus } from '../src/priority.js';
import { ResourceTracker } from '@arcforge2/gpu';
import {
  SceneStreams,
  DepthRange,
  GroundPages,
  SurfacePages,
  SectorStreamer,
  PageRing,
  PageCache,
  DEFAULT_CACHE_NAMESPACE,
  computePyramidShape,
  planBatches,
  resolveDirectDraw,
  pageAt,
  tileWorld,
  groundLayout,
  flattenBvh,
  pickVictim,
  chooseRange,
  pageGain,
  CornerRelay,
  relayWGSL,
  activeArea,
  encodeBundle,
  unpackBundle,
  assetKind,
  blockSize,
} from '../src/index.js';
import { CornerRelay as CompilerCornerRelay, relayWGSL as compilerRelayWGSL } from '@arcforge2/compiler';

function createMockDevice({ hasIndirectFirstInstance = true } = {}) {
  let nextId = 1;
  const buffers = new Set();
  const textures = new Set();
  const destroyed = [];
  const calls = {
    drawIndexedIndirect: 0,
    drawIndexed: [],
    bundles: 0,
    computeDispatches: 0,
    writes: 0,
  };

  const makeBuffer = (desc = {}) => {
    const size = Math.max(4, desc.size ?? 4);
    const backing = new ArrayBuffer(size);
    const buf = {
      __id: nextId++,
      label: desc.label ?? '',
      size,
      usage: desc.usage ?? 0,
      destroyed: false,
      getMappedRange: () => backing,
      unmap: () => {},
      mapAsync: async () => {},
      destroy() {
        if (this.destroyed) return;
        this.destroyed = true;
        buffers.delete(this);
        destroyed.push(`buffer:${this.label}`);
      },
    };
    buffers.add(buf);
    return buf;
  };

  const makeTexture = (desc = {}) => {
    const tex = {
      __id: nextId++,
      label: desc.label ?? '',
      size: desc.size,
      format: desc.format,
      destroyed: false,
      createView: (vdesc = {}) => ({ __tex: tex, label: desc.label, vdesc }),
      destroy() {
        if (this.destroyed) return;
        this.destroyed = true;
        textures.delete(this);
        destroyed.push(`texture:${this.label}`);
      },
    };
    textures.add(tex);
    return tex;
  };

  const bindGroupLayout = { __layout: true };
  const makePass = () => ({
    setPipeline() {},
    setBindGroup() {},
    setVertexBuffer() {},
    setIndexBuffer() {},
    dispatchWorkgroups() { calls.computeDispatches++; },
    drawIndexedIndirect() { calls.drawIndexedIndirect++; },
    drawIndexed(indexCount, instanceCount, firstIndex, baseVertex, firstInstance) {
      calls.drawIndexed.push({ indexCount, instanceCount, firstIndex, baseVertex, firstInstance });
    },
    executeBundles() {},
    end() {},
  });

  const device = {
    limits: { maxStorageBufferBindingSize: 256 * 1024 * 1024 },
    queue: {
      writeBuffer() { calls.writes++; },
      writeTexture() { calls.writes++; },
      submit() {},
    },
    createShaderModule: (d) => ({ label: d?.label ?? '' }),
    createBuffer: makeBuffer,
    createTexture: makeTexture,
    createBindGroup: (d) => ({ label: d?.label ?? '', entries: d?.entries ?? [] }),
    createComputePipeline: (d) => ({ label: d?.label ?? '', getBindGroupLayout: () => bindGroupLayout }),
    createRenderPipeline: (d) => ({ label: d?.label ?? '', getBindGroupLayout: () => bindGroupLayout }),
    createRenderBundleEncoder: () => ({
      ...makePass(),
      finish() {
        calls.bundles++;
        return { __bundle: true };
      },
    }),
    createCommandEncoder: () => ({
      copyBufferToBuffer() {},
      copyTextureToBuffer() {},
      beginComputePass: () => makePass(),
      beginRenderPass: () => makePass(),
      finish: () => ({}),
    }),
  };

  const resources = new ResourceTracker();
  const engine = {
    device,
    resources,
    capabilities: {
      hasIndirectFirstInstance,
      hasTimestampQuery: false,
      preferredFormat: 'bgra8unorm',
      enabledFeatures: hasIndirectFirstInstance ? ['indirect-first-instance'] : [],
      maxStorageBuffersInVertexStage: 8,
      maxTextureArrayLayers: 256,
      maxBufferSize: 256 * 1024 * 1024,
      storageBuffersWarning: false,
    },
    createShaderModule: (label, code) => device.createShaderModule({ label, code }),
  };

  return { engine, device, resources, buffers, textures, destroyed, calls, bindGroupLayout };
}

function makeFakePack() {
  return {
    pack(g) {
      return new Uint8Array(g.attributes.position.count * 32);
    },
    instances(_matrices, _colors, count, bounds) {
      const out = new Float32Array(count * 20);
      for (let i = 0; i < count; i++) {
        out[i * 20] = 1;
        out[i * 20 + 5] = 1;
        out[i * 20 + 10] = 1;
        out[i * 20 + 16] = bounds[0];
        out[i * 20 + 17] = bounds[1];
        out[i * 20 + 18] = bounds[2];
        out[i * 20 + 19] = bounds[3];
      }
      return out;
    },
    corners(_packed, _n, _channels, aliases, preserve) {
      const total = aliases.length + (preserve ? _n : 0);
      return new Uint8Array(total * 32);
    },
  };
}

test('planBatches plans slots and clears holes accurately', () => {
  const data = new Uint32Array(12);
  data.fill(99);
  const groups = [
    { index: 0, n: 4, start: 0, length: 36, shadows: true, tide: false },
    { index: 2, n: 3, start: 12, length: 24, shadows: false, tide: true },
  ];
  const slots = planBatches(groups, [1], data);
  // group 0: 4 * (1 + 3) = 16; group 2: 3 * (1 + 1) = 6; total = 22
  assert.equal(slots, 22);
  assert.equal(data[0], 36);
  assert.equal(data[1], 0);
  assert.equal(data[2], (4 | 0x80000000) >>> 0);
  assert.equal(data[3], 0);
  // hole at slot 1 cleared
  assert.deepEqual(Array.from(data.subarray(4, 8)), [0, 0, 0, 0]);
  // group 2
  assert.equal(data[8], 24);
  assert.equal(data[9], 12);
  assert.equal(data[10], 3);
  assert.equal(data[11], 16);
});

test('SceneStreams uses drawIndexedIndirect when supported and falls back cleanly when hasIndirectFirstInstance === false', () => {
  const meshGeo = new T.BoxGeometry(1, 1, 1);
  const mat = { visible: true, live: true, clear: false, cast: true, reflectable: false, order: 0, sort: 0, depthSort: 0, key: 'std', bind: {}, surface: {}, shadow: {}, mirror: () => ({}) };
  const materials = { resolve: () => mat, shell: {} };
  const frameBase = {
    history: false,
    quality: 'high',
    width: 640,
    height: 360,
    eye: new T.Vector3(0, 2, 10),
    cam: new T.PerspectiveCamera(60, 16 / 9, 0.1, 100),
    proj: new T.PerspectiveCamera(60, 16 / 9, 0.1, 100).projectionMatrix,
    prevVP: new T.Matrix4(),
    planes: [new Float32Array(24), new Float32Array(24), new Float32Array(24), new Float32Array(24)],
    settings: { bundles: true, shadows: true, hiz: false },
    tide: { enabled: false },
    uniform: {},
    roofs: {},
    shadowMap: { width: 1024 },
  };
  const scene = new T.Scene();
  const mesh = new T.Mesh(meshGeo, { visible: true });
  scene.add(mesh);

  // Path A: indirect enabled
  const mockA = createMockDevice({ hasIndirectFirstInstance: true });
  const streamsA = new SceneStreams(mockA.engine, makeFakePack(), materials, null, mockA.bindGroupLayout, { bench: true });
  assert.equal(streamsA.useIndirect, true);
  assert.equal(streamsA.drawPath, 'indirect');
  streamsA.collect(scene, frameBase, { range: {} });
  const passA = mockA.device.createCommandEncoder().beginRenderPass({});
  streamsA.record(passA, 'opaque', 0);
  assert.equal(mockA.calls.drawIndexedIndirect, 1);
  assert.equal(mockA.calls.drawIndexed.length, 0);
  streamsA.dispose();
  assert.equal(mockA.resources.stats().totalCount, 0, 'SceneStreams (indirect) leaked GPU resources');

  // Path B: non-indirect fallback when hasIndirectFirstInstance === false
  const mockB = createMockDevice({ hasIndirectFirstInstance: false });
  const streamsB = new SceneStreams(mockB.engine, makeFakePack(), materials, null, mockB.bindGroupLayout, { bench: true });
  assert.equal(streamsB.useIndirect, false);
  assert.equal(streamsB.drawPath, 'direct');
  streamsB.collect(scene, frameBase, { range: {} });
  const passB = mockB.device.createCommandEncoder().beginRenderPass({});
  streamsB.draw(passB, 'opaque', 0);
  assert.equal(mockB.calls.drawIndexedIndirect, 0);
  assert.equal(mockB.calls.drawIndexed.length, 1);
  assert.equal(mockB.calls.drawIndexed[0].firstInstance, 0);
  assert.equal(mockB.calls.drawIndexed[0].instanceCount, 1);
  assert.equal(mockB.calls.drawIndexed[0].indexCount, 36);
  // Also check resolveDirectDraw directly
  assert.equal(resolveDirectDraw({ index: 0, n: 0, start: 0, length: 36 }), null);
  assert.equal(resolveDirectDraw({ index: 0, n: 5, start: 0, length: 36, shadows: false }, true), null);
  streamsB.dispose();
  assert.equal(mockB.resources.stats().totalCount, 0, 'SceneStreams (direct fallback) leaked GPU resources');
  assert.equal(mockB.buffers.size, 0);
  assert.equal(mockB.textures.size, 0);
});

test('DepthRange computes exact Hi-Z pyramid dimensions and disposes cleanly', () => {
  const s1 = computePyramidShape(1280, 720);
  assert.equal(s1.width, 640);
  assert.equal(s1.height, 360);
  assert.equal(s1.levels, 8);
  assert.deepEqual(s1.mips[0], { level: 0, width: 640, height: 360 });
  assert.deepEqual(s1.mips[7], { level: 7, width: 5, height: 2 });

  const sOdd = computePyramidShape(13, 7);
  assert.equal(sOdd.width, 7);
  assert.equal(sOdd.height, 4);
  assert.equal(sOdd.levels, 3);

  const mock = createMockDevice();
  const hiz = new DepthRange(mock.engine);
  const targets = { w: 640, h: 360, depth: { __view: true } };
  const shape = hiz.resize(targets);
  assert.equal(shape.levels, 8);
  assert.equal(mock.resources.stats().totalCount, 1);
  const enc = mock.device.createCommandEncoder();
  hiz.encode(enc, targets, null);
  assert.equal(mock.calls.computeDispatches, 8);
  hiz.dispose();
  assert.equal(mock.resources.stats().totalCount, 0, 'DepthRange leaked GPU textures');
  assert.equal(mock.textures.size, 0);
});

test('GroundPages toroidal ring addressing, negative wrap, local BVH flatten, and zero-leak dispose', () => {
  const { side, levels } = groundLayout;
  assert.equal(side, 7);
  assert.equal(levels, 4);
  assert.equal(pageAt(0, 0, 0), 0);
  assert.equal(pageAt(7, 7, 0), 0);
  assert.equal(pageAt(-1, -1, 0), 6 + 7 * 6);
  assert.equal(pageAt(-1, -1, 3), 6 + 7 * 6 + 3 * 49);
  assert.deepEqual(tileWorld(2, -1, 1), [128, -64, 64]);

  const ring = new PageRing();
  ring.predict(0, 2, 0, 1 / 60, 0, -1);
  const jobs = ring.next(5);
  assert.equal(jobs.length, 5);
  assert.equal(ring.active, 5);
  ring.reset();
  assert.equal(ring.active, 0);
  assert.equal(ring.resets, 1);

  const bvh = flattenBvh([
    { x: 0, y: 1, z: 0, c: 1, s: 0, hw: 1, hh: 1, hd: 1, lo: [-1, 0, -1], hi: [1, 2, 1] },
    { x: 5, y: 1, z: 0, c: 1, s: 0, hw: 1, hh: 1, hd: 1, lo: [4, 0, -1], hi: [6, 2, 1] },
  ]);
  assert.equal(bvh.n, 2);
  assert.equal(bvh.count, 3);

  const mock = createMockDevice();
  const gp = new GroundPages(mock.engine);
  const world = {
    getProxyAABBs: () => [{ min: [-2, 0, -2], max: [2, 3, 2] }],
  };
  const slab = gp.geometry(world, { x: 0, z: 0, lod: 0 });
  assert.ok(slab && slab.n === 1);
  gp.dispose();
  assert.equal(mock.resources.stats().totalCount, 0, 'GroundPages leaked GPU resources');
  assert.equal(mock.buffers.size, 0);
  assert.equal(mock.textures.size, 0);
});

test('SectorStreamer hysteresis, frustum culling, and clean dispose', () => {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 1000);
  camera.position.set(0, 5, 50);
  camera.lookAt(0, 5, 0);
  camera.updateMatrixWorld();

  const streamer = new SectorStreamer(scene, { hysteresisNear: 12, hysteresisMid: 19 });
  const disposed = [];
  streamer.add({
    id: 'sec-a',
    x: 0,
    z: 0,
    radius: 0,
    high: 60,
    mid: 120,
    base: 2,
    make: (level) => {
      const g = new T.Group();
      g.name = `sec-a-${level}`;
      return { root: g, dispose: () => disposed.push(level) };
    },
  });

  // Inside high threshold (distance 50 < 60) -> activates LOD 0
  let st = streamer.prepare(camera, { x: 0, z: 50 }, null, 'medium');
  assert.equal(st.active, 1);
  assert.equal(streamer.cells[0].level, 0);

  // Move to 66 (> 60, < 60 + 12 hysteresis) -> MUST stay at LOD 0!
  camera.position.set(0, 5, 66);
  camera.lookAt(0, 5, 0);
  st = streamer.prepare(camera, { x: 0, z: 66 }, null, 'medium');
  assert.equal(streamer.cells[0].level, 0, 'Hysteresis failed to hold LOD 0');

  // Move past hysteresis band (distance 85 > 60 + 12) -> drops to LOD 1
  camera.position.set(0, 5, 85);
  camera.lookAt(0, 5, 0);
  st = streamer.prepare(camera, { x: 0, z: 85 }, null, 'medium');
  assert.equal(streamer.cells[0].level, 1);

  streamer.dispose();
  assert.ok(disposed.includes(0));
  assert.ok(disposed.includes(2));
});

test('SurfacePages LRU victim, configurable cacheNamespace, CornerRelay reuse, and zero-leak dispose', async () => {
  // Confirm zero duplication of CornerRelay with @arcforge2/compiler
  assert.equal(CornerRelay, CompilerCornerRelay);
  assert.equal(relayWGSL, compilerRelayWGSL);

  // Configurable cacheNamespace
  assert.equal(DEFAULT_CACHE_NAMESPACE, 'arcforge2.surface-pages.1');
  const defaultCache = new PageCache({ enabled: false });
  assert.equal(defaultCache.namespace, 'arcforge2.surface-pages.1');
  const customCache = new PageCache({ enabled: false, cacheNamespace: 'my-game.pages.v3' });
  assert.equal(customCache.namespace, 'my-game.pages.v3');
  assert.equal((await customCache.stats()).namespace, 'my-game.pages.v3');

  // LRU victim selection & LOD range choosing
  const entries = [
    { id: 'fresh', seen: 98, entered: 80, score: 10, cancel: false, busy: false },
    { id: 'stale', seen: 10, entered: 0, score: 5, cancel: false, busy: false },
  ];
  assert.equal(pickVictim(entries, 100, 1)?.id, 'stale');
  assert.equal(chooseRange([{ error: 0, offset: 0 }, { error: 0.001, offset: 0 }], 100, 0), 1);
  assert.equal(pageGain(0), 0);
  assert.equal(pageGain(1), 1);
  assert.equal(blockSize(8193), 9216);

  // Bundle round-trip integrity check
  const area = activeArea(64, 16, 1);
  const pixels = new Uint8Array(area.bytes);
  pixels[0] = 42;
  const source = { kind: 'trim', partial: false, part: null, count: 3, total: 1, mesh: { indices: new Uint32Array([0, 1, 2]) }, assembly: null, sourceMs: 0 };
  const draw = { first: 0, chart: 16, aliases: new Uint32Array([0, 1, 2]), encoded: new Int16Array(12), part: null, indexCount: 3, ranges: [{ start: 0, length: 3, error: 0, offset: 0 }] };
  const packed = encodeBundle('k1', pixels, { draw, thicknessMax: 0.5, info: { kind: 'trim', faces: 1, charts: 1, high: 1, collapses: 0, protected: 0 } });
  const unpacked = unpackBundle('k1', source, 64, packed);
  assert.equal(unpacked.bytes[0], 42);
  assert.equal(unpacked.draw.chart, 16);

  // SurfacePages lifecycle & ResourceTracker zero leaks
  const mock = createMockDevice();
  const mockStreams = { pack: makeFakePack(), bundleEpoch: 0 };
  const pages = new SurfacePages(mock.engine, mock.bindGroupLayout, mockStreams, {
    layers: 16,
    size: 64,
    cacheNamespace: 'custom.ns.1',
    persist: false,
  });
  assert.equal(pages.settings.layers, 16);
  assert.equal(pages.settings.cacheNamespace, 'custom.ns.1');
  assert.equal(pages.stats().cache.namespace, 'custom.ns.1');
  pages.dispose();
  assert.equal(mock.resources.stats().totalCount, 0, 'SurfacePages leaked GPU resources');
  assert.equal(mock.buffers.size, 0);
  assert.equal(mock.textures.size, 0);
});

test('assetKind supports custom classify hook with zero BaixiCity hardcoding', () => {
  const geo = new T.BoxGeometry(1, 1, 1);
  const mat = { name: 'custom-mat', transparent: false, userData: {} };
  const obj = { name: 'hero-crate', userData: {} };
  assert.equal(assetKind(geo, obj, mat), '');
  assert.equal(assetKind(geo, obj, mat, () => 'street'), 'street');
});

test('SceneStreams and SurfacePages honor mobile-low profile limits cleanly', () => {
  const mock = createMockDevice({ hasIndirectFirstInstance: true });
  const mobileProfile = {
    id: 'mobile-low',
    isMobile: true,
    useIndirectDraw: false,
    surfacePagePoolLayers: 4,
    bakerSize: 128,
    bakerBudget: 4096,
  };
  const streams = new SceneStreams(mock.engine, makeFakePack(), { views: {} }, null, mock.bindGroupLayout, {
    profile: mobileProfile,
  });
  assert.equal(streams.useIndirect, false);
  assert.equal(streams.drawPath, 'direct');
  assert.equal(streams.capacity, 1024);

  const pages = new SurfacePages(mock.engine, mock.bindGroupLayout, streams, {
    profile: mobileProfile,
    persist: false,
  });
  assert.equal(pages.settings.layers, 4);
  assert.equal(pages.settings.size, 128);
  assert.equal(pages.memoryMax, 8 * 1024 * 1024);
  pages.dispose();
  streams.dispose();
  assert.equal(mock.resources.stats().totalCount, 0);
});

test('fixed mesh commands match reference through LOD handoff, offscreen return, page recycling and mirrored views',()=>{
  const frameBase = {
    history: false,
    quality: 'high',
    width: 640,
    height: 360,
    eye: new T.Vector3(0, 2, 10),
    cam: new T.PerspectiveCamera(60, 16 / 9, 0.1, 100),
    proj: new T.PerspectiveCamera(60, 16 / 9, 0.1, 100).projectionMatrix,
    prevVP: new T.Matrix4(),
    planes: [new Float32Array(24), new Float32Array(24), new Float32Array(24), new Float32Array(24)],
    settings: { bundles: true, shadows: true, hiz: false },
    tide: { enabled: false },
    uniform: {},
    roofs: {},
    shadowMap: { width: 1024 },
  };

 const build=(blocks)=>{
   const device=createMockDevice({hasIndirectFirstInstance:true})
   const mat={visible:true,live:true,clear:false,cast:true,reflectable:true,order:0,sort:0,depthSort:0,key:'cell',bind:{},surface:{},shadow:{},mirror:()=>({})}
   const frame={...frameBase,eye:frameBase.eye.clone(),tide:{enabled:false,planes:new Float32Array(24),opt:[1]}}
   const scene=new T.Scene(),carrier=new T.Group(),g=new T.BoxGeometry()
   carrier.afPacket='fixed';carrier.afPlacementEpoch=9;carrier.afSurvey=true;scene.add(carrier)
   const source={visible:true}
   for(let i=0;i<12;i++){
      const n=i===3?299:i+2
      const child=new T.InstancedMesh(g,source,n)
      child.userData.afBand={word:123,flags:4096}
      child.receiveShadow=i%3===0
      carrier.add(child)
   }
   const stream=new SceneStreams(device.engine,makeFakePack(),{resolve:()=>mat,shell:{}},null,device.bindGroupLayout,
      {bench:true,visitFrame:(s,cam,accept,defer,batch)=>batch(carrier.children,carrier)})
   stream.compileBlocks=blocks
   return {device,stream,carrier,g,frame}
 }
 const reference=build(false),packed=build(true)
 const sample=(side,i)=>{
    const {carrier,stream,frame,g}=side,x=carrier.children[5]
    frame.history=i>0&&i!==13
    frame.tide.enabled=(i%4)<2
    frame.eye.x=i>12?160:0
    x.visible=i!==6;x.userData.afBand.word=100+i
    x.userData.afTransit={weight:i===11?.32:0}
    if(i===8)x.instanceMatrix.needsUpdate=true
    if(i===10)carrier.afPlacementEpoch++
    if(i===16)x.count--
    if(i===18)carrier.children.reverse()
    if(i===19)g.attributes.position.needsUpdate=true
    if(i===20)g.attributes.normal.needsUpdate=true
    if(i===22)x.layers.disable(0)
    if(i===23)x.layers.enable(0)
    if(i===24)x.receiveShadow=!x.receiveShadow
    if(i===26)x.material.visible=false
    if(i===27)x.material.visible=true
    if(i===28)g.setDrawRange(0,12)
    if(i===30)g.setDrawRange(0,Infinity)
    if(i===32)carrier.children[2].userData.afTransit={cap:.45,weight:.2}
    if(i===34)carrier.children[2].userData.afTransit={cap:1,weight:0}
    stream.collect(carrier,frame,{range:{}})
    return {
       jobs:stream.jobs.slice(0,stream.jobCount*8),plan:stream.plans.slice(0,stream.batchCount*4),
       slots:Array.from(stream.entries.values(),e=>[e.slot,e.last]),model:stream.modelData.slice(0,stream.metric.modelRows*20),
       meta:[stream.metric.sources,stream.metric.active,stream.metric.objects,stream.metric.reusedStatic]
    }
 }
 let compiled=0
 for(let i=0;i<40;i++){
   assert.deepEqual(sample(packed,i),sample(reference,i),'mismatch on view '+i)
   compiled+=packed.stream.metric.blockItems
 }
 assert.ok(compiled>96,'must exercise page replay')
 for(const side of [reference,packed]){
    side.stream.dispose()
    assert.equal(side.device.resources.stats().totalCount,0)
 }
})

test('world-space sector priorities match projected coverage and flight prediction',()=>{
 const geometry=new T.BoxGeometry(),mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),12)
 for(let j=0;j<mesh.count;j++){
    const m=new T.Matrix4().makeScale(1+j*.05,1,1.3)
    mesh.setMatrixAt(j,m.setPosition(171+j*11,1.3+j,40+j*2))
 }
 mesh.computeBoundingSphere()
 const a=new AssetFocus(),b=new AssetFocus(),sphere=mesh.boundingSphere
 const ea={geometry,class:{rank:.85},ranges:[1,2,3]},eb={...ea}
 const state={dt:1/60,height:810,proj:new T.Matrix4(),axis:new T.Vector3(.3,-.04,-.9),eye:new T.Vector3()}
 for(let i=0;i<36;i++){
   state.eye.set(2*i,i*1.67,7*i)
   state.history=i>0&&i!==30
   a.begin(state);b.begin(state)
   for(let j=0;j<3;j++){
     a.touch(ea,mesh);b.placed(eb,sphere.center,sphere.radius,b.bound(mesh),mesh.count)
     for(const key of ['seen','instances','pixels','score'])assert.equal(eb[key],ea[key])
   }
 }
 geometry.dispose();mesh.material.dispose();mesh.dispose()
})
