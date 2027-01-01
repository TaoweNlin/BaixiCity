import { viewHeader, shelterWGSL, shader, tex, set, passColor, estimateTextureBytes } from '@arcforge2/gpu';
import { alphaBlend } from './wgsl-common.js';

/**
 * World-space rain streaks, roof shelter heightfield culling, umbrella masking,
 * and ground concentric splash ripples + crowns.
 */
export const falling =
  viewHeader +
  /* wgsl */ `
@group(0) @binding(1) var roofs:texture_2d<u32>;
@group(0) @binding(2) var lighting:texture_2d<f32>;
` +
  shelterWGSL +
  /* wgsl */ `
struct Drop{
 @builtin(position) clip:vec4f,
 @location(0) uv:vec2f,
 @location(1) color:vec4f,
 @location(2) flags:vec2f,
}
fn mixBits(r:u32)->f32{
 var q=r;
 q=(q^(q>>16u))*0x7feb352du;
 q=(q^(q>>15u))*0x846ca68bu;
 return f32(q^(q>>16u))*(1./4294967296.);
}
fn corners(i:u32)->vec2f{
 var pts=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));
 return pts[i];
}
fn dead()->Drop{return Drop(vec4f(0.,0.,-2.,1.),vec2f(0.),vec4f(0.),vec2f(0.));}
fn umbrella(p:vec3f)->bool{
 let a=frame.sweep[0];let d=distance(p.xz,a.xz);
 return frame.weather.w>.45&&d<.676*frame.weather.w&&p.y<a.y+2.156-.26*d*d;
}
@vertex fn storm(@builtin(vertex_index) vid:u32,@builtin(instance_index) id:u32)->Drop{
 let t=frame.clock.x;
 let q=id*4761511u+9531u;
 let shift=vec3f(mixBits(q),mixBits(q+1u),mixBits(q+2u));
 let speed=7.181+4.184*shift.x;
 let wind=vec3f(1.672+.163*sin(t*.736),-speed,-.459+.184*cos(t*.47));
 let dims=vec3f(37.649,17.219,37.649);
 let a=frame.eye.xyz;
 let travel=vec3f(1.756,-speed,-.476)*t+vec3f(.294*sin(t*.513),0.,.267*cos(t*.47));
 let delta=(fract(shift+(travel-a)/dims+.5)-.5)*dims;
 let dist=length(delta);
 if(dist<.584+frame.rainTile.z||dist>18.77){return dead();}
 let p=a+delta;
 if(p.y<shelterHeight(p.xz)+.056||umbrella(p)){return dead();}
 var opacity=smoothstep(.633+frame.rainTile.z,2.416+frame.rainTile.z,dist)*(1.-smoothstep(8.,18.81,dist));
 opacity*=1.-smoothstep(6.7,8.54,abs(delta.y));
 let near=1.-smoothstep(1.,15.,dist);
 let uv=corners(vid);
 let at=frame.vp*vec4f(p,1.);
 if(at.w<.19||any(abs(at.xy)>vec2f(1.61)*at.w)){return dead();}
 let heading=frame.vp*vec4f(wind,0.);
 let fall=(heading.xy*at.w-at.xy*heading.w)*frame.screen.xy;
 let normal=normalize(vec2f(-fall.y,fall.x)+vec2f(.0001));
 var clip=at+heading*uv.y*(.00647+.00313*shift.y);
 let width=(.638+.453*shift.z+.504*near)*min(1.37,frame.screen.y*.00115);
 clip.x+=normal.x*uv.x*width*2.*frame.screen.z*clip.w;
 clip.y+=normal.y*uv.x*width*2.*frame.screen.w*clip.w;
 let high=vec3f(1.122,1.491,1.96);
 let tint=mix(high,vec3f(.326,.477,.796),frame.clock.y);
 let factor=(.201+.201*shift.z)*(.516+.607*near)*opacity*frame.weather.x;
 return Drop(clip,uv,vec4f(tint,factor),vec2f(0.,0.));
}
@vertex fn splash(@builtin(vertex_index) vid:u32,@builtin(instance_index) id:u32)->Drop{
 let t=frame.clock.x;
 let q=id*2736321u+37813u;
 let f=t*2.162+mixBits(q+3u);
 let age=fract(f);
 let key=q+u32(floor(f))*761033u;
 let r=vec2f(mixBits(key),mixBits(key+2u));
 let eye=frame.eye.xyz;
 let d=(fract(r-eye.xz/23.123+.5)-.5)*23.123;
 let loc=eye.xz+d;
 let h=shelterHeight(loc);
 let dist=length(vec3f(d.x,eye.y-h,d.y));
 if(dist>11.61||h< -6.||h>eye.y+2.){return dead();}
 if(umbrella(vec3f(loc.x,h,loc.y))){return dead();}
 let uv=corners(vid);
 let s=.046+.106*mixBits(key+1u);
 var p=vec3f(loc.x,h+.024,loc.y);
 let crown=id%6u==0u;
 if(crown){
    p+=vec3f(frame.view[0].x,.0,frame.view[2].x)*uv.x*s*.539;
    p.y+=s*(uv.y+1.)*.303-.012;
 }else{
    p.x+=s*uv.x;p.z+=s*uv.y;
 }
 let vec=frame.vp*vec4f(p,1.);
 let fade=(1.-smoothstep(5.4,11.61,dist))*frame.weather.x;
 let tint=mix(vec3f(.93,1.29,1.583),vec3f(.327,.611,1.176),frame.clock.y);
 return Drop(vec,uv,vec4f(tint,fade),vec2f(select(.91,2.,crown)+.322*mixBits(key+4u),age));
}
@fragment fn drizzle(i:Drop)->@location(0) vec4f{
 let q=i.uv;
 var k=i.color.a;
 if(i.flags.x<.5){
   k*=(1.-abs(q.x))*smoothstep(.0,.417,1.-abs(q.y))*(.86+.14*q.y);
 }else if(i.flags.x<1.5){
   let life=i.flags.y;
   let f=length(q);
   let w=max(fwidth(f),.041);
   let a=1.-smoothstep(.016,w+.05,abs(f-.091-life*.84));
   let b=1.-smoothstep(.017,w+.05,abs(f+.13-life*.63));
   let cut=.56+.44*cos(q.x*11.+q.y*5.+i.flags.x*78.);
   k*=(a+.44*b)*(.159+.061*frame.clock.y)*(1.-life)*min(1.,.12/w)*cut;
 }else{
   let life=i.flags.y;
   let u=(i.flags.x-2.)*3.1;
   let center=vec2f(.074+.697*life,life*(1.-life)*2.86);
   let left=length((q-vec2f(-center.x,center.y*1.47-1.))*vec2f(1.55,.81+u*.63));
   let right=length((q-vec2f(center.x*1.22,center.y*2.11-1.))*vec2f(1.63,1.+u*.76));
   let glint=1.-smoothstep(.041,.398,min(left,right));
   k*=.251*glint*(1.-smoothstep(.491,.977,life));
 }
 let light=textureLoad(lighting,vec2i(i.clip.xy),0).rgb;
 let warm=min(light,vec3f(3.7))*vec3f(.641,.52,.45);
 return vec4f(i.color.rgb+warm,clamp(k,.0,.611));
}
`;

