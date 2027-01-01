/**
 * Temporal Anti-Aliasing (TAA) resolve compute pass.
 * Reprojects using full UV motion vectors (compensating jitter once), Catmull-Rom
 * bicubic history sampling, bounded reversible YCoCg neighborhood variance clamp,
 * and depth-based disocclusion rejection.
 */

import { viewHeader as defaultViewHeader, set, kernel, dispatch } from '@arcforge2/gpu';
import { defaultVectorTools } from './wgsl-defaults.js';

export function createTemporalWGSL(chunks = {}) {
  const vh = chunks.viewHeader ?? defaultViewHeader;
  const vt = chunks.vectorTools ?? defaultVectorTools;
  return (
    vh +
    vt +
    /* wgsl */ `
@group(0) @binding(1) var current:texture_2d<f32>;
@group(0) @binding(2) var history:texture_2d<f32>;
@group(0) @binding(3) var motion:texture_2d<f32>;
@group(0) @binding(4) var depth:texture_depth_2d;
@group(0) @binding(5) var smp:sampler;
@group(0) @binding(6) var dst:texture_storage_2d<rgba16float,write>;
fn perceptual(x:vec3f)->vec3f{
 let l=dot(x,vec3f(.25,.5,.25));
 return vec3f(l,.5*(x.r-x.b),x.g-l)/(1.+l);
}
fn recover(x:vec3f)->vec3f{
 let y=x.x;
 return max(vec3f(.0),vec3f(y+x.y-x.z,y+x.z,y-x.y-x.z)/max(.003,1.-y));
}
fn distanceZ(z:f32)->f32{
 return frame.clip.x*frame.clip.y/(frame.clip.x+z*(frame.clip.y-frame.clip.x));
}
fn bicubic(q:vec2f)->vec4f{
 let u=q*frame.screen.xy;
 let c=floor(u-.5)+.5;
 let x=u-c;
 let w0=x*(-.5+x*(1.-.5*x));
 let w1=1.+x*x*(-2.5+1.5*x);
 let w2=x*(.5+x*(2.-1.5*x));
 let w3=x*x*(-.5+.5*x);
 let W=w1+w2;
 let m=(c+w2/W)*frame.screen.zw;
 let a=(c-1.)*frame.screen.zw;
 let b=(c+2.)*frame.screen.zw;
 var v=textureSampleLevel(history,smp,m,0.)*W.x*W.y;
 v+=textureSampleLevel(history,smp,vec2f(a.x,m.y),0.)*w0.x*W.y;
 v+=textureSampleLevel(history,smp,vec2f(b.x,m.y),0.)*w3.x*W.y;
 v+=textureSampleLevel(history,smp,vec2f(m.x,a.y),0.)*W.x*w0.y;
 v+=textureSampleLevel(history,smp,vec2f(m.x,b.y),0.)*W.x*w3.y;
 let total=W.x*W.y+(w0.x+w3.x)*W.y+(w0.y+w3.y)*W.x;
 return v/total;
}
fn clipBox(x:vec3f,lo:vec3f,hi:vec3f)->vec3f{
 let m=(lo+hi)*.5;
 let range=.5*(hi-lo)+.00037;
 let unit=abs(x-m)/range;
 return m+(x-m)/max(1.,max(unit.x,max(unit.y,unit.z)));
}

var<workgroup> vicinity:array<vec4f,100>;

fn readTile(p:vec2i,dim:vec2i)->u32{
 let xy=p&vec2i(7);let lane=u32(xy.y*8+xy.x);
 let origin=p-xy-vec2i(1);
 for(var index=lane;index<100u;index+=64u){
   let q=clamp(origin+vec2i(i32(index%10u),i32(index/10u)),vec2i(0),dim-1);
   vicinity[index]=vec4f(perceptual(textureLoad(current,q,0).rgb),textureLoad(depth,q,0));
 }
 
 workgroupBarrier();
 return u32(xy.x+10*xy.y+11);
}

@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let dim=vec2i(textureDimensions(current));
 let p=vec2i(id.xy);let center=readTile(p,dim);if(any(p>=dim)){return;}
 let here=vicinity[center].xyz;
 let uv=(vec2f(p)+.5)*frame.screen.zw;
 let z=vicinity[center].w;
 let w=unproject(uv,z);
 let D=distanceZ(z);
 var recent=here;
 var lo=recent;var hi=recent;var m1=vec3f(.0);var m2=vec3f(.0);
 var nearest=z;var closest=p;
 var alpha=0.;var filtered=vec3f(.0);
 for(var y=-1;y<=1;y++){
   for(var x=-1;x<=1;x++){
     let off=vec2i(x,y);
     let k=clamp(p+off,vec2i(0),dim-1);
     
     let entry=vicinity[u32(i32(center)+x+10*y)];
     let h=entry.xyz;
     let dz=entry.w;
     
     if(dz>nearest*1.002){
       nearest=dz;closest=k;
     }
     m1+=h;m2+=h*h;
     hi=max(hi,h);lo=min(lo,h);
     
     let delta=vec2f(off)-frame.jitter.xy*frame.screen.xy;
     let weight=exp2(-3.02*dot(delta,delta));
     
     filtered+=weight*h;alpha+=weight;
   }
 }
 m1*=1./9.;
 let sigma=sqrt(max(vec3f(0.),m2*(1./9.)-m1*m1));
 let prev=frame.prevVP*vec4f(w,1.);
 var velocity=textureLoad(motion,closest,0).xy;
 if(nearest<1.e-8){
   let dir=normalize(w-frame.eye.xyz);
   velocity=uv-clipUV(frame.prevVP*vec4f(dir,0.));
 }
 // History is already on an unjittered output grid. Compensate once.
 velocity=velocity-frame.jitter.xy+frame.jitter.zw;
 let travel=length(velocity*frame.screen.xy);
 let q=uv-velocity;
 var oldWeight=.0;
 if(frame.clip.w>.5&&all(q>vec2f(.0))&&all(q<vec2f(1.))){
  let raw=bicubic(q);
  let old=perceptual(max(vec3f(.0),raw.rgb));
  let prior=textureSampleLevel(history,smp,q,0.).a;
  let refDepth=max(.001,prev.w);
  let delta=abs(log2(max(.0001,prior)/refDepth));
  let farStill=(1.-smoothstep(.14,.84,travel))*smoothstep(27.,58.,min(distanceZ(nearest),prior));
  let disocclusion=smoothstep(.038,.341,delta)*(1.-.927*farStill);
  let widening=mix(1.58,1.087,smoothstep(.76,23.,travel));
  let a=max(lo-.001,m1-widening*sigma-.003);
  let b=min(hi+.001,m1+widening*sigma+.003);
  let cleaned=clipBox(old,a,b);
  let disagreement=length(old-cleaned);
  let stats=smoothstep(.026,.201,disagreement);
  let speed=smoothstep(.26,33.,travel);
  let fine=1.-smoothstep(.014,.216,abs(hi.x-lo.x));
  oldWeight=clamp(.922-.207*speed-.267*stats-.427*disocclusion-.094*fine,.096,.948);
  if(travel>1.5&&delta>.244&&stats>.41){oldWeight*=.32;}
  let cleanCurrent=mix(recent,filtered/max(alpha,.00001),.089+.332*speed);
  recent=mix(cleanCurrent,cleaned,oldWeight);
 }
 let linear=recover(recent);
 textureStore(dst,p,vec4f(linear,min(62000.,D)));
}
`
  );
}

