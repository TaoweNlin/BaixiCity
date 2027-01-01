import { FixedClock, Scope } from '@arcforge2/core';
import { openDevice } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';

const PROCEDURAL_WGSL = /* wgsl */ `
struct SceneUniforms {
  time: f32,
  width: f32,
  height: f32,
  _pad: f32,
};

@group(0) @binding(0) var<uniform> scene: SceneUniforms;

@vertex
fn vs(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4f {
  var positions = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  return vec4f(positions[vid], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) fragPos: vec4f) -> @location(0) vec4f {
  let res = max(vec2f(scene.width, scene.height), vec2f(1.0));
  let uv = fragPos.xy / res;
  let p = (uv - vec2f(0.5)) * vec2f(res.x / res.y, 1.0);
  let rings = 0.5 + 0.5 * sin(length(p) * 14.0 - scene.time * 2.2);
  let horizon = smoothstep(-0.35, 0.55, p.y);
  let sky = mix(vec3f(0.03, 0.07, 0.14), vec3f(0.11, 0.28, 0.44), horizon);
  let glow = vec3f(0.16, 0.72, 0.68) * rings * (1.0 - smoothstep(0.0, 0.85, length(p)));
  return vec4f(sky + glow * 0.42, 1.0);
}
`;

function ensureStyles() {
  if (document.getElementById('af-blank-style')) return;
  const style = document.createElement('style');
  style.id = 'af-blank-style';
  style.textContent = [
    'html,body{margin:0;height:100%;background:#091322;color:#e2e8f0;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}',
    'canvas{display:block;width:100vw;height:100vh}',
    '.af-banner{position:fixed;inset:16px;max-width:520px;height:fit-content;margin:auto;padding:24px;background:rgba(15,23,42,0.94);border:1px solid #334155;border-radius:12px;line-height:1.5}',
    '.af-hud{position:fixed;top:12px;left:12px;padding:6px 10px;font-size:12px;background:rgba(9,19,34,0.72);border:1px solid rgba(148,163,184,0.25);border-radius:6px;pointer-events:none}'
  ].join('\n');
  document.head.appendChild(style);
}

function showMissingWebGPUBanner(message) {
  let banner = document.getElementById('failure');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'failure';
    banner.className = 'af-banner';
    document.body.appendChild(banner);
  }
  banner.hidden = false;
  banner.textContent = `WebGPU unavailable: ${message}`;
}

function createPassResources(engineDevice, uniformData) {
  const uniformBuffer = engineDevice.createBuffer(
    'blank/uniforms',
    {
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    },
    uniformData
  );

  const shaderModule = engineDevice.createShaderModule('blank/procedural', PROCEDURAL_WGSL);
  const bindGroupLayout = engineDevice.device.createBindGroupLayout({
    label: 'blank/bgl',
    entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
  });
  const bindGroup = engineDevice.device.createBindGroup({
    label: 'blank/bg',
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
  });
  const pipeline = engineDevice.createRenderPipelineAsyncOrSync(
    'blank/procedural-pass',
    {
      label: 'blank/pipeline',
      layout: engineDevice.device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
      vertex: { module: shaderModule, entryPoint: 'vs' },
      fragment: { module: shaderModule, entryPoint: 'fs', targets: [{ format: engineDevice.format }] },
      primitive: { topology: 'triangle-list' }
    },
    false
  );

  return { uniformBuffer, bindGroup, pipeline };
}

async function main() {
  ensureStyles();

  if (typeof navigator === 'undefined' || !navigator.gpu) {
    showMissingWebGPUBanner('This browser does not expose navigator.gpu. Open in a WebGPU-capable browser with hardware acceleration enabled.');
    return;
  }

  const scope = new Scope();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'ArcForge2 Blank WebGPU Canvas');
  document.body.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'af-hud';
  hud.textContent = 'ArcForge2 Blank — WebGPU';
  document.body.appendChild(hud);

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  };
  resize();
  scope.listen(window, 'resize', resize);

  const uniformData = new Float32Array(4);
  let engineDevice = null;
  let graph = null;
  let resources = null;

  const rebuildPipeline = () => {
    resources = createPassResources(engineDevice, uniformData);
    graph?.dispose();
    graph = new RenderGraph(engineDevice);
    graph.addPass({
      id: 'procedural-background',
      kind: 'render',
      sideEffect: true,
      execute(ctx) {
        const view = ctx.device.context.getCurrentTexture().createView();
        const timestampWrites = ctx.stamp('procedural-background');
        const pass = ctx.encoder.beginRenderPass({
          label: 'procedural-background',
          colorAttachments: [{
            view,
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: { r: 0.02, g: 0.05, b: 0.1, a: 1.0 }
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
      label: 'arcforge2/blank',
      measure: true,
      requireIndirectFirstInstance: false,
      onLost: info => {
        hud.textContent = `ArcForge2 Blank — Device lost (${info?.reason || 'unknown'}), restoring...`;
        engineDevice?.restore().catch(err => showMissingWebGPUBanner(err?.message || String(err)));
      },
      onRestore: () => {
        rebuildPipeline();
        hud.textContent = 'ArcForge2 Blank — WebGPU restored';
      },
      onError: message => console.error('[ArcForge2 WebGPU]', message)
    });
  } catch (err) {
    showMissingWebGPUBanner(err?.message || String(err));
    scope.dispose();
    return;
  }

  rebuildPipeline();

  const clock = new FixedClock({ hz: 60 });
  let lastMs = performance.now();
  let elapsed = 0;
  let rafId = 0;
  let disposed = false;

  const frame = nowMs => {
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
    const encoder = engineDevice.device.createCommandEncoder({ label: 'blank/frame' });
    graph.execute(encoder, { width: canvas.width, height: canvas.height, time: elapsed }, null);
    const finishTimer = engineDevice.timer.finish(encoder);
    engineDevice.device.queue.submit([encoder.finish()]);
    finishTimer?.();

    const snap = typeof engineDevice.timer.snapshot === 'function' ? engineDevice.timer.snapshot() : null;
    if (snap && typeof snap.totalMs === 'number') {
      hud.textContent = `ArcForge2 Blank — WebGPU | GPU ${snap.totalMs.toFixed(2)} ms`;
    }

    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);
  scope.defer(() => {
    disposed = true;
    cancelAnimationFrame(rafId);
    graph?.dispose();
    engineDevice?.dispose();
  });
  scope.listen(window, 'beforeunload', () => scope.dispose(), { once: true });
}

main();