export class Precipitation {
  /**
   * @param {GPUDevice} device
   * @param {{ resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [opts]
   */
  constructor(device, opts = {}) {
    this.d = device;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'atmosphere-rain';
    this.disposed = false;

    const label = 'atmosphere/rain-shelter-heights';
    this.texture = tex(device, label, 256, 256, 'r16uint', { render: false, upload: true });
    if (this.resources) {
      this.resources.track('texture', this.texture, estimateTextureBytes(256, 256, 'r16uint'), this.scope, label);
    }
    this.view = this.texture.createView();
    const m = shader(device, 'atmosphere/precipitation', falling);
    const build = (entryPoint) =>
      device.createRenderPipeline({
        label: `atmosphere/rain-${entryPoint}`,
        layout: 'auto',
        vertex: { module: m, entryPoint },
        primitive: { cullMode: 'none', topology: 'triangle-list' },
        depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater' },
        fragment: { module: m, entryPoint: 'drizzle', targets: [{ format: 'rgba16float', blend: alphaBlend }] },
      });
    this.drops = build('storm');
    this.splash = build('splash');
    this.streak = null;
    this.rings = null;
    this.sheet = null;
    this.total = 0;
  }

  resize(t, frame) {
    if (this.disposed) return;
    const truth = [frame.uniform, this.view, t.direct];
    this.streak = set(this.d, this.drops.getBindGroupLayout(0), truth);
    this.rings = set(this.d, this.splash.getBindGroupLayout(0), truth);
  }

  prepare(world, frame) {
    if (this.disposed) return;
    const state = typeof world?.getWeatherState === 'function' ? world.getWeatherState() : frame.weather ?? world?.climate;
    frame.roofs = this.view;
    if (!state) return;
    frame.weather = state;
    const wet = state.wetness ?? state.wet ?? 0;
    const rain = state.rainIntensity ?? state.rain ?? 0;
    if (wet < 0.001 && rain < 0.001) return;
    const field = state.shelterTexture ?? state.sheet;
    if (field?.data && (typeof field.update !== 'function' || field.update(world, frame.cameraPosition ?? frame.cam?.position) || this.sheet !== field)) {
      this.d.queue.writeTexture({ texture: this.texture }, field.data, { bytesPerRow: 512 }, [256, 256]);
      this.sheet = field;
    }
  }

  encode(encoder, t, frame, timer) {
    this.total = 0;
    if (this.disposed || !this.streak || !this.rings) return;
    const rain = frame.weather?.rainIntensity ?? frame.weather?.rain ?? 0;
    const debug = frame.settings?.debug ?? frame.debugView ?? 0;
    if (rain < 0.007 || debug !== 0) return;
    const k = frame.quality === 'high' ? 1.272 : frame.quality === 'low' ? 0.57 : 1;
    const power = Math.min(1, 0.35 + rain * 0.807) * k;
    const drops = Math.round(17382 * power);
    const splashes = Math.round(1927 * power);
    const pass = encoder.beginRenderPass({
      label: 'atmosphere/rain-and-splashes',
      colorAttachments: [passColor(t.main, null)],
      depthStencilAttachment: { view: t.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('rain'),
    });
    pass.setPipeline(this.drops);
    pass.setBindGroup(0, this.streak);
    pass.draw(6, drops);
    pass.setPipeline(this.splash);
    pass.setBindGroup(0, this.rings);
    pass.draw(6, splashes);
    pass.end();
    this.total = drops + splashes;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.resources) this.resources.release(this.texture);
    else this.texture.destroy();
    this.streak = null;
    this.rings = null;
    this.sheet = null;
  }
}
