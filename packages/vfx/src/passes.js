/**
 * RenderGraph PassNode factories and composed VfxStack helper for @arcforge2/vfx.
 * Integrates NativeEffects, TyreSpray, CombatParticles, SlashTrail, SkinWake, and Footfalls
 * with explicit `main` / `distortion` / `depth` / `direct` resource declarations.
 */

import { NativeEffects } from './effects/webgpu.js';
import { createTyreSpray } from './spray/index.js';
import { CombatParticles } from './combat/particles.js';
import { SlashTrail } from './combat/trail.js';
import { SkinWake } from './combat/skin-wake.js';
import { Footfalls } from './combat/steps.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

function resolveTargets(ctx, opts) {
  if (typeof opts.getTargets === 'function') return opts.getTargets(ctx);
  return {
    main: ctx.getView?.('main') ?? ctx.getTexture?.('main'),
    distortion: ctx.getView?.('distortion') ?? ctx.getTexture?.('distortion'),
    depth: ctx.getView?.('depth') ?? ctx.getTexture?.('depth'),
    direct: ctx.getView?.('direct') ?? ctx.getTexture?.('direct'),
  };
}

/**
 * Create a RenderGraph PassNode wrapping NativeEffects (GPU particles, ribbons, heat distortion).
 * @param {NativeEffects} nativeEffects
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createNativeEffectsPass(nativeEffects, opts = {}) {
  return {
    id: opts.id ?? 'vfx-native-effects',
    kind: 'render',
    reads: opts.reads ?? ['depth'],
    writes: opts.writes ?? ['main', 'distortion'],
    creates: opts.creates ?? {
      distortion: {
        width: (s) => s.width,
        height: (s) => s.height,
        format: 'rg16float',
        usage: USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_SRC,
      },
    },
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      const fx = typeof opts.getEffects === 'function' ? opts.getEffects(ctx) : opts.effects;
      nativeEffects.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, fx);
    },
    dispose() {
      if (opts.own !== false) nativeEffects.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode wrapping TyreSpray wet-road film and ballistic splashes.
 * @param {ReturnType<typeof createTyreSpray>} tyreSpray
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createTyreSprayPass(tyreSpray, opts = {}) {
  return {
    id: opts.id ?? 'vfx-tyre-spray',
    kind: 'render',
    reads: opts.reads ?? ['direct', 'depth'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug && frame?.settings?.spray !== false),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      const actor = typeof opts.getActor === 'function' ? opts.getActor(ctx) : opts.actor;
      tyreSpray.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, ctx.world, actor);
    },
    dispose() {
      if (opts.own !== false) tyreSpray.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode wrapping the WGSL 10-type CombatParticles system.
 * @param {CombatParticles} combatParticles
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createCombatParticlesPass(combatParticles, opts = {}) {
  return {
    id: opts.id ?? 'vfx-combat-particles',
    kind: 'render',
    reads: opts.reads ?? ['depth'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      const time = typeof opts.getTime === 'function' ? opts.getTime(ctx) : ctx.frame?.time ?? 0;
      combatParticles.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, time);
    },
    dispose() {
      if (opts.own !== false) combatParticles.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode wrapping the WGSL dual-layer SlashTrail + instanced motes.
 * @param {SlashTrail} slashTrail
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createSlashTrailPass(slashTrail, opts = {}) {
  return {
    id: opts.id ?? 'vfx-slash-trail',
    kind: 'render',
    reads: opts.reads ?? ['depth'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      slashTrail.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer);
    },
    dispose() {
      if (opts.own !== false) slashTrail.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode wrapping the WGSL SkinWake silhouette afterimage pass.
 * @param {SkinWake} skinWake
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createSkinWakePass(skinWake, opts = {}) {
  return {
    id: opts.id ?? 'vfx-skin-wake',
    kind: 'render',
    reads: opts.reads ?? ['depth'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      const meshes = typeof opts.getMeshes === 'function' ? opts.getMeshes(ctx) : opts.meshes ?? null;
      skinWake.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, meshes);
    },
    dispose() {
      if (opts.own !== false) skinWake.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode wrapping the WGSL Footfalls dust burst pass.
 * @param {Footfalls} footfalls
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createFootfallsPass(footfalls, opts = {}) {
  return {
    id: opts.id ?? 'vfx-footfalls',
    kind: 'render',
    reads: opts.reads ?? ['depth'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => !frame?.settings?.debug),
    execute(ctx) {
      const targets = resolveTargets(ctx, opts);
      const time = typeof opts.getTime === 'function' ? opts.getTime(ctx) : ctx.frame?.time ?? 0;
      footfalls.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, time);
    },
    dispose() {
      if (opts.own !== false) footfalls.dispose?.();
    },
  };
}

/**
 * Create a managed VFX stack bundling all WebGPU VFX subsystems with shared ResourceTracker,
 * unified `resize()`, `restore()` (for device.lost recovery), and idempotent `dispose()`.
 * @param {GPUDevice} device
 * @param {object} [opts]
 * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
 * @param {string} [opts.scope='vfx']
 * @param {number} [opts.maxTraffic=3]
 * @param {Record<string, ReadonlyArray<number>>} [opts.axles]
 * @param {number} [opts.combatCapacity=3072]
 * @param {number} [opts.maxArcs=4]
 * @param {number} [opts.jointCount=64]
 * @param {number} [opts.footfallCapacity=18]
 */
export function createVfxStack(device, opts = {}) {
  const shared = { tracker: opts.tracker ?? null, scope: opts.scope ?? 'vfx' };
  const nativeEffects = new NativeEffects(device, shared);
  const tyreSpray = createTyreSpray(device, { ...shared, maxTraffic: opts.maxTraffic, axles: opts.axles });
  const combatParticles = new CombatParticles(device, { ...shared, capacity: opts.combatCapacity });
  const slashTrail = new SlashTrail(device, { ...shared, maxArcs: opts.maxArcs });
  const skinWake = new SkinWake(device, { ...shared, jointCount: opts.jointCount });
  const footfalls = new Footfalls(device, { ...shared, capacity: opts.footfallCapacity });

  const all = [nativeEffects, tyreSpray, combatParticles, slashTrail, skinWake, footfalls];

  return {
    nativeEffects,
    tyreSpray,
    combatParticles,
    slashTrail,
    skinWake,
    footfalls,
    resize(targets, frame) {
      for (const s of all) s.resize(targets, frame);
    },
    restore(newDevice, targets = null, frame = null) {
      for (const s of all) s.restore(newDevice, targets, frame);
    },
    dispose() {
      for (const s of all) s.dispose();
    },
    stats() {
      return {
        nativeEffects: nativeEffects.stats(),
        tyreSpray: tyreSpray.stats(),
        combatParticles: combatParticles.stats(),
        slashTrail: slashTrail.stats(),
        skinWake: skinWake.stats(),
        footfalls: footfalls.stats(),
      };
    },
  };
}
