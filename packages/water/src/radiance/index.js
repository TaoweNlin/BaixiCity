/**
 * Local world-locked incident radiance probe cache.
 * Stores 4 panoramic HDR radiance layers + 4 hit-plane layers in a 2d-array
 * texture with progressive ray slicing, temporal observation reprojection, and
 * parallax-corrected specular lookup.
 *
 * Fully decoupled: accepts optional sunColumns, staticWorld, flatten, and
 * ResourceTracker via options — zero cross-L3 imports.
 */

import { Matrix4, Vector3 } from 'three';
import { viewHeader } from '@arcforge2/gpu';
import { staticWorld as defaultStaticWorld, flatten as defaultFlatten, tiltedBasis } from './world-proxy.js';
import { defaultSunColumns } from '../wgsl-defaults.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

const common = /* wgsl */ `
struct LocalRadianceGrid {
 centers:array<vec4f,4>, // capture XYZ, receiver weight
 dims:vec4f,             // width, height, last mip, blend
 eye:vec4f,              // observer position, lattice spacing
 scene:vec4f,            // panels, nodes, water regions, reach
 job:vec4f,              // trace mask, tile phase, preview block size, light mask
 options:vec4f,          // tile count, ground height, ground enabled, quality
}
fn localCoord(dir:vec3f)->vec2f{
 let a=select(atan2(dir.x,-dir.z),0.,dot(dir.xz,dir.xz)<1.e-12);
 return vec2f(.5+.159154943*a,.318309886*acos(clamp(dir.y,-1.,1.)));
}
`;

/**
 * Emit the parallax-corrected local radiance lookup WGSL chunk at arbitrary
 * free bind group and binding slots.
 * @param {number} [group=0]
 * @param {number} [binding=10]
 * @returns {string}
 */
export function radianceWGSL(group = 0, binding = 10) {
  if (!Number.isInteger(group) || group < 0 || !Number.isInteger(binding) || binding < 0) {
    throw new Error('Invalid local radiance binding slot');
  }
  return (
    common +
    /* wgsl */ `
@group(${group}) @binding(${binding}) var localPanorama:texture_2d_array<f32>;
@group(${group}) @binding(${binding + 1}) var<uniform> localGrid:LocalRadianceGrid;
fn localPlaneUV(at:vec2f,layer:u32)->vec4f{
 let uv=vec2f(fract(at.x),clamp(at.y,0.,.999999));
 return textureLoad(localPanorama,vec2i(uv*localGrid.dims.xy),layer+4u,0);
}
fn localPlane(ray:vec3f,layer:u32)->vec4f{
 return localPlaneUV(localCoord(ray),layer);
}
fn localDepth(delta:vec3f,ray:vec3f,plane:vec4f)->f32{
 let den=-dot(plane.xyz,ray);
 let t=(plane.w+dot(plane.xyz,delta))/max(1.e-5,den);
 return select(-1.,t,den>.007&&t>.033&&plane.w>.0001);
}
fn localRadiance(point:vec3f,direction:vec3f,roughness:f32,backdrop:vec3f,envSampler:sampler)->vec3f{
 let strength=localGrid.dims.w;
 let pitch=localGrid.eye.w;
 if(strength<.001||roughness>.755){return backdrop;}
 let range=distance(point,localGrid.eye.xyz);
 let detail=1.-smoothstep(.218,.564,roughness);
 let limit=mix(4.75*pitch,max(4.75*pitch,.92*localGrid.scene.w),detail);
 let near=1.-smoothstep(1.45*pitch,limit,range);
 if(near<.001){return backdrop;}
 let ray=normalize(direction);
 let planeUV=localCoord(ray);
 let lod=min(localGrid.dims.z,roughness*(5.41+roughness*2.12));
 var lit=vec3f(0.);var reflected=.0;var total=.0;var nearest=1.e4;var available=.0;
 for(var i=0u;i<4u;i++){
  let anchor=localGrid.centers[i];
  if(anchor.w<.002){continue;}
  let delta=point-anchor.xyz;
  let distance2=dot(delta,delta);
  let w=anchor.w*(pitch*pitch+range*range)/(pitch*pitch+distance2);
  total+=w;
  if(distance2>.16&&roughness<.523){
    let lengthToReceiver=sqrt(distance2);
    let toward=delta/lengthToReceiver;
    let barrier=localDepth(vec3f(0.),toward,localPlane(toward,i));
    if(barrier>.0&&barrier+.109+lengthToReceiver*.011<lengthToReceiver){continue;}
  }
  let plane=localPlaneUV(planeUV,i);
  let t=localDepth(delta,ray,plane);
  if(t<.0&&distance2<.067){continue;}
  let aim=delta+select(pitch*1.342,t,t>.0)*ray;
  var dx=aim/max(.0001,length(aim));
  if((localGrid.options.w>1.5&&roughness<.444)||roughness<.251){
   let corrected=localPlane(dx,i);
   let next=localDepth(delta,ray,corrected);
   if(next<0.){continue;}
   let correctedAim=delta+ray*next;
   dx=correctedAim/max(.0001,length(correctedAim));
  }
  let uv=localCoord(dx);
  var sample=textureSampleLevel(localPanorama,envSampler,uv,i,lod);
  if(sample.a<=.002){continue;}
  let tested=localPlaneUV(uv,i);
  let radial=localDepth(vec3f(0.),dx,tested);
  if(radial<.0||dot(tested.xyz,ray)>-.004){continue;}
  let disjoint=abs(sample.a-radial)/max(.16,radial);
  if(disjoint>.063&&roughness<.452){
    let fine=textureSampleLevel(localPanorama,envSampler,uv,i,lod*.397);
    sample=mix(sample,fine,smoothstep(.063,.425,disjoint)*detail);
  }
  let offset=dx*radial-delta;
  let advance=dot(offset,ray);
  let residual=length(offset-ray*advance);
  let soft=roughness*roughness*pitch*1.34+radial/localGrid.dims.x*1.49;
  let trust=1.-smoothstep(.254+soft,.81+soft*3.,residual);
  let visibility=smoothstep(-.012,.32,advance)*trust;
  available+=w*visibility;
  if(visibility<.056){continue;}
  let gapRange=.682+soft+.037*max(0.,advance);
  let keep=1.-smoothstep(.237*gapRange,1.8*gapRange,nearest-advance);
  let prior=select(keep,1.,w<.04);
  lit*=prior;reflected*=prior;
  if(w>=.04){nearest=min(nearest,advance);}
  let front=1.-smoothstep(.237*gapRange,1.8*gapRange,advance-nearest);
  reflected+=w*visibility*front;
  lit+=sample.rgb*(w*visibility*front);
 }
 let confidence=smoothstep(.013,.621,available/max(.0001,total))*smoothstep(.001,.034,reflected);
 let fade=near*(1.-smoothstep(.359,.755,roughness))*strength;
 return mix(backdrop,lit/max(.00001,reflected),fade*confidence);
}
`
  );
}

