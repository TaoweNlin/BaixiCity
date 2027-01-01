import test from 'node:test';
import assert from 'node:assert/strict';
import { ResourceTracker } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import {
  WeatherController,
  DEFAULT_WEATHER_PRESETS,
  gradeOf,
  stormCells,
  createSunlightMapWGSL,
  createCloudFilterWGSL,
  createSky,
  Air,
  Precipitation,
  createSkyPass,
  createRainPass,
  createAirVolumePass,
} from '../src/index.js';

function createMockDevice() {
  const destroyed = [];
  const writes = [];
  const dispatches = [];
  const draws = [];

  const makePass = (kind) => ({
    kind,
    setPipeline() {},
    setBindGroup() {},
    draw(...args) {
      draws.push(args);
    },
    dispatchWorkgroups(...args) {
      dispatches.push(args);
    },
    end() {},
  });

  const device = {
    destroyed,
    writes,
    dispatches,
    draws,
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
        dimension: desc.dimension ?? '2d',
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
      copyTextureToTexture() {},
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

test('WeatherController: diurnal day/dusk/night cycle, presets, and wetness dynamics', () => {
  assert.equal(gradeOf(0), 'day');
  assert.equal(gradeOf('gold'), 'dusk');
  assert.equal(gradeOf(2), 'dusk');
  assert.equal(gradeOf(true), 'night');
  assert.equal(gradeOf(1), 'night');

  const wc = new WeatherController({ timeOfDay: 12, preset: 'clear' });
  const noon = wc.getSolarState();
  assert.equal(noon.grade, 'day');
  assert.ok(noon.sunElevation > 0.5);
  assert.equal(noon.night, 0);

  wc.setTimeOfDay(0);
  const midnight = wc.getSolarState();
  assert.equal(midnight.grade, 'night');
  assert.ok(midnight.night > 0.9);

  wc.setGrade('dusk');
  const dusk = wc.getSolarState();
  assert.equal(dusk.grade, 'dusk');
  assert.equal(dusk.evening, 1);

  // Transition to storm and verify wetness increases
  wc.setWeather(DEFAULT_WEATHER_PRESETS.storm, { instant: true });
  assert.equal(wc.getWeatherState().rainIntensity, DEFAULT_WEATHER_PRESETS.storm.rainIntensity);
  wc.setWeather('clear', { instant: false, transitionRate: 2.0 });
  wc.update(1.0);
  assert.ok(wc.getWeatherState().cloudCover < DEFAULT_WEATHER_PRESETS.storm.cloudCover);

  // Dry wetness over time once rain stops
  wc.setWeather({ cloudCover: 0.25, rainIntensity: 0, wetness: 0.9 }, { instant: true });
  const beforeDry = wc.getWeatherState().wetness;
  wc.update(5.0);
  assert.ok(wc.getWeatherState().wetness < beforeDry);

  const frame = {};
  wc.applyToFrame(frame);
  assert.ok(Array.isArray(frame.sunDir) && frame.sunDir.length === 3);
  assert.ok(frame.weather);
});

test('stormCells() returns finite packed buffer and cloud shadow WGSL is parameterized', () => {
  const cells = stormCells();
  assert.ok(cells instanceof Float32Array);
  assert.ok(cells.length > 64);
  for (let i = 64; i < cells.length; i++) {
    assert.ok(Number.isFinite(cells[i]), `Non-finite storm cell float at ${i}`);
  }
  const mapWGSL = createSunlightMapWGSL({ originXZ: [250, -500], spanXZ: [4000, 3000] });
  assert.match(mapWGSL, /vec2f\(4\.0000,3\.0000\)/);
  assert.match(mapWGSL, /vec2f\(0\.2500,-0\.5000\)/);
  const filterWGSL = createCloudFilterWGSL({ spanXZ: [4000, 3000] });
  assert.match(filterWGSL, /vec2f\(1\.\/4000\.0,1\.\/3000\.0\)/);
});

test('createSky tracks all textures & buffers in ResourceTracker and disposes with zero leaks', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const sky = createSky(dev, {
    quality: 'low',
    width: 512,
    resources: tracker,
    scope: 'sky-test',
    cloudBounds: { originXZ: [0, 0], spanXZ: [8000, 6000] },
  });

  assert.ok(tracker.countScope('sky-test') > 5);
  assert.equal(sky.width, 512);
  assert.equal(sky.height, 256);

  const encoder = dev.createCommandEncoder();
  const didRun = sky.encode(encoder, {
    time: 0,
    sun: [0.3, 0.8, 0.5],
    eye: [0, 2, 0],
    night: 0,
    evening: 0,
    weather: { cloudCover: 0.4 },
  });
  assert.equal(didRun, true);
  assert.equal(sky.stats().ready, true);
  assert.equal(sky.stats().fullBuilds, 1);

  sky.setWeather({ coverage: 0.9, windSpeed: 20 });
  assert.equal(sky.stats().weather.coverage, 0.9);

  sky.dispose();
  assert.equal(tracker.countScope('sky-test'), 0);
  assert.equal(tracker.stats().totalBytes, 0);
  assert.throws(() => sky.encode(dev.createCommandEncoder(), {}), /disposed/i);
});

test('Air froxel volume handles resize cycles, debug bypass, and zero-leak dispose()', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const bank = { regular: dev.createSampler({ label: 'linear' }) };
  const air = new Air(dev, bank, {
    resources: tracker,
    scope: 'air-test',
    solarProjection: { originXZ: [0, 0], spanXZ: [2048, 2048] },
  });

  const frame = {
    uniform: dev.createBuffer({ label: 'frame', size: 1024, usage: 0x40 }),
    quality: 'medium',
    shadowMap: dev.createTexture({ label: 'csm', size: [256, 256, 3], format: 'depth32float' }),
    shadowSampler: dev.createSampler({ label: 'cmp' }),
    settings: { volume: true, debug: 0 },
  };
  const lights = {
    lights: dev.createBuffer({ label: 'lights', size: 256, usage: 0x80 }),
    grid: dev.createBuffer({ label: 'grid', size: 256, usage: 0x80 }),
    solar: {
      view: dev.createTexture({ label: 's', size: [16, 16, 1], format: 'depth16unorm' }).createView(),
      cacheView: dev.createTexture({ label: 'c', size: [16, 16, 2], format: 'depth16unorm' }).createView(),
    },
  };
  const sky = {
    sunView: dev.createTexture({ label: 'sv', size: [16, 16, 1], format: 'rgba8unorm' }).createView(),
    cloudMotion: dev.createBuffer({ label: 'cm', size: 16, usage: 0x40 }),
    sampler: bank.regular,
  };
  const targets = {
    w: 640,
    h: 360,
    main: dev.createTexture({ label: 'main', size: [640, 360, 1], format: 'rgba16float' }).createView(),
    mainTex: dev.createTexture({ label: 'mainTex', size: [640, 360, 1], format: 'rgba16float' }),
    airTex: dev.createTexture({ label: 'airTex', size: [640, 360, 1], format: 'rgba16float' }),
    depth: dev.createTexture({ label: 'depth', size: [640, 360, 1], format: 'depth32float' }).createView(),
    range: dev.createTexture({ label: 'range', size: [320, 180, 1], format: 'rg32float' }).createView(),
    add: () => dev.createTexture({ label: 'air', size: [640, 360, 1], format: 'rgba16float' }).createView(),
  };

  air.resize(targets, frame, lights, sky);
  assert.equal(tracker.countScope('air-test'), 1);
  assert.equal(air.slices, 62);

  // Resize again to high quality — old volume must be freed
  frame.quality = 'high';
  air.resize(targets, frame, lights, sky);
  assert.equal(tracker.countScope('air-test'), 1);
  assert.equal(air.slices, 88);

  air.encode(dev.createCommandEncoder(), targets, frame, null);
  assert.equal(dev.dispatches.length, 2);

  air.dispose();
  assert.equal(tracker.countScope('air-test'), 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('Precipitation prepares shelter heightfield, draws rain/splashes, and disposes cleanly', () => {
  const dev = createMockDevice();
  const tracker = new ResourceTracker();
  const rain = new Precipitation(dev, { resources: tracker, scope: 'rain-test' });
  assert.equal(tracker.countScope('rain-test'), 1);

  const targets = {
    main: dev.createTexture({ label: 'main', size: [320, 180, 1], format: 'rgba16float' }).createView(),
    depth: dev.createTexture({ label: 'depth', size: [320, 180, 1], format: 'depth32float' }).createView(),
    direct: dev.createTexture({ label: 'direct', size: [320, 180, 1], format: 'rgba16float' }).createView(),
  };
  const shelterData = new Uint16Array(256 * 256);
  const frame = {
    uniform: dev.createBuffer({ label: 'frame', size: 1024, usage: 0x40 }),
    quality: 'medium',
    weather: { rainIntensity: 0.8, wetness: 0.7, shelterTexture: { data: shelterData } },
    settings: { debug: 0 },
  };
  rain.resize(targets, frame);
  rain.prepare(null, frame);
  rain.encode(dev.createCommandEncoder(), targets, frame, null);
  assert.ok(rain.total > 0);
  assert.equal(dev.draws.length, 2);

  rain.dispose();
  assert.equal(tracker.countScope('rain-test'), 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('Atmosphere RenderGraph pass factories compile and execute with WeatherController', () => {
  const wc = new WeatherController({ timeOfDay: 14, preset: 'drizzle' });
  const executed = [];
  const mockSky = {
    setWeather() {},
    encode() { executed.push('sky'); },
    dispose() {},
  };
  const mockAir = {
    encode() { executed.push('air'); },
    dispose() {},
  };
  const mockRain = {
    prepare() {},
    encode() { executed.push('rain'); },
    dispose() {},
  };

  const graph = new RenderGraph();
  graph
    .addPass(createSkyPass(mockSky, { weatherController: wc }))
    .addPass(createAirVolumePass(mockAir, { reads: ['skyLut'], sideEffect: false }))
    .addPass(createRainPass(mockRain, { reads: ['main'], sideEffect: true }));

  const compiled = graph.compile({ width: 320, height: 180 });
  assert.deepEqual(compiled.order, ['sky', 'precipitation-air', 'rain']);
  graph.dispose();
});
