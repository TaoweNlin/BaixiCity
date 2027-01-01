import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Box3, Frustum, Vector3 } from 'three';
import { ResourceTracker } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import {
  spectrum,
  swellWGSL,
  windBands,
  createSurveyLayout,
  createBedWGSL,
  createWaterSurfaceWGSL,
  selectWater,
  waterSpan,
  seesBelow,
  WaterPlane,
  traceSource,
  staticWorld,
  flatten,
  radianceWGSL,
  createRadiance,
  createReflectionShaders,
  Gloss,
  createWaterPlanePass,
  createRadiancePass,
  createReflectionsPass,
  mirrorCoordinates,
} from '../src/index.js';

function createMockGPU() {
  let destroyedCount = 0;
  let createdCount = 0;
  const writes = [];
  const makeView = (label = '') => ({ label });
  const makeResource = (kind, desc = {}) => {
    createdCount++;
    let destroyed = false;
    const size = desc.size ?? 16;
    return {
      kind,
      label: desc.label ?? kind,
      size: typeof size === 'number' ? size : 0,
      width: Array.isArray(size) ? size[0] : size?.width ?? 1,
      height: Array.isArray(size) ? size[1] : size?.height ?? 1,
      get destroyed() {
        return destroyed;
      },
      getMappedRange() {
        return new ArrayBuffer(Math.max(4, typeof size === 'number' ? size : 4));
      },
      unmap() {},
      createView(viewDesc) {
        return makeView(`${desc.label ?? kind}:${viewDesc?.baseMipLevel ?? 0}`);
      },
      destroy() {
        if (!destroyed) {
          destroyed = true;
          destroyedCount++;
        }
      },
    };
  };
  const makePass = () => ({
    setPipeline() {},
    setBindGroup() {},
    dispatchWorkgroups() {},
    draw() {},
    end() {},
  });
  const device = {
    createBuffer(desc) {
      return makeResource('buffer', desc);
    },
    createTexture(desc) {
      return makeResource('texture', desc);
    },
    createSampler(desc) {
      return { kind: 'sampler', ...desc };
    },
    createShaderModule(desc) {
      return {
        label: desc.label,
        code: desc.code,
        async getCompilationInfo() {
          return { messages: [] };
        },
      };
    },
    createComputePipeline(desc) {
      return {
        label: desc.label,
        getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
      };
    },
    createRenderPipeline(desc) {
      return {
        label: desc.label,
        getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
      };
    },
    createBindGroup(desc) {
      return { label: desc.label, entries: desc.entries };
    },
    createCommandEncoder() {
      return {
        beginComputePass: () => makePass(),
        beginRenderPass: () => makePass(),
        copyTextureToTexture() {},
        clearBuffer() {},
      };
    },
    queue: {
      writeBuffer(buf, offset, data) {
        writes.push({ kind: 'buffer', label: buf?.label, offset, bytes: data?.byteLength ?? 0 });
      },
      writeTexture(dest, data) {
        writes.push({ kind: 'texture', label: dest?.texture?.label, bytes: data?.byteLength ?? 0 });
      },
      copyExternalImageToTexture() {},
    },
  };
  return {
    device,
    writes,
    counts: () => ({ createdCount, destroyedCount }),
  };
}

function createMockTargets(w = 64, h = 64) {
  const views = new Map();
  const obj = {
    w,
    h,
    base: { label: 'base' },
    normal: { label: 'normal' },
    emission: { label: 'emission' },
    depth: { label: 'depth' },
    flow: { label: 'flow' },
    main: { label: 'main' },
    indirect: { label: 'indirect' },
    waterPlane: { label: 'waterPlane' },
    waterClip: { label: 'waterClip' },
    shadedTex: { label: 'shadedTex', createView: () => ({ label: 'shadedMip' }) },
    mainTex: { label: 'mainTex' },
    add(name, format, _opts, tw = w, th = h) {
      const view = { label: name, format, w: tw, h: th };
      views.set(name, view);
      obj[name] = view;
      obj[`${name}Tex`] = { label: `${name}Tex`, createView: (d) => ({ label: `${name}:${d?.baseMipLevel ?? 0}` }) };
      return view;
    },
  };
  return obj;
}

