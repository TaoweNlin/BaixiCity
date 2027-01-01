import test from 'node:test';
import assert from 'node:assert/strict';
import { ResourceTracker, VIEW_OFFSETS, frameFloats } from '@arcforge2/gpu';
import {
  RenderGraph,
  DebugInspector,
  FrameState,
  createWeatherState,
  createLensState,
  registerDefaultPipeline,
  DEFAULT_PASS_IDS,
} from '../src/index.js';

function createMockEngine() {
  const resources = new ResourceTracker();
  const createdTextures = [];
  const destroyedTextures = [];
  const writes = [];

  const device = {
    features: new Set(),
    createBuffer(desc) {
      return {
        label: desc.label ?? '',
        size: desc.size,
        destroyed: false,
        destroy() {
          this.destroyed = true;
        },
      };
    },
    createTexture(desc) {
      const size = desc.size ?? { width: 1, height: 1, depthOrArrayLayers: 1 };
      const tex = {
        label: desc.label ?? '',
        width: size.width,
        height: size.height,
        format: desc.format,
        destroyed: false,
        createView: (viewDesc) => ({ label: tex.label, viewDesc, texture: tex }),
        destroy() {
          this.destroyed = true;
          destroyedTextures.push(tex);
        },
      };
      createdTextures.push(tex);
      return tex;
    },
    queue: {
      writeBuffer(buf, offset, data) {
        writes.push({ buf, offset, data: new Float32Array(data) });
      },
    },
  };

  return {
    device,
    resources,
    timer: null,
    createdTextures,
    destroyedTextures,
    writes,
  };
}

function makeMockCamera() {
  const identity = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
  const proj = new Float32Array([
    1.2, 0, 0, 0,
    0, 1.8, 0, 0,
    0, 0, -1.0002, -1,
    0, 0, -0.20002, 0,
  ]);
  return {
    near: 0.1,
    far: 1000,
    fov: 54,
    matrixWorld: { elements: new Float32Array(identity) },
    matrixWorldInverse: { elements: new Float32Array(identity) },
    projectionMatrix: { elements: proj },
    updateMatrixWorld() {},
    getWorldDirection(out) {
      out.x = 0;
      out.y = 0;
      out.z = -1;
      return out;
    },
  };
}

test('RenderGraph: deterministic topological sort works even when passes are registered out of order', () => {
  const graph = new RenderGraph(createMockEngine());
  const executed = [];

  // Register consumer before producer to prove real DAG sorting (not registration order).
  graph
    .addPass({
      id: 'present',
      kind: 'render',
      reads: ['tonemapped'],
      sideEffect: true,
      execute: () => executed.push('present'),
    })
    .addPass({
      id: 'tonemap',
      kind: 'compute',
      reads: ['hdr'],
      creates: { tonemapped: { width: 64, height: 64, format: 'rgba8unorm' } },
      execute: () => executed.push('tonemap'),
    })
    .addPass({
      id: 'gbuffer',
      kind: 'render',
      creates: { gbuf: { width: 64, height: 64, format: 'rgba8unorm' } },
      execute: () => executed.push('gbuffer'),
    })
    .addPass({
      id: 'lighting',
      kind: 'compute',
      reads: ['gbuf'],
      creates: { hdr: { width: 64, height: 64, format: 'rgba16float' } },
      execute: () => executed.push('lighting'),
    });

  const compiled = graph.compile({ width: 64, height: 64 });
  assert.deepEqual(compiled.order, ['gbuffer', 'lighting', 'tonemap', 'present']);
  assert.deepEqual(compiled.culled, []);

  graph.execute({});
  assert.deepEqual(executed, ['gbuffer', 'lighting', 'tonemap', 'present']);
  graph.dispose();
});

test('RenderGraph: cycle detection throws descriptive error naming the cycle', () => {
  const graph = new RenderGraph(createMockEngine());

  graph
    .addPass({
      id: 'alpha',
      kind: 'compute',
      reads: ['resB'],
      creates: { resA: { width: 16, height: 16, format: 'rgba16float' } },
      execute() {},
    })
    .addPass({
      id: 'beta',
      kind: 'compute',
      reads: ['resA'],
      creates: { resB: { width: 16, height: 16, format: 'rgba16float' } },
      sideEffect: true,
      execute() {},
    });

  assert.throws(
    () => graph.compile({ width: 16, height: 16 }),
    /cycle detected.*alpha.*beta/i
  );
  graph.dispose();
});