const captureBase =
  viewHeader +
  common +
  /* wgsl */ `
struct LocalRay {
 radius:f32, normal:u32, pigment:u32, emission:u32,
}
fn localDirection(p:vec2f,size:vec2f)->vec3f{
 let uv=p/size;
 let phi=(uv.x-.5)*6.283185307;
 let theta=uv.y*3.141592654;
 let s=sin(theta);
 return vec3f(s*sin(phi),cos(theta),-s*cos(phi));
}
fn localOct(n:vec3f)->u32{
 let a=n.xy/max(.00001,dot(abs(n),vec3f(1.)));
 let b=(1.-abs(a.yx))*select(vec2f(-1.),vec2f(1.),a>=vec2f(0.));
 return pack2x16snorm(select(b,a,n.z>=0.));
}
fn localUnpack(q:vec2f)->vec3f{
 var n=vec3f(q,1.-abs(q.x)-abs(q.y));
 let a=max(0.,-n.z);
 n.x+=select(a,-a,n.x>=0.);n.y+=select(a,-a,n.y>=0.);
 return normalize(n);
}
`;

const traceWGSL =
  captureBase +
  tiltedBasis +
  /* wgsl */ `
struct LocalNode {lo:vec4f,hi:vec4f}
struct LocalBox {center:vec4f,extents:vec4f,base:vec4f,lamp:vec4f}
struct LocalContact {range:f32,slot:u32,n:vec3f}
@group(0) @binding(1) var<uniform> env:LocalRadianceGrid;
@group(0) @binding(2) var<storage,read> tree:array<LocalNode>;
@group(0) @binding(3) var<storage,read> panels:array<LocalBox>;
@group(0) @binding(4) var<storage,read_write> records:array<LocalRay>;
@group(0) @binding(5) var posters:texture_2d_array<f32>;
@group(0) @binding(6) var sheetSampler:sampler;
fn localRotate(v:vec3f,c:f32,s:f32)->vec3f{
 if(c>1.5){return bxTilt(v,c,s);}
 return vec3f(v.x*c-v.z*s,v.y,v.x*s+v.z*c);
}
fn localInv(v:vec3f)->vec3f{
 return select(vec3f(-1.),vec3f(1.),v>=vec3f(0.))/max(abs(v),vec3f(1.e-6));
}
fn localHighest(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
fn localLowest(v:vec3f)->f32{return min(v.x,min(v.y,v.z));}
fn localHit(origin:vec3f,ray:vec3f,bound:f32,blocker:bool)->LocalContact{
 let inv=localInv(ray);
 let num=u32(env.scene.x);
 var result=LocalContact(bound,num+1u,vec3f(0.));
 if(!blocker&&env.options.z>.5&&ray.y<-.001){
  let t=(env.options.y-origin.y)/ray.y;
  if(t>.012&&t<bound){
   var valid=true;
   let p=origin+t*ray;
   for(var h=0u;h<u32(env.scene.z);h++){
    let sea=panels[num+h];
    let d=localRotate(p-sea.center.xyz,sea.center.w,sea.extents.w);
    if(all(abs(d.xz)<=sea.extents.xz)){valid=false;break;}
   }
   if(valid){result=LocalContact(t,num,vec3f(0.,1.,0.));}
  }
 }
 var next=0u;
 loop{
  if(next>=u32(env.scene.y)){break;}
  let node=tree[next];
  let u=(node.lo.xyz-origin)*inv;
  let v=(node.hi.xyz-origin)*inv;
  let t0=localHighest(min(u,v));
  if(t0>=result.range||localLowest(max(u,v))<max(.009,t0)){
   next=u32(node.lo.w);continue;
  }
  next++;
  if(node.hi.w<.5){continue;}
  let slot=u32(node.hi.w)-1u;
  let box=panels[slot];
  let c=box.center.w;let s=box.extents.w;
  let p=localRotate(origin-box.center.xyz,c,s);
  let l=localRotate(ray,c,s);
  let r=localInv(l);
  let x=(-box.extents.xyz-p)*r;
  let y=(box.extents.xyz-p)*r;
  let face=min(x,y);
  let near=localHighest(face);
  if(near<.009||near>=result.range||near>localLowest(max(x,y))){continue;}
  var n=vec3f(0.,0.,-sign(l.z));
  if(face.y>=near){n=vec3f(0.,-sign(l.y),0.);}
  if(face.x>=near){n=vec3f(-sign(l.x),0.,0.);}
  result=LocalContact(near,slot,localRotate(n,c,-s));
  if(blocker){break;}
 }
 return result;
}
fn localMaterial(p:vec3f,d:vec3f)->LocalRay{
 let hit=localHit(p,d,env.scene.w,false);
 let num=u32(env.scene.x);
 if(hit.slot>num){return LocalRay(0.,0u,0u,0u);}
 let w=p+hit.range*d;
 var albedo=vec3f(.146,.168,.184);
 var emission=vec4f(0.);
 if(hit.slot<num){
  let panel=panels[hit.slot];
  albedo=panel.base.rgb;
  emission=vec4f(panel.lamp.rgb*.1,clamp(panel.base.w,0.,.96));
  if(panel.lamp.w>.5){
   let local=localRotate(w-panel.center.xyz,panel.center.w,panel.extents.w);
   let uv=vec2f(.5)+vec2f(.5,-.5)*local.xy/panel.extents.xy;
   let art=textureSampleLevel(posters,sheetSampler,uv,u32(panel.lamp.w)-1u,0.).rgb;
   albedo=art*.131;
   emission=vec4f(panel.lamp.rgb*art*.268,.36);
  }
 }
 var sunlit=1.;
 if(dot(frame.sun.xyz,hit.n)>.0){
  let shadow=localHit(w+hit.n*.02,frame.sun.xyz,env.scene.w,true);
  if(shadow.slot<num){sunlit=.086;}
 }
 return LocalRay(hit.range,localOct(hit.n),pack4x8unorm(vec4f(albedo,sunlit)),pack4x8unorm(emission));
}
@compute @workgroup_size(8,8)
fn probeTrace(@builtin(global_invocation_id) tid:vec3u){
 let layer=tid.z;
 if((u32(env.job.x)&(1u<<layer))==0u){return;}
 let scale=u32(env.job.z);
 let size=vec2u(env.dims.xy);
 var pixel=tid.xy*scale;
 if(scale==1u){
  let count=u32(env.options.x);
  let phase=(u32(env.job.y)+(tid.y>>3u)*5u)%count;
  pixel.x=(((tid.x>>3u)*count+phase)<<3u)+(tid.x&7u);
 }
 if(any(pixel>=size)){return;}
 let d=localDirection(vec2f(pixel)+.5*f32(scale),env.dims.xy);
 var record=localMaterial(env.centers[layer].xyz,d);
 let base=(layer*size.y+pixel.y)*size.x+pixel.x;
 if(scale==1u){
  let old=records[base];
  if(record.radius>.001&&(old.emission>>24u)==255u&&abs(old.radius-record.radius)<.083+.031*record.radius&&
     dot(localUnpack(unpack2x16snorm(old.normal)),localUnpack(unpack2x16snorm(record.normal)))>.926){
   record.pigment=(old.pigment&0x00ffffffu)|(record.pigment&0xff000000u);
   record.emission=old.emission;
  }
  records[base]=record;
 }else{
  for(var j=0u;j<scale;j++){
   for(var k=0u;k<scale;k++){records[base+j*size.x+k]=record;}
  }
 }
}
`;

