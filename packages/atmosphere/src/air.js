import { viewHeader, kernel, set, dispatch, estimateTextureBytes } from '@arcforge2/gpu';
import {
  vectorTools,
  defaultPhotometryWGSL,
  defaultShadowDomainWGSL,
  buildDefaultSolarCoordsWGSL,
} from './wgsl-common.js';
import { createSunColumnsWGSL } from './solar-disc.js';
import { conesWGSL } from './cones.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
};

/**
 * Build the froxel volumetric scattering integration compute shader.
 */
export function createAirVolumeWGSL({
  photometryWGSL = defaultPhotometryWGSL,
  shadowDomainWGSL = defaultShadowDomainWGSL,
  solarCoordsWGSL = null,
  solarProjection = undefined,
  sunColumnsWGSL = null,
  cloudDomain = undefined,
} = {}) {
  const coords = solarCoordsWGSL ?? buildDefaultSolarCoordsWGSL(solarProjection);
  const columns = sunColumnsWGSL ?? createSunColumnsWGSL(8, 9, 'skySampler', cloudDomain);
  return (
    viewHeader +
    vectorTools +
    photometryWGSL +
    coords +
    shadowDomainWGSL +
    /* wgsl */ `
@group(0) @binding(1) var volumes:texture_storage_3d<rgba16float,write>;
@group(0) @binding(2) var map:texture_depth_2d_array;
@group(0) @binding(3) var pcf:sampler_comparison;
@group(0) @binding(4) var<storage,read> lights:Bundle;
@group(0) @binding(5) var<storage,read> tiles:array<Tile>;
@group(0) @binding(6) var suburbs:texture_depth_2d;
@group(0) @binding(7) var boroughs:texture_depth_2d_array;
${columns}
@group(0) @binding(10) var skySampler:sampler;
@group(0) @binding(11) var depthRanges:texture_2d<f32>;
fn columnLimit(uv:vec2f,grid:vec2f)->f32{
 if(frame.flags.z+frame.flags.w+frame.post.y<.5||textureNumLevels(depthRanges)<5u||frame.proj[2].w!= -1.){return 1.e8;}
 let reach=1./grid;
 let last=vec2i(textureDimensions(depthRanges,4))-1;
 let a=clamp(vec2i(floor((uv-reach)*frame.screen.xy/32.)),vec2i(0),last);
 let b=clamp(vec2i(floor((uv+reach)*frame.screen.xy/32.)),vec2i(0),last);
 if(any(b-a>vec2i(1))){return 1.e8;}
 let z=min(min(textureLoad(depthRanges,a,4).y,textureLoad(depthRanges,b,4).y),
           min(textureLoad(depthRanges,vec2i(a.x,b.y),4).y,textureLoad(depthRanges,vec2i(b.x,a.y),4).y));
 let near=frame.clip.x;let far=frame.clip.y;
 let axial=near*far/(near+z*(far-near));
 let corner=(abs(uv*2.-1.)+2.*reach+abs(frame.proj[2].xy))/vec2f(frame.proj[0][0],frame.proj[1][1]);
 return axial*sqrt(1.+dot(corner,corner))*1.016+.047;
}
fn distantAirShade(p:vec3f)->f32{
 let u=blockSun(p,4096.);
 if(max(abs(u.x),abs(u.y))<.977&&u.z>.0&&u.z<1.){
    return textureSampleCompareLevel(boroughs,pcf,u.xy*.5+.5,1,u.z-.000044);
 }
 let q=projectedMetres(p);
 if(max(abs(q.x),abs(q.y))>.989||q.z<=0.||q.z>=1.){return 1.;}
 return textureSampleCompareLevel(suburbs,pcf,q.xy*.5+.5,q.z-.00068);
}
fn shadowed(p:vec3f,disc:vec2f)->f32{
 if(frame.flags.y<.5){return 1.;}
 var rest=1.;
 var sum=0.;
 for(var k=0;k<min(3,i32(textureNumLayers(map)));k++){
    let q=shadowUV(p,k);
    let edge=shadowMargin(q);
    if(edge<=.009){continue;}
    let take=smoothstep(.009,.078,edge)*rest;
    let scale=select(.000113,select(.000439,.00148,k==0),k<2);
    let sampleUV=q.xy+disc*scale;
    sum+=take*textureSampleCompareLevel(map,pcf,sampleUV,k,q.z-.000014);
    rest-=take;
    if(rest<=0.){return sum;}
 }
 return sum+rest*distantAirShade(p);
}
fn phaseHG(mu:f32,g:f32)->f32{
 return .07957747*(1.-g*g)*pow(max(.005,1.+g*g-2.*g*mu),-1.5);
}
fn slices(i:f32,n:f32)->f32{return 3.81*(exp2(10.271*n*i)-1.);}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let cell=id.xy;let dim=textureDimensions(volumes);
 if(any(cell>=dim.xy)){return;}
 let uv=(vec2f(cell)+.5)/vec2f(dim.xy);
 let ray=normalize(unproject(uv,0.)-frame.eye.xyz);
 let farthest=columnLimit(uv,vec2f(dim.xy));
 let mu=clamp(dot(ray,frame.sun.xyz),-1.,1.);
 let night=frame.clock.y;let dusk=frame.clock.z;
 let overcast=frame.weather.z;
 let clear=(1.-night)*(1.-.88*overcast);
 let horizon=1.-smoothstep(.154,.654,abs(ray.y));
 let molecular=.0596831*(1.+mu*mu);
 let aerosol=phaseHG(mu,.542);
 let forward=phaseHG(mu,mix(.827,.864,dusk));
 let narrow=forward/(1.+.314*forward);
 let daylight=frame.key.rgb*mix(vec3f(1.,.978,.934),vec3f(1.109,.949,.769),dusk);
 let shaftColour=daylight*(.071+.538*aerosol+.431*narrow)*(.361+.639*clear);
 let background=daylight*(.032+.304*min(.53,aerosol)+.059*narrow);
 let twilight=mix(vec3f(.047,.124,.261),vec3f(.267,.119,.147),dusk);
 let strand=mix(twilight,vec3f(.005,.017,.052),night);
 let sky=mix(frame.haze.rgb*vec3f(.279,.312,.392),vec3f(.009,.024,.055),night);
 let upper=sky*(.59+3.47*molecular);
 let fog=mix(.000793,.001358,dusk);
 let falloff=mix(.042,.066,night);
 let df=1./f32(dim.z-1u);
 let stochastic=select(0.,1.,dot(frame.jitter.xy,frame.jitter.xy)>.0);
 let seed=hashScalar(vec2f(cell));
 let offset=fract(seed+.618033989*frame.clock.w*stochastic);
 let theta=6.2831853*offset;
 let disc=vec2f(cos(theta),sin(theta))*sqrt(fract(seed*37.616))*stochastic;
 var trans=1.;
 var total=vec3f(.0);
 let tile=binFor(vec2u(uv*frame.screen.xy));
 let count=min(11u,tiles[tile].count);
 
 // The first eleven ordered candidates do not change within this column.
 var admitted=0u;
 if(lights.n.y!=0x41495231u||(lights.n.z&2u)!=0u){
    for(var j=0u;j<count;j++){
      let lamp=lights.value[tiles[tile].index[j]];
      if(lamp.lumens.w>2.5||lamp.profile.y<0.){continue;}
      admitted|=1u<<j;
    }
 }
 
 let cloudWeight=(1.-night)*(1.-.896*overcast)*(1.-.58*dusk);
 var beam=mix(1.,skyTransmission(frame.eye.xyz,frame.sun.xyz),cloudWeight);
 var segStart=.0;
 var diffuse=.0;
 textureStore(volumes,vec3u(cell,0u),vec4f(total,1.));
 for(var i=1u;i<dim.z;i++){
   if(segStart>farthest){break;}
   let segStop=slices(f32(i),df);
   let dist=mix(segStart,segStop,.324+offset*.368);
   let w=frame.eye.xyz+dist*ray;
   let h=exp(-max(.0,w.y)*falloff);
   let drift=smoothstep(49.,153.,dist);
   let plumes=.823+.21*sin(.00483*w.x-.00149*w.z+w.y*.00842)+.144*cos(.00153*w.x+.00388*w.z);
   let fall=exp(-max(.0,w.y)*.00614);
   let lowMist=(.107+.893*fall)*plumes*(1.+.691*dusk);
   let seaMist=exp(-max(0.,w.y)*.0203)*smoothstep(129.,812.,dist)*plumes;
   let moisture=(1.-night)*(1.-.716*dusk)*seaMist;
   let optical=mix(fog*(.149+.851*h),.000063*lowMist,drift)+.000039*moisture;
   let extinction=frame.eye.w*optical*(1.+.127*night+.635*overcast);
   let lengthM=segStop-segStart;
   let step=exp(-extinction*lengthM);
   if(dist>56.&&cloudWeight>.001&&(dist>540.||i%4u==0u)){
      beam=mix(1.,skyTransmission(w,frame.sun.xyz),cloudWeight);
   }
   let present=shadowed(w,disc)*beam;
   diffuse+=min(1.,lengthM/(1.86+.42*lengthM))*(present-diffuse);
   let sheltered=1.-diffuse;
   let shafts=1.+clear*h*mix(.609,.968,dusk)*sheltered;
   let marine=strand*(.421+.579*diffuse)+background*present;
   let city=upper*(.381+.619*diffuse)+shaftColour*present*shafts;
   var lum=mix(city,marine,drift);
   lum+=vec3f(.037,.103,.184)*moisture*(.42+.58*present)*horizon;
   if(admitted!=0u&&dist<83.){
    var candidates=admitted;
    while(candidates!=0u){
      let j=firstTrailingBit(candidates);
      candidates&=candidates-1u;
      let lamp=lights.value[tiles[tile].index[j]];
   
      let diff=lamp.sphere.xyz-w;
      let radius=lamp.sphere.w;
      let d2=dot(diff,diff);
      let att=max(.0,1.-d2/(radius*radius));
      if(att>.0){
       let toLight=diff*inverseSqrt(max(.0001,d2));
       let ang=dot(ray,toLight);
       let intensity=evalLightIntensity(lamp,toLight,d2);
       let g=select(.439,.591,lamp.lumens.w>1.5);
       lum+=lamp.profile.y*lamp.lumens.rgb*intensity*(.05+.71*phaseHG(ang,g));
      }
    }
   }
   total+=max(vec3f(0.),lum*trans*(1.-step));
   trans*=step;
   textureStore(volumes,vec3u(cell,i),vec4f(total,trans));
   segStart=segStop;
 }
}
`
  );
}