test('RenderGraph: dead-pass culling removes passes not reaching a sideEffect while retaining dependencies', () => {
  const graph = new RenderGraph(createMockEngine());
  const executed = [];

  graph
    .addPass({
      id: 'live-producer',
      kind: 'render',
      creates: { color: { width: 32, height: 32, format: 'rgba16float' } },
      execute: () => executed.push('live-producer'),
    })
    .addPass({
      id: 'dead-producer',
      kind: 'render',
      creates: { orphan: { width: 32, height: 32, format: 'rgba16float' } },
      execute: () => executed.push('dead-producer'),
    })
    .addPass({
      id: 'dead-consumer',
      kind: 'compute',
      reads: ['orphan'],
      creates: { orphan2: { width: 32, height: 32, format: 'rgba16float' } },
      execute: () => executed.push('dead-consumer'),
    })
    .addPass({
      id: 'side-effect-cache',
      kind: 'compute',
      creates: { cacheOut: { width: 8, height: 8, format: 'r16float' } },
      sideEffect: true,
      execute: () => executed.push('side-effect-cache'),
    })
    .addPass({
      id: 'present',
      kind: 'render',
      reads: ['color'],
      sideEffect: true,
      execute: () => executed.push('present'),
    });

  const compiled = graph.compile({ width: 32, height: 32 });
  assert.deepEqual(compiled.order, ['live-producer', 'side-effect-cache', 'present']);
  assert.deepEqual(compiled.culled, ['dead-producer', 'dead-consumer']);

  graph.execute({});
  assert.deepEqual(executed, ['live-producer', 'side-effect-cache', 'present']);
  graph.dispose();
});

test('TransientPool: aliases non-overlapping compatible textures and tracks zero leaks on resize/dispose', () => {
  const engine = createMockEngine();
  const graph = new RenderGraph(engine);

  graph
    .addPass({
      id: 'pass1',
      kind: 'render',
      creates: { tempA: { width: (s) => s.width, height: (s) => s.height, format: 'rgba16float' } },
      execute() {},
    })
    .addPass({
      id: 'pass2',
      kind: 'compute',
      reads: ['tempA'],
      creates: { tempB: { width: (s) => s.width, height: (s) => s.height, format: 'rgba16float' } },
      execute() {},
    })
    .addPass({
      id: 'pass3',
      kind: 'compute',
      reads: ['tempB'],
      creates: { tempC: { width: (s) => s.width, height: (s) => s.height, format: 'rgba16float' } },
      execute() {},
    })
    .addPass({
      id: 'present',
      kind: 'render',
      reads: ['tempC'],
      sideEffect: true,
      execute() {},
    });

  const compiled = graph.compile({ width: 256, height: 256 });
  // tempA is [0..1], tempB is [1..2], tempC is [2..3] -> tempC MUST reuse tempA's physical texture!
  assert.equal(compiled.pool.logicalCount, 3);
  assert.equal(compiled.pool.physicalCount, 2);
  assert.equal(compiled.pool.reusedCount, 1);
  assert.equal(compiled.pool.savedBytes, 256 * 256 * 8);
  assert.equal(engine.resources.countScope('transient'), 2);

  // Resize releases previous physical textures cleanly and re-allocates 2 aliased textures.
  graph.compile({ width: 512, height: 512 });
  assert.equal(engine.resources.countScope('transient'), 2);
  assert.equal(engine.destroyedTextures.length, 2);

  // DebugInspector lookup works for any logical resource handle.
  const inspector = new DebugInspector(graph);
  inspector.setMode(6);
  assert.equal(inspector.getModeMeta().name, 'flow');
  const view = inspector.inspectResource('tempB');
  assert.ok(view);
  assert.equal(inspector.inspectAllocation('tempC').aliases.includes('tempA'), true);
  assert.equal(inspector.stats().activePasses.length, 4);

  graph.dispose();
  assert.equal(engine.resources.countScope('transient'), 0);
  assert.equal(engine.resources.stats().totalCount, 0);
});