export const temporalWGSL = createTemporalWGSL();

export class Temporal {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ regular: GPUSampler }} bank
   * @param {{ wgslChunks?: object }} [options]
   */
  constructor(engineOrDevice, bank, options = {}) {
    this._options = options;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.bank = bank;
    this.k = 0;
    this.result = [];
    this.groups = [];
    this._disposed = false;
    this._buildPipeline();
  }

  _buildPipeline() {
    const code = createTemporalWGSL(this._options.wgslChunks);
    this.pipe = kernel(this.d, 'Temporal resolve · YCoCg clamp', code);
  }

  restore(nextEngineOrDevice) {
    if (nextEngineOrDevice) this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
    this._disposed = false;
    this.k = 0;
    this.result = [];
    this.groups = [];
    this._buildPipeline();
  }

  resize(t, f) {
    const s = this.d;
    const layout = this.pipe.getBindGroupLayout(0);
    const prev = t.add('past', 'rgba16float', { store: true, render: false });
    const next = t.add('present', 'rgba16float', { store: true, render: false });
    this.result = [next, prev];
    this.groups = [prev, next].map((input, i) =>
      set(s, layout, [f.uniform, t.air, input, t.flow, t.depth, this.bank.regular, this.result[i]])
    );
    this.k = 0;
  }

  encode(e, t, timer, frame) {
    if (this._disposed) return 0;
    const dbg = frame?.debugView ?? frame?.settings?.debug ?? 0;
    if (!frame?.settings?.taa || dbg !== 0) return 0;
    const p = e.beginComputePass({ label: 'Temporal resolve', timestampWrites: timer?.stamp?.('taa') });
    p.setPipeline(this.pipe);
    p.setBindGroup(0, this.groups[this.k]);
    dispatch(p, t.w, t.h);
    p.end();
    const current = 1 + this.k;
    this.k ^= 1;
    return current;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.result = [];
    this.groups = [];
    this.pipe = null;
  }
}
