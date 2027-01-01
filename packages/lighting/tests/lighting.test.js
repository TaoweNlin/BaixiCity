import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ResourceTracker } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import {
  shadowDomain,
  aperture,
  maxLights,
  tile,
  maxPerTile,
  tileCullingWGSL,
  ltcSize,
  ltcFit,
  makeLTC,
  resolveSolarProjection,
  createSolarCoordinatesWGSL,
  createFarShadeWGSL,
  SolarMap,
  createReliefWGSL,
  createBakeSkyWGSL,
  createSkyTransferWGSL,
  SkyTransfer,
  DirectLight,
  createDirectLightingWGSL,
  ContactLight,
  staticWorld,
  flatten,
  Lattice,
  tuning,
  WorldLattice,
  createIrradiance,
  createRegionalTraceWGSL,
  createSolarMapPass,
  createShadowCascadePass,
  createDirectLightingPass,
  createIrradiancePass,
  createContactShadowPass,
  indexRegions,
  sunBounds,
  eachRun,
  finishSurface,
} from '../src/index.js';

function createMockDevice() {
  const destroyed = [];
  const writes = [];
  const dispatches = [];

  const makePass = (kind) => ({
    kind,
    setPipeline() {},
    setBindGroup() {},
    setVertexBuffer() {},
    setIndexBuffer() {},
    draw() {},
    drawIndexed() {},
    dispatchWorkgroups(...args) {
      dispatches.push(args);
    },
    end() {},
  });

  const device = {
    destroyed,
    writes,
    dispatches,
    createBuffer(desc) {
      const raw = new ArrayBuffer(desc.size);
      return {
        kind: 'buffer',
        label: desc.label ?? '',
        size: desc.size,
        usage: desc.usage,
        destroyed: false,
        getMappedRange: () => raw,
        unmap: () => {},
        destroy() {
          this.destroyed = true;
          destroyed.push(this);
        },
      };
    },
    createTexture(desc) {
      const size = Array.isArray(desc.size)
        ? { width: desc.size[0], height: desc.size[1], depthOrArrayLayers: desc.size[2] ?? 1 }
        : desc.size;
      const tex = {
        kind: 'texture',
        label: desc.label ?? '',
        width: size.width,
        height: size.height,
        depthOrArrayLayers: size.depthOrArrayLayers ?? 1,
        format: desc.format,
        mipLevelCount: desc.mipLevelCount ?? 1,
        destroyed: false,
        createView: () => ({ texture: tex }),
        destroy() {
          this.destroyed = true;
          destroyed.push(this);
        },
      };
      return tex;
    },
    createSampler: (desc) => ({ kind: 'sampler', label: desc?.label ?? '' }),
    createShaderModule: (desc) => ({
      kind: 'shaderModule',
      label: desc.label,
      code: desc.code,
      getCompilationInfo: async () => ({ messages: [] }),
    }),
    createBindGroup: (desc) => ({ kind: 'bindGroup', ...desc }),
    createRenderPipeline: (desc) => ({
      kind: 'renderPipeline',
      label: desc.label,
      getBindGroupLayout: () => ({}),
    }),
    createComputePipeline: (desc) => ({
      kind: 'computePipeline',
      label: desc.label,
      getBindGroupLayout: () => ({}),
    }),
    createCommandEncoder: () => ({
      copyBufferToBuffer() {},
      beginRenderPass: () => makePass('render'),
      beginComputePass: () => makePass('compute'),
      finish: () => ({}),
    }),
    queue: {
      writeBuffer(...args) {
        writes.push({ op: 'writeBuffer', args });
      },
      writeTexture(...args) {
        writes.push({ op: 'writeTexture', args });
      },
    },
  };
  return device;
}

function createMockTargets(device, w = 320, h = 180) {
  const mk = (label) => device.createTexture({ label, size: [w, h, 1], format: 'rgba16float' }).createView();
  return {
    w,
    h,
    base: mk('base'),
    normal: mk('normal'),
    emission: mk('emission'),
    depth: mk('depth'),
    direct: mk('direct'),
    indirect: mk('indirect'),
    main: mk('main'),
  };
}

function createMockSky(device) {
  const t = device.createTexture({ label: 'sky', size: [64, 32, 1], format: 'rgba16float' });
  const buf = device.createBuffer({ label: 'cloudMotion', size: 16, usage: 0x48 });
  return {
    view: t.createView(),
    irradianceView: t.createView(),
    sunView: t.createView(),
    cloudMotion: buf,
    sampler: device.createSampler({ label: 'sky' }),
  };
}