function buildShadeWGSL(sunColumnsFn, solarProjection) {
  return (
    captureBase +
    sunColumnsFn(11, 12, 'skySampler', solarProjection) +
    /* wgsl */ `
@group(0) @binding(1) var<uniform> env:LocalRadianceGrid;
@group(0) @binding(2) var<storage,read_write> records:array<LocalRay>;
@group(0) @binding(3) var sceneColor:texture_2d<f32>;
@group(0) @binding(4) var surface:texture_2d<f32>;
@group(0) @binding(5) var emission:texture_2d<f32>;
@group(0) @binding(6) var depth:texture_depth_2d;
@group(0) @binding(7) var skyColor:texture_2d<f32>;
@group(0) @binding(8) var skyLight:texture_2d<f32>;
@group(0) @binding(9) var skySampler:sampler;
@group(0) @binding(10) var hdr:texture_storage_2d_array<rgba16float,write>;

fn localObserve(hit:LocalRay,point:vec3f,N:vec3f)->LocalRay{
 let clip=frame.vp*vec4f(point,1.);
 if(clip.w<=.01){return hit;}
 let ndc=clip.xyz/clip.w;
 if(any(abs(ndc.xy)>=vec2f(.9999))||ndc.z<=0.||ndc.z>1.){return hit;}
 let uv=ndc.xy*vec2f(.5,-.5)+.5;
 let pixel=vec2i(uv*vec2f(textureDimensions(depth)));
 let z=textureLoad(depth,pixel,0);
 let near=frame.clip.x;let far=frame.clip.y;
 let lens=near*far/(near+z*(far-near));
 if(z<1.e-7||abs(lens-clip.w)>.097+min(.386,clip.w*.006)){return hit;}
 let value=textureLoad(emission,pixel,0);
 let tag=u32(value.w+.5)&15u;
 let kind=select(select(tag,0u,tag==10u||tag==12u),2u,tag==11u||tag==9u);
 if(kind==1u||kind>=4u){return hit;}
 let packed=textureLoad(surface,pixel,0);
 let faceN=localUnpack(2.*packed.xy-1.);
 if(dot(N,faceN)<.796){return hit;}
 let base=textureLoad(sceneColor,pixel,0).rgb;
 let rho=base*base*(1.-.717*packed.w);
 var blend=.939;
 if((hit.emission>>24u)==255u){blend=.29;}
 let history=unpack4x8unorm(hit.pigment);
 let light=unpack4x8unorm(hit.emission);
 return LocalRay(hit.radius,hit.normal,
   pack4x8unorm(vec4f(mix(history.xyz,rho,blend),history.a)),
   pack4x8unorm(vec4f(mix(light.xyz,value.rgb*.1,blend),1.)));
}
@compute @workgroup_size(8,8)
fn probeShade(@builtin(global_invocation_id) tid:vec3u){
 let layer=tid.z;
 if((u32(env.job.w)&(1u<<layer))==0u||any(tid.xy>=vec2u(env.dims.xy))){return;}
 let pixel=tid.xy;
 let ix=(layer*u32(env.dims.y)+pixel.y)*u32(env.dims.x)+pixel.x;
 let ray=localDirection(vec2f(pixel)+.5,env.dims.xy);
 let source=records[ix];
 let skyUV=localCoord(ray);
 let sky=textureSampleLevel(skyColor,skySampler,skyUV,1.).rgb;
 if(source.radius<=0.){
  textureStore(hdr,pixel,layer,vec4f(sky,0.));
  textureStore(hdr,pixel,layer+4u,vec4f(0.));return;
 }
 let pos=env.centers[layer].xyz+ray*source.radius;
 let normal=localUnpack(unpack2x16snorm(source.normal));
 let plane=max(.00011,-dot(normal,ray)*source.radius);
 textureStore(hdr,pixel,layer+4u,vec4f(normal,plane));
 let hit=localObserve(source,pos,normal);
 records[ix]=hit;
 let paint=unpack4x8unorm(hit.pigment);
 let neon=unpack4x8unorm(hit.emission);
 let lit=textureSampleLevel(skyLight,skySampler,localCoord(normal),0.).rgb;
 let diffuse=mix(frame.bounce.xyz,lit,clamp(normal.y*.461+.604,0.,1.));
 var beam=frame.key.xyz*paint.a*max(0.,dot(normal,frame.sun.xyz))*.31831;
 if(fract(env.options.w)>.1&&windSlip.z>.001&&paint.a>.1){
   beam*=mix(1.,skyTransmission(pos,frame.sun.xyz),windSlip.z);
 }
 let damp=smoothstep(.72,.96,normal.y)*frame.weather.y*(1.-smoothstep(.41,3.,abs(pos.y)));
 let reflected=paint.rgb*(diffuse+beam)*(1.-.232*damp);
 let scale=select(1.+3.4*neon.a*frame.clock.y,1.,neon.a>.99);
 let radiance=reflected+neon.rgb*10.*scale;
 let optical=frame.haze.w*hit.radius;
 let clear=exp(-optical*optical);
 let medium=mix(frame.haze.xyz,radiance,clear);
 let local=mix(medium,sky,smoothstep(.795,1.,hit.radius/env.scene.w));
 textureStore(hdr,pixel,layer,vec4f(clamp(local,vec3f(0.),vec3f(13.)),hit.radius));
}
`
  );
}

