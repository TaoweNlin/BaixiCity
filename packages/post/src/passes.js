/**
 * RenderGraph PassNode factories and composed PostStack helper for @arcforge2/post.
 */

import { ScreenLight } from './screen.js';
import { Temporal } from './temporal.js';
import { Display } from './display.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

/**
 * Create a RenderGraph PassNode for ScreenLight (DepthRange + GTAO + SSGI + contact shadow).
 * @param {ScreenLight} screenLight
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createScreenLightPass(screenLight, opts = {}) {
  const rwUsage =
    USAGE_TEX.RENDER_ATTACHMENT |
    USAGE_TEX.TEXTURE_BINDING |
    USAGE_TEX.COPY_SRC |
    USAGE_TEX.STORAGE_BINDING |
    USAGE_TEX.COPY_DST;
  return {
    id: opts.id ?? 'screen-light',
    kind: 'compute',
    reads: opts.reads ?? ['direct', 'indirect', 'normal', 'depth'],
    writes: opts.writes,
    creates: opts.creates ?? {
      main: {
        width: (s) => s.width,
        height: (s) => s.height,
        format: 'rgba16float',
        usage: rwUsage,
      },
    },
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled,
    execute(ctx) {
      const targets = opts.getTargets?.(ctx) ?? {
        w: ctx.frame?.size?.width ?? ctx.frame?.width ?? 1,
        h: ctx.frame?.size?.height ?? ctx.frame?.height ?? 1,
        directTex: ctx.getTexture('direct'),
        mainTex: ctx.getTexture('main'),
      };
      screenLight.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer);
    },
    dispose() {
      if (opts.own !== false) screenLight.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode for Temporal Anti-Aliasing (TAA).
 * @param {Temporal} temporal
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createTemporalPass(temporal, opts = {}) {
  const rwUsage =
    USAGE_TEX.RENDER_ATTACHMENT |
    USAGE_TEX.TEXTURE_BINDING |
    USAGE_TEX.COPY_SRC |
    USAGE_TEX.STORAGE_BINDING;
  return {
    id: opts.id ?? 'temporal',
    kind: 'compute',
    reads: opts.reads ?? ['main', 'flow', 'depth'],
    writes: opts.writes,
    creates: opts.creates ?? {
      resolved: {
        width: (s) => s.width,
        height: (s) => s.height,
        format: 'rgba16float',
        usage: rwUsage,
      },
    },
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => frame?.settings?.taa !== false),
    execute(ctx) {
      const targets = opts.getTargets?.(ctx) ?? {
        w: ctx.frame?.size?.width ?? ctx.frame?.width ?? 1,
        h: ctx.frame?.size?.height ?? ctx.frame?.height ?? 1,
      };
      const idx = temporal.encode(ctx.encoder, targets, ctx.device?.timer, ctx.frame);
      if (opts.onResult) opts.onResult(idx, ctx);
    },
    dispose() {
      if (opts.own !== false) temporal.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode for Display (Bloom + Meter + DoF + MotionBlur + Rush + LUT + RCAS + Debug).
 * Marked `sideEffect: true` so dead-pass culling never removes the swapchain output.
 * @param {Display} display
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createDisplayPass(display, opts = {}) {
  return {
    id: opts.id ?? 'display',
    kind: 'render',
    reads: opts.reads ?? ['resolved'],
    writes: opts.writes,
    sideEffect: opts.sideEffect ?? true,
    enabled: opts.enabled,
    execute(ctx) {
      const targets = opts.getTargets?.(ctx) ?? {
        w: ctx.frame?.size?.width ?? ctx.frame?.width ?? 1,
        h: ctx.frame?.size?.height ?? ctx.frame?.height ?? 1,
      };
      const canvasView = opts.getCanvasView?.(ctx) ?? ctx.frame?.canvasView ?? null;
      const current = opts.getCurrentIndex?.(ctx) ?? ctx.frame?.temporalIndex ?? 0;
      display.encode(ctx.encoder, targets, canvasView, ctx.device?.timer, ctx.frame, current);
    },
    dispose() {
      if (opts.own !== false) display.dispose?.();
    },
  };
}

/**
 * Construct and wire the complete @arcforge2/post stack (ScreenLight + Temporal + Display).
 * Tracks all allocations in ResourceTracker, wires DebugInspector, and supports
 * device.lost restore() and idempotent dispose().
 */
export function createPostStack(engineOrDevice, format, bank, options = {}) {
  const screenLight = new ScreenLight(engineOrDevice, bank, {
    gloss: options.gloss,
    ownGloss: options.ownGloss,
    wgslChunks: options.wgslChunks,
  });
  const temporal = new Temporal(engineOrDevice, bank, {
    wgslChunks: options.wgslChunks,
  });
  const display = new Display(engineOrDevice, format, bank, {
    inspector: options.inspector,
    resources: options.resources ?? engineOrDevice?.resources ?? null,
    lutSize: options.lutSize,
    profiles: options.profiles,
    wgslChunks: options.wgslChunks,
    scope: options.scope ?? 'post',
  });

  let lastTemporalIndex = 0;

  const screenLightPass = createScreenLightPass(screenLight, {
    ...(options.screenLightPass || {}),
    own: false,
  });
  const temporalPass = createTemporalPass(temporal, {
    ...(options.temporalPass || {}),
    onResult: (idx) => {
      lastTemporalIndex = idx;
    },
    own: false,
  });
  const displayPass = createDisplayPass(display, {
    ...(options.displayPass || {}),
    getCurrentIndex: () => lastTemporalIndex,
    own: false,
  });

  return {
    screenLight,
    temporal,
    display,
    passes: {
      screenLight: screenLightPass,
      temporal: temporalPass,
      display: displayPass,
    },
    register(graph) {
      graph.addPass(screenLightPass);
      graph.addPass(temporalPass);
      graph.addPass(displayPass);
      return graph;
    },
    setDebugInspector(inspector) {
      display.setDebugInspector(inspector);
    },
    resize(t, f, sky, probe, enclosure) {
      screenLight.resize(t, f, sky, probe, enclosure);
      temporal.resize(t, f);
      display.resize(t, f);
    },
    restore(nextEngineOrDevice, nextFormat = format) {
      screenLight.restore(nextEngineOrDevice);
      temporal.restore(nextEngineOrDevice);
      display.restore(nextEngineOrDevice, nextFormat);
      lastTemporalIndex = 0;
    },
    dispose() {
      display.dispose();
      temporal.dispose();
      screenLight.dispose();
    },
  };
}
