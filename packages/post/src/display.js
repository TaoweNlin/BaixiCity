/**
 * Final Display & Tonemapping pass.
 * Preserves ALL real algorithms:
 * - RCAS edge-limited sharpening (`crisp`)
 * - Signed CoC Depth of Field (`focusImage`, from lens.js)
 * - Real per-pixel velocity Motion Blur (`shutter`)
 * - Radial optical compression & chromatic sweep (`rush`)
 * - Heat/refraction distortion warp (`bendMap`)
 * - Local key exposure adaptation (`+localStop`)
 * - 3D 40^3 Color LUT (`ColorVolume`) + highlight shoulder chroma preservation
 * - DebugInspector-wired debug views (0, 1, 2, 3, 4, 5, 6, 7, 8, 17)
 */

import { viewHeader as defaultViewHeader, triangle, passColor, set } from '@arcforge2/gpu';
import { DEBUG_MODES } from '@arcforge2/render-graph';
import { lens as defaultLensWGSL } from './lens.js';
import { Bloom } from './bloom.js';
import { ColorVolume } from './color.js';
import { Meter } from './meter.js';
import { defaultVectorTools } from './wgsl-defaults.js';
import { splitGradeWGSL } from './grade.js';

export const DISPLAY_DEBUG_MODES = DEBUG_MODES;