test('CSM cascade & PCSS penumbra WGSL contain orthographic 6-face margin and blocker search', () => {
  assert.match(shadowDomain, /fn shadowUV\(/);
  assert.match(shadowDomain, /fn shadowMargin\(/);
  assert.match(aperture, /fn projectedSlope\(/);
  assert.match(aperture, /fn solarDisk\(/);
  assert.match(aperture, /fn sampleShadow\(/);
  assert.match(aperture, /fn localVisibility\(/);
});

test('Tiled light culling WGSL matches maxLights/tile/maxPerTile contract', () => {
  assert.equal(maxLights, 768);
  assert.equal(tile, 16);
  assert.equal(maxPerTile, 48);
  assert.match(tileCullingWGSL, /atomicOr\(&pages\[/);
  assert.match(tileCullingWGSL, /const edgeSize=16u/);
});

test('GGX LTC fit table is deterministic, finite, and makeLTC tracks GPU allocation', () => {
  const a = ltcFit(16, 24);
  const b = ltcFit(16, 24);
  assert.equal(a.length, 16 * 16 * 8);
  assert.deepEqual(a, b);
  for (let i = 0; i < a.length; i++) {
    assert.ok(Number.isFinite(a[i]), `Non-finite LTC entry at ${i}`);
  }
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const tex = makeLTC(dev, tracker, 'ltc-test');
  assert.equal(tex.width, ltcSize);
  assert.equal(tex.height, ltcSize);
  assert.equal(tex.depthOrArrayLayers, 2);
  assert.equal(tracker.countScope('ltc-test'), 1);
  tracker.releaseScope('ltc-test');
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tex.destroyed, true);
});

test('SolarMap, SkyTransfer & Relief WGSL parameterize bounds with zero hardcoded city coords', () => {
  const custom = {
    originXZ: [120, -340],
    spanXZ: [2048, 1536],
    altitudeTop: 420,
    altitudeSpan: 900,
    coarseBoundsXZ: [-900, -1100, 1148, 436],
  };
  const resolved = resolveSolarProjection(custom);
  assert.deepEqual(resolved.originXZ, [120, -340]);
  assert.deepEqual(resolved.spanXZ, [2048, 1536]);

  const coordsWGSL = createSolarCoordinatesWGSL(custom);
  assert.match(coordsWGSL, /vec2f\(120\.00,-340\.00\)/);
  assert.match(coordsWGSL, /vec2f\(2048\.00,1536\.00\)/);
  assert.doesNotMatch(coordsWGSL, /419\./);
  assert.doesNotMatch(coordsWGSL, /-1610\./);

  const farWGSL = createFarShadeWGSL(custom, [512, 2048]);
  assert.match(farWGSL, /512\./);
  assert.match(farWGSL, /2048\./);

  const reliefWGSL = createReliefWGSL({ originXZ: [-900, -1100], spanXZ: [2048, 1536] });
  assert.match(reliefWGSL, /vec2f\(-900\.00,-1100\.00\)/);

  const bakeWGSL = createBakeSkyWGSL({ originXZ: [-900, -1100], spanXZ: [2048, 1536] });
  const sampleWGSL = createSkyTransferWGSL({ originXZ: [-900, -1100], spanXZ: [2048, 1536] });
  assert.match(bakeWGSL, /footprintSpan=vec2f\(2048\.00,1536\.00\)/);
  assert.match(sampleWGSL, /footprintOrigin=vec2f\(-900\.00,-1100\.00\)/);

  const regWGSL = createRegionalTraceWGSL({ bounds: { originXZ: [-500, -600], spanXZ: [1000, 1200] }, solarProjection: custom });
  assert.match(regWGSL, /vec2f\(-500\.00,-600\.00\)/);
  assert.doesNotMatch(regWGSL, /4096\.00/);
});

test('DirectLight injects optional foliageLighting WGSL chunk and frees all tracked resources', () => {
  const customFoliage = 'lit += vec3f(0.1, 0.4, 0.05) * S;';
  const wgsl = createDirectLightingWGSL({ foliageLighting: customFoliage });
  assert.ok(wgsl.includes(customFoliage));

  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const direct = new DirectLight(dev, 'low', {
    resources: tracker,
    scope: 'direct-test',
    solarProjection: { originXZ: [0, 0], spanXZ: [1024, 1024], altitudeTop: 200, altitudeSpan: 400 },
    foliageLighting: () => customFoliage,
  });

  const frame = {
    uniform: dev.createBuffer({ label: 'frame', size: 1024, usage: 0x40 }),
    eye: new T.Vector3(0, 2, 0),
    sun: new T.Vector3(0.3, 0.8, 0.5).normalize(),
    shadowMap: dev.createTexture({ label: 'csm', size: [256, 256, 3], format: 'depth32float' }),
    shadowSampler: dev.createSampler({ label: 'cmp' }),
    frustum: null,
    dt: 0.016,
    grade: 'day',
    weather: { cloudCover: 0.2, wetness: 0 },
    settings: {},
  };
  const world = {
    getDynamicLights: () => [
      { id: 'p1', kind: 'point', position: [2, 3, 2], color: [1, 0.8, 0.5], intensity: 20, range: 15 },
      { id: 's1', kind: 'spot', position: [-3, 4, 1], direction: [0, -1, 0], color: [0.9, 0.95, 1], intensity: 40, range: 20, angle: 0.6 },
      { id: 'a1', kind: 'area', position: [0, 3, -5], direction: [0, 0, 1], color: [1, 0.6, 0.3], intensity: 30, range: 18, size: [4, 2] },
    ],
  };

  const summary = direct.update(frame, world);
  assert.equal(summary.count, 3);
  assert.equal(summary.lanterns, 1);
  assert.equal(summary.rectangles, 1);

  const targets = createMockTargets(dev, 320, 180);
  const sky = createMockSky(dev);
  direct.resize(targets, frame, sky);
  // Resize again to confirm old tile grid buffer is released with zero leak
  const countAfterFirstResize = tracker.countScope('direct-test');
  direct.resize(createMockTargets(dev, 640, 360), frame, sky);
  assert.equal(tracker.countScope('direct-test'), countAfterFirstResize);

  const encoder = dev.createCommandEncoder();
  direct.bake(encoder, frame, null, world);
  direct.encode(encoder, targets, null);
  assert.ok(dev.dispatches.length >= 2);

  direct.dispose();
  assert.equal(tracker.countScope('direct-test'), 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('Irradiance: Lattice scrolling, WorldLattice strata, staticWorld & pure flatten() BVH', () => {
  const cfg = tuning({ quality: 'low' });
  const lattice = new Lattice(cfg);
  const initialCount = lattice.scroll(0, 1, 0);
  assert.equal(initialCount, cfg.count);
  assert.equal(lattice.epoch, 1);
  const firstBatch = lattice.batch();
  assert.equal(firstBatch, cfg.warm);
  assert.equal(lattice.scroll(0, 1, 0), 0); // No scroll if eye stays inside same cell
  const shifted = lattice.scroll(10, 1, 0);
  assert.ok(shifted > 0);

  const worldLat = new WorldLattice('low', { originXZ: [-1000, -1000], spanXZ: [2000, 2000] });
  const updated = worldLat.update({ x: 0, y: 2, z: 0 }, true, true, true);
  assert.ok(updated > 0);
  assert.equal(worldLat.stats().enabled, true);
  assert.equal(worldLat.stats().layers.length, 3);

  const world = staticWorld({
    proxies: [
      { x: 0, y: 0, z: 0, w: 8, h: 4, d: 6, albedo: [0.5, 0.5, 0.5] },
      { x: 10, y: 0, z: 2, w: 4, h: 6, d: 4, albedo: [0.7, 0.3, 0.2], emission: [0.2, 0.1, 0] },
      { id: 'water', x: -12, y: 0, z: 0, w: 10, h: 0.1, d: 10 },
    ],
  });
  assert.equal(world.list.length, 2);
  assert.equal(world.regions.length, 1);

  const bvh = flatten(world.list, world.regions, true);
  assert.equal(bvh.n, 2);
  assert.equal(bvh.holes, 1);
  assert.equal(bvh.count, 3); // 2 leaves + 1 root
  assert.equal(bvh.nodes.length, 3 * 8);
  assert.equal(bvh.surfaces.length, 3 * 16);
});

test('createIrradiance tracks all GPU buffers/textures and releases cleanly on dispose()', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const irr = createIrradiance(dev, {
    quality: 'low',
    resources: tracker,
    scope: 'irr-test',
    worldBounds: { originXZ: [-512, -512], spanXZ: [1024, 1024] },
  });
  assert.ok(tracker.countScope('irr-test') > 0);

  const targets = createMockTargets(dev, 320, 180);
  const frame = {
    uniform: dev.createBuffer({ label: 'frame', size: 1024, usage: 0x40 }),
    eye: new T.Vector3(0, 2, 0),
    time: 0.1,
    grade: 'day',
    weather: { cloudCover: 0.1, wetness: 0 },
    settings: { gi: true },
  };
  const sky = createMockSky(dev);
  irr.resize(targets, frame, sky);
  irr.setWorld({ proxies: [{ x: 0, y: 0, z: 0, w: 10, h: 5, d: 10, albedo: [0.5, 0.5, 0.5] }] });
  irr.update(frame, null);
  const enc = dev.createCommandEncoder();
  irr.encode(enc, frame, targets, null);
  assert.ok(irr.stats().traceRays > 0);

  irr.dispose();
  assert.equal(tracker.countScope('irr-test'), 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('ContactLight & RenderGraph pass factories integrate cleanly with zero leaks', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const contact = new ContactLight(dev, { resources: tracker, scope: 'contact-test' });
  const targets = createMockTargets(dev, 320, 180);
  const frame = {
    uniform: dev.createBuffer({ label: 'frame', size: 1024, usage: 0x40 }),
    eye: new T.Vector3(0, 2, 0),
    settings: { debug: 0, ao: true },
  };
  contact.resize(targets, frame);
  const foot = new T.Bone();
  foot.name = 'LeftFoot';
  foot.updateMatrixWorld(true);
  const count = contact.encode(dev.createCommandEncoder(), targets, frame, null, [{ skeleton: { bones: [foot] } }]);
  assert.equal(count, 1);
  contact.dispose();
  assert.equal(tracker.countScope('contact-test'), 0);

  // Verify mesh-ranges helpers
  const geo = new T.BoxGeometry(10, 10, 10);
  geo.clearGroups();
  const sections = indexRegions(geo, 100);
  assert.ok(sections.length >= 1);
  const see = sunBounds({ x: 0.3, y: 0.8, z: 0.5 }, 0, 0, 1024);
  let runs = 0;
  eachRun(sections, see, () => runs++);
  assert.ok(runs >= 1);
  geo.deleteAttribute('normal');
  finishSurface(geo);
  assert.ok(geo.attributes.normal);

  // Verify PassNode factories
  const mockSolar = { encode() {}, dispose() {} };
  const mockDirect = { update() {}, bake() {}, encode() {}, dispose() {} };
  const mockIrr = { update() {}, encode() {}, dispose() {} };
  const mockContact = { encode() {}, dispose() {} };
  const graph = new RenderGraph();
  graph
    .addPass(createSolarMapPass(mockSolar))
    .addPass(createShadowCascadePass({ renderCascades: () => {} }))
    .addPass(createDirectLightingPass(mockDirect, { reads: ['solarMap', 'shadowMap'] }))
    .addPass(createIrradiancePass(mockIrr, { reads: ['direct', 'shadowMap'] }))
    .addPass(createContactShadowPass(mockContact, { reads: ['direct', 'indirect'], sideEffect: true }));
  const compiled = graph.compile({ width: 320, height: 180 });
  assert.equal(compiled.passes.length, 5);
  assert.deepEqual(compiled.order, ['solar-map', 'shadow-csm', 'direct-light', 'irradiance-gi', 'contact-ao']);
  graph.dispose();
});

test('SolarMap honors mobile-low and mobile-high compact VRAM dimensions', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const mLow = new SolarMap(dev, 'medium', {
    resources: tracker,
    scope: 'solar-mlow',
    profile: { id: 'mobile-low', isMobile: true },
  });
  assert.equal(mLow.map.width, 1024);
  assert.equal(mLow.map.height, 768);
  assert.equal(mLow.near.width, 512);
  mLow.dispose();

  const mHigh = new SolarMap(dev, 'medium', {
    resources: tracker,
    scope: 'solar-mhigh',
    profile: { id: 'mobile-high', isMobile: true },
  });
  assert.equal(mHigh.map.width, 2048);
  assert.equal(mHigh.map.height, 1536);
  assert.equal(mHigh.near.width, 1024);
  mHigh.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
});