/**
 * Build the froxel volumetric scattering depth-resolve compute shader.
 */
export function createAirResolveWGSL({ photometryWGSL = defaultPhotometryWGSL } = {}) {
  return (
    viewHeader +
    vectorTools +
    photometryWGSL +
    conesWGSL +
    /* wgsl */ `
@group(0) @binding(1) var volumes:texture_3d<f32>;
@group(0) @binding(2) var filterSmp:sampler;
@group(0) @binding(3) var image:texture_2d<f32>;
@group(0) @binding(4) var depth:texture_depth_2d;
@group(0) @binding(5) var outColor:texture_storage_2d<rgba16float,write>;
@group(0) @binding(6) var<storage,read> projectors:Bundle;
@group(0) @binding(7) var<storage,read> bins:array<Tile>;
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let p=id.xy;
 if(any(p>=textureDimensions(depth))){return;}
 let z=textureLoad(depth,p,0);
 let uv=(vec2f(p)+.5)*frame.screen.zw;
 let point=unproject(uv,z);
 let len=distance(point,frame.eye.xyz);
 let index=clamp(log2(1.+len/3.81)/10.271,.0,1.);
 let N=f32(textureDimensions(volumes).z);
 let zeta=(index*(N-1.)+.5)/N;
 let packed=textureSampleLevel(volumes,filterSmp,vec3f(uv,zeta),0.);
 let raw=textureLoad(image,p,0);
 let weight=select(1.,.205,z<=.0);
 let mixed=raw.rgb*packed.w+packed.rgb;
 var shaft=vec3f(0.);
 if(frame.eye.w>0.&&projectors.n.x>0u&&(projectors.n.y!=0x41495231u||(projectors.n.z&1u)!=0u)){
   let tile=binFor(p);
   let ray=(point-frame.eye.xyz)/max(.0001,len);
   for(var j=0u;j<bins[tile].count;j++){
     let lamp=projectors.value[bins[tile].index[j]];
     if(lamp.lumens.w<2.5&&lamp.profile.y<0.){shaft+=lightShaft(lamp,ray,len);}
   }
 }
 let source=mix(raw.rgb,mixed,weight)+shaft;
 let result=select(source,(packed.rgb+shaft)*4.,frame.post.w==16.);
 textureStore(outColor,p,vec4f(result,raw.a));
}
`
  );
}

