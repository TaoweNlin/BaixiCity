/**
 * Hierarchical screen-space reflections (SSR) with virtual-image temporal
 * reprojection, planar water reflection blending with exact sky energy
 * conservation, anisotropic grazing blur, rear-view mirror compositing, and
 * local radiance probe fallback.
 *
 * Accepts optional WGSL chunks (`vectorTools`, `lightFunctions`, `radianceWGSL`,
 * `traceSource`, `viewHeader`) via constructor options — zero cross-L3 imports.
 */

import { viewHeader as defaultViewHeader, kernel, set, dispatch } from '@arcforge2/gpu';
import { radianceWGSL as defaultRadianceWGSL } from './radiance/index.js';
import { traceSource as defaultTraceSource } from './trace.wgsl.js';
import { defaultVectorTools, defaultLightFunctions } from './wgsl-defaults.js';

export const prefilterWGSL = /* wgsl */ `
 @group(0) @binding(0) var src:texture_2d<f32>;
 @group(0) @binding(1) var bufferOut:texture_storage_2d<rgba16float,write>;
 @group(0) @binding(2) var screenSampler:sampler;
 @compute @workgroup_size(8,8)
 fn work(@builtin(global_invocation_id) id:vec3u){
  let wh=textureDimensions(bufferOut);
  if(any(id.xy>=wh)){return;}
  let uv=(vec2f(id.xy)+.5)/vec2f(wh);
  let dx=vec2f(.614,0.)/vec2f(wh);let dy=vec2f(0.,.614/f32(wh.y));
  let color=textureSampleLevel(src,screenSampler,uv,0.).rgb*.53
    +.1175*(textureSampleLevel(src,screenSampler,uv-dx-dy,0.).rgb+textureSampleLevel(src,screenSampler,uv+dx-dy,0.).rgb
       +textureSampleLevel(src,screenSampler,uv+dx+dy,0.).rgb+textureSampleLevel(src,screenSampler,uv-dx+dy,0.).rgb);
  textureStore(bufferOut,id.xy,vec4f(color,1.));
 }`;

/**
 * Assemble the SSR trace and composite WGSL shaders using optional injected chunks.
 */