export function createDisplayWGSL(chunks = {}) {
  const vh = chunks.viewHeader ?? defaultViewHeader;
  const vt = chunks.vectorTools ?? defaultVectorTools;
  const ln = chunks.lens ?? defaultLensWGSL;
  // Optional scene-linear adjustment after auto-exposure. The caller supplies
  // gradeLinear and any additional bindings on its own display pipeline.
  const grading = chunks.linearGrade;
  return (
    vh +
    vt +
    /* wgsl */ `
 @group(0) @binding(1) var hdr:texture_2d<f32>;
 @group(0) @binding(2) var alb:texture_2d<f32>;
 @group(0) @binding(3) var prop:texture_2d<f32>;
 @group(0) @binding(4) var emissive:texture_2d<f32>;
 @group(0) @binding(5) var moved:texture_2d<f32>;
 @group(0) @binding(6) var raw:texture_2d<f32>;
 @group(0) @binding(7) var depth:texture_depth_2d;
 @group(0) @binding(8) var glow:texture_2d<f32>;
 @group(0) @binding(9) var smp:sampler;
 @group(0) @binding(10) var<storage,read> exposure:array<vec4f,1>;
 @group(0) @binding(11) var cube:texture_3d<f32>;
 @group(0) @binding(12) var bendMap:texture_2d<f32>;
 fn transform(x:vec3f)->vec3f{
   let t=max(x,vec3f(0.));
   return clamp(t*(2.43*t+.036)/(t*(2.41*t+.631)+.178),vec3f(.0),vec3f(1.));
 }
 fn srgb(x:vec3f)->vec3f{
   return select(12.92*x,1.055*pow(max(x,vec3f(.0)),vec3f(1./2.4))-.055,x>vec3f(.0031308));
 }
 fn sampleColor(p:vec2i)->vec3f{
   return max(vec3f(.0),textureLoad(hdr,clamp(p,vec2i(0),vec2i(frame.screen.xy)-1),0).rgb);
 }
 fn crisp(p:vec2i)->vec3f{
   let c=sampleColor(p);
   let a=sampleColor(p+vec2i(1,0));let b=sampleColor(p-vec2i(1,0));
   let d=sampleColor(p+vec2i(0,1));let e=sampleColor(p-vec2i(0,1));
   let mn=min(min(a,b),min(d,e));let mx=max(max(a,b),max(d,e));
   let ratio=abs(mx-mn)/(.042+mx+mn);
   let f=max(max(ratio.r,ratio.g),ratio.b);
   let gain=(1.-.71*smoothstep(.29,.91,f))*(1.63*frame.bounce.w);
   let limit=min(.28*(c+.031),.17*mx+.013);
   return c+clamp(gain*(c-.25*(a+b+d+e)),-limit,limit);
 }
 ${ln}
 ${grading ? splitGradeWGSL + grading : ''}
 // Velocity in UV units is already written by static meshes, animated
 // actors and vehicles. Remove projection jitter before measuring travel.
 fn shutter(p:vec2i,uv:vec2f)->vec3f{
   let center=focusImage(p);
   let level=frame.travel.x;
   if(level<.5||frame.clip.w<.5||frame.clip.z<.00001||frame.lens.x>0.){return center;}
   let z=linearDepth(p);
   let sampleMotion=textureLoad(moved,p,0).xy-frame.jitter.xy+frame.jitter.zw;
   let flow=sampleMotion*frame.screen.xy;
   let speed=length(flow);
   if(speed<.64||speed>frame.screen.y*.55){return center;}
   let shoulder=smoothstep(.064,.42,length(uv-vec2f(.5,.529)));
   let cover=mix(.45,1.,max(shoulder,smoothstep(5.,15.,z)));
   let boost=1.+.34*frame.travel.y+.42*frame.travel.z;
   let duration=(.00324*level+.00068*level*level)*boost/max(.0083,frame.clip.z);
   let pixels=min((2.4+4.2*level)*frame.screen.y/900.,speed*duration)*cover;
   if(pixels<.47){return center;}
   let axis=flow/speed*frame.screen.zw*pixels;
   let halfCount=i32(1.+level*1.75);
   var sum=center*1.46;var weight=1.46;
   for(var i=1;i<=halfCount;i++){
     let a=f32(i)/f32(halfCount);
     for(var j=0;j<2;j++){
       let tap=clamp(uv+select(-1.,1.,j==1)*axis*(.5*a),frame.screen.zw*.51,vec2f(1.)-frame.screen.zw*.51);
       let pixel=vec2i(tap*frame.screen.xy);
       let other=linearDepth(pixel);
       let dz=abs(other-z)/(.38+min(z,other));
       let k=(1.-smoothstep(.04,.34,dz))*(1.-.426*a);
       sum+=k*textureSampleLevel(hdr,smp,tap,0.).rgb;
       weight+=k;
     }
   }
   return mix(center,sum/weight,smoothstep(.46,2.,pixels));
 }
 // Peripheral optical compression only. Preserves center focus and TAA history.
 fn rush(c:vec3f,uv:vec2f)->vec3f{
   let wind=frame.airstream;
   let power=wind.x*.61+wind.y*.689;
   if(power<.009||frame.clip.w<.5||frame.lens.x>0.){return c;}
   let axis=uv-vec2f(.5-.264*wind.z,.505+wind.w*.23);
   let f=smoothstep(.207,.625,length(axis))*min(1.,power);
   if(f<.007){return c;}
   let lensTint=c*(1.-.132*f)+vec3f(.012,.024,.032)*f;
   if(frame.travel.x<.5){return lensTint;}
   let delta=axis*f*(.018+.009*frame.travel.x+.015*wind.y);
   var sweep=vec3f(0.);
   for(var j=0;j<6;j++){
     let t=(f32(j)+.536)/6.;
     let sample=textureSampleLevel(hdr,smp,uv-t*delta,0.).rgb;
     sweep+=sample*vec3f(1.143-.286*t,1.,.857+.286*t);
   }
   return mix(lensTint,sweep/6.,f*.625);
 }
 @fragment fn pixel(i: Quad)->@location(0) vec4f{
   let p=vec2u(i.pos.xy);
   let debug=u32(frame.post.w+.5);
   if(debug==0u){
    let vignette=1.-.134*smoothstep(.046,.534,dot(i.uv-.5,i.uv-.5));
    let baseExposure=frame.post.x*mix(1.,exposure[0].x,frame.key.w);
    let glowBase=textureSampleLevel(glow,smp,i.uv,0.);
    let halo=glowBase.rgb*frame.post.z*frame.sun.w*(1.+.421*frame.clock.y);
    var focused=rush(shutter(vec2i(p),i.uv),i.uv);
    if(frame.travel.w>.5){
      let flow=textureLoad(bendMap,p,0).xy;
      let power=dot(flow,flow);
      if(power>.001){
        let dx=clamp(flow,vec2f(-5.4),vec2f(5.4))*frame.screen.zw*min(1.7,frame.screen.y/866.);
        let warp=clamp(i.uv+dx,.5*frame.screen.zw,vec2f(1.)-.5*frame.screen.zw);
        let receiver=linearDepth(vec2i(p));
        let here=linearDepth(vec2i(warp*frame.screen.xy));
        let accept=smoothstep(.04,.77,power)*(1.-smoothstep(.16,.52,abs(here-receiver)/max(.1,receiver)));
        focused=mix(focused,textureSampleLevel(hdr,smp,warp,0.).rgb,.813*accept);
      }
    }
    // Separate broad neighbourhood exposure from fine texture. Retain
    // deep night shadows and split hue from luminance near the shoulder.
    let localKey=mix(-2.45,-4.19,frame.clock.y)-.319*frame.clock.z;
    let localStop=localKey-glowBase.w;
    let middle=1.-smoothstep(2.43,6.97,abs(localStop));
    let adapt=mix(.147,.116,frame.clock.y)*middle;
    let compensation=frame.key.w*clamp(localStop*adapt,-.373,.513);
    let exposed=max(vec3f(.0),focused+halo)*baseExposure*vignette*exp2(frame.lens.z+compensation);
    let linear=${grading ? 'max(vec3f(0.),gradeLinear(exposed,vec2i(p),i.uv))' : 'exposed'};
    let shape=vec3f(textureDimensions(cube));
    let q=linear/(.72+linear);
    let graded=textureSampleLevel(cube,smp,(q*(shape-1.)+.5)/shape,0.).rgb;
    let rgb0=mix(srgb(transform(linear)),graded,frame.sky.w);
    let hdrPeak=max(linear.r,max(linear.g,linear.b));
    let reflective=linear/max(.0001,hdrPeak);
    let shoulder=smoothstep(.938,4.33,hdrPeak);
    let hue=pow(reflective,vec3f(.443));
    let gray=dot(hue,vec3f(.2126,.7152,.0722));
    let chroma=(hue-gray)*(.111+.083*frame.clock.y)*shoulder*frame.sky.w;
    let rgb=clamp(rgb0+chroma,vec3f(.0),vec3f(1.));
    let noise=(hashScalar(i.pos.xy+vec2f(37.1,439.96))-.5)/255.;
    return vec4f(filmPrint(rgb)+noise,1.);
   }
   let a=textureLoad(alb,p,0);let b=textureLoad(prop,p,0);let c=textureLoad(emissive,p,0);
   let h=textureLoad(hdr,p,0).rgb;
   var color=transform(h*frame.post.x);
   if(debug==1u){color=a.rgb*a.rgb;}
   if(debug==2u){color=cameraNormal(2.*b.xy-1.)*.5+.5;}
   if(debug==3u){color=vec3f(b.z,b.w,a.w);}
   if(debug==4u){color=transform(c.rgb);}
   if(debug==5u){color=vec3f(textureLoad(raw,p,0).a);}
   if(debug==6u){color=vec3f(abs(textureLoad(moved,p,0).xy)*33.,0.);}
   if(debug==7u){color=vec3f(pow(textureLoad(depth,p,0),.37));}
   if(debug==8u){color=transform(textureLoad(raw,p,0).rgb*frame.post.x);}
   if(debug==17u){color=transform(textureSampleLevel(glow,smp,i.uv,0.).rgb*1.778);}
   let grain=(hashScalar(i.pos.xy)-.5)/255.;
   return vec4f(srgb(color)+grain,1.);
 }
`
  );
}

