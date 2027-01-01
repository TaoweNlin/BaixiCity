import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EngineDevice,
  ResourceTracker,
  FrameTimer,
  PipelineCache,
  Targets,
  TextureBank,
  GFORMATS,
  COMPACT_GFORMATS,
  PROFILE_IDS,
  RENDER_PROFILES,
  negotiateProfile,
  computeCanvasSize,
  canUseVertexStorage,
  FrameUniformWriter,
  VIEW_OFFSETS,
  frameFloats,
  viewHeader,
  clipUV,
  unproject,
} from '../src/index.js';

function createMockGpu({
  features = ['indirect-first-instance', 'timestamp-query'],
  isFallbackAdapter = false,
  maxStorageBuffersInVertexStage = 8,
} = {}) {
  const createdDevices = [];

  function makeDevice(deviceDesc) {
    const listeners = new Map();
    const destroyed = [];
    let resolveLost;
    const lost = new Promise((res) => {
      resolveLost = res;
    });

    const device = {
      label: deviceDesc?.label ?? 'mock-device',
      features: new Set(deviceDesc?.requiredFeatures ?? []),
      lost,
      destroyedResources: destroyed,
      triggerLost(reason = 'unknown', message = 'device lost') {
        resolveLost({ reason, message });
      },
      triggerError(message) {
        for (const fn of listeners.get('uncapturederror') ?? []) {
          fn({ error: { message }, preventDefault() {} });
        }
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
      createBuffer(desc) {
        const buf = {
          kind: 'buffer',
          label: desc.label ?? '',
          size: desc.size,
          usage: desc.usage,
          _raw: new ArrayBuffer(desc.size),
          destroyed: false,
          getMappedRange() {
            return this._raw;
          },
          unmap() {},
          mapAsync: async () => {},
          destroy() {
            this.destroyed = true;
            destroyed.push(this);
          },
        };
        return buf;
      },
      createTexture(desc) {
        const size = desc.size ?? { width: 1, height: 1, depthOrArrayLayers: 1 };
        const t = {
          kind: 'texture',
          label: desc.label ?? '',
          width: size.width,
          height: size.height,
          format: desc.format,
          mipLevelCount: desc.mipLevelCount ?? 1,
          destroyed: false,
          createView: () => ({ texture: t }),
          destroy() {
            this.destroyed = true;
            destroyed.push(this);
          },
        };
        return t;
      },
      createSampler(desc) {
        return { kind: 'sampler', label: desc?.label ?? '' };
      },
      createQuerySet(desc) {
        const qs = {
          kind: 'querySet',
          type: desc.type,
          count: desc.count,
          destroyed: false,
          destroy() {
            this.destroyed = true;
            destroyed.push(this);
          },
        };
        return qs;
      },
      createShaderModule(desc) {
        return {
          kind: 'shaderModule',
          label: desc.label,
          code: desc.code,
          getCompilationInfo: async () => ({ messages: [] }),
        };
      },
      createBindGroup(desc) {
        return { kind: 'bindGroup', ...desc };
      },
      createRenderPipeline(desc) {
        return {
          kind: 'renderPipeline',
          label: desc.label,
          getBindGroupLayout: () => ({}),
        };
      },
      async createRenderPipelineAsync(desc) {
        return this.createRenderPipeline(desc);
      },
      createComputePipeline(desc) {
        return {
          kind: 'computePipeline',
          label: desc.label,
          getBindGroupLayout: () => ({}),
        };
      },
      async createComputePipelineAsync(desc) {
        return this.createComputePipeline(desc);
      },
      queue: {
        writes: [],
        writeTexture(...args) {
          this.writes.push({ op: 'writeTexture', args });
        },
        writeBuffer(...args) {
          this.writes.push({ op: 'writeBuffer', args });
        },
        copyExternalImageToTexture(...args) {
          this.writes.push({ op: 'copyExternalImageToTexture', args });
        },
      },
      destroy() {
        this.isDestroyed = true;
      },
    };
    createdDevices.push(device);
    return device;
  }

  const gpu = {
    getPreferredCanvasFormat: () => 'bgra8unorm',
    async requestAdapter() {
      return {
        info: { vendor: 'mock', architecture: 'test', isFallbackAdapter },
        features: new Set(features),
        limits: {
          maxStorageBuffersInVertexStage,
          maxTextureArrayLayers: 256,
          maxBufferSize: 268435456,
        },
        requestDevice: async (deviceDesc) => makeDevice(deviceDesc),
      };
    },
  };

  const canvas = {
    unconfigured: 0,
    configured: 0,
    getContext(type) {
      if (type !== 'webgpu') return null;
      return {
        configure: () => {
          this.configured += 1;
        },
        unconfigure: () => {
          this.unconfigured += 1;
        },
      };
    },
  };

  return { gpu, canvas, createdDevices };
}

test('EngineDevice: rejects fallback adapter and missing required indirect-first-instance', async () => {
  const fallback = createMockGpu({ isFallbackAdapter: true });
  await assert.rejects(
    () => EngineDevice.create(fallback.canvas, { gpu: fallback.gpu, checkSecureContext: false }),
    /fallback/i
  );

  const noIndirect = createMockGpu({ features: [] });
  await assert.rejects(
    () => EngineDevice.create(noIndirect.canvas, {
      gpu: noIndirect.gpu,
      checkSecureContext: false,
      requireIndirectFirstInstance: true,
    }),
    /indirect-first-instance/i
  );

  // Default behavior (requireIndirectFirstInstance omitted/false) succeeds cleanly on mobile/constrained GPUs
  const optional = await EngineDevice.create(noIndirect.canvas, {
    gpu: noIndirect.gpu,
    checkSecureContext: false,
    measure: true,
  });
  assert.equal(optional.capabilities.hasIndirectFirstInstance, false);
  assert.equal(optional.capabilities.tier, 'desktop-medium');
  assert.equal(optional.capabilities.hasTimestampQuery, false);
  assert.equal(optional.timer.snapshot(), null);
  optional.dispose();
});

test('EngineDevice: device.lost recovery preserves scene/camera/options identity and guards stale losses', async () => {
  const scene = { id: 'scene-ref' };
  const camera = { id: 'camera-ref' };
  const options = { taa: true };
  const lostEvents = [];
  const { gpu, canvas, createdDevices } = createMockGpu();

  const engine = await EngineDevice.create(canvas, {
    gpu,
    checkSecureContext: false,
    scene,
    camera,
    options,
    measure: true,
    onLost: (info, gen) => lostEvents.push({ reason: info.reason, gen }),
  });

  const dev1 = createdDevices[0];
  assert.equal(engine.generation, 1);

  // Restore advances generation BEFORE resolving/replacing old device
  await engine.restore();
  assert.equal(engine.generation, 2);
  assert.equal(engine.scene, scene);
  assert.equal(engine.camera, camera);
  assert.equal(engine.options, options);

  // Trigger a stale loss on dev1 — generation guard MUST ignore it
  dev1.triggerLost('unknown', 'stale loss');
  await new Promise((r) => setImmediate(r));
  assert.equal(lostEvents.length, 0);

  // Trigger a genuine loss on dev2 — MUST invoke onLost with generation 2
  const dev2 = createdDevices[1];
  dev2.triggerLost('unknown', 'real loss');
  await new Promise((r) => setImmediate(r));
  assert.equal(lostEvents.length, 1);
  assert.equal(lostEvents[0].gen, 2);

  // Idempotent dispose
  engine.dispose();
  engine.dispose();
  assert.equal(engine.disposed, true);
  assert.equal(engine.resources.stats().totalCount, 0);
});

test('ResourceTracker & Targets: scoped resize and disposeAll produce zero leaks', async () => {
  const { gpu, canvas } = createMockGpu();
  const engine = await EngineDevice.create(canvas, {
    gpu,
    checkSecureContext: false,
    measure: false,
  });

  const persistentBuf = engine.createBuffer('mesh/verts', { size: 256, usage: 0x20 }, undefined, 'persistent');
  assert.ok(persistentBuf);

  let targets = new Targets(engine.device, 320, 180, { resources: engine.resources });
  assert.deepEqual(GFORMATS, ['rgba8unorm', 'rgba8unorm', 'rgba16float', 'rg16float']);
  assert.equal(engine.resources.countScope('transient'), 8); // 4 gbuf + depth + direct + indirect + main

  // Simulate resize cycles
  for (const [w, h] of [
    [640, 360],
    [1280, 720],
    [800, 600],
  ]) {
    targets.dispose();
    assert.equal(engine.resources.countScope('transient'), 0);
    targets = new Targets(engine.device, w, h, { resources: engine.resources });
    assert.equal(engine.resources.countScope('transient'), 8);
  }

  // Persistent buffer survived all resizes
  assert.equal(engine.resources.countScope('persistent'), 1);

  targets.dispose();
  assert.equal(engine.resources.countScope('transient'), 0);

  const leaked = engine.resources.disposeAll();
  assert.equal(leaked, 1); // only persistentBuf was still live
  assert.equal(engine.resources.stats().leakedOnLastReset, 1);
  assert.equal(engine.resources.stats().totalBytes, 0);
  assert.equal(persistentBuf.destroyed, true);

  engine.dispose();
  assert.equal(engine.resources.stats().totalCount, 0);
});

test('FrameTimer: tracks querySet and 4-slot ring buffer when timestamp-query enabled and frees on destroy', async () => {
  const { gpu, canvas } = createMockGpu({ features: ['indirect-first-instance', 'timestamp-query'] });
  const engine = await EngineDevice.create(canvas, {
    gpu,
    checkSecureContext: false,
    measure: true,
  });
  assert.equal(engine.capabilities.hasTimestampQuery, true);
  assert.equal(engine.timer.available, true);
  assert.equal(engine.resources.stats().byKind.querySet.count, 1);
  assert.equal(engine.resources.stats().byKind.buffer.count, 5); // 1 resolve + 4 slots
  engine.dispose();
  assert.equal(engine.resources.stats().totalCount, 0);
});

test('PipelineCache: deduplicates render/compute pipelines with async warming', async () => {
  const { gpu, canvas } = createMockGpu();
  const engine = await EngineDevice.create(canvas, { gpu, checkSecureContext: false });
  const cache = new PipelineCache(engine.device, engine.resources);

  const p1 = await cache.getOrCreateRender('sky', { label: 'sky' }, true);
  const p2 = cache.getOrCreateRender('sky', { label: 'sky' }, false);
  assert.equal(p1, p2);

  const c1 = await cache.getOrCreateCompute('blur', { label: 'blur' }, true);
  const c2 = cache.getOrCreateCompute('blur', { label: 'blur' }, false);
  assert.equal(c1, c2);

  assert.equal(cache.stats().misses, 2);
  assert.equal(cache.stats().hits, 2);
  cache.dispose();
  engine.dispose();
});

test('TextureBank: uploads raw TypedArray descriptor and releases cleanly', async () => {
  const { gpu, canvas } = createMockGpu();
  const engine = await EngineDevice.create(canvas, { gpu, checkSecureContext: false });
  const bank = new TextureBank(engine.device, { resources: engine.resources });

  const raw = {
    id: 'checker',
    width: 2,
    height: 2,
    data: new Uint8Array([
      255, 0, 0, 255, 0, 255, 0, 255,
      0, 0, 255, 255, 255, 255, 255, 255,
    ]),
    generateMipmaps: false,
  };
  const view1 = bank.get(raw);
  const view2 = bank.get(raw);
  assert.equal(view1, view2);
  assert.equal(bank.items.size, 1);

  bank.release(raw);
  assert.equal(bank.items.size, 0);
  bank.dispose();
  engine.dispose();
});

test('FrameTimer: returns null snapshot without timestamp-query support', async () => {
  const { gpu } = createMockGpu({ features: [] });
  const adapter = await gpu.requestAdapter();
  const device = await adapter.requestDevice();
  const timer = new FrameTimer(device);
  assert.equal(timer.available, false);
  assert.equal(timer.snapshot(), null);
  timer.begin();
  assert.equal(timer.stamp('pass'), undefined);
  assert.equal(timer.finish({}), undefined);
  timer.destroy();
});

test('FrameUniformWriter: exact float offsets match 256-f32 WGSL View struct', () => {
  assert.equal(frameFloats, 256);
  assert.equal(VIEW_OFFSETS.vp, 0);
  assert.equal(VIEW_OFFSETS.shadow0, 96);
  assert.equal(VIEW_OFFSETS.eye, 144);
  assert.equal(VIEW_OFFSETS.sun, 148);
  assert.equal(VIEW_OFFSETS.key, 152);
  assert.equal(VIEW_OFFSETS.sky, 156);
  assert.equal(VIEW_OFFSETS.bounce, 160);
  assert.equal(VIEW_OFFSETS.haze, 164);
  assert.equal(VIEW_OFFSETS.screen, 168);
  assert.equal(VIEW_OFFSETS.clock, 172);
  assert.equal(VIEW_OFFSETS.jitter, 176);
  assert.equal(VIEW_OFFSETS.clip, 180);
  assert.equal(VIEW_OFFSETS.flags, 184);
  assert.equal(VIEW_OFFSETS.post, 188);
  assert.equal(VIEW_OFFSETS.sweep, 192);
  assert.equal(VIEW_OFFSETS.posts, 216);
  assert.equal(VIEW_OFFSETS.weather, 224);
  assert.equal(VIEW_OFFSETS.rainTile, 228);
  assert.equal(VIEW_OFFSETS.lens, 232);
  assert.equal(VIEW_OFFSETS.travel, 236);
  assert.equal(VIEW_OFFSETS.airstream, 240);
  assert.equal(VIEW_OFFSETS.sight, 244);
  assert.equal(VIEW_OFFSETS.optics, 248);
  assert.equal(VIEW_OFFSETS.surfaceFX, 252);

  const w = new FrameUniformWriter();
  w.setEye([1, 2, 3], 0.75)
    .setSun([0, 1, 0], 0.35)
    .setKeyLight({ r: 1, g: 0.9, b: 0.8 }, 1)
    .setSkyAmbient([0.4, 0.6, 1.0], 0.9)
    .setBounceAmbient([0.2, 0.15, 0.1], 0.21)
    .setHaze([0.5, 0.6, 0.7], 0.005)
    .setScreen(1920, 1080)
    .setClock(12.5, 0, 1, 42)
    .setJitter(0.001, -0.002, 0.003, -0.004)
    .setClip(0.1, 5000, 0.016, true)
    .setFlags(0.5, true, true, false)
    .setPost(1.2, true, true, 7)
    .setWeather(0.4, 0.6, 0.8, 1)
    .setRainTile(10, 20, 1.7, true)
    .setLens([2.8, 10, 50, 1])
    .setTravel(0.2, 0.5, 0.8, true)
    .setAirstream(1, 2, 3, 4)
    .setSight([5, 6, 7, 8])
    .setOptics(true, false, true, false).setSurfaceFX(true, false, true);

  const u = w.data;
  assert.equal(u[147], 0.75);
  assert.equal(u[151], Math.fround(0.35));
  assert.equal(u[155], 1);
  assert.equal(u[159], Math.fround(0.9));
  assert.equal(u[163], Math.fround(0.21));
  assert.equal(u[167], Math.fround(0.005));
  assert.equal(u[168], 1920);
  assert.equal(u[169], 1080);
  assert.equal(u[175], 42);
  assert.equal(u[176], Math.fround(0.001));
  assert.equal(u[183], 1);
  assert.equal(u[184], 0.5);
  assert.equal(u[187], 0);
  assert.equal(u[191], 7);
  assert.equal(u[224], Math.fround(0.4));
  assert.equal(u[227], 1);
  assert.equal(u[228], 10);
  assert.equal(u[231], 1);
  assert.equal(u[232], Math.fround(2.8));
  assert.equal(u[239], 1);
  assert.equal(u[240], 1);
  assert.equal(u[244], 5);
  assert.equal(u[248], 1);
  assert.equal(u[249], 0);
  assert.equal(u[250], 1);
  assert.equal(u[251], 0);
  assert.deepEqual([...u.slice(252)], [1, 0, 1, 0]);
  assert.match(viewHeader, /optics: vec4f, surfaceFX: vec4f/);

  // Verify WGSL snippets export cleanly
  assert.match(viewHeader, /struct View/);
  assert.match(clipUV, /fn clipUV/);
  assert.match(unproject, /fn unproject/);
});

test('negotiateProfile: classifies desktop, Android Adreno, constrained Mali, explicit/URL overrides & clamps limits', () => {
  assert.deepEqual(PROFILE_IDS, ['desktop-high', 'desktop-medium', 'mobile-high', 'mobile-low']);
  assert.equal(RENDER_PROFILES['mobile-low'].vramBudgetBytes, 256 * 1024 * 1024);
  assert.equal(RENDER_PROFILES['mobile-high'].vramBudgetBytes, 384 * 1024 * 1024);

  const desktopHigh = negotiateProfile(
    {
      info: { vendor: 'nvidia', architecture: 'ampere' },
      features: new Set(['indirect-first-instance', 'timestamp-query']),
      limits: { maxStorageBuffersInVertexStage: 8, maxTextureDimension2D: 16384, maxTextureArrayLayers: 2048, maxBufferSize: 1024 * 1024 * 1024 },
    },
    { readUrlProfile: false, env: { userAgent: 'Mozilla/5.0 Windows NT 10.0', innerWidth: 1920, coarsePointer: false } }
  );
  assert.equal(desktopHigh.id, 'desktop-high');
  assert.equal(desktopHigh.isMobile, false);
  assert.equal(desktopHigh.useIndirectDraw, true);
  assert.equal(desktopHigh.vertexStorageMode, 'full');

  const mobileHigh = negotiateProfile(
    {
      info: { vendor: 'qualcomm', architecture: 'adreno-740' },
      features: new Set(['indirect-first-instance']),
      limits: { maxStorageBuffersInVertexStage: 8, maxTextureDimension2D: 8192, maxTextureArrayLayers: 256, maxBufferSize: 512 * 1024 * 1024 },
    },
    { readUrlProfile: false, env: { userAgent: 'Mozilla/5.0 Android 14 Mobile', innerWidth: 390, coarsePointer: true, deviceMemory: 8 } }
  );
  assert.equal(mobileHigh.id, 'mobile-high');
  assert.equal(mobileHigh.isMobile, true);
  assert.equal(mobileHigh.shadowMapSize, 1024);
  assert.equal(mobileHigh.maxDpr, 1.5);
  assert.equal(mobileHigh.vramBudgetBytes, 384 * 1024 * 1024);

  const mobileLow = negotiateProfile(
    {
      info: { vendor: 'arm', architecture: 'mali-g57' },
      features: new Set([]),
      limits: { maxStorageBuffersInVertexStage: 0, maxTextureDimension2D: 4096, maxTextureArrayLayers: 32, maxBufferSize: 128 * 1024 * 1024 },
    },
    { readUrlProfile: false, env: { userAgent: 'Mozilla/5.0 Android 12 Mobile', innerWidth: 360, coarsePointer: true, deviceMemory: 4 } }
  );
  assert.equal(mobileLow.id, 'mobile-low');
  assert.equal(mobileLow.isMobile, true);
  assert.equal(mobileLow.vertexStorageMode, 'none');
  assert.equal(mobileLow.useIndirectDraw, false);
  assert.equal(mobileLow.compactGBuffer, true);
  assert.equal(mobileLow.vramBudgetBytes, 128 * 1024 * 1024);
  assert.equal(canUseVertexStorage({ limits: { maxStorageBuffersInVertexStage: 0 } }, 1), false);
  assert.equal(canUseVertexStorage({ capabilities: { maxStorageBuffersInVertexStage: 4 } }, 4), true);

  // Explicit and URL query overrides
  const explicit = negotiateProfile(null, { profile: 'mobile-low', readUrlProfile: false });
  assert.equal(explicit.id, 'mobile-low');
  const fromUrl = negotiateProfile(null, { env: { search: '?profile=mobile-high' } });
  assert.equal(fromUrl.id, 'mobile-high');

  // computeCanvasSize caps mobile 390x844 @ dpr=3 cleanly
  const sizedLow = computeCanvasSize(mobileLow, 390, 844, 3, 4096);
  assert.equal(sizedLow.width, 292);
  assert.equal(sizedLow.height, 633);
  const sizedHigh = computeCanvasSize(mobileHigh, 390, 844, 3, 4096);
  assert.ok(sizedHigh.width * sizedHigh.height <= 1600 * 900);
  assert.ok(sizedHigh.width < 390 * 3);
  // Clamps large viewport to maxTextureDimension2D
  const clamped = computeCanvasSize(desktopHigh, 5000, 3000, 2, 2048);
  assert.ok(clamped.width <= 2048 && clamped.height <= 2048);
});

test('ResourceTracker VRAM budget, Targets mobile compact mode & EngineDevice COPY_SRC fallback', async () => {
  const tracker = new ResourceTracker();
  const warnings = [];
  tracker.setBudget(1000, (u) => warnings.push(u));
  const b1 = { destroy() {} };
  const b2 = { destroy() {} };
  tracker.track('buffer', b1, 600, 's', 'b1');
  assert.equal(warnings.length, 0);
  tracker.track('buffer', b2, 600, 's', 'b2');
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].overBudget, true);
  assert.equal(tracker.stats().peakBytes, 1200);
  tracker.release(b2);
  assert.equal(tracker.stats().overBudget, false);
  assert.equal(tracker.stats().peakBytes, 1200);
  tracker.disposeAll();

  // Targets compact vs desktop byte reduction
  const { gpu, canvas } = createMockGpu();
  const engine = await EngineDevice.create(canvas, { gpu, checkSecureContext: false, profile: 'mobile-low', measure: false });
  assert.equal(engine.profile.id, 'mobile-low');
  assert.equal(engine.vramBudgetBytes, 256 * 1024 * 1024);
  const fullT = new Targets(engine.device, 1280, 720, { resources: engine.resources, scope: 'full' });
  const mobileT = new Targets(engine.device, 1280, 720, { resources: engine.resources, scope: 'mobile', profile: engine.profile });
  assert.deepEqual(COMPACT_GFORMATS, ['rgba8unorm', 'rgba8unorm', 'rgba8unorm']);
  assert.equal(mobileT.compact, true);
  assert.equal(mobileT.halfResIndirect, true);
  assert.equal(mobileT.flow, null);
  assert.ok(mobileT.bytes < fullT.bytes, `Expected mobile compact bytes (${mobileT.bytes}) < full (${fullT.bytes})`);
  fullT.dispose();
  mobileT.dispose();
  engine.dispose();

  // Simulate iOS Safari rejecting COPY_SRC on swapchain configure -> retries without COPY_SRC
  const configureUsages = [];
  const safariCanvas = {
    getContext(type) {
      if (type !== 'webgpu') return null;
      return {
        configure(cfg) {
          configureUsages.push(cfg.usage);
          if (cfg.usage & 0x01) throw new Error('COPY_SRC not supported on canvas');
        },
        unconfigure() {},
      };
    },
  };
  const safariEngine = await EngineDevice.create(safariCanvas, {
    gpu,
    checkSecureContext: false,
    canvasCopySrc: true,
    measure: false,
  });
  assert.equal(safariEngine.capabilities.canvasCopySrc, false);
  assert.equal(configureUsages.length, 2);
  assert.equal(configureUsages[1] & 0x01, 0);
  safariEngine.dispose();
});