export function createReflectionShaders(chunks = {}) {
  const vh = chunks.viewHeader ?? defaultViewHeader;
  const vt = chunks.vectorTools ?? defaultVectorTools;
  const lf = chunks.lightFunctions ?? defaultLightFunctions;
  const tr = chunks.traceSource ?? defaultTraceSource;
  const rad = typeof chunks.radianceWGSL === 'function'
    ? chunks.radianceWGSL(0, 10)
    : chunks.radianceWGSL ?? defaultRadianceWGSL(0, 10);

  const trace =
    vh +
    vt +
    /* wgsl */ `
@group(0) @binding(1) var depth:texture_depth_2d;
@group(0) @binding(2) var details:texture_2d<f32>;
@group(0) @binding(3) var intervals:texture_2d<f32>;
@group(0) @binding(4) var sourceColor:texture_2d<f32>;
@group(0) @binding(5) var energy:texture_2d<f32>;
@group(0) @binding(6) var linearSample:sampler;
@group(0) @binding(7) var gloss:texture_storage_2d<rgba16float,write>;
@group(0) @binding(8) var<uniform> plane:vec4f;
@group(0) @binding(9) var previousGloss:texture_2d<f32>;
@group(0) @binding(10) var previousSurface:texture_2d<f32>;
@group(0) @binding(11) var surfaceTag:texture_storage_2d<rgba16float,write>;
@group(0) @binding(12) var motion:texture_2d<f32>;
fn readFineDepth(coord:vec2i)->f32{return textureLoad(depth,coord,0);}
fn readFineNormal(coord:vec2i)->vec3f{return cameraNormal(textureLoad(details,coord,0).xy*2.-1.);}
` +
    tr +
    /* wgsl */ `
fn moving(pixel:vec2u,pos:vec3f)->f32{
 let old=frame.prevVP*vec4f(pos,1.);
 let uv=(vec2f(pixel)+.5)*frame.screen.zw;
 let object=uv-textureLoad(motion,pixel,0).xy-clipUV(old);
 return length(object*frame.screen.xy);
}
fn reflectedHistory(q:vec2u,p:vec2u,pos:vec3f,n:vec3f,rough:f32,hit:vec4f,now:vec4f)->vec4f{
 if(textureDimensions(surfaceTag).x<=1u){return now;}
 let s=min(vec2u(hit.xy*frame.screen.xy),textureDimensions(depth)-1u);
 let object=unproject((vec2f(s)+.5)*frame.screen.zw,textureLoad(depth,s,0));
 let offset=object-pos;
 let path=length(offset);
 let velocity=max(moving(p,pos),moving(s,object));
 let lens=-(frame.view*vec4f(pos,1.)).z;
 let tag=vec4f(normalOctEncoded(n),lens,select(path,-path,velocity>1.25));
 textureStore(surfaceTag,q,tag);
 if(frame.clip.w<.5||velocity>1.25||textureDimensions(previousSurface).x<=1u){return now;}
 // Reproject the virtual image, not just the reflecting point.
 let virtualPoint=object-2.*dot(offset,n)*n;
 let old=frame.prevVP*vec4f(virtualPoint,1.);
 let eyeSpace=frame.prevVP*vec4f(pos,1.);
 let uv=clipUV(old);
 if(old.w<=.0||eyeSpace.w<=.0||any(uv<=vec2f(.0))||any(uv>=vec2f(1.))){return now;}
 let at=vec2i(uv*frame.screen.xy*.5);
 let last=textureLoad(previousSurface,at,0);
 if(last.w<=.0){return now;}
 let normalFit=smoothstep(.968,.999,dot(cameraNormal(last.xy),n));
 let depthFit=1.-smoothstep(.012,.078,abs(eyeSpace.w-last.z)/max(1.,eyeSpace.w));
 let pathFit=1.-smoothstep(.041,.237,abs(last.w-path)/max(1.,path));
 let speed=length((uv-(vec2f(p)+.5)*frame.screen.zw)*frame.screen.xy);
 let movement=(1.-smoothstep(.18,1.25,velocity))*(1.-smoothstep(4.,46.,speed));
 let weight=normalFit*depthFit*pathFit*movement;
 if(weight<.003){return now;}
 let prior=textureLoad(previousGloss,at,0);
 let radius=now.rgb*(.262+.754*rough)+.029;
 let clipped=clamp(prior.rgb,now.rgb-radius,now.rgb+radius);
 let consistency=1./(1.+dot(abs(prior.rgb-clipped),vec3f(.61,1.23,.37)));
 let alpha=.731*weight*consistency*smoothstep(.09,.619,prior.a);
 return vec4f(mix(now.rgb,clipped,alpha),mix(now.a,prior.a,.6*alpha));
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) index:vec3u){
 let q=index.xy;
 if(any(q>=textureDimensions(gloss))){return;}
 let p=min(q*2u+1u,textureDimensions(depth)-1u);
 let z=textureLoad(depth,p,0);
 let raw=textureLoad(details,p,0);
 let r=raw.z;
 let k=f32(i32(round(textureLoad(energy,p,0).w))&15);
 let pane=(k==2.||k==9.||k==11.)&&r<.446;
 if(textureDimensions(surfaceTag).x>1u){textureStore(surfaceTag,q,vec4f(.0));}
 if(z<frame.clip.x/select(163.,451.,pane)||r>.76||k==3.||k==1.||k==8.){textureStore(gloss,q,vec4f(.0));return;}
 let n=cameraNormal(raw.xy*2.-1.);
 let uv=(vec2f(p)+.5)*frame.screen.zw;
 let point=unproject(uv,z);
 // A live plane fully owns its own water body; skip redundant SSR ray.
 if(k==4.&&plane.y>=1.&&frame.post.w<.5&&abs(point.y-plane.x)<=.08){
   textureStore(gloss,q,vec4f(.0));return;
 }
 let v=normalize(frame.eye.xyz-point);
 let reflection=reflect(-v,n);
 let grazing=clamp(dot(n,v),.0,1.);
 if(r>.51&&grazing>.554&&raw.w<.17){textureStore(gloss,q,vec4f(.0));return;}
 let shift=fract(hashScalar(vec2f(p))+.618033989*frame.clock.w);
 let result=tracePath(point,n,reflection,r,shift,select(32,60,r<.33),k!=4.);
 if(result.w<=.001){textureStore(gloss,q,vec4f(.0));return;}
 let mip=lodFromRay(result.z,r);
 var rgb=textureSampleLevel(sourceColor,linearSample,result.xy,mip).rgb;
 if(k!=4.&&mip>.26&&r<.591){
   let axis=(frame.view*vec4f(n,0.)).xy*vec2f(1.,-1.);
   let spread=(1.-grazing)*smoothstep(.26,1.84,mip);
   let delta=axis*frame.screen.zw*min(17.,exp2(mip)*1.18)*spread;
   let a=textureSampleLevel(sourceColor,linearSample,result.xy-delta,mip).rgb;
   let b=textureSampleLevel(sourceColor,linearSample,result.xy+delta,mip).rgb;
   rgb=mix(rgb,(a+b)*.5,.464*spread);
 }
 var current=vec4f(min(vec3f(23.),rgb),result.w);
 if(k!=4.){current=reflectedHistory(q,p,point,n,r,result,current);}
 textureStore(gloss,q,current);
}`;

  const composite =
    vh +
    vt +
    lf +
    rad +
    /* wgsl */ `
@group(0) @binding(1) var depth:texture_depth_2d;
@group(0) @binding(2) var prop:texture_2d<f32>;
@group(0) @binding(3) var image:texture_2d<f32>;
@group(0) @binding(4) var gloss:texture_2d<f32>;
@group(0) @binding(5) var pigment:texture_2d<f32>;
@group(0) @binding(6) var outImage:texture_storage_2d<rgba16float,write>;
@group(0) @binding(7) var envMap:texture_2d<f32>;
@group(0) @binding(8) var envSampler:sampler;
@group(0) @binding(9) var energy:texture_2d<f32>;
@group(0) @binding(12) var waterScreen:texture_2d<f32>;
@group(0) @binding(13) var<uniform> plane:vec4f;
@group(0) @binding(14) var<uniform> reverseFrame:View;
@group(0) @binding(15) var seaSky:texture_2d<f32>;
fn rearRadiance(uv:vec2f)->vec3f{
 let st=clamp(uv,vec2f(.003),vec2f(.997));
 let reflected=textureSampleLevel(waterScreen,envSampler,st,0.);
 let clip=vec4f(st*vec2f(2.,-2.)+vec2f(-1.,1.),.013,1.);
 let wp=reverseFrame.invVP*clip;
 let dir=normalize(wp.xyz/wp.w-reverseFrame.eye.xyz);
 let sky=textureSampleLevel(envMap,envSampler,hemiUV(dir),1.625).rgb;
 let painted=reflected.rgb+sky*(1.-reflected.a);
 return painted*vec3f(.673,.756,.846)+vec3f(.012,.016,.028);
}
fn coastCoverage(point:vec3f,d:f32)->vec2f{
 let gap=abs(point.y-plane.x);
 let same=1.-smoothstep(.08,.24,gap);
 let angular=1.-smoothstep(.014,.035,gap/max(1.,d));
 return vec2f(mix(point.y,plane.x,same),sat(plane.y)*max(same,angular));
}
fn reflectedCoast(point:vec3f,n:vec3f,nv:f32,rough:f32,sheet:vec2f,pixel:vec2i)->vec4f{
 if(sheet.y<.001){return vec4f(.0);}
 let pos=clipUV(frame.vp*vec4f(point.x,sheet.x,point.z,1.));
 let right=vec2f(frame.view[0].x,frame.view[2].x);
 let slope=vec2f(dot(n.xz,right),dot(n.xz,vec2f(-right.y,right.x)));
 let focus=clamp(frame.proj[1].y*.56,.79,1.18);
 let bend=mix(.061,.089,smoothstep(.025,.42,nv))*focus;
 let st=pos+slope*vec2f(1.,5.)*(bend*inverseSqrt(1.+29.*dot(slope,slope)));
 let edge=smoothstep(vec2f(.002),vec2f(.042),min(st,1.-st));
 let coverage=edge.x*edge.y*sheet.y;
 if(coverage<=.0001){return vec4f(.0);}

 let broad=smoothstep(.098,.323,rough);
 let texel=plane.zw*mix(vec2f(.61,.83),vec2f(.94,1.96),broad);
 let guard=min(vec2f(.49),texel+plane.zw*.51);
 let p=clamp(st,guard,1.-guard);
 let ry=vec2f(texel.x,-texel.y);
 var offset=vec2f(.0);
 if(frame.clip.w>.5&&any(frame.jitter.xy!=vec2f(.0))){
   let seed=fract(52.982*fract(dot(vec2f(pixel),vec2f(.06711056,.00583715))));
   let tick=f32(u32(frame.clock.w)&255u);
   offset=fract(vec2f(seed,seed*1.776)+tick*vec2f(.618034,.754878))-.5;
 }
 let spread=(vec2f(2.04,3.66)+offset*vec2f(.986,1.431))*texel.y;
 let mid=vec2f(0.,spread.x);let tail=vec2f(0.,spread.y);
 let rgba=textureSampleLevel(waterScreen,envSampler,p,0.)*.25+
   (textureSampleLevel(waterScreen,envSampler,p+texel,0.)+
    textureSampleLevel(waterScreen,envSampler,p-texel,0.)+
    textureSampleLevel(waterScreen,envSampler,p-ry,0.)+
    textureSampleLevel(waterScreen,envSampler,p+ry,0.))*.09375+
   (textureSampleLevel(waterScreen,envSampler,p+mid,0.)+
    textureSampleLevel(waterScreen,envSampler,p-mid,0.))*.125+
   (textureSampleLevel(waterScreen,envSampler,p+tail,0.)+
    textureSampleLevel(waterScreen,envSampler,p-tail,0.))*.0625;
 return rgba*coverage;
}
var<workgroup> sampleNormals:array<vec4f,36>;
var<workgroup> sampleHits:array<vec4f,36>;
var<workgroup> sampleDepth:array<f32,36>;

fn loadGloss(gid:vec2u){
 let tileBase=vec2i(gid>>vec2u(3u))*4-vec2i(1);
 let lane=(gid.y&7u)*8u+(gid.x&7u);
 if(lane<36u){
   let j=lane/6u;let i=lane%6u;
   let q=clamp(tileBase+vec2i(i32(i),i32(j)),vec2i(0),vec2i(textureDimensions(gloss))-1);
   let s=min(q*2+1,vec2i(textureDimensions(depth))-1);
   let tap=textureLoad(prop,s,0);
   let hit=textureLoad(gloss,q,0);
   sampleNormals[lane]=vec4f(cameraNormal(tap.xy*2.-1.),tap.z);
   sampleDepth[lane]=textureLoad(depth,s,0);
   sampleHits[lane]=hit;
   
 }
 workgroupBarrier();
}

fn screenReflection(p:vec2i,z:f32,n:vec3f,rough:f32,water:bool)->vec4f{
 var sum=vec3f(.0);var valid=.0;var weight=.0;
 let q=vec2f(p-1)*.5;
 let dim=vec2i(textureDimensions(gloss));
 let mid=p/2;
 let local=vec2u(mid)&vec2u(3u);
 
 for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
   let dst=clamp(mid+vec2i(x,y),vec2i(0),dim-1);
   let delta=q-vec2f(dst);
   
   let index=local.x+u32(x+1)+(local.y+u32(y+1))*6u;
   let z1=sampleDepth[index];
   let tap=sampleNormals[index];
   let n1=tap.xyz;
   
   let dl=abs(z1-z)/max(.000014,z);
   let seam=select(17.*abs(tap.w-rough),.0,water);
   let w=exp2(-dl*76.-dot(delta,delta)*mix(3.184,.73,rough)-43.*(1.-sat(dot(n,n1)))-seam);
   let hit=sampleHits[index];
   sum+=hit.rgb*hit.a*w;
   valid+=hit.a*w;
   weight+=w;
 }}
 let reflected=sum/max(.00001,valid);
 let confidence=sat(valid/max(.048,weight))*(1.-smoothstep(.48,.78,rough));
 return vec4f(reflected,confidence);
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) gid:vec3u){
 loadGloss(gid.xy);
 let p=vec2i(gid.xy);if(any(p>=vec2i(textureDimensions(depth)))){return;}
 let base=textureLoad(image,p,0);
 let debug=i32(frame.post.w+.5);
 let z=textureLoad(depth,p,0);
 let m=textureLoad(prop,p,0);
 let srcKind=f32(i32(round(textureLoad(energy,p,0).w))&15);
 let kind=select(srcKind,2.,srcKind==11.);
 if(kind==8.&&plane.y< -.5){
   let uv=textureLoad(energy,p,0).xy;
   textureStore(outImage,p,vec4f(rearRadiance(uv),1.));return;
 }
 let water=kind==4.&&(debug==0||debug==19);
 let pane=(kind==2.||kind==9.)&&m.z<.446;
 let inTrace=z>=frame.clip.x/select(163.,451.,pane);
 if(z<=1.e-9||(!inTrace&&(!water||plane.y<=.001))||m.z>.76||kind==3.||kind==1.||(debug==19&&!water)){
   textureStore(outImage,p,select(base,vec4f(.0,.0,.0,1.),debug==12||debug==13||debug==18||debug==19));return;
 }
 let point=unproject((vec2f(p)+.5)*frame.screen.zw,z);
 let toEye=frame.eye.xyz-point;
 let d=length(toEye);
 let v=toEye/max(.00001,d);
 let n=cameraNormal(m.xy*2.-1.);
 let nv=clamp(abs(dot(n,v)),.003,1.);
 let rough=m.z;
 var sheet=vec2f(0.);var energyWeight=1.;var traceWeight=1.;
 if(water){
   energyWeight=(1.-smoothstep(.277,.404,rough))*(1.-smoothstep(4180.,5000.,d));
   if(energyWeight<.0001&&debug==0){textureStore(outImage,p,base);return;}
   sheet=coastCoverage(point,d);
   traceWeight=.86*(1.-sheet.y)*smoothstep(frame.clip.x/163.,frame.clip.x/132.,z);
 }
 var hit=vec4f(.0);
 if(inTrace&&traceWeight>.0&&debug!=19){
   hit=screenReflection(p,z,n,rough,kind==4.);
 }
 if(water){
   let planar=reflectedCoast(point,n,nv,rough,sheet,p);
   if(debug==19){textureStore(outImage,p,vec4f(planar.rgb,1.));return;}
   let seen=textureLoad(seaSky,p,0);
   let reflection=planar+vec4f(hit.rgb,1.)*(hit.a*traceWeight);
   let change=reflection.rgb*seen.a-seen.rgb*reflection.a;
   textureStore(outImage,p,vec4f(max(vec3f(.0),base.rgb+change*energyWeight),base.a));return;
 }
 
 let r=reflect(-v,n);
 let dir=hemiUV(r);
 let level=max(.82,m.z*f32(textureNumLevels(envMap)-1u));
 let env=textureSampleLevel(envMap,envSampler,dir,level).rgb;
 let sky=mix(frame.bounce.rgb,env,smoothstep(-.17,.16,r.y));
 let a=textureLoad(pigment,p,0);
 let f0=mix(vec3f(select(select(.04,.072,kind==2.),.0201,kind==4.)),a.rgb*a.rgb,m.w);
 let factor=max(vec3f(0.),splitEnv(f0,rough,nv))*a.w;
 let reflected=hit.rgb;let confidence=hit.a;
 let modulator=mix(1.,.48,smoothstep(.15,.56,rough));
 let reflectionTint=select(mix(1.,.622,smoothstep(.12,.68,m.w)),.964,pane||kind==4.||kind==6.);
 let compensation=clamp(confidence*modulator*reflectionTint,.0,1.);
 let retained=localRadiance(point,r,rough,sky,envSampler);
 let positionLight=mix(retained,reflected,compensation);
 let film=select(0.,1.-smoothstep(.154,.355,rough),kind==7.&&point.y<-.25&&point.y>-.94);
 let reach=select(163.,451.,pane);
 let taper=1.-smoothstep(reach*.768,reach,frame.clip.x/max(z,1.e-9));
 let glaze=select(1.,1.+.51*(1.-smoothstep(.128,.36,rough)),pane);
 let color=max(vec3f(0.),base.rgb+(positionLight-sky)*min(factor*glaze,vec3f(1.))*(1.-.621*film)*taper);
 var shadedResult=vec4f(color,base.a);
 if(debug==12){shadedResult=vec4f(reflected*confidence,1.);}
 if(debug==13){shadedResult=vec4f(vec3f(confidence),1.);}
 if(debug==18){shadedResult=vec4f(retained,1.);}
 textureStore(outImage,p,shadedResult);
}
`;

  return { prefilter: prefilterWGSL, trace, composite };
}