const blurWGSL =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> env:LocalRadianceGrid;
@group(0) @binding(1) var src:texture_2d_array<f32>;
@group(0) @binding(2) var dst:texture_storage_2d_array<rgba16float,write>;
@compute @workgroup_size(8,8)
fn probeBlur(@builtin(global_invocation_id) id:vec3u){
 if((u32(env.job.w)&(1u<<id.z))==0u||any(id.xy>=textureDimensions(dst))){return;}
 let p=vec2i(id.xy)*2;
 let a=textureLoad(src,p,id.z,0);
 let b=textureLoad(src,p+vec2i(1,0),id.z,0);
 let c=textureLoad(src,p+vec2i(0,1),id.z,0);
 let d=textureLoad(src,p+vec2i(1,1),id.z,0);
 textureStore(dst,id.xy,id.z,(a+b+c+d)*.25);
}
`;

const QUALITY_LEVELS = {
  high: { width: 384, pitch: 9, limit: 2450, span: 96, slices: 12, relight: 1, quality: 2 },
  medium: { width: 256, pitch: 11, limit: 1480, span: 78, slices: 8, relight: 2, quality: 1 },
  low: { width: 128, pitch: 13, limit: 760, span: 56, slices: 6, relight: 4, quality: 0 },
  off: { width: 2, pitch: 10, limit: 1, span: 0, slices: 1, relight: 1, quality: 0 },
};

const bounded = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, def) => (Number.isFinite(v) ? v : def);
const groupCount = (v) => Math.ceil(v / 8);
const vec = (v, i, key) => num(v?.[key] ?? v?.[i], 0);
const smooth = (t) => t * t * (3 - 2 * t);

function isBufferLike(v) {
  if (!v) return false;
  if (typeof GPUBuffer !== 'undefined' && v instanceof GPUBuffer) return true;
  return typeof v === 'object' && typeof v.getMappedRange === 'function' && typeof v.unmap === 'function';
}

const bindGroup = (d, pipe, items) =>
  d.createBindGroup({
    layout: pipe.getBindGroupLayout(0),
    entries: items.map((v, binding) => ({
      binding,
      resource: isBufferLike(v) ? { buffer: v } : v,
    })),
  });

const localPoint = new Vector3();

function freeAt(x, y, z, panels) {
  for (const b of panels) {
    if (
      y < b.lo[1] - 0.18 ||
      y > b.hi[1] + 0.18 ||
      x < b.lo[0] - 0.2 ||
      x > b.hi[0] + 0.2 ||
      z < b.lo[2] - 0.2 ||
      z > b.hi[2] + 0.2
    ) {
      continue;
    }
    const dx = x - b.x;
    const dz = z - b.z;
    if (b.tilt) {
      const q = localPoint.set(dx, y - b.y, dz).applyQuaternion(b.tilt.inverse);
      if (
        Math.abs(q.x) < b.tilt.w * 0.5 + 0.18 &&
        Math.abs(q.y) < b.tilt.h * 0.5 + 0.18 &&
        Math.abs(q.z) < b.tilt.d * 0.5 + 0.18
      ) {
        return false;
      }
      continue;
    }
    if (Math.abs(dx * b.c - dz * b.s) < b.hw + 0.18 && Math.abs(dx * b.s + dz * b.c) < b.hd + 0.18) {
      return false;
    }
  }
  return true;
}

function relocate(x, y, z, pitch, panels) {
  if (freeAt(x, y, z, panels)) return [x, y, z];
  for (const f of [0.123, 0.287, 0.475]) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI * 0.25;
      const px = x + Math.cos(a) * pitch * f;
      const pz = z + Math.sin(a) * pitch * f;
      if (freeAt(px, y, pz, panels)) return [px, y, pz];
    }
  }
  if (freeAt(x, y + 1.85, z, panels)) return [x, y + 1.85, z];
  return null;
}

const centreID = (x, y, z) => `${Math.round(x * 125)}/${Math.round(y * 125)}/${Math.round(z * 125)}`;

function posterSources(scene) {
  const found = new Map();
  if (!scene?.traverse) return found;
  const instance = new Matrix4();
  const world = new Matrix4();
  scene.traverse((o) => {
    const m = o.material;
    if (
      !o.isMesh ||
      o.geometry?.type !== 'PlaneGeometry' ||
      !m?.isMeshBasicMaterial ||
      m.transparent ||
      !m.map?.isCanvasTexture ||
      !m.map.image?.width ||
      o.userData?.gi === false
    ) {
      return;
    }
    const count = o.isInstancedMesh ? o.count : 1;
    for (let j = 0; j < count; j++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(j, instance);
        world.multiplyMatrices(o.matrixWorld, instance);
      } else {
        world.copy(o.matrixWorld);
      }
      const a = world.elements;
      if (Math.abs(a[5]) < 0.18 || Math.abs(a[1]) > 0.035 || Math.abs(a[6]) > 0.035) continue;
      found.set(centreID(a[12], a[13], a[14]), m.map);
    }
  });
  return found;
}

function createPanelAtlas(d, size, tracker, scope) {
  const capacity = 64;
  const bytes = size * size * capacity * 4;
  const texture = d.createTexture({
    size: [size, size, capacity],
    format: 'rgba8unorm-srgb',
    label: 'Local reflection / emissive panels',
    usage: USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.COPY_DST,
  });
  if (tracker) tracker.track('texture', texture, bytes, scope, 'Local reflection / emissive panels');
  const sampler = d.createSampler({ minFilter: 'linear', magFilter: 'linear' });
  const view = texture.createView({ dimension: '2d-array' });
  let ctx = null;
  const slots = new Map();

  function attach(source, tree) {
    const assignments = new Map();
    const data = tree.surfaces;
    for (let i = 0; i < tree.n; i++) {
      const offset = i * 16;
      if (data[offset + 6] > 0.071 || data[offset + 5] < 0.151) continue;
      const material = source.get(centreID(data[offset], data[offset + 1], data[offset + 2]));
      if (!material) continue;
      let refs = assignments.get(material);
      if (!refs) {
        refs = [];
        assignments.set(material, refs);
      }
      refs.push(offset + 15);
    }
    for (const map of slots.keys()) if (!assignments.has(map)) slots.delete(map);
    const used = new Set([...slots.values()].map((s) => s.layer));
    let free = 0;
    let panels = 0;
    for (const [map, refs] of assignments) {
      let slot = slots.get(map);
      if (!slot) {
        while (used.has(free)) free++;
        if (free >= capacity) continue;
        slot = { layer: free, version: -1 };
        slots.set(map, slot);
        used.add(free++);
      }
      if (slot.version !== map.version) {
        if (!ctx) {
          const canvas =
            typeof OffscreenCanvas !== 'undefined'
              ? new OffscreenCanvas(size, size)
              : typeof document !== 'undefined'
                ? document.createElement('canvas')
                : null;
          if (canvas) {
            canvas.width = canvas.height = size;
            ctx = canvas.getContext('2d');
          }
        }
        if (!ctx) continue;
        ctx.setTransform(1, 0, 0, map.flipY ? 1 : -1, 0, map.flipY ? 0 : size);
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(map.image, 0, 0, size, size);
        d.queue.copyExternalImageToTexture({ source: ctx.canvas }, { texture, origin: [0, 0, slot.layer] }, [size, size]);
        slot.version = map.version;
      }
      for (const k of refs) {
        data[k] = slot.layer + 1;
        panels++;
      }
    }
    return panels;
  }

  return {
    view,
    sampler,
    texture,
    attach,
    bytes,
    dispose() {
      if (tracker) tracker.release(texture);
      else texture.destroy?.();
      slots.clear();
      ctx = null;
    },
  };
}

/**
 * Create the progressive local radiance panoramic probe cache.
 * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
 * @param {object} [options]
 * @param {'high'|'medium'|'low'|'off'} [options.quality='medium']
 * @param {import('@arcforge2/gpu').ResourceTracker | null} [options.resources]
 * @param {string} [options.scope='water.radiance']
 * @param {Function} [options.staticWorld] - Optional override proxy extractor.
 * @param {Function} [options.flatten] - Optional override BVH flattener.
 * @param {Function} [options.sunColumns] - Optional override solar transmission WGSL chunk factory.
 * @param {{ originXZ?: [number, number], spanXZ?: [number, number] }} [options.solarProjection]
 */
export function createRadiance(engineOrDevice, options = {}) {
  let d = engineOrDevice?.device ?? engineOrDevice;
  let tracker = options.resources ?? engineOrDevice?.resources ?? null;
  const scope = options.scope ?? 'water.radiance';
  const buildStaticWorld = options.staticWorld ?? defaultStaticWorld;
  const flattenBVH = options.flatten ?? defaultFlatten;
  const sunColumnsFn = options.sunColumns ?? defaultSunColumns;
  const shadeWGSL = buildShadeWGSL(sunColumnsFn, options.solarProjection);

  const sources = [];
  const state = new Float32Array(36);

  const trackBuf = (label, size, usage) => {
    const buf = d.createBuffer({ label: 'Local reflection / ' + label, size, usage });
    if (tracker) tracker.track('buffer', buf, size, scope, 'Local reflection / ' + label);
    return buf;
  };
  const releaseRes = (res) => {
    if (!res) return;
    if (tracker) tracker.release(res);
    else res.destroy?.();
  };

  let uniform = trackBuf('grid', state.byteLength, USAGE_BUF.UNIFORM | USAGE_BUF.COPY_DST);
  const compile = (source, entryPoint) => {
    const module = d.createShaderModule({ label: 'Local reflection / ' + entryPoint, code: source });
    sources.push(module);
    return d.createComputePipeline({ label: entryPoint, layout: 'auto', compute: { module, entryPoint } });
  };

  let tracer = null;
  let lighting = null;
  let reduce = null;
  let quality;
  let profile;
  let width;
  let height;
  let maxMip;
  let texture = null;
  let view = null;
  let subviews = [];
  let records = null;
  let nodes = null;
  let panels = null;
  let traceBind = null;
  let shadeBind = null;
  let filters = [];
  let atlas = null;
  let posters = new Map();
  let pendingScene = null;
  let world = null;
  let region = null;
  let cachedKeys = null;
  let tree = null;
  let localPanels = [];
  let origin = null;
  let ready = false;
  let disposed = false;
  let dirty = true;
  let live = false;
  let resetAll = true;
  let cursor = 0;
  let clock = 0;
  let previousSun = null;
  let oldGold = 0;
  let oldNight = 0;
  let oldCloud = 0;
  let oldWet = 0;
  let lightMask = 0;
  let cloudMap = false;
  let anchors = [null, null, null, null];

  const stats = {
    frames: 0,
    rays: 0,
    lastRays: 0,
    passes: 0,
    shaded: 0,
    previews: 0,
    finished: 0,
    moved: 0,
    rebuilds: 0,
    pending: 0,
    skipped: 0,
    relocations: 0,
    disabled: 0,
    setupMs: 0,
    localMs: 0,
    source: 0,
    local: 0,
    nodes: 0,
    rejected: 0,
    memory: 0,
  };

  function pick(name) {
    if (options.quality === 'off' || name === 'off' || (name === 'low' && !options.enableLow)) {
      return 'off';
    }
    return Object.hasOwn(QUALITY_LEVELS, name) ? name : 'medium';
  }

  function release() {
    releaseRes(texture);
    releaseRes(records);
    releaseRes(nodes);
    releaseRes(panels);
    atlas?.dispose();
    texture = null;
    records = null;
    nodes = null;
    panels = null;
    atlas = null;
    traceBind = null;
    shadeBind = null;
    filters = [];
    subviews = [];
  }

  function configure(name) {
    const tag = pick(name);
    if (tag === quality && texture) return;
    release();
    const start = performance.now();
    quality = tag;
    const base = QUALITY_LEVELS[tag];
    const enabled = tag !== 'off';
    profile = { ...base };
    if (enabled) {
      profile.pitch = bounded(num(options.pitch, base.pitch), 4, 22);
      profile.span = bounded(num(options.span, base.span), 25, 196);
      profile.limit = bounded(Math.round(num(options.limit, base.limit)), 64, 16384);
      profile.slices = bounded(Math.round(num(options.slices, base.slices)), 1, 48);
    }
    width = enabled ? bounded(Math.round(num(options.width, base.width) / 64) * 64, 64, 768) : 2;
    height = width / 2;
    maxMip = enabled ? Math.min(5, Math.floor(Math.log2(height))) : 0;
    const texBytes = Array.from({ length: maxMip + 1 }, (_, i) => 64 * (width >> i) * (height >> i)).reduce(
      (a, b) => a + b,
      0
    );
    texture = d.createTexture({
      label: 'Local reflection / radiance and range',
      size: [width, height, 8],
      format: 'rgba16float',
      usage: USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_SRC | USAGE_TEX.STORAGE_BINDING,
      mipLevelCount: maxMip + 1,
    });
    if (tracker) tracker.track('texture', texture, texBytes, scope, 'Local reflection / radiance and range');
    view = texture.createView({ dimension: '2d-array' });
    subviews = Array.from({ length: maxMip + 1 }, (_, i) =>
      texture.createView({ dimension: '2d-array', baseMipLevel: i, mipLevelCount: 1 })
    );
    stats.memory = texBytes + state.byteLength;
    ready = false;
    dirty = true;
    live = false;
    resetAll = true;
    origin = null;
    region = null;
    cachedKeys = null;
    tree = null;
    localPanels = [];
    anchors = [null, null, null, null];
    state.fill(0);
    d.queue.writeBuffer(uniform, 0, state);
    if (enabled) {
      if (!tracer) {
        tracer = compile(traceWGSL, 'probeTrace');
        lighting = compile(shadeWGSL, 'probeShade');
        reduce = compile(blurWGSL, 'probeBlur');
      }
      atlas = createPanelAtlas(d, profile.quality === 2 ? 96 : 64, tracker, scope);
      const recordsBytes = width * height * 4 * 16;
      const nodesBytes = 32 * (2 * profile.limit - 1);
      const panelsBytes = 64 * (profile.limit + 48);
      records = trackBuf('material cache', recordsBytes, USAGE_BUF.STORAGE | USAGE_BUF.COPY_DST);
      nodes = trackBuf('bounds', nodesBytes, USAGE_BUF.STORAGE | USAGE_BUF.COPY_DST);
      panels = trackBuf('surfaces', panelsBytes, USAGE_BUF.STORAGE | USAGE_BUF.COPY_DST);
      filters = subviews.slice(1).map((v, i) => bindGroup(d, reduce, [uniform, subviews[i], v]));
      stats.memory += recordsBytes + nodesBytes + panelsBytes + atlas.bytes;
    }
    stats.setupMs = performance.now() - start;
  }

  function resize(t, frame, sky) {
    if (disposed) throw new Error('Local reflection field is disposed');
    configure(options.followQuality === false ? options.quality : frame?.quality ?? options.quality);
    if (quality === 'off') return;
    traceBind = bindGroup(d, tracer, [frame.uniform, uniform, nodes, panels, records, atlas.view, atlas.sampler]);
    cloudMap = !!(sky?.sunView && sky?.cloudMotion);
    shadeBind = bindGroup(d, lighting, [
      frame.uniform,
      uniform,
      records,
      t.base,
      t.normal,
      t.emission,
      t.depth,
      sky.view,
      sky.irradianceView ?? sky.view,
      sky.sampler,
      subviews[0],
      sky.sunView ?? sky.view,
      sky.cloudMotion ?? uniform,
    ]);
    ready = true;
  }

  function setWorld(source, scene) {
    if (disposed) return;
    world =
      source?.local && Array.isArray(source.list)
        ? source
        : source
          ? buildStaticWorld(source)
          : null;
    stats.source = world?.list.length ?? 0;
    pendingScene = scene ?? source?.root ?? (source?.isObject3D ? source : null);
    dirty = true;
    if (!world) resetAll = true;
  }

  function refit(x, y, z) {
    if (!world) return;
    const span = profile.span + 4 * profile.pitch;
    if (!dirty && origin && Math.hypot(x - origin.x, y - origin.y, z - origin.z) < profile.pitch * 2.31) {
      return;
    }
    const start = performance.now();
    dirty = false;
    origin = { x, y, z };
    const next = world.local(x, y, z, span, profile.limit);
    stats.rejected = next.rejected || 0;
    const same =
      region &&
      cachedKeys &&
      next.picks.length === region.picks.length &&
      next.holes.length === region.holes.length &&
      next.picks.every((p) => cachedKeys.has(p.key)) &&
      next.holes.every((p) => cachedKeys.has(p.key));
    if (!same) {
      region = next;
      localPanels = next.picks;
      cachedKeys = new Set([...next.picks, ...next.holes].map((b) => b.key));
      tree = flattenBVH(next.picks, next.holes, true);
      stats.tilted = tree.tilted;
      stats.posters = atlas.attach(posters, tree);
      d.queue.writeBuffer(nodes, 0, tree.nodes);
      d.queue.writeBuffer(panels, 0, tree.surfaces);
      stats.rebuilds++;
      stats.local = tree.n;
      stats.nodes = tree.count;
      resetAll = true;
    }
    stats.localMs = performance.now() - start;
  }

  function turnOff() {
    if (!live) return;
    state[19] = 0;
    d.queue.writeBuffer(uniform, 0, state);
    live = false;
  }

  function update(frame) {
    if (disposed) return;
    stats.frames++;
    stats.lastRays = 0;
    clock++;
    if (
      !ready ||
      !world ||
      !world.list.length ||
      frame?.settings?.reflections === false ||
      frame?.settings?.localReflections === false
    ) {
      turnOff();
      return;
    }
    const eye = frame.eye ?? frame.cameraPosition;
    const x = vec(eye, 0, 'x');
    const y = vec(eye, 1, 'y');
    const z = vec(eye, 2, 'z');
    const sun = frame.sun ?? frame.sunDir;
    const sx = vec(sun, 0, 'x');
    const sy = vec(sun, 1, 'y');
    const sz = vec(sun, 2, 'z');
    const gold = +!!frame.evening;
    const night = +!!frame.night;
    const pitch = profile.pitch;
    const ground = num(options.groundY, 0);
    const cx = Math.floor(x / pitch);
    const cz = Math.floor(z / pitch);
    const vertical = (y - ground + 1) / 7;
    if (dirty) posters = posterSources(pendingScene ?? frame.scene);
    refit(x, y, z);
    if (!tree?.n) {
      turnOff();
      return;
    }
    if (
      !previousSun ||
      gold !== oldGold ||
      night !== oldNight ||
      Math.hypot(sx - previousSun[0], sy - previousSun[1], sz - previousSun[2]) > 0.219
    ) {
      previousSun = [sx, sy, sz];
      oldGold = gold;
      oldNight = night;
      resetAll = true;
    }
    const cloud = frame.weather?.cloud ?? frame.weather?.cloudCover ?? 0;
    const wet = frame.weather?.wet ?? frame.weather?.wetness ?? 0;
    if (resetAll || Math.abs(cloud - oldCloud) > 0.134 || Math.abs(wet - oldWet) > 0.176) {
      oldCloud = cloud;
      oldWet = wet;
      lightMask = 15;
    }
    const blendX = smooth(x / pitch - cx);
    const blendZ = smooth(z / pitch - cz);
    let available = 0;
    for (let ix = 0; ix < 2; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        const ax = cx + ix;
        const az = cz + iz;
        const slot = (ax & 1) + ((az & 1) << 1);
        const level = vertical + (slot - 1.5) * 0.184;
        const layer = Math.max(0, Math.floor(level));
        const cy = ground + 2.52 + layer * 7;
        const phase = level - Math.floor(level);
        const stable = level < 0.855 ? 1 : smooth(Math.min(1, Math.min(phase, 1 - phase) / 0.145));
        let anchor = anchors[slot];
        if (resetAll || !anchor || anchor.x !== ax || anchor.z !== az || anchor.y !== cy) {
          const target = relocate(ax * pitch, cy, az * pitch, pitch, localPanels);
          anchor = anchors[slot] = { x: ax, y: cy, z: az, target, phase: 0, coarse: true, weight: 0 };
          stats.moved++;
          if (target && (target[0] !== ax * pitch || target[1] !== cy || target[2] !== az * pitch)) {
            stats.relocations++;
          }
          if (!target) stats.disabled++;
        }
        const weight = (ix ? blendX : 1 - blendX) * (iz ? blendZ : 1 - blendZ);
        anchor.weight = anchor.target ? (0.021 + 0.979 * weight) * (0.053 + 0.947 * stable) : 0;
        if (anchor.target) {
          available++;
          state.set(anchor.target, slot * 4);
        } else {
          lightMask &= ~(1 << slot);
        }
        state[slot * 4 + 3] = anchor.weight;
      }
    }
    resetAll = false;
    if (!available) {
      turnOff();
      return;
    }
    live = true;
    state.set(
      [width, height, maxMip, bounded(num(frame.settings?.radianceStrength, num(options.gain, 0.943)), 0, 1)],
      16
    );
    state.set([x, y, z, pitch], 20);
    state.set([tree.n, tree.count, tree.holes, profile.span], 24);
    state.set([profile.slices, ground, +(options.groundY !== false), profile.quality + (cloudMap ? 0.25 : 0)], 32);
  }

  function encode(encoder, frame, _targets, timer) {
    if (disposed || !live || !ready) return false;
    let traceMask = 0;
    let shadeMask = 0;
    let scale = 1;
    let phase = 0;
    let slot = -1;
    let priority = -1;
    let pending = 0;
    for (let k = 0; k < 4; k++) {
      const a = anchors[k];
      if (!a?.target) continue;
      if (a.coarse) {
        traceMask |= 1 << k;
        a.coarse = false;
        stats.previews++;
      }
      if (a.phase < profile.slices) {
        pending += profile.slices - a.phase;
        const score = a.weight + (0.239 * a.phase) / profile.slices;
        if (score > priority) {
          priority = score;
          slot = k;
        }
      }
    }
    if (traceMask) {
      shadeMask = traceMask;
      scale = 4;
    } else if (slot >= 0) {
      const a = anchors[slot];
      traceMask = 1 << slot;
      phase = a.phase++;
      pending--;
      if (a.phase === profile.slices) {
        shadeMask = traceMask;
        stats.finished++;
      } else if (profile.quality === 2 && a.phase === Math.ceil(profile.slices * 0.5) && a.weight > 0.238) {
        shadeMask = traceMask;
      }
    } else if (clock % profile.relight === 0) {
      for (let i = 0; i < 4; i++) {
        const next = cursor++ & 3;
        if (anchors[next]?.target) {
          shadeMask = 1 << next;
          break;
        }
      }
    }
    if (!shadeMask && lightMask) {
      let best = -1;
      for (let i = 0; i < 4; i++) {
        const a = anchors[i];
        if (lightMask & (1 << i) && a?.target && a.weight > best) {
          shadeMask = 1 << i;
          best = a.weight;
        }
      }
    }
    lightMask &= ~shadeMask;
    stats.weatherPending = (lightMask & 1) + ((lightMask >> 1) & 1) + ((lightMask >> 2) & 1) + ((lightMask >> 3) & 1);
    stats.pending = pending;
    state.set([traceMask, phase, scale, shadeMask], 28);
    d.queue.writeBuffer(uniform, 0, state);
    if (!(traceMask | shadeMask)) {
      stats.skipped++;
      return false;
    }
    const p = encoder.beginComputePass({
      label: 'Local reflection / world radiance',
      timestampWrites: (timer ?? frame?.profiler)?.stamp?.('radiance'),
    });
    if (traceMask) {
      p.setPipeline(tracer);
      p.setBindGroup(0, traceBind);
      const parts = scale === 1 ? profile.slices : 1;
      p.dispatchWorkgroups(Math.ceil(width / (8 * scale * parts)), groupCount(height / scale), 4);
      const layers = (traceMask & 1) + ((traceMask >> 1) & 1) + ((traceMask >> 2) & 1) + ((traceMask >> 3) & 1);
      stats.lastRays = Math.round((width * height * layers) / (parts * scale * scale));
      stats.rays += stats.lastRays;
    }
    if (shadeMask) {
      p.setPipeline(lighting);
      p.setBindGroup(0, shadeBind);
      p.dispatchWorkgroups(groupCount(width), groupCount(height), 4);
      p.setPipeline(reduce);
      for (let j = 0; j < filters.length; j++) {
        p.setBindGroup(0, filters[j]);
        p.dispatchWorkgroups(groupCount(width >> (j + 1)), groupCount(height >> (j + 1)), 4);
      }
      stats.shaded++;
    }
    p.end();
    stats.passes++;
    return true;
  }

  function restore(nextEngineOrDevice) {
    release();
    releaseRes(uniform);
    if (nextEngineOrDevice) {
      d = nextEngineOrDevice.device ?? nextEngineOrDevice;
      if (nextEngineOrDevice.resources) tracker = nextEngineOrDevice.resources;
    }
    sources.length = 0;
    tracer = null;
    lighting = null;
    reduce = null;
    quality = undefined;
    disposed = false;
    uniform = trackBuf('grid', state.byteLength, USAGE_BUF.UNIFORM | USAGE_BUF.COPY_DST);
    configure(options.quality);
  }

  configure(options.quality);

  return {
    resize,
    setWorld,
    update,
    encode,
    restore,
    get view() {
      return view;
    },
    get texture() {
      return texture;
    },
    get uniform() {
      return uniform;
    },
    reset() {
      resetAll = true;
      dirty = true;
    },
    stats() {
      return {
        ...stats,
        enabled: live,
        quality,
        width,
        height,
        maxMip,
        centers: anchors.map((a) => a?.target?.slice() || null),
      };
    },
    async diagnostics() {
      return (await Promise.all(sources.map((m) => m.getCompilationInfo()))).flatMap((info) =>
        [...info.messages].map((m) => ({ type: m.type, line: m.lineNum, message: m.message }))
      );
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      live = false;
      release();
      releaseRes(uniform);
      uniform = null;
      world = region = tree = localPanels = cachedKeys = pendingScene = posters = null;
    },
  };
}
