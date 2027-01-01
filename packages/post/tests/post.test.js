import test from 'node:test';
import assert from 'node:assert/strict';
import { ResourceTracker } from '@arcforge2/gpu';
import { RenderGraph, DebugInspector } from '@arcforge2/render-graph';
import {
  DepthRange,
  createHorizonShaders,
  ScreenLight,
  createTemporalWGSL,
  Temporal,
  createBloomWGSL,
  Bloom,
  collectWGSL,
  createReduceWGSL,
  Meter,
  lensWGSL,
  DEFAULT_GRADE_PROFILES,
  buildGradeVolumeData,
  ColorVolume,
  toneShoulder,
  linearToSRGB,
  srgbToLinear,
  applyExposureAndTone,
  computeLocalStop,
  FINISH_PRESETS,
  createDisplayWGSL,
  Display,
  createScreenLightPass,
  createTemporalPass,
  createDisplayPass,
  createPostStack,
} from '../src/index.js';

function createMockGPU() {
  const writes = [];
  const makeResource = (kind, desc = {}) => {
    let destroyed = false;
    const size = desc.size ?? 16;
    return {
      kind,
      label: desc.label ?? kind,
      size: typeof size === 'number' ? size : 0,
      get destroyed() {
        return destroyed;
      },
      getMappedRange() {
        return new ArrayBuffer(Math.max(4, typeof size === 'number' ? size : 4));
      },
      unmap() {},
      createView(viewDesc) {
        return { label: `${desc.label ?? kind}:${viewDesc?.baseMipLevel ?? 0}` };
      },
      destroy() {
        destroyed = true;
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
    createBuffer: (desc) => makeResource('buffer', desc),
    createTexture: (desc) => makeResource('texture', desc),
    createSampler: (desc) => ({ kind: 'sampler', ...desc }),
    createShaderModule: (desc) => ({ label: desc.label, code: desc.code }),
    createComputePipeline: (desc) => ({
      label: desc.label,
      getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
    }),
    createRenderPipeline: (desc) => ({
      label: desc.label,
      getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
    }),
    createBindGroup: (desc) => ({ label: desc.label, entries: desc.entries }),
    createCommandEncoder: () => ({
      beginComputePass: () => makePass(),
      beginRenderPass: () => makePass(),
      copyTextureToTexture() {},
      clearBuffer() {},
    }),
    queue: {
      writeBuffer(buf, offset, data) {
        writes.push({ kind: 'buffer', label: buf?.label, offset, bytes: data?.byteLength ?? 0 });
      },
      writeTexture(dest, data) {
        writes.push({ kind: 'texture', label: dest?.texture?.label, bytes: data?.byteLength ?? 0 });
      },
    },
  };
  return { device, writes };
}

function createMockTargets(w = 128, h = 128) {
  const obj = {
    w,
    h,
    air: { label: 'air' },
    base: { label: 'base' },
    normal: { label: 'normal' },
    emission: { label: 'emission' },
    flow: { label: 'flow' },
    direct: { label: 'direct' },
    depth: { label: 'depth' },
    indirect: { label: 'indirect' },
    surface: { label: 'surface' },
    distortion: { label: 'distortion' },
    directTex: { label: 'directTex' },
    mainTex: { label: 'mainTex' },
    add(name, format, _opts, tw = w, th = h) {
      const view = { label: name, format, w: tw, h: th };
      obj[name] = view;
      obj[`${name}Tex`] = {
        label: `${name}Tex`,
        createView: (d) => ({ label: `${name}:${d?.baseMipLevel ?? 0}` }),
      };
      return view;
    },
  };
  return obj;
}

test('all real post-processing WGSL algorithms are preserved verbatim', () => {
  const taa = createTemporalWGSL();
  assert.match(taa, /fn perceptual\(/); // YCoCg
  assert.match(taa, /fn bicubic\(/); // Catmull-Rom history
  assert.match(taa, /fn clipBox\(/); // variance clamp

  const bloom = createBloomWGSL();
  assert.match(bloom, /fn bright\(/);
  assert.match(bloom, /fn down\(/);
  assert.match(bloom, /fn up\(/);
  assert.match(bloom, /logLight/); // +localStop spare channel

  assert.match(collectWGSL, /atomicAdd/); // GPU histogram
  const reduce = createReduceWGSL();
  assert.match(reduce, /let bottom=f32\(n\)\*\.146;/);

  const horizon = createHorizonShaders();
  assert.match(horizon.integrate, /fn visiblePart\(/); // GTAO
  assert.match(horizon.integrate, /frame\.flags\.w>\.5/); // SSGI bounce
  assert.match(horizon.combine, /fn contactShadow\(/);

  assert.match(lensWGSL, /fn coc\(/); // signed CoC DoF
  assert.match(lensWGSL, /fn focusImage\(/);
  assert.match(lensWGSL, /fn filmPrint\(/);

  const display = createDisplayWGSL();
  assert.match(display, /fn crisp\(/); // RCAS sharpening
  assert.match(display, /fn shutter\(/); // real per-pixel motion blur
  assert.match(display, /fn rush\(/); // radial optical rush
  assert.match(display, /let localStop=localKey-glowBase\.w;/); // +localStop
  assert.match(display, /var cube:texture_3d<f32>;/); // 3D Color LUT
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 17]) {
    assert.match(display, new RegExp(`debug==${id}u`));
  }
});

test('generic color, sRGB, exposure, localStop, and finish helpers work accurately', () => {
  assert.ok(Math.abs(srgbToLinear(linearToSRGB(0.42)) - 0.42) < 1e-5);
  assert.ok(toneShoulder(0) === 0);
  assert.ok(toneShoulder(10) > 0.9 && toneShoulder(10) <= 1);
  const mapped = applyExposureAndTone([0.5, 0.25, 0.125], 0);
  assert.equal(mapped.length, 3);
  assert.ok(mapped[0] > mapped[1] && mapped[1] > mapped[2]);
  const stop = computeLocalStop(-4.0, { night: 0, evening: 0 });
  assert.ok(stop > 0);
  assert.ok(Object.keys(FINISH_PRESETS).includes('asphalt'));
  assert.ok(!Object.keys(FINISH_PRESETS).some((k) => /baixi|qinglan/i.test(k)));
});

test('ColorVolume builds 40^3 3D LUTs and releases all textures cleanly', () => {
  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const smallData = buildGradeVolumeData(DEFAULT_GRADE_PROFILES.day, 4);
  assert.equal(smallData.byteLength, 4 * 4 * 4 * 4);
  assert.equal(smallData[3], 255);

  const vol = new ColorVolume({ device: gpu.device, resources: tracker }, 40);
  assert.equal(vol.size, 40);
  assert.equal(vol.textures.length, 3);
  assert.equal(tracker.stats().totalCount, 3);
  assert.equal(tracker.stats().totalBytes, 3 * 40 * 40 * 40 * 4);

  vol.restore({ device: gpu.device, resources: tracker });
  assert.equal(tracker.stats().totalCount, 3);
  vol.dispose();
  vol.dispose(); // idempotent
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('ScreenLight, Temporal, Bloom, Meter, and Display run with mock GPUDevice and restore cleanly', () => {
  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const bank = { regular: { label: 'regular' } };
  const t = createMockTargets(128, 128);
  const f = {
    uniform: gpu.device.createBuffer({ label: 'frame', size: 1024 }),
    quality: 'high',
    grade: 'day',
    settings: { gi: true, ao: true, reflections: true, taa: true, bloom: true, adapt: true, debug: 0 },
  };
  let glossResized = false;
  let glossEncoded = false;
  const mockGloss = {
    resize() {
      glossResized = true;
    },
    encode() {
      glossEncoded = true;
    },
    restore() {},
    dispose() {},
  };

  const stack = createPostStack({ device: gpu.device, resources: tracker }, 'bgra8unorm', bank, {
    gloss: mockGloss,
    lutSize: 8,
  });
  stack.resize(t, f, { view: {}, sampler: {} }, { view: {}, worldControl: f.uniform });
  assert.equal(glossResized, true);

  const enc = gpu.device.createCommandEncoder();
  stack.screenLight.encode(enc, t, f);
  assert.equal(glossEncoded, true);

  const idx1 = stack.temporal.encode(enc, t, null, f);
  const idx2 = stack.temporal.encode(enc, t, null, f);
  assert.equal(idx1, 1);
  assert.equal(idx2, 2);

  stack.display.encode(enc, t, { label: 'swapchain' }, null, f, idx1);

  // device.lost restore & zero-leak dispose
  const countBeforeRestore = tracker.stats().totalCount;
  assert.ok(countBeforeRestore > 0);
  stack.restore({ device: gpu.device, resources: tracker }, 'rgba16float');
  assert.equal(tracker.stats().totalCount, countBeforeRestore);
  assert.equal(stack.display.format, 'rgba16float');

  stack.dispose();
  stack.dispose(); // idempotent
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('DebugInspector binds to Display and RenderGraph registers full post stack', () => {
  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const graph = new RenderGraph({ device: gpu.device, resources: tracker });
  const inspector = new DebugInspector(graph);

  const stack = createPostStack({ device: gpu.device, resources: tracker }, 'bgra8unorm', { regular: {} }, {
    inspector,
    lutSize: 4,
    screenLightPass: { reads: [] },
    temporalPass: { reads: ['main'] },
    displayPass: { reads: ['resolved'] },
  });

  // DebugInspector overrides frame debug view when non-zero.
  assert.equal(stack.display.resolveDebugView({ settings: { debug: 0 } }), 0);
  inspector.setMode(17); // Bloom debug view
  assert.equal(stack.display.resolveDebugView({ settings: { debug: 0 } }), 17);
  inspector.setMode(6); // Flow velocity
  assert.equal(stack.display.resolveDebugView({ settings: { debug: 0 } }), 6);
  inspector.setMode(0);
  assert.equal(stack.display.resolveDebugView({ settings: { debug: 3 } }), 3);

  stack.register(graph);
  const compiled = graph.compile({ width: 256, height: 256 });
  assert.deepEqual(compiled.order, ['screen-light', 'temporal', 'display']);
  assert.equal(stack.passes.display.sideEffect, true);

  // Individual pass factories work standalone.
  assert.equal(createScreenLightPass(stack.screenLight, { id: 'sl' }).id, 'sl');
  assert.equal(createTemporalPass(stack.temporal, { id: 'taa' }).id, 'taa');
  assert.equal(createDisplayPass(stack.display, { id: 'disp' }).sideEffect, true);

  graph.dispose();
  stack.dispose();
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('DepthRange, Bloom, and Meter standalone lifecycle', () => {
  const gpu = createMockGPU();
  const tracker = new ResourceTracker();
  const t = createMockTargets(64, 64);
  const u = gpu.device.createBuffer({ label: 'frame', size: 1024 });

  const range = new DepthRange(gpu.device);
  range.resize(t);
  assert.ok(range.steps.length >= 2);
  range.encode(gpu.device.createCommandEncoder(), t);
  range.dispose();

  const bloom = new Bloom(gpu.device, { regular: {} });
  const bloomView = bloom.resize(t, [t.air, t.present, t.past], u);
  assert.ok(bloomView);
  bloom.encode(gpu.device.createCommandEncoder(), t, 0);
  bloom.dispose();

  const meter = new Meter({ device: gpu.device, resources: tracker });
  assert.equal(tracker.stats().totalCount, 2);
  meter.resize(t, { uniform: u }, [t.air, t.present, t.past]);
  meter.encode(gpu.device.createCommandEncoder(), t, 0);
  meter.dispose();
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);

  const screenLight = new ScreenLight(gpu.device, { regular: {} });
  screenLight.dispose();
  const temporal = new Temporal(gpu.device, { regular: {} });
  temporal.dispose();
  const display = new Display({ device: gpu.device, resources: tracker }, 'bgra8unorm', { regular: {} }, { lutSize: 4 });
  display.dispose();
  assert.equal(tracker.stats().totalCount, 0);
});