/**
 * Camera-aligned logarithmic froxel volumetric fog & scattering pass.
 * Tracks its 3D volume texture in ResourceTracker when supplied.
 */
export class Air {
  /**
   * @param {GPUDevice} device
   * @param {{ regular: GPUSampler }} bank
   * @param {{
   *   resources?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   *   solarProjection?: import('@arcforge2/types').SolarProjectionSpec,
   *   cloudDomain?: { originXZ: [number, number], spanXZ: [number, number] },
   *   photometryWGSL?: string,
   *   shadowDomainWGSL?: string,
   *   solarCoordsWGSL?: string,
   *   sunColumnsWGSL?: string,
   * }} [opts]
   */
  constructor(device, bank, opts = {}) {
    this.d = device;
    this.bank = bank;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'atmosphere-air';
    this.disposed = false;
    this.volume = null;
    this.w = 0;
    this.h = 0;
    this.slices = 0;
    this.bytes = 0;
    this.group = null;
    this.mix = null;

    this.create = kernel(device, 'atmosphere/air-integrate', createAirVolumeWGSL(opts));
    this.resolve = kernel(device, 'atmosphere/air-resolve', createAirResolveWGSL(opts));
  }

  resize(t, f, lights, sky) {
    if (this.disposed) return;
    if (this.volume) {
      if (this.resources) this.resources.release(this.volume);
      else this.volume.destroy();
      this.volume = null;
    }
    const q = f.quality === 'high' ? 8 : f.quality === 'low' ? 16 : 12;
    this.w = Math.max(1, Math.ceil(t.w / q));
    this.h = Math.max(1, Math.ceil(t.h / q));
    const count = f.quality === 'high' ? 88 : f.quality === 'low' ? 44 : 62;
    this.slices = count;

    const label = 'atmosphere/fog-volume';
    this.volume = this.d.createTexture({
      label,
      size: [this.w, this.h, count],
      dimension: '3d',
      format: 'rgba16float',
      usage: USAGE_TEX.STORAGE_BINDING | USAGE_TEX.TEXTURE_BINDING,
    });
    this.bytes = estimateTextureBytes(this.w, this.h, 'rgba16float', count);
    if (this.resources) {
      this.resources.track('texture', this.volume, this.bytes, this.scope, label);
    }
    const v = this.volume.createView();
    this.group = set(this.d, this.create.getBindGroupLayout(0), [
      f.uniform,
      v,
      f.shadowMap?.createView?.({ dimension: '2d-array' }),
      f.shadowSampler,
      lights?.lights,
      lights?.grid,
      lights?.solar?.view,
      lights?.solar?.cacheView,
      sky?.sunView,
      sky?.cloudMotion,
      sky?.sampler,
      t.range,
    ]);
    const air = typeof t.add === 'function'
      ? t.add('air', 'rgba16float', { render: false, store: true, upload: true })
      : t.air;
    this.mix = set(this.d, this.resolve.getBindGroupLayout(0), [
      f.uniform,
      v,
      this.bank?.regular ?? sky?.sampler,
      t.main,
      t.depth,
      air,
      lights?.lights,
      lights?.grid,
    ]);
  }

  encode(e, t, f, timer) {
    if (this.disposed) return;
    const debug = f.settings?.debug ?? f.debugView ?? 0;
    const volumeEnabled = f.settings?.volume !== false && f.flags?.volume !== false;
    if ((!volumeEnabled || debug !== 0) && debug !== 16) {
      if (t.mainTex && t.airTex) {
        e.copyTextureToTexture({ texture: t.mainTex }, { texture: t.airTex }, [t.w, t.h]);
      }
      return;
    }
    if (!this.group || !this.mix) return;
    const p = e.beginComputePass({
      label: 'atmosphere/volumetric-air',
      timestampWrites: timer?.stamp?.('air'),
    });
    p.setPipeline(this.create);
    p.setBindGroup(0, this.group);
    dispatch(p, this.w, this.h);
    p.setPipeline(this.resolve);
    p.setBindGroup(0, this.mix);
    dispatch(p, t.w, t.h);
    p.end();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.volume) {
      if (this.resources) this.resources.release(this.volume);
      else this.volume.destroy();
      this.volume = null;
    }
    this.group = null;
    this.mix = null;
    this.bytes = 0;
  }
}