/**
 * Reflections coordinator (prefilter + hierarchical SSR trace + virtual-image
 * history + planar water / local radiance composite).
 */
export class Gloss {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ regular: GPUSampler }} bank
   * @param {{ wgslChunks?: object, resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [options]
   */
  constructor(engineOrDevice, bank, options = {}) {
    this._options = options;
    this._scope = options.scope ?? 'water.reflections';
    this._resources = options.resources ?? engineOrDevice?.resources ?? null;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.bank = bank;
    this.info = { frames: 0, reuses: 0, resets: 0, bytes: 0, history: false };
    this.k = 0;
    this.last = -2;
    this.mips = [];
    this.groups = [];
    this._disposed = false;
    this._buildPipelines();
  }

  _buildPipelines() {
    const shaders = createReflectionShaders(this._options.wgslChunks);
    this.reduce = kernel(this.d, 'Reflection · prefilter', shaders.prefilter);
    this.trace = kernel(this.d, 'Reflection · hierarchical trace', shaders.trace);
    this.blend = kernel(this.d, 'Reflection · energy composite', shaders.composite);
  }

  restore(nextEngineOrDevice) {
    if (nextEngineOrDevice) {
      this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
      if (nextEngineOrDevice.resources) this._resources = nextEngineOrDevice.resources;
    }
    this._disposed = false;
    this.k = 0;
    this.last = -2;
    this.mips = [];
    this.groups = [];
    this._buildPipelines();
  }

  resize(t, f, sky, enclosure) {
    const levels = 1 + Math.min(5, Math.floor(Math.log2(Math.max(t.w, t.h))));
    t.add('shaded', 'rgba16float', { levels, store: true, upload: true, copy: true, render: false });
    const view = (i) => t.shadedTex.createView({ baseMipLevel: i, mipLevelCount: 1 });
    t.surface = view(0);
    const d = this.d;
    this.mips = [];
    for (let i = 1; i < levels; i++) {
      const bind = set(d, this.reduce.getBindGroupLayout(0), [view(i - 1), view(i), this.bank.regular]);
      this.mips.push({ bind, w: Math.max(1, t.w >> i), h: Math.max(1, t.h >> i) });
    }
    this.w = Math.ceil(t.w / 2);
    this.h = Math.ceil(t.h / 2);
    const add = (name, w = this.w, h = this.h) => t.add(name, 'rgba16float', { render: false, store: true }, w, h);
    const off = add('reflectionCut', 1, 1);
    this.temporal = f.quality !== 'low' && this.w > 1 && !!t.flow;
    const history = this.temporal ? [add('gloss'), add('glossBack')] : [add('gloss'), off];
    const tags = this.temporal ? [add('glossTag'), add('glossBackTag')] : [add('glossSkip', 1, 1)];
    this.info.bytes = this.temporal ? 24 * this.w * this.h + 8 : 16;
    this.info.history = false;
    const tide = f.tide ?? f.waterPlane;
    this.groups = tags.map((tag, i) => {
      const traceBind = (old) =>
        set(d, this.trace.getBindGroupLayout(0), [
          f.uniform,
          t.depth,
          t.normal,
          t.range,
          t.shaded,
          t.emission,
          this.bank.regular,
          history[i],
          tide.params,
          history[1 - i],
          old,
          tag,
          t.flow ?? t.normal,
        ]);
      const mix = set(d, this.blend.getBindGroupLayout(0), [
        f.uniform,
        t.depth,
        t.normal,
        t.surface,
        history[i],
        t.base,
        t.main,
        sky.view,
        sky.sampler,
        t.emission,
        enclosure.view,
        enclosure.uniform,
        t.waterPlane,
        tide.params,
        tide.uniform,
        t.indirect,
      ]);
      return { fresh: traceBind(off), past: this.temporal ? traceBind(tags[1 - i]) : null, mix };
    });
    this.k = 0;
    this.last = -2;
    this.traceBind = this.groups[0].fresh;
    this.mixBind = this.groups[0].mix;
  }

  stats() {
    return { ...this.info };
  }

  encode(e, t, f, timer) {
    if (this._disposed) return;
    const dbg = f.debugView ?? f.settings?.debug ?? 0;
    if ((f.settings?.reflections === false || dbg !== 0) && dbg !== 12 && dbg !== 13 && dbg !== 18 && dbg !== 19) {
      this.last = -2;
      this.info.history = false;
      e.copyTextureToTexture({ texture: t.shadedTex }, { texture: t.mainTex }, [t.w, t.h]);
      return;
    }
    const live = this.temporal && f.settings?.reflectionHistory !== false && dbg === 0;
    const cloud = f.weather?.cloud ?? f.weather?.cloudCover ?? 0;
    const wet = f.weather?.wet ?? f.weather?.wetness ?? 0;
    const same = f.grade === this.grade && Math.abs(wet - this.wet) < 0.137 && Math.abs(cloud - this.cloud) < 0.17;
    const reuse = live && same && !!f.history && this.last + 1 === f.frameIndex && f.dt < 0.085 && !(f.time < this.time);
    this.wet = wet;
    this.cloud = cloud;
    this.grade = f.grade;
    this.time = f.time;
    const group = this.groups[this.k];
    this.traceBind = reuse ? group.past : group.fresh;
    this.mixBind = group.mix;
    this.last = live ? f.frameIndex : -2;
    if (this.temporal) this.k ^= 1;
    this.info.history = reuse;
    this.info.frames++;
    if (reuse) this.info.reuses++;
    else if (live) this.info.resets++;

    const a = e.beginComputePass({ label: 'Rough radiance', timestampWrites: timer?.stamp?.('prefilter') });
    for (const { w, h, bind } of this.mips) {
      a.setPipeline(this.reduce);
      a.setBindGroup(0, bind);
      dispatch(a, w, h);
    }
    a.end();

    const b = e.beginComputePass({ label: 'Hierarchical specular trace', timestampWrites: timer?.stamp?.('trace') });
    b.setPipeline(this.trace);
    b.setBindGroup(0, this.traceBind);
    dispatch(b, this.w, this.h);
    b.end();

    const c = e.beginComputePass({ label: 'Confidence fit', timestampWrites: timer?.stamp?.('gloss') });
    c.setPipeline(this.blend);
    c.setBindGroup(0, this.mixBind);
    dispatch(c, t.w, t.h);
    c.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.mips = [];
    this.groups = [];
    this.traceBind = null;
    this.mixBind = null;
    this.reduce = null;
    this.trace = null;
    this.blend = null;
  }
}