test('FrameState: decoupled WeatherState & LensState pack exact 256-f32 View offsets', () => {
  const engine = createMockEngine();
  const cam = makeMockCamera();
  const frame = new FrameState(engine.device, cam, { taa: true, debug: 0, shadows: true, ao: true, gi: true });

  frame.switchTime('gold');
  assert.equal(frame.grade, 'gold');
  assert.equal(frame.evening, 1);
  assert.equal(frame.night, 0);

  frame.setWeather(
    createWeatherState({
      cloudCover: 0.5,
      rainIntensity: 0.3,
      wetness: 0.4,
      umbrellaActive: 1,
      shelterTileOrigin: [12, 34],
      covered: true,
    })
  );
  frame.setLens(
    createLensState({
      scopeActive: true,
      params: [4.0, 20.0, 85.0, 1.0],
      posts: [1, 2, 3, 4, 5, 6, 7, 8],
      sight: [9, 10, 11, 12],
      blur: 0.25,
      run: 0.5,
      boost: 0.75,
      distortion: true,
      pressure: 0.1,
      burst: 0.2,
      airX: 0.3,
      airY: 0.4,
    })
  );

  frame.prepare(1280, 720, 10.0, 1024, { x: 5, y: 0, z: -2, yaw: 0.5, status: 'drive' });
  assert.equal(frame.data.length, frameFloats);
  assert.equal(frame.data[VIEW_OFFSETS.screen], 1280);
  assert.equal(frame.data[VIEW_OFFSETS.screen + 1], 720);
  assert.equal(frame.data[VIEW_OFFSETS.clock + 2], 1); // evening
  assert.equal(frame.data[VIEW_OFFSETS.posts], 1);
  assert.equal(frame.data[VIEW_OFFSETS.posts + 7], 8);
  assert.equal(frame.data[VIEW_OFFSETS.weather], Math.fround(0.3));
  assert.equal(frame.data[VIEW_OFFSETS.rainTile], 12);
  assert.equal(frame.data[VIEW_OFFSETS.rainTile + 3], 1);
  assert.equal(frame.data[VIEW_OFFSETS.lens], 4);
  assert.equal(frame.data[VIEW_OFFSETS.travel + 3], 1);
  assert.equal(frame.data[VIEW_OFFSETS.sight], 9);
  assert.equal(engine.writes.length, 1);

  // Jitter is non-zero when TAA is active and debug===0
  assert.ok(frame.jitter[0] !== 0 || frame.jitter[1] !== 0);

  // Discontinuity resets history on first frame; end() marks history valid
  frame.end();
  assert.equal(frame.history, true);
  assert.equal(frame.frameIndex, 1);

  // Verify camera.userData was NOT polluted
  assert.equal(cam.userData, undefined);
  frame.dispose();
});

test('registerDefaultPipeline: exposes 19-step 17.0 pass scaffold with pluggable slots', () => {
  assert.equal(DEFAULT_PASS_IDS.length, 19);
  const graph = new RenderGraph(createMockEngine());
  const registered = registerDefaultPipeline(graph, {
    'blocks-z-prepass': { execute() {} },
    'geometry-mrt': { execute() {} },
    'direct-light': { execute() {} },
    'screen-light': { execute() {} },
    temporal: { execute() {} },
    display: { execute() {} },
  });
  assert.ok(registered.includes('geometry-mrt'));
  assert.ok(registered.includes('display'));
  assert.equal(registered.includes('vfx'), false); // omitted optional slot

  const compiled = graph.compile({ width: 320, height: 180 });
  assert.equal(compiled.order[compiled.order.length - 1], 'display');
  graph.dispose();
});

test('registerDefaultPipeline: respects mobile-low profile gating and shadow/solar sizes', () => {
  const graph = new RenderGraph(createMockEngine());
  const mobileLow = {
    id: 'mobile-low',
    isMobile: true,
    shadowMapSize: 512,
    shadowCascades: 1,
    solarMapSize: 512,
    post: { taa: false, ssgi: false, gtao: false },
    water: { reflections: 'sky-only' },
  };
  const registered = registerDefaultPipeline(
    graph,
    {
      'solar-map': { execute() {} },
      'shadow-csm': { execute() {} },
      'water-planar': { execute() {} },
      'irradiance-gi': { execute() {} },
      'screen-light': { execute() {} },
      temporal: { execute() {} },
      display: { execute() {} },
    },
    { profile: mobileLow }
  );
  assert.equal(registered.includes('water-planar'), false);
  assert.equal(registered.includes('irradiance-gi'), false);
  assert.equal(registered.includes('screen-light'), false);
  assert.equal(registered.includes('temporal'), false);
  assert.ok(registered.includes('shadow-csm'));
  assert.ok(registered.includes('display'));
  graph.dispose();
});