export const tone = createDisplayWGSL();

export class Display {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {GPUTextureFormat} fmt
   * @param {{ regular: GPUSampler }} bank
   * @param {{
   *   inspector?: import('@arcforge2/render-graph').DebugInspector | null,
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   lutSize?: number,
   *   profiles?: Record<string, object>,
   *   wgslChunks?: object,
   *   scope?: string,
   * }} [options]
   */
  constructor(engineOrDevice, fmt, bank, options = {}) {
    this._options = options;
    this._resources = options.resources ?? engineOrDevice?.resources ?? null;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.format = fmt;
    this.bank = bank;
    this.inspector = options.inspector ?? null;
    this.groups = {};
    this._disposed = false;
    this._allocate(engineOrDevice, fmt);
  }

  _allocate(engineOrDevice, fmt) {
    const code = createDisplayWGSL(this._options.wgslChunks);
    this.pipeline = triangle(this.d, 'Display · tone and debug', code, fmt);
    this.tints = new ColorVolume(engineOrDevice, this._options.lutSize ?? 40, {
      profiles: this._options.profiles,
      resources: this._resources,
      scope: this._options.scope ? `${this._options.scope}.lut` : 'post.lut',
    });
    this.glare = new Bloom(engineOrDevice, this.bank, {
      viewHeader: this._options.wgslChunks?.viewHeader,
    });
    this.meter = new Meter(engineOrDevice, {
      resources: this._resources,
      scope: this._options.scope ? `${this._options.scope}.meter` : 'post.meter',
      viewHeader: this._options.wgslChunks?.viewHeader,
    });
  }

