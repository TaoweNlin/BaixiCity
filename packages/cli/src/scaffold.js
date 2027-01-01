// Project scaffolding for `arcforge2 create <dir> [--template blank|webgpu|district|action]`.
// Emits standalone projects importing `@arcforge2/*` with zero absolute engine paths
// and zero BaixiCity / WebGL2 / authoring SDK references in runtime code.
import fs from 'node:fs';
import path from 'node:path';
import { sha256, ENGINE_VERSION } from '@arcforge2/bundler';
import { diagnostic, envelope } from './envelope.js';

export const BUILTIN_TEMPLATES = Object.freeze([
  { name: 'blank', description: 'Minimal offline WebGPU single-HTML starter using @arcforge2/core, @arcforge2/gpu, and @arcforge2/render-graph' },
  { name: 'webgpu', description: 'WebGPU procedural shader starter with RenderGraph pass, FrameTimer, resize, and device.lost recovery' },
  { name: 'district', description: 'Standalone commercial-district starter using @arcforge2/atmosphere, @arcforge2/lighting, and data/district.json' },
  { name: 'action', description: 'Standalone action-character starter using @arcforge2/controller (no Pointer Lock), @arcforge2/vfx descriptors, and data/actionset.json' }
]);

const BASE_INDEX_HTML = title => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
  <title>${title}</title>
  <style>
    html, body { margin: 0; height: 100%; background: #091322; color: #e2e8f0; overflow: hidden; font-family: system-ui, sans-serif; }
    canvas { display: block; width: 100vw; height: 100vh; touch-action: none; }
    .af-banner { position: fixed; inset: 16px; max-width: 520px; margin: auto; padding: 24px; height: fit-content; background: rgba(15, 23, 42, 0.94); border: 1px solid #334155; border-radius: 12px; line-height: 1.5; }
    .af-hud { position: fixed; top: 12px; left: 12px; padding: 6px 10px; font-size: 12px; background: rgba(9, 19, 34, 0.72); border-radius: 6px; border: 1px solid rgba(148, 163, 184, 0.25); pointer-events: none; }
  </style>
</head>
<body>
  <script type="module" src="./src/main.js"></script>
</body>
</html>
`;

function blankMainJs(title, variant) {
  const accent = variant === 'webgpu' ? 'vec3f(0.18, 0.65, 0.95)' : 'vec3f(0.22, 0.74, 0.66)';
  return `import { FixedClock, Scope } from '@arcforge2/core';
import { openDevice } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';

const WGSL_PROCEDURAL = /* wgsl */ \`
struct Uniforms {
  time: f32,
  width: f32,
  height: f32,
  _pad: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

@vertex
fn vs(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  return vec4f(pos[vid], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = max(vec2f(u.width, u.height), vec2f(1.0));
  let uv = pos.xy / res;
  let wave = 0.5 + 0.5 * sin(uv.x * 6.0 + u.time * 1.4) * cos(uv.y * 5.0 - u.time * 0.9);
  let base = mix(vec3f(0.035, 0.075, 0.135), ${accent}, wave * 0.55);
  let vignette = 1.0 - smoothstep(0.25, 0.95, length(uv - vec2f(0.5)));
  return vec4f(base * (0.65 + 0.35 * vignette), 1.0);
}
\`;

function showWebGPUError(message) {
  let el = document.getElementById('failure');
  if (!el) {
    el = document.createElement('div');
    el.id = 'failure';
    el.className = 'af-banner';
    document.body.appendChild(el);
  }
  el.hidden = false;
  el.textContent = 'WebGPU unavailable: ' + message;
}

function ensureStyles() {
  if (document.getElementById('af-app-style')) return;
  const style = document.createElement('style');
  style.id = 'af-app-style';
  style.textContent = [
    'html,body{margin:0;height:100%;background:#091322;color:#e2e8f0;overflow:hidden;font-family:system-ui,sans-serif}',
    'canvas{display:block;width:100vw;height:100vh}',
    '.af-banner{position:fixed;inset:16px;max-width:520px;margin:auto;padding:24px;height:fit-content;background:rgba(15,23,42,0.94);border:1px solid #334155;border-radius:12px;line-height:1.5}',
    '.af-hud{position:fixed;top:12px;left:12px;padding:6px 10px;font-size:12px;background:rgba(9,19,34,0.72);border-radius:6px;border:1px solid rgba(148,163,184,0.25);pointer-events:none}'
  ].join('\\n');
  document.head.appendChild(style);
}

function buildResources(engineDevice, uniformData) {
  const uniformBuffer = engineDevice.createBuffer('scene-uniforms', {
    size: uniformData.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  }, uniformData);

  const shader = engineDevice.createShaderModule('procedural-shader', WGSL_PROCEDURAL);
  const bindGroupLayout = engineDevice.device.createBindGroupLayout({
    label: 'scene-bgl',
    entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
  });
  const bindGroup = engineDevice.device.createBindGroup({
    label: 'scene-bg',
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
  });
  const pipeline = engineDevice.createRenderPipelineAsyncOrSync('procedural-pass', {
    label: 'procedural-pipeline',
    layout: engineDevice.device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    vertex: { module: shader, entryPoint: 'vs' },
    fragment: { module: shader, entryPoint: 'fs', targets: [{ format: engineDevice.format }] },
    primitive: { topology: 'triangle-list' }
  }, false);

  return { uniformBuffer, bindGroup, pipeline };
}

async function boot() {
  ensureStyles();
  if (typeof navigator === 'undefined' || !navigator.gpu) {
    showWebGPUError('This browser does not expose navigator.gpu. Enable WebGPU in a supported browser.');
    return;
  }

  const scope = new Scope();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', ${JSON.stringify(title)});
  document.body.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'af-hud';
  hud.textContent = ${JSON.stringify(title)} + ' — WebGPU';
  document.body.appendChild(hud);

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    if (engineDevice && typeof engineDevice.computeCanvasSize === 'function') {
      const sized = engineDevice.computeCanvasSize(window.innerWidth, window.innerHeight, dpr);
      canvas.width = sized.width;
      canvas.height = sized.height;
    } else {
      const clamped = Math.min(dpr, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * clamped));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * clamped));
    }
  };
  resize();
  scope.listen(window, 'resize', resize);

  const uniformData = new Float32Array(4);
  let resources = null;
  let engineDevice = null;
  let graph = null;

  const rebuildGraph = () => {
    resources = buildResources(engineDevice, uniformData);
    if (graph) graph.dispose();
    graph = new RenderGraph(engineDevice);
    graph.addPass({
      id: 'procedural-bg',
      kind: 'render',
      sideEffect: true,
      execute(ctx) {
        const view = ctx.device.context.getCurrentTexture().createView();
        const timestampWrites = ctx.stamp('procedural-bg');
        const pass = ctx.encoder.beginRenderPass({
          label: 'procedural-bg',
          colorAttachments: [{
            view,
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: { r: 0.02, g: 0.04, b: 0.08, a: 1.0 }
          }],
          ...(timestampWrites ? { timestampWrites } : {})
        });
        pass.setPipeline(resources.pipeline);
        pass.setBindGroup(0, resources.bindGroup);
        pass.draw(3);
        pass.end();
      }
    });
  };

  try {
    engineDevice = await openDevice(canvas, {
      label: ${JSON.stringify(title)},
      measure: true,
      requireIndirectFirstInstance: false,
      onLost: () => {
        hud.textContent = ${JSON.stringify(title)} + ' — Restoring WebGPU device...';
        engineDevice?.restore().catch(err => showWebGPUError(String(err)));
      },
      onRestore: () => {
        rebuildGraph();
        hud.textContent = ${JSON.stringify(title)} + ' — WebGPU';
      },
      onError: msg => console.error('[WebGPU]', msg)
    });
  } catch (err) {
    showWebGPUError(err?.message || String(err));
    scope.dispose();
    return;
  }

  rebuildGraph();

  const clock = new FixedClock({ hz: 60 });
  let lastMs = performance.now();
  let elapsed = 0;
  let rafId = 0;
  let disposed = false;

  const tick = nowMs => {
    if (disposed) return;
    const dt = Math.max(0, (nowMs - lastMs) * 0.001);
    lastMs = nowMs;
    clock.advance(dt, step => {
      elapsed += step;
    });

    uniformData[0] = elapsed;
    uniformData[1] = canvas.width;
    uniformData[2] = canvas.height;
    engineDevice.device.queue.writeBuffer(resources.uniformBuffer, 0, uniformData);

    engineDevice.timer.begin();
    const encoder = engineDevice.device.createCommandEncoder({ label: 'frame' });
    graph.execute(encoder, { width: canvas.width, height: canvas.height, time: elapsed }, null);
    const finishTimer = engineDevice.timer.finish(encoder);
    engineDevice.device.queue.submit([encoder.finish()]);
    finishTimer?.();

    const snap = typeof engineDevice.timer.snapshot === 'function' ? engineDevice.timer.snapshot() : null;
    if (snap && typeof snap.totalMs === 'number') {
      hud.textContent = ${JSON.stringify(title)} + ' — WebGPU | GPU ' + snap.totalMs.toFixed(2) + ' ms';
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
  scope.defer(() => {
    disposed = true;
    cancelAnimationFrame(rafId);
    graph?.dispose();
    engineDevice?.dispose();
  });
  scope.listen(window, 'beforeunload', () => scope.dispose(), { once: true });
}

boot();
`;
}

function districtMainJs(title) {
  return `import { FixedClock, Scope } from '@arcforge2/core';
import { openDevice } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import { WeatherController } from '@arcforge2/atmosphere';

// Starter district metadata matching the offline data/district.json layout.
// Zero authoring SDK imports enter this runtime bundle.
const DISTRICT_BOOT = Object.freeze({
  id: 'starter-district',
  seed: 20260101,
  parcels: 3,
  walkInShops: 1,
  initialTimeOfDay: 14.5
});

const WGSL_SKY_PREVIEW = /* wgsl */ \`
struct DistrictUniforms {
  time: f32,
  width: f32,
  height: f32,
  sunElevation: f32,
  sunColor: vec3f,
  cloudCover: f32,
  fogColor: vec3f,
  wetness: f32,
};

@group(0) @binding(0) var<uniform> u: DistrictUniforms;

@vertex
fn vs(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  return vec4f(pos[vid], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = max(vec2f(u.width, u.height), vec2f(1.0));
  let uv = pos.xy / res;
  let horizon = smoothstep(0.35, 0.72, 1.0 - uv.y);
  let skyTop = mix(vec3f(0.04, 0.08, 0.16), vec3f(0.18, 0.42, 0.78), clamp(u.sunElevation * 1.4, 0.0, 1.0));
  let sky = mix(u.fogColor, skyTop, horizon);
  let band = smoothstep(0.02, 0.0, abs(uv.y - 0.62));
  let ground = vec3f(0.08, 0.11, 0.14) * (1.0 - u.wetness * 0.25);
  let col = select(sky + u.sunColor * (0.12 * u.cloudCover), ground, uv.y > 0.62);
  let gridX = smoothstep(0.96, 1.0, abs(sin((uv.x - 0.5) * 28.0)));
  let gridY = smoothstep(0.94, 1.0, abs(sin(uv.y * 24.0 + u.time * 0.15)));
  let plaza = select(vec3f(0.0), vec3f(0.15, 0.28, 0.36) * (gridX + gridY), uv.y > 0.62);
  return vec4f(col + plaza + u.sunColor * band * 0.25, 1.0);
}
\`;

function showWebGPUError(message) {
  let el = document.getElementById('failure');
  if (!el) {
    el = document.createElement('div');
    el.id = 'failure';
    el.className = 'af-banner';
    document.body.appendChild(el);
  }
  el.hidden = false;
  el.textContent = 'WebGPU unavailable: ' + message;
}

async function boot() {
  if (typeof navigator === 'undefined' || !navigator.gpu) {
    showWebGPUError('This browser does not expose navigator.gpu.');
    return;
  }

  const scope = new Scope();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', ${JSON.stringify(title)});
  document.body.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'af-hud';
  document.body.appendChild(hud);

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    if (engineDevice && typeof engineDevice.computeCanvasSize === 'function') {
      const sized = engineDevice.computeCanvasSize(window.innerWidth, window.innerHeight, dpr);
      canvas.width = sized.width;
      canvas.height = sized.height;
    } else {
      const clamped = Math.min(dpr, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * clamped));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * clamped));
    }
  };
  resize();
  scope.listen(window, 'resize', resize);

  const weather = new WeatherController({
    timeOfDay: DISTRICT_BOOT.initialTimeOfDay,
    cycleSpeed: 0.35,
    preset: 'clear'
  });

  const uniformData = new Float32Array(12);
  let resources = null;
  let engineDevice = null;
  let graph = null;

  const rebuildGraph = () => {
    const uniformBuffer = engineDevice.createBuffer('district-uniforms', {
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }, uniformData);
    const shader = engineDevice.createShaderModule('district-sky', WGSL_SKY_PREVIEW);
    const bgl = engineDevice.device.createBindGroupLayout({
      label: 'district-bgl',
      entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
    });
    const bindGroup = engineDevice.device.createBindGroup({
      label: 'district-bg',
      layout: bgl,
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
    });
    const pipeline = engineDevice.createRenderPipelineAsyncOrSync('district-sky-pass', {
      label: 'district-pipeline',
      layout: engineDevice.device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
      vertex: { module: shader, entryPoint: 'vs' },
      fragment: { module: shader, entryPoint: 'fs', targets: [{ format: engineDevice.format }] },
      primitive: { topology: 'triangle-list' }
    }, false);
    resources = { uniformBuffer, bindGroup, pipeline };

    if (graph) graph.dispose();
    graph = new RenderGraph(engineDevice);
    graph.addPass({
      id: 'district-preview',
      kind: 'render',
      sideEffect: true,
      execute(ctx) {
        const view = ctx.device.context.getCurrentTexture().createView();
        const timestampWrites = ctx.stamp('district-preview');
        const pass = ctx.encoder.beginRenderPass({
          label: 'district-preview',
          colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.03, g: 0.06, b: 0.12, a: 1.0 } }],
          ...(timestampWrites ? { timestampWrites } : {})
        });
        pass.setPipeline(resources.pipeline);
        pass.setBindGroup(0, resources.bindGroup);
        pass.draw(3);
        pass.end();
      }
    });
  };

  try {
    engineDevice = await openDevice(canvas, {
      label: ${JSON.stringify(title)},
      measure: true,
      requireIndirectFirstInstance: false,
      onLost: () => engineDevice?.restore().catch(err => showWebGPUError(String(err))),
      onRestore: () => rebuildGraph(),
      onError: msg => console.error('[WebGPU]', msg)
    });
  } catch (err) {
    showWebGPUError(err?.message || String(err));
    scope.dispose();
    return;
  }

  rebuildGraph();

  const clock = new FixedClock({ hz: 60 });
  let lastMs = performance.now();
  let elapsed = 0;
  let rafId = 0;
  let disposed = false;

  const tick = nowMs => {
    if (disposed) return;
    const dt = Math.max(0, (nowMs - lastMs) * 0.001);
    lastMs = nowMs;
    clock.advance(dt, step => {
      elapsed += step;
      weather.update(step);
    });

    const w = weather.getWeatherState();
    const s = weather.getSolarState();
    uniformData[0] = elapsed;
    uniformData[1] = canvas.width;
    uniformData[2] = canvas.height;
    uniformData[3] = Math.max(0, s.sunElevation);
    uniformData[4] = s.sunColor[0];
    uniformData[5] = s.sunColor[1];
    uniformData[6] = s.sunColor[2];
    uniformData[7] = w.cloudCover;
    uniformData[8] = s.fogColor[0];
    uniformData[9] = s.fogColor[1];
    uniformData[10] = s.fogColor[2];
    uniformData[11] = w.wetness;
    engineDevice.device.queue.writeBuffer(resources.uniformBuffer, 0, uniformData);

    const encoder = engineDevice.device.createCommandEncoder({ label: 'district-frame' });
    graph.execute(encoder, { width: canvas.width, height: canvas.height, time: elapsed }, null);
    engineDevice.device.queue.submit([encoder.finish()]);

    hud.textContent = ${JSON.stringify(title)} + ' — District (' + s.grade + ', ' + weather.timeOfDay.toFixed(1) + 'h)';
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
  scope.defer(() => {
    disposed = true;
    cancelAnimationFrame(rafId);
    graph?.dispose();
    engineDevice?.dispose();
  });
  scope.listen(window, 'beforeunload', () => scope.dispose(), { once: true });
}

boot();
`;
}

function actionMainJs(title) {
  return `import { FixedClock, Scope } from '@arcforge2/core';
import { openDevice } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import { Input, createMoveLibrary, hit } from '@arcforge2/controller';
import { evaluateCurve } from '@arcforge2/vfx';

// Action starter: Pointer Lock disabled by default for safe automated QA.
// Move definitions match the offline data/actionset.json authoring contract.
const moves = createMoveLibrary();
moves.move(
  'slash-a',
  'Opening Slash',
  36,
  'slashA',
  [[0, 0.0], [10, 0.45], [18, 0.95], [36, 1.0]],
  [[8, 16, 1.2]],
  [hit(10, 18, 2.6, 120, 18, 12, 1.4, 0, 'cut', 1, 0)],
  { cancel: [22, 34] }
);

const VFX_FLASH_CURVE = [
  { t: 0.0, v: 0.0, interp: 'smooth' },
  { t: 0.28, v: 1.0, interp: 'smooth' },
  { t: 1.0, v: 0.0, interp: 'linear' }
];

const WGSL_ARENA = /* wgsl */ \`
struct ActionUniforms {
  time: f32,
  width: f32,
  height: f32,
  flash: f32,
  posX: f32,
  posZ: f32,
  _p0: f32,
  _p1: f32,
};

@group(0) @binding(0) var<uniform> u: ActionUniforms;

@vertex
fn vs(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  return vec4f(pos[vid], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = max(vec2f(u.width, u.height), vec2f(1.0));
  let uv = (pos.xy / res) - vec2f(0.5);
  let target = vec2f(u.posX, u.posZ) * 0.08;
  let d = length(uv - target);
  let ring = smoothstep(0.06, 0.045, d) - smoothstep(0.045, 0.032, d);
  let glow = exp(-d * 10.0) * (0.25 + u.flash * 0.9);
  let base = mix(vec3f(0.04, 0.06, 0.11), vec3f(0.14, 0.18, 0.26), 1.0 - smoothstep(0.15, 0.7, length(uv)));
  let accent = mix(vec3f(0.24, 0.72, 0.98), vec3f(0.98, 0.56, 0.24), u.flash);
  return vec4f(base + accent * (ring + glow), 1.0);
}
\`;

function showWebGPUError(message) {
  let el = document.getElementById('failure');
  if (!el) {
    el = document.createElement('div');
    el.id = 'failure';
    el.className = 'af-banner';
    document.body.appendChild(el);
  }
  el.hidden = false;
  el.textContent = 'WebGPU unavailable: ' + message;
}

async function boot() {
  if (typeof navigator === 'undefined' || !navigator.gpu) {
    showWebGPUError('This browser does not expose navigator.gpu.');
    return;
  }

  const scope = new Scope();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', ${JSON.stringify(title)});
  document.body.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'af-hud';
  document.body.appendChild(hud);

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    if (engineDevice && typeof engineDevice.computeCanvasSize === 'function') {
      const sized = engineDevice.computeCanvasSize(window.innerWidth, window.innerHeight, dpr);
      canvas.width = sized.width;
      canvas.height = sized.height;
    } else {
      const clamped = Math.min(dpr, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * clamped));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * clamped));
    }
  };
  resize();
  scope.listen(window, 'resize', resize);

  const input = new Input({ allowPointerLock: false });
  const player = { x: 0, z: 0, attackTick: -1 };
  const uniformData = new Float32Array(8);
  let resources = null;
  let engineDevice = null;
  let graph = null;

  const rebuildGraph = () => {
    const uniformBuffer = engineDevice.createBuffer('action-uniforms', {
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }, uniformData);
    const shader = engineDevice.createShaderModule('action-arena', WGSL_ARENA);
    const bgl = engineDevice.device.createBindGroupLayout({
      label: 'action-bgl',
      entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
    });
    const bindGroup = engineDevice.device.createBindGroup({
      label: 'action-bg',
      layout: bgl,
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
    });
    const pipeline = engineDevice.createRenderPipelineAsyncOrSync('action-arena-pass', {
      label: 'action-pipeline',
      layout: engineDevice.device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
      vertex: { module: shader, entryPoint: 'vs' },
      fragment: { module: shader, entryPoint: 'fs', targets: [{ format: engineDevice.format }] },
      primitive: { topology: 'triangle-list' }
    }, false);
    resources = { uniformBuffer, bindGroup, pipeline };

    if (graph) graph.dispose();
    graph = new RenderGraph(engineDevice);
    graph.addPass({
      id: 'action-arena',
      kind: 'render',
      sideEffect: true,
      execute(ctx) {
        const view = ctx.device.context.getCurrentTexture().createView();
        const pass = ctx.encoder.beginRenderPass({
          label: 'action-arena',
          colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.03, g: 0.05, b: 0.09, a: 1.0 } }]
        });
        pass.setPipeline(resources.pipeline);
        pass.setBindGroup(0, resources.bindGroup);
        pass.draw(3);
        pass.end();
      }
    });
  };

  try {
    engineDevice = await openDevice(canvas, {
      label: ${JSON.stringify(title)},
      measure: true,
      requireIndirectFirstInstance: false,
      onLost: () => engineDevice?.restore().catch(err => showWebGPUError(String(err))),
      onRestore: () => rebuildGraph(),
      onError: msg => console.error('[WebGPU]', msg)
    });
  } catch (err) {
    showWebGPUError(err?.message || String(err));
    input.dispose();
    scope.dispose();
    return;
  }

  rebuildGraph();

  const onTriggerAttack = e => {
    if (e.code === 'Space' || e.code === 'KeyJ') {
      player.attackTick = 0;
    }
  };
  scope.listen(window, 'keydown', onTriggerAttack);

  const clock = new FixedClock({ hz: 60 });
  let lastMs = performance.now();
  let elapsed = 0;
  let rafId = 0;
  let disposed = false;

  const tick = nowMs => {
    if (disposed) return;
    const dt = Math.max(0, (nowMs - lastMs) * 0.001);
    lastMs = nowMs;
    clock.advance(dt, step => {
      elapsed += step;
      if (player.attackTick >= 0) {
        player.attackTick++;
        if (player.attackTick > 36) player.attackTick = -1;
      }
    });

    const flash = player.attackTick >= 0
      ? evaluateCurve(VFX_FLASH_CURVE, player.attackTick / 36, 0)
      : 0.15 + 0.15 * Math.sin(elapsed * 2.0);

    uniformData[0] = elapsed;
    uniformData[1] = canvas.width;
    uniformData[2] = canvas.height;
    uniformData[3] = flash;
    uniformData[4] = Math.sin(elapsed * 0.7) * 0.6;
    uniformData[5] = Math.cos(elapsed * 0.5) * 0.4;
    engineDevice.device.queue.writeBuffer(resources.uniformBuffer, 0, uniformData);

    const encoder = engineDevice.device.createCommandEncoder({ label: 'action-frame' });
    graph.execute(encoder, { width: canvas.width, height: canvas.height, time: elapsed }, null);
    engineDevice.device.queue.submit([encoder.finish()]);

    hud.textContent = ${JSON.stringify(title)} + ' — Action Starter (Space/J: slash-a, PointerLock: off)';
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
  scope.defer(() => {
    disposed = true;
    cancelAnimationFrame(rafId);
    input.dispose();
    graph?.dispose();
    engineDevice?.dispose();
  });
  scope.listen(window, 'beforeunload', () => scope.dispose(), { once: true });
}

boot();
`;
}

function writeDistrictDataFiles(target, projectTitle) {
  const dataDir = path.join(target, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, 'design-intent.json'),
    JSON.stringify({
      schemaVersion: '1.0',
      project: projectTitle,
      seed: 20260101,
      theme: 'harbor-market',
      zones: [
        { id: 'plaza-central', role: 'plaza', density: 0.35 },
        { id: 'street-north', role: 'commercial', density: 0.75, minShops: 3, requireWalkIn: true }
      ]
    }, null, 2) + '\n'
  );
  fs.writeFileSync(
    path.join(dataDir, 'district.json'),
    JSON.stringify({
      schemaVersion: '1.0',
      id: 'starter-district',
      seed: 20260101,
      bounds: { min: [-40, 0, -40], max: [40, 20, 40] },
      roads: [
        { id: 'main-avenue', width: 8, points: [[-36, 0], [36, 0]] }
      ],
      shops: [
        { id: 'shop-bakery', parcel: 'north-a', walkIn: true, footprint: [-24, -18, 12, 10] },
        { id: 'shop-books', parcel: 'north-b', walkIn: false, footprint: [-6, -18, 12, 10] },
        { id: 'shop-cafe', parcel: 'north-c', walkIn: false, footprint: [12, -18, 12, 10] }
      ],
      locks: [],
      overrides: []
    }, null, 2) + '\n'
  );
}

