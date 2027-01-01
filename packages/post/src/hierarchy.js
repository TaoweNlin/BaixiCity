/**
 * Reverse-Z min/max depth interval hierarchy pyramid.
 * Level 0 corresponds to a 2x2 footprint in the main view. Higher mips overlap
 * by one texel on odd dimensions to keep bounds conservative for horizon tracing.
 */

import { kernel, set, dispatch } from '@arcforge2/gpu';

export function buildDepthRangeWGSL(initial) {
  return /* wgsl */ `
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

export class DepthRange {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   */
  constructor(engineOrDevice) {
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.steps = [];
    this._disposed = false;
    this._buildPipelines();
  }

  _buildPipelines() {
    this.seed = kernel(this.d, 'Depth pyramid · seed', buildDepthRangeWGSL(true));
    this.down = kernel(this.d, 'Depth pyramid · reduce', buildDepthRangeWGSL(false));
  }

  restore(nextEngineOrDevice) {
    if (nextEngineOrDevice) this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
    this._disposed = false;
    this.steps = [];
    this._buildPipelines();
  }

  resize(t) {
    const w = Math.max(1, Math.ceil(t.w / 2));
    const h = Math.max(1, Math.ceil(t.h / 2));
    const levels = 1 + Math.min(7, Math.floor(Math.log2(Math.max(w, h))));
    t.add('range', 'rg32float', { levels, store: true, render: false }, w, h);
    this.steps = [];
    let read = t.depth;
    for (let i = 0; i < levels; i++) {
      const output = t.rangeTex.createView({ baseMipLevel: i, mipLevelCount: 1 });
      const prog = i ? this.down : this.seed;
      this.steps.push({
        prog,
        w: Math.max(1, w >> i),
        h: Math.max(1, h >> i),
        bind: set(this.d, prog.getBindGroupLayout(0), [read, output]),
      });
      read = output;
    }
  }

  encode(e, _t, timer) {
    if (this._disposed) return;
    const pass = e.beginComputePass({ label: 'Depth hierarchy', timestampWrites: timer?.stamp?.('hierarchy') });
    for (const { prog, bind, w, h } of this.steps) {
      pass.setPipeline(prog);
      pass.setBindGroup(0, bind);
      dispatch(pass, w, h);
    }
    pass.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.steps = [];
    this.seed = null;
    this.down = null;
  }
}
