import { recipes, metricWGSL } from './recipes.js';
import { buildCode, filterCode } from './generate.js';
import { layerWGSL } from './layers.js';
import { parallaxWGSL } from './parallax.js';

export { recipeId, recipes, metricWGSL } from './recipes.js';
export { buildCode, filterCode } from './generate.js';

const USAGE_TEXTURE_BINDING = 0x04;
const USAGE_STORAGE_BINDING = 0x08;
const USAGE_COPY_SRC = 0x01;
const USAGE_UNIFORM = 0x40;

/**
 * Generates WGSL bindings and `afPbrRead()` for the procedural PBR texture array.
 * Explicit derivatives allow receivers to sample inside nonuniform material
 * branches, including an early exit for subpixel footprints.
 *
 * @param {number} [group=2]
 * @param {number} [firstBinding=5]
 * @param {string} [sampler='rep']
 * @param {boolean} [surfaceFx=false] Add the world-space relief and coating pass.
 * @returns {string}
 */
export function surfaceWGSL(group = 2, firstBinding = 5, sampler = 'rep', surfaceFx = false) {
  if (
    !Number.isInteger(group) ||
    group < 0 ||
    !Number.isInteger(firstBinding) ||
    firstBinding < 0 ||
    !/^[A-Za-z_]\w*$/.test(sampler)
  ) {
    throw new Error('Bad surface resource binding');
  }
  return metricWGSL + /* wgsl */`
@group(${group}) @binding(${firstBinding}) var afTone:texture_2d_array<f32>;
@group(${group}) @binding(${firstBinding + 1}) var afDetail:texture_2d_array<f32>;
struct AfPbr { normal:vec3f, tint:vec3f, roughness:f32, height:f32, ao:f32, wear:f32, keyLoss:f32, }
struct AfPbrChart { uv:vec2f, gx:vec2f, gy:vec2f, grad:vec2f, gain:f32, stain:f32, }
const afNeutralPbr=AfPbr(vec3f(0.,0.,1.),vec3f(1.),.5,.5,1.,0.,0.);

fn afPbrHash(q:vec2i,id:u32)->f32{
  let p=bitcast<vec2u>(q);
  var v=p.x*2246822519u+p.y*3266489917u+id*6151u;
  v=(v^(v>>16u))*2146121005u;
  return f32(v^(v>>15u))*(1./4294967296.);
}

fn afPbrChart(recipe:u32,p:vec2f,dx:vec2f,dy:vec2f)->AfPbrChart{
  let layer=recipe-1u;
  let m=afPbrMetric[layer];
  var u=p/m.xy;
  var gx=dx/m.xy;
  var gy=dy/m.xy;
  let area=abs(gx.x*gy.y-gx.y*gy.x);
  let span=max(dot(gx,gx),dot(gy,gy));
  let footprint=sqrt(max(area,.0576*span));
  if(footprint>=.46){return AfPbrChart();}
  let gain=1.-smoothstep(.072,.46,footprint);
  // A continuous metric field shifts isotropic details and varies the
  // patina of adjacent panels. The derivative keeps the sampling footprint
  // smooth at the cell boundary.
  let q=u*.641;
  let i=vec2i(floor(q));
  let f=fract(q);
  let w=f*f*(3.-2.*f);
  let a=afPbrHash(i,recipe);let b=afPbrHash(i+vec2i(1,0),recipe);
  let c=afPbrHash(i+vec2i(0,1),recipe);let d=afPbrHash(i+1,recipe);
  let stain=mix(mix(a,b,w.x),mix(c,d,w.x),w.y)-.5;
  let axis=vec2f(.784,-.621)*m.w;
  let grad=vec2f(mix(b-a,d-c,w.y),mix(c-a,d-b,w.x))*f*(1.-f)*3.846;
  u+=axis*stain;
  gx+=axis*dot(grad,gx);
  gy+=axis*dot(grad,gy);
  return AfPbrChart(u,gx,gy,grad,gain,stain);
}

fn afPbrSample(layer:u32,u:vec2f,chart:AfPbrChart)->AfPbr{
  let gx=chart.gx;let gy=chart.gy;
  let gain=chart.gain;let stain=chart.stain;
  let tone=textureSampleGrad(afTone,${sampler},fract(u),layer,gx,gy);
  let detail=textureSampleGrad(afDetail,${sampler},fract(u),layer,gx,gy);
  // 128 is the exactly representable neutral code for signed channels.
  let xy=(detail.xy*255.-128.)*(gain/127.);
  let normal=normalize(vec3f(xy,sqrt(max(.0001,1.-dot(xy,xy)))));
  let warmth=(tone.g-128./255.)*vec3f(.271,.024,-.263);
  let variation=vec3f((tone.r-128./255.)*.846+stain*.147)+warmth;
  return AfPbr(normal,vec3f(1.)+gain*variation,
    clamp(.5+gain*(tone.b-128./255.+stain*.037),.0,1.),
    clamp(.5+gain*(tone.a-128./255.),.0,1.),mix(1.,detail.b,gain),detail.a*gain,0.);
}

fn afPbrRead(recipe:u32,p:vec2f,dx:vec2f,dy:vec2f)->AfPbr{
  if(recipe==0u||recipe>${recipes.length}u){return afNeutralPbr;}
  let chart=afPbrChart(recipe,p,dx,dy);
  if(chart.gain<=0.){return afNeutralPbr;}
  return afPbrSample(recipe-1u,chart.uv,chart);
}
` + (surfaceFx ? layerWGSL(sampler) + parallaxWGSL(sampler) : '');
}

const limit = (v, l, h) => Math.min(h, Math.max(l, Number.isFinite(v) ? v : 1));
const pipelines = new WeakMap();

