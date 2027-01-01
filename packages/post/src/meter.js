/**
 * GPU 64-bin trimmed log2 luminance histogram auto-exposure meter.
 * Reduced entirely on device; tracks GPU buffers in ResourceTracker and supports
 * restore() after device.lost.
 */

import { viewHeader as defaultViewHeader, kernel, set, upload, dispatch } from '@arcforge2/gpu';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_SRC: 0x0004,
  STORAGE: 0x0080,
};

export const collectWGSL = /* wgsl */ `
 @group(0) @binding(0) var hdr:texture_2d<f32>;
 @group(0) @binding(1) var<storage,read_write> counts:array<atomic<u32>,64>;
 var<workgroup> partial:array<atomic<u32>,64>;
 @compute @workgroup_size(8,8)
 fn work(@builtin(global_invocation_id) g:vec3u,@builtin(local_invocation_index) idx:u32){
   atomicStore(&partial[idx],0u);
   workgroupBarrier();
   let wh=textureDimensions(hdr);
   let p=g.xy*4u+2u;
   if(all(p<wh)){
    let rgb=textureLoad(hdr,p,0).rgb;
    let l=log2(clamp(dot(rgb,vec3f(.2126,.7152,.0722)),.0009765625,60.));
    let bin=u32(clamp((l+10.)*4.,.0,63.));
    let c=vec2f(p)/vec2f(wh)-vec2f(.5,.579);
    let weight=1u+u32(6.*exp2(-9.*dot(c,c)));
    atomicAdd(&partial[bin],weight);
   }
   workgroupBarrier();
   let result=atomicLoad(&partial[idx]);
   if(result!=0u){atomicAdd(&counts[idx],result);}
 }`;

export function createReduceWGSL(viewHeader = defaultViewHeader) {
  return (
    viewHeader +
    /* wgsl */ `
 @group(0) @binding(1) var<storage,read> counts:array<u32,64>;
 @group(0) @binding(2) var<storage,read_write> meter:array<vec4f,1>;
 @compute @workgroup_size(1)
 fn work(){
   var n=0u;
   for(var k=0u;k<64u;k++){n+=counts[k];}
   let bottom=f32(n)*.146;
   let top=f32(n)*.877;
   var start=.0;var mean=.0;
   for(var k=0u;k<64u;k++){
    let end=start+f32(counts[k]);
    let area=max(.0,min(end,top)-max(start,bottom));
    mean+=area*(f32(k)*.25-9.875);
    start=end;
   }
   let value=mean/max(.1,top-bottom);
   let goal=mix(-2.38,-3.98,frame.clock.y)-.388*frame.clock.z;
   let delta=clamp((goal-value)*.438,-.508,.501);
   let old=meter[0].y;
   let alpha=select(1.,1.-exp(-frame.clip.z*select(1.51,3.06,delta<old)),frame.clip.w>.5);
   let exposure=mix(old,delta,alpha);
   meter[0]=vec4f(exp2(exposure),exposure,value,delta);
 }`
  );
}

export const reduceWGSL = createReduceWGSL();

export class Meter {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string, viewHeader?: string }} [options]
   */
  constructor(engineOrDevice, options = {}) {
    this._options = options;
    this._scope = options.scope ?? 'post.meter';
    this._resources = options.resources ?? engineOrDevice?.resources ?? null;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.inputs = [];
    this.output = null;
    this._disposed = false;
    this._allocate();
  }

  _allocate() {
    this.histogram = kernel(this.d, 'Auto exposure · luminance', collectWGSL);
    this.reduce = kernel(this.d, 'Auto exposure · EV', createReduceWGSL(this._options.viewHeader));
    this.hist = upload(this.d, 'Auto exposure · 64-bin histogram', 64 * 4, USAGE_BUF.STORAGE);
    this.buffer = upload(this.d, 'Auto exposure · compensation', 16, USAGE_BUF.STORAGE | USAGE_BUF.COPY_SRC);
    if (this._resources) {
      this._resources.track('buffer', this.hist, 64 * 4, this._scope, 'Auto exposure · 64-bin histogram');
      this._resources.track('buffer', this.buffer, 16, this._scope, 'Auto exposure · compensation');
    }
    this.d.queue.writeBuffer(this.buffer, 0, new Float32Array([1, 0, 0, 0]));
  }

  _release() {
    if (this._resources) {
      if (this.hist) this._resources.release(this.hist);
      if (this.buffer) this._resources.release(this.buffer);
    } else {
      this.hist?.destroy?.();
      this.buffer?.destroy?.();
    }
    this.hist = null;
    this.buffer = null;
  }

  restore(nextEngineOrDevice) {
    this._release();
    if (nextEngineOrDevice) {
      this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
      if (nextEngineOrDevice.resources) this._resources = nextEngineOrDevice.resources;
    }
    this._disposed = false;
    this.inputs = [];
    this.output = null;
    this._allocate();
  }

  resize(_t, f, feeds) {
    this.inputs = feeds.map((v) => set(this.d, this.histogram.getBindGroupLayout(0), [v, this.hist]));
    this.output = set(this.d, this.reduce.getBindGroupLayout(0), [f.uniform, this.hist, this.buffer]);
  }

  encode(e, t, id, timer) {
    if (this._disposed) return;
    e.clearBuffer(this.hist);
    const c = e.beginComputePass({ label: 'Eye adaptation', timestampWrites: timer?.stamp?.('meter') });
    c.setPipeline(this.histogram);
    c.setBindGroup(0, this.inputs[id]);
    dispatch(c, t.w, t.h, 32);
    c.setPipeline(this.reduce);
    c.setBindGroup(0, this.output);
    c.dispatchWorkgroups(1);
    c.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._release();
    this.inputs = [];
    this.output = null;
    this.histogram = null;
    this.reduce = null;
  }
}