  /**
   * Bind or replace the active DebugInspector instance.
   * @param {import('@arcforge2/render-graph').DebugInspector | null} inspector
   */
  setDebugInspector(inspector) {
    this.inspector = inspector ?? null;
    return this;
  }

  /**
   * Resolve the active debug view ID from DebugInspector or frame state.
   */
  resolveDebugView(frame) {
    if (this.inspector) {
      const m = this.inspector.mode ?? this.inspector.getView?.();
      if (Number.isFinite(m) && m !== 0) return m;
    }
    return frame?.debugView ?? frame?.settings?.debug ?? 0;
  }

  restore(nextEngineOrDevice, nextFormat = this.format) {
    if (nextEngineOrDevice) {
      this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
      if (nextEngineOrDevice.resources) this._resources = nextEngineOrDevice.resources;
    }
    this.format = nextFormat;
    this._disposed = false;
    this.groups = {};
    this.tints?.restore(nextEngineOrDevice);
    this.glare?.restore(nextEngineOrDevice);
    this.meter?.restore(nextEngineOrDevice);
    const code = createDisplayWGSL(this._options.wgslChunks);
    this.pipeline = triangle(this.d, 'Display · tone and debug', code, nextFormat);
  }

  resize(t, f) {
    const inputs = [t.air, t.present, t.past];
    this.meter.resize(t, f, inputs);
    const bloom = this.glare.resize(t, inputs, f.uniform);
    this.groups = {};
    const layout = this.pipeline.getBindGroupLayout(0);
    for (const [grade, volume] of Object.entries(this.tints.views)) {
      this.groups[grade] = inputs.map((hdr) =>
        set(this.d, layout, [
          f.uniform,
          hdr,
          t.base,
          t.normal,
          t.emission,
          t.flow,
          t.direct,
          t.depth,
          bloom,
          this.bank.regular,
          this.meter.buffer,
          volume,
          t.distortion,
        ])
      );
    }
  }

  encode(e, t, canvas, timer, frame, current = 0) {
    if (this._disposed) return;
    const settings = frame?.settings ?? {};
    const dbg = this.resolveDebugView(frame);
    if (((settings.bloom || settings.adapt) && dbg === 0) || dbg === 17) {
      this.glare.encode(e, t, current, timer);
    }
    if (settings.adapt && dbg === 0) {
      this.meter.encode(e, t, current, timer);
    }
    const q = e.beginRenderPass({
      label: 'Display',
      colorAttachments: [passColor(canvas)],
      timestampWrites: timer?.stamp?.('output'),
    });
    const grade = frame?.grade && this.groups[frame.grade] ? frame.grade : Object.keys(this.groups)[0];
    q.setPipeline(this.pipeline);
    q.setBindGroup(0, this.groups[grade][current] ?? this.groups[grade][0]);
    q.draw(3);
    q.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.tints?.dispose();
    this.glare?.dispose();
    this.meter?.dispose();
    this.groups = {};
    this.pipeline = null;
  }
}
