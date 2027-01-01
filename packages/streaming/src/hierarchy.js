import { kernel, set, dispatch, estimateTextureBytes } from '@arcforge2/gpu';

const TEX_USAGE = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

function unwrapDevice(deviceOrEngine) {
  if (deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device) {
    return {
      device: deviceOrEngine.device,
      tracker: deviceOrEngine.resources ?? null,
    };
  }
  return { device: deviceOrEngine, tracker: null };
}

/**
 * Generate the WGSL compute reduction shader for one Hi-Z pyramid step.
 * Level 0 reads a 2x2 footprint from `depth32float`; subsequent levels merge
 * 2x2 (or 3x3 on odd edges for conservative coverage) min/max bounds.
 *
 * @param {boolean} initial
 * @returns {string}
 */
export function buildDepthReduceWGSL(initial) {
  return /* wgsl */`
 @group(0) @binding(0) var src:${initial ? 'texture_depth_2d' : 'texture_2d<f32>'};
 @group(0) @binding(1) var dst:texture_storage_2d<rg32float,write>;
 fn readZ(x:vec2u)->vec2f{
    return ${initial ? 'vec2f(textureLoad(src,x,0))' : 'textureLoad(src,x,0).rg'};
 }
 @compute @workgroup_size(8,8)
 fn work(@builtin(global_invocation_id) q:vec3u){
  let dim=textureDimensions(dst);
  if(any(q.xy>=dim)){return;}
  let shape=textureDimensions(src);
  let origin=q.xy*2u;
  let end=min(origin+vec2u(2u)+${initial ? 'vec2u(0u)' : '(shape&vec2u(1u))'},shape);
  var high=.0;var low=1.;
  for(var y=origin.y;y<end.y;y++){
    for(var x=origin.x;x<end.x;x++){
     let z=readZ(vec2u(x,y));
     high=max(high,z.x);low=min(low,z.y);
    }
  }
  textureStore(dst,q.xy,vec4f(high,low,0.,1.));
 }`;
}

/**
 * Compute Hi-Z pyramid dimensions and mip count for a given viewport size.
 * Level 0 is ceil(width/2) x ceil(height/2), capped at 8 levels (1 + min(7, floor(log2(max(w,h))))).
 *
 * @param {number} width
 * @param {number} height
 * @returns {{ width: number, height: number, levels: number, mips: Array<{level:number,width:number,height:number}> }}
 */
export function computePyramidShape(width, height) {
  const w = Math.max(1, Math.ceil(width / 2));
  const h = Math.max(1, Math.ceil(height / 2));
  const levels = 1 + Math.min(7, Math.floor(Math.log2(Math.max(w, h))));
  const mips = [];
  for (let i = 0; i < levels; i++) {
    mips.push({
      level: i,
      width: Math.max(1, w >> i),
      height: Math.max(1, h >> i),
    });
  }
  return { width: w, height: h, levels, mips };
}

/**
 * Hierarchical Reverse-Z depth min/max pyramid (Hi-Z) for conservative GPU occlusion culling.
 * Tracks owned textures via `ResourceTracker` when provided or created via `EngineDevice`.
 */
export class DepthRange {
  /**
   * @param {GPUDevice | { device: GPUDevice, resources?: any }} deviceOrEngine
   * @param {{ tracker?: any, scope?: string }} [options]
   */
  constructor(deviceOrEngine, options = {}) {
    const { device, tracker } = unwrapDevice(deviceOrEngine);
    this.d = device;
    this.tracker = options.tracker ?? tracker ?? null;
    this.scope = options.scope ?? 'streaming:hiz';
    this.seed = kernel(device, 'Depth pyramid · initial bounds', buildDepthReduceWGSL(true));
    this.down = kernel(device, 'Depth pyramid · merge bounds', buildDepthReduceWGSL(false));
    this.steps = [];
    this.shape = null;
    this.ownTexture = null;
    this.disposed = false;
  }

  /**
   * Rebuild pyramid textures and bind groups for target set `t` (size `{ w, h }`, view `t.depth`).
   * If `t.add` exists (ArcForge Targets contract), allocates `range` directly on `t`.
   * Otherwise allocates an internal texture tracked by `ResourceTracker`.
   */
  resize(t) {
    if (this.disposed) throw new Error('DepthRange disposed');
    this.releaseOwnTexture();
    const shape = computePyramidShape(t.w, t.h);
    this.shape = shape;
    let rangeTex;
    if (typeof t.add === 'function') {
      t.add('range', 'rg32float', { levels: shape.levels, store: true, render: false }, shape.width, shape.height);
      rangeTex = t.rangeTex;
    } else {
      rangeTex = this.d.createTexture({
        label: 'Depth pyramid',
        size: { width: shape.width, height: shape.height, depthOrArrayLayers: 1 },
        format: 'rg32float',
        mipLevelCount: shape.levels,
        usage: TEX_USAGE.TEXTURE_BINDING | TEX_USAGE.STORAGE_BINDING,
      });
      const bytes = estimateTextureBytes(shape.width, shape.height, 'rg32float', 1, shape.levels);
      if (this.tracker) this.tracker.track('texture', rangeTex, bytes, this.scope, 'Depth pyramid');
      this.ownTexture = rangeTex;
      t.rangeTex = rangeTex;
      t.range = rangeTex.createView();
    }
    this.steps = [];
    let read = t.depth;
    for (let i = 0; i < shape.levels; i++) {
      const mip = shape.mips[i];
      const output = rangeTex.createView({ baseMipLevel: i, mipLevelCount: 1 });
      const prog = i ? this.down : this.seed;
      const bind = set(this.d, prog.getBindGroupLayout(0), [read, output], `Depth pyramid mip ${i}`);
      this.steps.push({ prog, w: mip.width, h: mip.height, bind });
      read = output;
    }
    return shape;
  }

  encode(encoder, _t, timer) {
    if (this.disposed || !this.steps.length) return;
    const pass = encoder.beginComputePass({
      label: 'Depth hierarchy',
      timestampWrites: timer?.stamp?.('hierarchy'),
    });
    for (const { prog, bind, w, h } of this.steps) {
      pass.setPipeline(prog);
      pass.setBindGroup(0, bind);
      dispatch(pass, w, h);
    }
    pass.end();
  }

  releaseOwnTexture() {
    if (!this.ownTexture) return;
    if (this.tracker) this.tracker.release(this.ownTexture);
    else this.ownTexture.destroy?.();
    this.ownTexture = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.releaseOwnTexture();
    this.steps.length = 0;
    this.shape = null;
    this.seed = null;
    this.down = null;
  }
}
