/**
 * Multi-scale mip-chain Bloom with luminance compression, spare-channel local
 * log-luminance exposure pyramid (+localStop), tent downsample/upsample, and
 * compact six-blade aperture diffraction glare.
 */

import { viewHeader as defaultViewHeader, kernel, set, dispatch } from '@arcforge2/gpu';

export function createBloomWGSL(viewHeader = defaultViewHeader) {
  return (
    viewHeader +
    /* wgsl */ `
 @group(0) @binding(1) var src:texture_2d<f32>;
 @group(0) @binding(2) var normalSmp:sampler;
 @group(0) @binding(3) var dst:texture_storage_2d<rgba16float,write>;
 @group(0) @binding(4) var detail:texture_2d<f32>;
 fn tap(uv:vec2f)->vec4f{return textureSampleLevel(src,normalSmp,uv,.0);}
 fn filtered(c:vec3f)->vec4f{
  let l=max(c.r,max(c.g,c.b));
  let knee=clamp(l-.548,0.,.914);
  let soft=clamp(l-.083,0.,.263);
  let night=max(soft*soft*1.913,l-.237);
  let intensity=mix(max(knee*knee*.548,l-1.016),night,frame.clock.y);
  let w=1./(1.+.124*l);
  return vec4f(c*(w*intensity/max(.0001,l)),w);
 }
 @compute @workgroup_size(8,8)
 fn bright(@builtin(global_invocation_id) p:vec3u){
  let wh=textureDimensions(dst);
  if(any(p.xy>=wh)){return;}
  let uv=(vec2f(p.xy)+.5)/vec2f(wh);
  let pixel=1./vec2f(textureDimensions(src));
  var sum=vec4f(.0);
  var logLight=.0;
  for(var i=-1;i<=1;i+=2){
    for(var j=-1;j<=1;j+=2){
      let d=vec2f(f32(i),f32(j))*.67*pixel;
      let c=max(vec3f(.0),tap(uv+d).rgb);
      sum+=filtered(c);
      // Recover the local exposure base from real scene light before
      // the highlight threshold. The spare channel survives downsampling.
      logLight+=log2(clamp(dot(c,vec3f(.2126,.7152,.0722)),.0012,16.));
    }
  }
  let c=sum.rgb/max(.0001,sum.w);
  textureStore(dst,p.xy,vec4f(c/(1.+.039*max(c.r,max(c.g,c.b))),logLight*.25));
 }
 fn tent(uv:vec2f,stepUV:vec2f)->vec4f{
   return tap(uv)*.428+(tap(uv+stepUV)+tap(uv-stepUV)+tap(uv+stepUV*vec2f(-1.,1.))+tap(uv+stepUV*vec2f(1.,-1.)))*.143;
 }
 @compute @workgroup_size(8,8)
 fn down(@builtin(global_invocation_id) p:vec3u){
  let wh=textureDimensions(dst);if(any(p.xy>=wh)){return;}
  let uv=(vec2f(p.xy)+.5)/vec2f(wh);
  let v=tent(uv,1.11/vec2f(textureDimensions(src)));
  textureStore(dst,p.xy,v);
 }
 @compute @workgroup_size(8,8)
 fn up(@builtin(global_invocation_id) p:vec3u){
  let wh=textureDimensions(dst);if(any(p.xy>=wh)){return;}
  let uv=(vec2f(p.xy)+.5)/vec2f(wh);
  let v=tent(uv,.992/vec2f(textureDimensions(src)));
  let f=textureLoad(detail,p.xy,0);
  let dEV=v.a-f.a;
  // Range-limited reconstruction avoids a bright halo on the roofline.
  let influence=mix(.853,.135,smoothstep(1.42,3.76,abs(dEV)));
  let local=f.a+clamp(dEV,-2.57,2.57)*influence;
  var light=f.rgb*.436+v.rgb*.734;
  if(wh.y>=72u&&wh.y<370u){
     // Compact six-blade aperture diffraction on localized highlights.
     let spacing=vec2f(3.02)/vec2f(textureDimensions(src));
     let a=vec2f(.967,.255)*spacing;
     let b=vec2f(.263,.965)*spacing;
     let c=vec2f(-.704,.71)*spacing;
     let shoulders=(tap(uv+a).rgb+tap(uv-a).rgb+tap(uv+b).rgb+tap(uv-b).rgb+tap(uv+c).rgb+tap(uv-c).rgb)/6.;
     let delta=max(vec3f(0.),shoulders-v.rgb);
     let shoulder=max(delta.r,max(delta.g,delta.b));
     light+=delta*vec3f(.234,.173,.169)*smoothstep(.027,.46,shoulder);
  }
  textureStore(dst,p.xy,vec4f(light,local));
 }`
  );
}

export const filter = createBloomWGSL();

export class Bloom {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ regular: GPUSampler }} bank
   * @param {{ viewHeader?: string }} [options]
   */
  constructor(engineOrDevice, bank, options = {}) {
    this._options = options;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.bank = bank;
    this.stages = [];
    this.view = null;
    this._disposed = false;
    this._buildPipelines();
  }

  _buildPipelines() {
    const code = createBloomWGSL(this._options.viewHeader);
    this.bright = kernel(this.d, 'Bloom · high-pass filter', code, 'bright');
    this.small = kernel(this.d, 'Bloom · downsample', code, 'down');
    this.large = kernel(this.d, 'Bloom · upsample', code, 'up');
  }

  restore(nextEngineOrDevice) {
    if (nextEngineOrDevice) this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
    this._disposed = false;
    this.stages = [];
    this.view = null;
    this._buildPipelines();
  }

  resize(t, feeds, uniform) {
    const count = Math.min(6, Math.max(2, Math.floor(Math.log2(Math.max(2, Math.min(t.w, t.h)))) - 1));
    this.stages = [];
    const level = [];
    const create = (src, name, k, pipe, add) => {
      const w = Math.max(1, t.w >> k);
      const h = Math.max(1, t.h >> k);
      const view = t.add(name, 'rgba16float', { store: true, render: false }, w, h);
      const inputs = src.map((v) =>
        set(this.d, pipe.getBindGroupLayout(0), [pipe === this.bright ? uniform : null, v, this.bank.regular, view, add])
      );
      this.stages.push({ inputs, w, h, pipe });
      return view;
    };
    for (let n = 1; n <= count; n++) {
      level.push(create(n === 1 ? feeds : [level[n - 2]], 'scale' + n, n, n === 1 ? this.bright : this.small));
    }
    let q = level.pop();
    for (let n = count - 1; n > 0; n--) {
      q = create([q], 'glare' + n, n, this.large, level[n - 1]);
    }
    return (this.view = q);
  }

  encode(e, _t, id, timer) {
    if (this._disposed) return;
    const c = e.beginComputePass({ label: 'Bloom', timestampWrites: timer?.stamp?.('bloom') });
    for (const step of this.stages) {
      c.setPipeline(step.pipe);
      c.setBindGroup(0, step.inputs[id] ?? step.inputs[0]);
      dispatch(c, step.w, step.h);
    }
    c.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.stages = [];
    this.view = null;
    this.bright = null;
    this.small = null;
    this.large = null;
  }
}