test('water wave spectrum and deterministic windBands tile generator', () => {
  assert.equal(spectrum.length, 6);
  assert.match(swellWGSL, /fn tideSwell\(/);
  assert.match(swellWGSL, /fn tideGloss\(/);
  assert.match(swellWGSL, /fn tideScatter\(/);
  assert.match(swellWGSL, /fn tideSunPath\(/);
  assert.match(swellWGSL, /fn tideLagoon\(/);
  assert.match(swellWGSL, /fn tideColumn\(/);

  let s = 1234567;
  const rng = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const tile = windBands(rng, 16);
  tile.row(4);
  assert.equal(tile.X.length, 16);
  assert.ok(tile.X.every(Number.isFinite));
  assert.ok(tile.H.some((v) => Math.abs(v) > 0));
});

test('parameterized water WGSL supports custom hydrograph, bathymetry hook, and optional chunks', () => {
  const layout = createSurveyLayout([{ x: -200, z: -100, w: 32, h: 16, pitch: 0.5 }]);
  const bed = createBedWGSL(layout);
  assert.match(bed, /p\.x>=-200\./);

  const wgsl = createWaterSurfaceWGSL({
    hydrograph: { width: 512, height: 256, pitch: 2.0, left: -500, top: -120 },
    surveyLayout: layout,
    bathymetryHook: 'let trueDepth=max(0.1,tideDepth(baseline,bedScan));',
    tiled: 'fn customTiledHook()->f32{return 1.;}',
    lightFunctions: 'fn customLightHook()->f32{return 1.;}',
    vectorTools: 'fn customVectorHook()->f32{return 1.;}',
  });
  assert.match(wgsl, /vec2f\(1024\.,512\.\)/);
  assert.match(wgsl, /vec2f\(-500\.,-120\.\)/);
  assert.match(wgsl, /let trueDepth=max\(0\.1,tideDepth\(baseline,bedScan\)\);/);
  assert.match(wgsl, /customTiledHook/);
  assert.match(wgsl, /customLightHook/);
  assert.match(wgsl, /customVectorHook/);
  assert.match(wgsl, /refract\(-V,n,\.75019\)/); // refraction
  assert.match(wgsl, /let focus=clamp/); // caustics
  assert.match(wgsl, /tideSunPath/); // capillary sparkle
  assert.match(wgsl, /tideBreak/); // foam

  const mat = {
    name: 'water/coast',
    uniforms: {
      coastZ: { value: 42 },
      basinWidth: { value: 120 },
      pierArea: { value: [[0, 0, 5, 5], [10, 0, 4, 4], [20, 0, 3, 3], [30, 0, 2, 2]] },
      pierCount: { value: 4 },
    },
  };
  const desc = selectWater(null, mat, { hydrograph: { width: 512, height: 256, pitch: 2, left: 0, top: 0 }, noCache: true });
  assert.ok(desc);
  assert.equal(desc.shade, 4);
  assert.equal(desc.params[1], 42);
  assert.equal(desc.params[3], 3);
  assert.match(desc.id, /^water\.tide\.piers\./);
  assert.match(desc.wgsl, /tidePier\(p,contact,vec4f\(30,0,2,2\)\);/);
  assert.equal(selectWater(null, { name: 'opaque/stone' }), null);
});

test('WaterPlane reads WaterPlaneSpec from WorldDataProvider with zero hardcoded estuary coordinates', () => {
  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const plane = new WaterPlane({ device: gpu.device, resources: tracker });

  assert.equal(tracker.stats().totalCount, 2);
  plane.resize(createMockTargets(800, 600), { quality: 'high' });

  const view = new Matrix4().identity();
  const proj = new Matrix4().makePerspective(-1, 1, 1, -1, 0.1, 1000);
  const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(proj, view));

  const world = {
    id: 'test-world',
    revision: 1,
    getWaterPlanes() {
      return [
        {
          id: 'harbor',
          elevation: 2.5,
          bounds: { min: [-200, 2.0, -200], max: [200, 2.5, 200] },
          visible: true,
          farSpan: 300,
        },
        {
          id: 'outer-estuary',
          elevation: 2.5,
          bounds: { min: [-1200, 2.0, -1200], max: [1200, 2.5, 1200] },
          visible: true,
          isLongViewEstuary: true,
          farSpan: 1200,
        },
      ];
    },
  };

  plane.prepare(
    {
      quality: 'high',
      settings: { reflections: true, planar: true, debug: 0 },
      eye: new Vector3(0, 12, 0),
      view,
      proj,
      frustum,
      data: new Float32Array(252),
    },
    world
  );
  assert.equal(plane.enabled, true);
  assert.equal(plane.activePlaneId, 'harbor');
  assert.equal(plane.activeElevation, 2.5);
  assert.ok(plane.activeStrength > 0.5);

  // Far high-altitude camera triggers parameterized isLongViewEstuary branch.
  plane.prepare(
    {
      quality: 'high',
      settings: { reflections: true, planar: true, debug: 0 },
      eye: new Vector3(0, 80, 0),
      view,
      proj,
      frustum: { intersectsBox: (b) => b instanceof Box3 },
      data: new Float32Array(252),
    },
    world
  );
  assert.equal(plane.enabled, true);
  assert.equal(plane.activeElevation, 2.5);

  // Low quality disables planar reflections cleanly.
  plane.prepare(
    {
      quality: 'low',
      settings: { reflections: true },
      eye: new Vector3(0, 12, 0),
      view,
      proj,
      frustum,
    },
    world
  );
  assert.equal(plane.enabled, false);

  const [radius, fade] = waterSpan(156, 20, 1.5);
  assert.ok(radius >= 156);
  assert.ok(fade >= 34);
  assert.equal(seesBelow({}), true);

  // device.lost restore() and zero-leak dispose()
  plane.restore({ device: gpu.device, resources: tracker });
  assert.equal(tracker.stats().totalCount, 2);
  plane.dispose();
  plane.dispose(); // idempotent
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('radiance probe cache bindings, BVH flattening, restore, and zero-leak dispose', () => {
  const chunk = radianceWGSL(1, 6);
  assert.match(chunk, /@group\(1\) @binding\(6\) var localPanorama:texture_2d_array<f32>;/);
  assert.match(chunk, /@group\(1\) @binding\(7\) var<uniform> localGrid:LocalRadianceGrid;/);
  assert.throws(() => radianceWGSL(-1, 0));

  const world = staticWorld({
    proxies: [
      { x: 0, y: 0, z: -10, w: 8, h: 6, d: 4, albedo: [0.4, 0.5, 0.6] },
      { x: 10, y: 0, z: -12, w: 6, h: 4, d: 4, emission: [1, 0.5, 0.2] },
      { id: 'water', x: 0, z: 20, w: 100, d: 100 },
    ],
  });
  assert.equal(world.list.length, 2);
  assert.equal(world.regions.length, 1);
  const local = world.local(0, 2, -10, 50, 100);
  const bvh = flatten(local.picks, local.holes, true);
  assert.equal(bvh.n, 2);
  assert.equal(bvh.holes, 1);
  assert.ok(bvh.nodes.length >= 24);
  assert.ok(bvh.surfaces.length >= 48);

  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const radiance = createRadiance({ device: gpu.device, resources: tracker }, { quality: 'low', enableLow: true });
  assert.ok(tracker.stats().totalCount > 0);
  assert.ok(tracker.stats().totalBytes > 0);

  const t = createMockTargets(64, 64);
  const frame = {
    uniform: gpu.device.createBuffer({ label: 'frame', size: 1024 }),
    quality: 'low',
    eye: [0, 2, 0],
    sun: [0.2, 0.8, 0.3],
    evening: false,
    night: false,
    weather: { cloudCover: 0.1, wetness: 0 },
    settings: { reflections: true, localReflections: true },
  };
  const sky = { view: { label: 'sky' }, irradianceView: { label: 'skyIrr' }, sampler: { label: 'smp' } };
  radiance.resize(t, frame, sky);
  radiance.setWorld(world);
  radiance.update(frame);
  assert.equal(radiance.stats().enabled, true);

  const didEncode = radiance.encode(gpu.device.createCommandEncoder(), frame, t);
  assert.equal(didEncode, true);
  assert.ok(radiance.stats().passes >= 1);

  radiance.restore({ device: gpu.device, resources: tracker });
  assert.ok(tracker.stats().totalCount > 0);
  radiance.dispose();
  radiance.dispose(); // idempotent
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('SSR Gloss shaders, custom WGSL chunk injection, and RenderGraph PassNode factories', () => {
  const shaders = createReflectionShaders({
    vectorTools: '/*CUSTOM_VT*/\n' + createReflectionShaders().trace.slice(0, 0),
    lightFunctions: 'fn customLF()->f32{return 0.;}',
    radianceWGSL: () => 'fn localRadiance(p:vec3f,d:vec3f,r:f32,b:vec3f,s:sampler)->vec3f{return b;}',
  });
  assert.match(shaders.trace, /CUSTOM_VT/);
  assert.match(shaders.composite, /customLF/);
  assert.match(shaders.composite, /reflectedCoast/);
  assert.match(shaders.composite, /rearRadiance/);
  assert.match(traceSource, /fn tracePath\(/);

  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const gloss = new Gloss({ device: gpu.device, resources: tracker }, { regular: { label: 'smp' } });
  const t = createMockTargets(64, 64);
  const tide = {
    params: gpu.device.createBuffer({ label: 'tide.params', size: 16 }),
    uniform: gpu.device.createBuffer({ label: 'tide.uniform', size: 1024 }),
  };
  const frame = {
    uniform: gpu.device.createBuffer({ label: 'frame', size: 1024 }),
    quality: 'high',
    history: true,
    frameIndex: 1,
    dt: 0.016,
    time: 1.0,
    grade: 'day',
    weather: { cloudCover: 0, wetness: 0 },
    settings: { reflections: true, debug: 0 },
    tide,
  };
  gloss.resize(t, frame, { view: {}, sampler: {} }, { view: {}, uniform: tide.params });
  gloss.encode(gpu.device.createCommandEncoder(), t, frame);
  assert.equal(gloss.stats().frames, 1);

  const plane = new WaterPlane({ device: gpu.device, resources: tracker });
  const radiance = createRadiance({ device: gpu.device, resources: tracker }, { quality: 'off' });

  const graph = new RenderGraph({ device: gpu.device, resources: tracker });
  const waterPass = createWaterPlanePass(plane, { reads: [] });
  const radPass = createRadiancePass(radiance, { reads: [] });
  const reflPass = createReflectionsPass(gloss, { reads: ['radiance', 'waterReflect'], sideEffect: true });
  graph.addPass(waterPass).addPass(radPass).addPass(reflPass);
  const compiled = graph.compile({ width: 128, height: 128 });
  assert.deepEqual(compiled.order, ['water-planar', 'radiance-probes', 'reflections']);

  graph.dispose();
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('mirrorCoordinates assigns rear-view sub-windows without crashing on empty attributes', () => {
  const buf = new Float32Array(12 * 2);
  mirrorCoordinates(buf, 0, { attributes: {} });
  assert.equal(buf[4], 0);

  const pos = [0, 1.2, 0, 0.1, 1.3, 0];
  const kinds = [31, 31];
  mirrorCoordinates(buf, 0, {
    attributes: {
      position: { count: 2, getX: (i) => pos[i * 3], getY: (i) => pos[i * 3 + 1] },
      fleetKind: { count: 2, getX: (i) => kinds[i] },
    },
  });
  assert.ok(buf[4] > 0 && buf[4] < 1);
  assert.ok(buf[5] > 0 && buf[5] < 1);
});