function writeActionDataFiles(target, projectTitle) {
  const dataDir = path.join(target, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, 'actionset.json'),
    JSON.stringify({
      schemaVersion: '1.0',
      id: 'starter-actionset',
      title: projectTitle,
      rigProfiles: [
        { id: 'rig-compact', height: 1.62 },
        { id: 'rig-tall', height: 1.88 }
      ],
      states: ['move', 'attack', 'hit-react', 'dodge'],
      moves: [
        {
          id: 'slash-a',
          durationTicks: 36,
          cancelWindows: [{ start: 22, end: 34, allow: ['dodge', 'attack'] }],
          events: [{ tick: 10, type: 'vfx.trail.start' }, { tick: 18, type: 'vfx.trail.end' }]
        }
      ]
    }, null, 2) + '\n'
  );
}

export function createProject(dest, options = {}) {
  const { template = 'blank', id, title, pin = false } = options;
  if (!dest) {
    return envelope('create', {
      ok: false,
      errors: [diagnostic('MISSING_DIR', 'Target directory is required', { hint: 'arcforge2 create <dir> --template blank|webgpu|district|action' })]
    });
  }
  const tpl = BUILTIN_TEMPLATES.find(t => t.name === template);
  if (!tpl) {
    return envelope('create', {
      ok: false,
      errors: [diagnostic('UNKNOWN_TEMPLATE', `Unknown template "${template}"`, { hint: `Available: ${BUILTIN_TEMPLATES.map(t => t.name).join(', ')}` })]
    });
  }

  const target = path.resolve(dest);
  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    return envelope('create', {
      ok: false,
      errors: [diagnostic('DIR_EXISTS', `Directory already exists and is not empty: ${target}`)]
    });
  }

  const dirName = path.basename(target);
  const slug = dirName.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 45) || 'app';
  const projectTitle = (title && title.trim()) || dirName;
  const projectId = id || `app-${slug}-${sha256(target).slice(0, 8)}`;
  if (!/^[a-z][a-z0-9._-]{0,79}$/.test(projectId)) {
    return envelope('create', {
      ok: false,
      errors: [diagnostic('INVALID_ID', `Invalid project id "${projectId}"`)]
    });
  }

  const engineRange = `${pin ? '' : '^'}${ENGINE_VERSION}`;
  const manifest = {
    id: projectId,
    title: projectTitle,
    template,
    entry: 'src/main.js',
    engine: engineRange,
    output: `${projectId}.html`,
    strictWebGPU: true
  };

  let mainSource;
  if (template === 'district') mainSource = districtMainJs(projectTitle);
  else if (template === 'action') mainSource = actionMainJs(projectTitle);
  else mainSource = blankMainJs(projectTitle, template);

  fs.mkdirSync(path.join(target, 'src'), { recursive: true });
  fs.writeFileSync(path.join(target, 'project.json'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(target, 'index.html'), BASE_INDEX_HTML(projectTitle));
  fs.writeFileSync(path.join(target, 'src', 'main.js'), mainSource);

  if (template === 'district') writeDistrictDataFiles(target, projectTitle);
  if (template === 'action') writeActionDataFiles(target, projectTitle);

  fs.writeFileSync(
    path.join(target, 'README.md'),
    [
      `# ${projectTitle}`,
      '',
      `Standalone ArcForge 2.1 WebGPU-only project (template: \`${template}\`, engine: \`${engineRange}\`).`,
      '',
      '## Commands',
      '',
      '```bash',
      'arcforge2 check .',
      'arcforge2 build . --gzip',
      'arcforge2 build . --lzma',
      '```',
      '',
      'This project contains zero absolute engine paths, zero authoring SDK imports in runtime code, and zero WebGL2 fallback code.',
      ''
    ].join('\n')
  );

  return envelope('create', {
    ok: true,
    data: {
      dir: target,
      template,
      manifest
    }
  });
}