/**
 * Generates the procedural PBR 2d-array texture library and its
 * slope-variance mip chain using WebGPU compute shaders.
 *
 * Accepts either a raw `GPUDevice` or an `EngineDevice`-like object exposing
 * `{ device, resources }`. When a `ResourceTracker` is supplied directly or via
 * `engine.resources`, every allocated texture and uniform buffer is tracked.
 *
 * @param {GPUDevice | { device: GPUDevice, resources?: import('@arcforge2/gpu').ResourceTracker }} deviceOrEngine
 * @param {{
 *   size?: number,
 *   seed?: number,
 *   relief?: number,
 *   wear?: number,
 *   contrast?: number,
 *   tracker?: import('@arcforge2/gpu').ResourceTracker | null,
 *   scope?: string,
 * }} [options]
 */
export function createSurfaceLibrary(deviceOrEngine, options = {}) {
  const isEngine = !!(deviceOrEngine && typeof deviceOrEngine === 'object' && 'device' in deviceOrEngine && deviceOrEngine.device);
  const d = isEngine ? deviceOrEngine.device : deviceOrEngine;
  const tracker = options.tracker ?? (isEngine ? deviceOrEngine.resources : null) ?? null;
  const scope = options.scope ?? 'persistent';

  const profileSize = isEngine ? deviceOrEngine.profile?.surfaceLibrarySize : undefined;
  const rawSize = options.size ?? profileSize ?? 256;
  const size = options.size !== undefined ? rawSize : Math.max(32, Math.min(1024, 1 << (31 - Math.clz32(Math.max(32, rawSize)))));
  if (!Number.isInteger(size) || size < 32 || size > 1024 || (size & (size - 1))) {
    throw new RangeError('Surface size must be a power of two from 32 to 1024');
  }
  const seed = (options.seed ?? 0x13be19) >>> 0;
  const relief = limit(options.relief, 0, 3);
  const wear = limit(options.wear, 0, 2);
  const contrast = limit(options.contrast, 0, 2);
  const count = recipes.length;
  const levels = 1 + Math.log2(size);

  const gTexUsage = typeof GPUTextureUsage !== 'undefined'
    ? GPUTextureUsage
    : { TEXTURE_BINDING: USAGE_TEXTURE_BINDING, STORAGE_BINDING: USAGE_STORAGE_BINDING, COPY_SRC: USAGE_COPY_SRC };
  const gBufUniform = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.UNIFORM : USAGE_UNIFORM;

  let cached = pipelines.get(d);
  if (!cached) {
    const program = (label, code) => d.createComputePipeline({
      label,
      layout: 'auto',
      compute: { module: d.createShaderModule({ label, code }), entryPoint: 'work' },
    });
    cached = {
      build: program('Surface / recipe', buildCode),
      mip: program('Surface / slope variance', filterCode),
    };
    pipelines.set(d, cached);
  }

  const textures = [];
  let params = null;
  let disposed = false;
  let bytes = 0;

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const t of textures) {
      if (tracker) tracker.release(t);
      else t.destroy();
    }
    if (params) {
      if (tracker) tracker.release(params);
      else params.destroy();
      params = null;
    }
  }

  // Estimate full mip chain byte size for one rgba8unorm 2d-array texture.
  let mipBytesPerTex = 0;
  for (let level = 0; level < levels; level++) {
    const side = size >> level;
    mipBytesPerTex += side * side * 4 * count;
  }

  try {
    for (const label of ['tone, chroma, roughness, height', 'normal, occlusion, wear']) {
      const tex = d.createTexture({
        label: 'Surface / ' + label,
        size: [size, size, count],
        mipLevelCount: levels,
        format: 'rgba8unorm',
        usage: gTexUsage.TEXTURE_BINDING | gTexUsage.STORAGE_BINDING | gTexUsage.COPY_SRC,
      });
      if (tracker) tracker.track('texture', tex, mipBytesPerTex, scope, 'Surface / ' + label);
      textures.push(tex);
    }

    params = d.createBuffer({
      label: 'Surface / controls',
      size: 16,
      usage: gBufUniform,
      mappedAtCreation: true,
    });
    if (tracker) tracker.track('buffer', params, 16, scope, 'Surface / controls');
    const input = params.getMappedRange();
    new Uint32Array(input)[0] = seed;
    new Float32Array(input).set([relief, wear, contrast], 1);
    params.unmap();

    const encoder = d.createCommandEncoder({ label: 'Procedural PBR library' });
    const pass = encoder.beginComputePass({ label: 'Surface generation and prefilter' });
    let last = null;
    for (let level = 0; level < levels; level++) {
      const side = size >> level;
      const pair = textures.map((t) =>
        t.createView({ dimension: '2d-array', baseMipLevel: level, mipLevelCount: 1 })
      );
      const pipeline = level ? cached.mip : cached.build;
      const resources = level ? [...last, ...pair] : [{ buffer: params }, ...pair];
      const bind = d.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: resources.map((resource, binding) => ({ binding, resource })),
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bind);
      pass.dispatchWorkgroups(Math.ceil(side / 8), Math.ceil(side / 8), count);
      bytes += side * side * 8 * count;
      last = pair;
    }
    pass.end();
    d.queue.submit([encoder.finish()]);

    const views = textures.map((t) => t.createView({ dimension: '2d-array' }));
    return {
      textures,
      views,
      stats: () => ({
        size,
        seed,
        count,
        levels,
        bytes,
        relief,
        wear,
        contrast,
        channels: 8,
        format: 'rgba8unorm',
        dispatches: levels,
        disposed,
      }),
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
