/**
 * RenderGraph PassNode factories for @arcforge2/lighting.
 * Match the standard DEFAULT_PASS_IDS from @arcforge2/render-graph.
 */

/**
 * Create a RenderGraph PassNode for static world SolarMap baking.
 * @param {import('./solar-map.js').SolarMap} solarMap
 * @param {{ id?: string, streams?: any, getTargets?: () => any, enabled?: (frame: any) => boolean }} [opts]
 */
export function createSolarMapPass(solarMap, opts = {}) {
  return {
    id: opts.id ?? 'solar-map',
    kind: 'render',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? [],
    writes: opts.writes ?? ['solarMap'],
    enabled: opts.enabled ?? ((frame) => frame.flags?.shadows !== false),
    execute(ctx) {
      const streams = typeof opts.getStreams === 'function' ? opts.getStreams(ctx) : opts.streams ?? null;
      solarMap.encode(ctx.encoder, streams, ctx.frame, ctx.world);
    },
    dispose() {
      if (opts.ownsResource) solarMap.dispose();
    },
  };
}

/**
 * Create a RenderGraph PassNode for dynamic 3-cascade CSM shadow rendering.
 * @param {{ id?: string, renderCascades: (ctx: any) => void, enabled?: (frame: any) => boolean }} opts
 */
export function createShadowCascadePass(opts = {}) {
  const renderCascades = opts.renderCascades ?? (() => {});
  return {
    id: opts.id ?? 'shadow-csm',
    kind: 'render',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? [],
    writes: opts.writes ?? ['shadowMap'],
    enabled: opts.enabled ?? ((frame) => frame.flags?.shadows !== false),
    execute(ctx) {
      renderCascades(ctx);
    },
    dispose: opts.dispose,
  };
}

/**
 * Create a RenderGraph PassNode for tiled light culling + direct/LTC/skyline deferred lighting.
 * @param {import('./lighting.js').DirectLight} directLight
 * @param {{ id?: string, getTargets?: (ctx: any) => any, getSky?: (ctx: any) => any, getPairs?: (ctx: any) => any[], enabled?: (frame: any) => boolean }} [opts]
 */
export function createDirectLightingPass(directLight, opts = {}) {
  return {
    id: opts.id ?? 'direct-light',
    kind: 'compute',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? ['base', 'normal', 'emission', 'depth', 'shadowMap', 'skyLut'],
    writes: opts.writes ?? ['direct', 'indirect'],
    enabled: opts.enabled,
    execute(ctx) {
      const pairs = typeof opts.getPairs === 'function' ? opts.getPairs(ctx) : opts.pairs ?? [];
      directLight.update(ctx.frame, ctx.world, pairs);
      directLight.bake(ctx.encoder, ctx.frame, ctx.device?.timer, ctx.world);
      const targets = typeof opts.getTargets === 'function'
        ? opts.getTargets(ctx)
        : opts.targets ?? {
            w: ctx.frame.size?.width ?? 1,
            h: ctx.frame.size?.height ?? 1,
            base: ctx.getView('base'),
            normal: ctx.getView('normal'),
            emission: ctx.getView('emission'),
            depth: ctx.getView('depth'),
            direct: ctx.getView('direct'),
            indirect: ctx.getView('indirect'),
          };
      directLight.encode(ctx.encoder, targets, ctx.device?.timer);
    },
    resize(size, device) {
      if (typeof opts.onResize === 'function') opts.onResize(size, device, directLight);
    },
    dispose() {
      if (opts.ownsResource) directLight.dispose();
    },
  };
}

/**
 * Create a RenderGraph PassNode for toroidal Irradiance GI probe tracing & gather.
 * @param {ReturnType<import('./irradiance/index.js').createIrradiance>} irradiance
 * @param {{ id?: string, getTargets?: (ctx: any) => any, enabled?: (frame: any) => boolean }} [opts]
 */
export function createIrradiancePass(irradiance, opts = {}) {
  return {
    id: opts.id ?? 'irradiance-gi',
    kind: 'compute',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? ['base', 'normal', 'depth', 'skyLut'],
    writes: opts.writes ?? ['indirect'],
    enabled: opts.enabled ?? ((frame) => frame.flags?.gi !== false),
    execute(ctx) {
      irradiance.update(ctx.frame, ctx.world);
      const targets = typeof opts.getTargets === 'function' ? opts.getTargets(ctx) : opts.targets ?? null;
      irradiance.encode(ctx.encoder, ctx.frame, targets, ctx.device?.timer);
    },
    dispose() {
      if (opts.ownsResource) irradiance.dispose();
    },
  };
}

/**
 * Create a RenderGraph PassNode for articulated foot capsule contact occlusion.
 * @param {import('./contact.js').ContactLight} contactLight
 * @param {{ id?: string, getMeshes?: (ctx: any) => any[], getTargets?: (ctx: any) => any, enabled?: (frame: any) => boolean }} [opts]
 */
export function createContactShadowPass(contactLight, opts = {}) {
  return {
    id: opts.id ?? 'contact-ao',
    kind: 'render',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? ['depth', 'normal'],
    writes: opts.writes ?? ['main'],
    enabled: opts.enabled ?? ((frame) => frame.flags?.ao !== false),
    execute(ctx) {
      const meshes = typeof opts.getMeshes === 'function' ? opts.getMeshes(ctx) : opts.meshes ?? [];
      const targets = typeof opts.getTargets === 'function'
        ? opts.getTargets(ctx)
        : opts.targets ?? { main: ctx.getView('main'), depth: ctx.getView('depth'), normal: ctx.getView('normal') };
      contactLight.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer, meshes);
    },
    dispose() {
      if (opts.ownsResource) contactLight.dispose();
    },
  };
}
