/**
 * Default 19-step pass scaffold matching the exact execution order of lab17-i18n.
 * Every slot is pluggable: omitted optional slots are cleanly skipped (or culled if
 * unused). The final display pass is marked sideEffect: true.
 */

export const DEFAULT_PASS_IDS = Object.freeze([
  'sky',
  'surface-pages',
  'solar-map',
  'light-bake',
  'shadow-csm',
  'water-planar',
  'blocks-z-prepass',
  'geometry-mrt',
  'radiance-probes',
  'direct-light',
  'irradiance-gi',
  'screen-light',
  'contact-ao',
  'characters',
  'forward-transparent',
  'vfx',
  'precipitation-air',
  'temporal',
  'display',
]);

/**
 * Populate a RenderGraph with the 19-step 17.0 scaffold wired via pluggable pass handlers.
 * Unprovided optional slots are omitted cleanly so dead/unused work never runs.
 *
 * @param {import('./graph.js').RenderGraph} graph
 * @param {Record<string, { execute: Function, enabled?: Function, resize?: Function, dispose?: Function }>} [slots={}]
 */
export function registerDefaultPipeline(graph, slots = {}, opts = {}) {
  const profile = opts?.profile ?? null;
  const isMobile = Boolean(profile?.isMobile);
  const shadowSize = profile?.shadowMapSize ?? 1024;
  const shadowCascades = profile?.shadowCascades ?? 3;
  const solarSize = profile?.solarMapSize ? Math.min(512, profile.solarMapSize) : 512;
  const fullSize = (size) => size.width;
  const fullHeight = (size) => size.height;
  const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
    COPY_SRC: 0x01,
    COPY_DST: 0x02,
    TEXTURE_BINDING: 0x04,
    STORAGE_BINDING: 0x08,
    RENDER_ATTACHMENT: 0x10,
  };
  const rtUsage = USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_SRC;
  const rwUsage = rtUsage | USAGE_TEX.STORAGE_BINDING;

  const specs = [
    {
      id: 'sky',
      kind: 'compute',
      creates: { skyLut: { width: 256, height: 128, format: 'rgba16float', usage: rwUsage } },
    },
    { id: 'surface-pages', kind: 'transfer', sideEffect: false },
    {
      id: 'solar-map',
      kind: 'render',
      creates: { solarMap: { width: solarSize, height: solarSize, format: 'r16float', usage: rtUsage } },
    },
    { id: 'light-bake', kind: 'compute', reads: ['skyLut', 'solarMap'] },
    {
      id: 'shadow-csm',
      kind: 'render',
      creates: { shadowMap: { width: shadowSize, height: shadowSize, format: 'depth32float', layers: shadowCascades, usage: rtUsage } },
    },
    {
      id: 'water-planar',
      kind: 'render',
      reads: ['skyLut', 'shadowMap'],
      creates: { waterReflect: { width: (s) => Math.max(1, s.width >> 1), height: (s) => Math.max(1, s.height >> 1), format: 'rgba16float', usage: rtUsage } },
    },
    {
      id: 'blocks-z-prepass',
      kind: 'render',
      creates: { depth: { width: fullSize, height: fullHeight, format: 'depth32float', usage: rtUsage } },
    },
    {
      id: 'geometry-mrt',
      kind: 'render',
      reads: ['depth'],
      writes: ['depth'],
      creates: {
        base: { width: fullSize, height: fullHeight, format: 'rgba8unorm', usage: rtUsage },
        normal: { width: fullSize, height: fullHeight, format: 'rgba8unorm', usage: rtUsage },
        emission: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rtUsage },
        flow: { width: fullSize, height: fullHeight, format: 'rg16float', usage: rtUsage },
      },
    },
    {
      id: 'radiance-probes',
      kind: 'compute',
      reads: ['skyLut', 'normal', 'depth'],
      creates: { radiance: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rwUsage } },
    },
    {
      id: 'direct-light',
      kind: 'compute',
      reads: ['base', 'normal', 'emission', 'depth', 'shadowMap', 'skyLut'],
      creates: { direct: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rwUsage } },
    },
    {
      id: 'irradiance-gi',
      kind: 'compute',
      reads: ['base', 'normal', 'depth', 'skyLut'],
      creates: { indirect: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rwUsage } },
    },
    {
      id: 'screen-light',
      kind: 'compute',
      reads: ['direct', 'indirect', 'normal', 'depth', 'radiance', 'waterReflect'],
      creates: { main: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rwUsage | USAGE_TEX.COPY_DST } },
    },
    {
      id: 'contact-ao',
      kind: 'render',
      reads: ['depth', 'normal'],
      writes: ['main'],
    },
    {
      id: 'characters',
      kind: 'render',
      reads: ['depth'],
      writes: ['main', 'flow'],
    },
    {
      id: 'forward-transparent',
      kind: 'render',
      reads: ['depth', 'skyLut', 'normal'],
      writes: ['main'],
    },
    {
      id: 'vfx',
      kind: 'render',
      reads: ['depth'],
      writes: ['main'],
    },
    {
      id: 'precipitation-air',
      kind: 'compute',
      reads: ['depth', 'skyLut', 'shadowMap'],
      writes: ['main'],
    },
    {
      id: 'temporal',
      kind: 'compute',
      reads: ['main', 'flow', 'depth'],
      creates: { resolved: { width: fullSize, height: fullHeight, format: 'rgba16float', usage: rwUsage } },
    },
    {
      id: 'display',
      kind: 'render',
      reads: ['resolved'],
      sideEffect: true,
    },
  ];

  const registered = [];
  for (const spec of specs) {
    const plugin = slots[spec.id];
    // Include pass if a handler was provided, or if it creates a resource read by a downstream provided pass.
    if (!plugin && !spec.sideEffect) {
      continue;
    }
    if (isMobile && plugin && !plugin.forceEnable) {
      if (spec.id === 'irradiance-gi' && profile?.post?.ssgi === false) continue;
      if (spec.id === 'screen-light' && profile?.post?.gtao === false && profile?.post?.ssgi === false) continue;
      if (spec.id === 'temporal' && profile?.post?.taa === false) continue;
      if (spec.id === 'water-planar' && profile?.water?.reflections === 'sky-only') continue;
    }
    graph.addPass({
      id: spec.id,
      kind: spec.kind,
      reads: spec.reads,
      writes: spec.writes,
      creates: spec.creates,
      sideEffect: plugin?.sideEffect ?? spec.sideEffect ?? false,
      enabled: plugin?.enabled,
      execute: plugin?.execute ?? (() => {}),
      resize: plugin?.resize,
      dispose: plugin?.dispose,
    });
    registered.push(spec.id);
  }
  return registered;
}
