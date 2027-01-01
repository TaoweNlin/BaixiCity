/**
 * RenderGraph PassNode factories for @arcforge2/water.
 */

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

/**
 * Create a RenderGraph PassNode for planar water / rear-view reflection rendering.
 * @param {import('./water-plane.js').WaterPlane} waterPlane
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createWaterPlanePass(waterPlane, opts = {}) {
  const rtUsage = USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_SRC;
  return {
    id: opts.id ?? 'water-planar',
    kind: 'render',
    reads: opts.reads ?? ['skyLut', 'shadowMap'],
    writes: opts.writes,
    creates: opts.creates ?? {
      waterReflect: {
        width: (s) => Math.max(1, s.width >> 1),
        height: (s) => Math.max(1, s.height >> 1),
        format: 'rgba16float',
        usage: rtUsage,
      },
    },
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => frame?.quality !== 'low' && frame?.settings?.reflections !== false),
    execute(ctx) {
      const targets = opts.getTargets?.(ctx) ?? {
        waterPlane: ctx.getView('waterReflect'),
        waterClip: opts.getDepthView?.(ctx) ?? ctx.getView('waterClip'),
      };
      if (opts.prepare !== false && typeof waterPlane.prepare === 'function') {
        waterPlane.prepare(ctx.frame, ctx.world);
      }
      const streams = opts.getStreams?.(ctx) ?? ctx.frame?.streams;
      waterPlane.encode(ctx.encoder, targets, ctx.device?.timer, streams);
    },
    resize(size, device) {
      const targets = opts.resizeTargets?.(size, device);
      if (targets) waterPlane.resize(targets, { quality: opts.quality ?? 'medium' });
    },
    dispose() {
      if (opts.own !== false) waterPlane.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode for the local panoramic radiance probe cache.
 * @param {ReturnType<typeof import('./radiance/index.js').createRadiance>} radiance
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createRadiancePass(radiance, opts = {}) {
  const rwUsage =
    USAGE_TEX.RENDER_ATTACHMENT |
    USAGE_TEX.TEXTURE_BINDING |
    USAGE_TEX.COPY_SRC |
    USAGE_TEX.STORAGE_BINDING;
  return {
    id: opts.id ?? 'radiance-probes',
    kind: 'compute',
    reads: opts.reads ?? ['skyLut', 'normal', 'depth'],
    writes: opts.writes,
    creates: opts.creates ?? {
      radiance: {
        width: (s) => s.width,
        height: (s) => s.height,
        format: 'rgba16float',
        usage: rwUsage,
      },
    },
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => frame?.settings?.reflections !== false && frame?.settings?.localReflections !== false),
    execute(ctx) {
      if (opts.update !== false && typeof radiance.update === 'function') {
        radiance.update(ctx.frame, ctx.world);
      }
      const targets = opts.getTargets?.(ctx) ?? {
        base: ctx.getView('base'),
        normal: ctx.getView('normal'),
        emission: ctx.getView('emission'),
        depth: ctx.getView('depth'),
      };
      radiance.encode(ctx.encoder, ctx.frame, targets, ctx.device?.timer);
    },
    dispose() {
      if (opts.own !== false) radiance.dispose?.();
    },
  };
}

/**
 * Create a RenderGraph PassNode for hierarchical SSR tracing and reflection compositing.
 * @param {import('./reflections.js').Gloss} gloss
 * @param {object} [opts]
 * @returns {import('@arcforge2/render-graph').PassNode}
 */
export function createReflectionsPass(gloss, opts = {}) {
  return {
    id: opts.id ?? 'reflections',
    kind: 'compute',
    reads: opts.reads ?? ['direct', 'indirect', 'normal', 'depth', 'radiance', 'waterReflect'],
    writes: opts.writes ?? ['main'],
    sideEffect: opts.sideEffect ?? false,
    enabled: opts.enabled ?? ((frame) => frame?.settings?.reflections !== false),
    execute(ctx) {
      const targets = opts.getTargets?.(ctx) ?? {
        w: ctx.frame?.size?.width ?? ctx.frame?.width ?? 1,
        h: ctx.frame?.size?.height ?? ctx.frame?.height ?? 1,
        shadedTex: ctx.getTexture('shaded') ?? ctx.getTexture('direct'),
        mainTex: ctx.getTexture('main'),
      };
      gloss.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer);
    },
    dispose() {
      if (opts.own !== false) gloss.dispose?.();
    },
  };
}
