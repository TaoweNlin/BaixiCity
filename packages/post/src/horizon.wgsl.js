/**
 * Ground-truth ambient occlusion (GTAO), screen-space diffuse bounce (SSGI),
 * edge-preserving bilateral upsample, and short-range contact shadow WGSL.
 */

import { viewHeader as defaultViewHeader } from '@arcforge2/gpu';
import { defaultVectorTools } from './wgsl-defaults.js';

export function createHorizonShaders(chunks = {}) {
  const vh = chunks.viewHeader ?? defaultViewHeader;
  const vt = chunks.vectorTools ?? defaultVectorTools;

  const screenData =
    vh +
    vt +
    /* wgsl */ `
@group(0) @binding(1) var depth:texture_depth_2d;
@group(0) @binding(2) var details:texture_2d<f32>;
@group(0) @binding(3) var ranges:texture_2d<f32>;
@group(0) @binding(4) var hdr:texture_2d<f32>;
@group(0) @binding(5) var energy:texture_2d<f32>;
fn linearZ(z:f32)->f32{
 let a=frame.clip.x;let b=frame.clip.y;
 return a*b/(a+z*(b-a));
}
fn pix(point:vec2i)->vec2f{return (vec2f(point)+.5)*frame.screen.zw;}
fn normAt(p:vec2i)->vec3f{return cameraNormal(textureLoad(details,p,0).xy*2.-1.);}
fn noiseAt(p:vec2i)->f32{
 let shift=select(.0,fract(frame.clock.w*.618033989),dot(abs(frame.jitter.xy),vec2f(1.))>1.e-7);
 return fract(52.982*fract(dot(vec2f(p),vec2f(.06711056,.00583715)))+shift);
}
fn halfPoint(p:vec2i)->vec2i{
 return min(p*2+vec2i(1),vec2i(textureDimensions(depth))-1);
}
`;

  const integrate =
    screenData +
    /* wgsl */ `
@group(0) @binding(6) var gather:texture_storage_2d<rgba16float,write>;
@group(0) @binding(7) var<uniform> region:vec4i;
fn integral(c:f32,s:f32,h:f32)->f32{
 let sh=sin(h);
 return .5*(c*sh*sh+s*(h-sh*cos(h)));
}
fn visiblePart(theta:f32,pos:f32,neg:f32)->f32{
 let c=cos(theta);let s=sin(theta);
 return integral(c,s,pos)+integral(c,-s,neg);
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let xy=vec2i(id.xy);if(any(xy>=vec2i(textureDimensions(gather)))){return;}
 let p=halfPoint(xy);
 let z=textureLoad(depth,p,0);
 let D=linearZ(z);
 let props=textureLoad(energy,p,0);
 let kind=u32(round(props.w))&15u;
 let bypass=region.x!=0&&(kind==3u||kind==4u||kind==8u);
 if(z<=.0||D>117.||props.w==3.||bypass){textureStore(gather,xy,vec4f(.0,.0,.0,1.));return;}
 let center=unproject(pix(p),z);
 let n=normAt(p);
 let v=normalize(frame.eye.xyz-center);
 let phi=noiseAt(xy);
 let dim=vec2i(textureDimensions(depth));
 let footprint=2.*frame.screen.w*D/frame.proj[1].y;
 let radius=clamp(.684+D*.0298,.62,2.46);
 let scale=clamp(1./footprint,2.,162.);
 let reach=radius*scale;
 let bias=max(.0027,.68*footprint);
 let slices=3;
 var direct=vec3f(.0);
 var visible=.0;var full=.0;
 let tx=vec3f(frame.view[0].x,frame.view[1].x,frame.view[2].x);
 let ty=vec3f(frame.view[0].y,frame.view[1].y,frame.view[2].y);
 for(var dir=0;dir<slices;dir++){
   let a=(f32(dir)+phi)*3.14159265/f32(slices);
   let uvAxis=vec2f(cos(a),sin(a));
   let basis=tx*uvAxis.x-ty*uvAxis.y;
   let bitangent=normalize(cross(v,basis));
   let tangent=cross(bitangent,v);
   let projected=n-bitangent*dot(n,bitangent);
   let l=max(length(projected),.005);
   let gamma=atan2(dot(projected,tangent),max(.002,dot(projected,v)));
   let hr=1.570796327+gamma;let hl=1.570796327-gamma;
   var cosR=cos(hr);var cosL=cos(hl);
   for(var side=-1;side<=1;side+=2){
     let orient=f32(side);
     let shift=fract(phi*4.137+.329*f32(dir)+.321*orient);
     var horizon=select(cosL,cosR,side>0);
     for(var i=0;i<6;i++){
       let u=(f32(i)+.384+.683*shift)/6.;
       let dist=1.13+reach*u*u;
       let q=p+vec2i(round(orient*uvAxis*dist));
       if(any(q<vec2i(0))||any(q>=dim)){break;}
       let mip=clamp(i32(floor(log2(dist)))-4,-1,3);
       var dz=.0;
       if(mip<0){dz=textureLoad(depth,q,0);}
       else {
         let coord=vec2u(q)>>vec2u(u32(1+mip));
         dz=textureLoad(ranges,coord,mip).r;
       }
       if(dz<=.0){continue;}
       let dvec=unproject(pix(q),dz)-center-n*bias;
       let len2=dot(dvec,dvec);
       if(len2<=1.e-9||len2>radius*radius*1.19){continue;}
       let ray=dvec*inverseSqrt(len2);
       let damp=1.-smoothstep(.062*radius*radius,radius*radius,len2);
       let cap=mix(select(cos(hl),cos(hr),side>0),dot(ray,v),damp);
       let delta=max(.0,cap-horizon);
       if(delta>.008&&frame.flags.w>.5){
         let other=normAt(q);
         let receiving=max(.0,dot(n,ray));
         let emitting=max(.0,-dot(other,ray));
         let radiance=textureLoad(hdr,q,0).rgb;
         let clamped=radiance/(1.+.156*dot(radiance,vec3f(.21,.72,.07)));
         direct+=clamped*delta*receiving*emitting*l;
       }
       horizon=max(horizon,cap);
     }
     if(side>0){cosR=horizon;}else{cosL=horizon;}
   }
   full+=l*visiblePart(gamma,hr,hl);
   visible+=l*visiblePart(gamma,min(hr,acos(clamp(cosR,-1.,1.))),min(hl,acos(clamp(cosL,-1.,1.))));
 }
 let ao=clamp(visible/max(full,.008),.0,1.);
 let strength=(1.-smoothstep(28.,117.,D))*select(1.,.341,props.w==1.);
 let obscurity=mix(1.,max(.15,pow(ao,1.487)),strength);
 let rgb=(.667/f32(slices))*direct*strength;
 textureStore(gather,xy,vec4f(rgb,obscurity));
}`;

  const combine =
    screenData +
    /* wgsl */ `
@group(0) @binding(6) var gather:texture_2d<f32>;
@group(0) @binding(7) var ambient:texture_2d<f32>;
@group(0) @binding(8) var pigment:texture_2d<f32>;
@group(0) @binding(9) var targetColor:texture_storage_2d<rgba16float,write>;
@group(0) @binding(10) var probes:texture_2d<f32>;
@group(0) @binding(11) var<uniform> region:vec4i;
var<workgroup> geoSamples:array<vec4f,36>;
var<workgroup> indirectSamples:array<vec4f,36>;
var<workgroup> probeSamples:array<vec4f,36>;
fn contactShadow(p:vec2i,origin:vec3f,n:vec3f,d:f32)->f32{
 let angle=dot(n,frame.sun.xyz);
 if(angle<.043||d>27.||frame.flags.y<.5){return 1.;}
 let footprint=d*2.*frame.screen.w/frame.proj[1].y;
 let start=origin+n*max(.00193,footprint*.81);
 let stop=start+frame.sun.xyz*clamp(.248+d*.051,.239,.77);
 let c0=frame.vp*vec4f(start,1.);let c1=frame.vp*vec4f(stop,1.);
 if(min(c1.w,c0.w)<=frame.clip.x){return 1.;}
 let a=vec3f(clipUV(c0),c0.z/c0.w);
 let b=vec3f(clipUV(c1),c1.z/c1.w);
 let bias=max(.003,footprint*1.47);
 let slab=.048+footprint*4.67;
 let phase=noiseAt(p);
 var hit=.0;
 for(var j=0;j<9;j++){
   let t=(f32(j)+phase*.79+.367)/9.;
   let point=mix(a,b,t*t);
   let q=vec2i(point.xy*frame.screen.xy);
   if(any(q<vec2i(0))||any(q>=vec2i(frame.screen.xy))){break;}
   let dz=linearZ(point.z)-linearZ(textureLoad(depth,q,0));
   if(dz>bias&&dz<slab){hit=max(hit,(1.-t*t)*(1.-smoothstep(.44*slab,slab,dz)));}
 }
 return 1.-.79*hit*(1.-smoothstep(18.,27.,d));
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) index:vec3u){
 let p=vec2i(index.xy);
 // A full-resolution 8x8 group touches only 4x4 half-resolution cells
 // plus a one-cell apron. Clamp the fetches, not the tap coordinates,
 // to preserve the repeated edge weights exactly on odd-sized targets.
 let tileBase=vec2i(index.xy>>vec2u(3u))*4-vec2i(1);
 let lane=(index.y&7u)*8u+(index.x&7u);
 let h=vec2i(textureDimensions(gather));
 if(lane<36u){
   let q=clamp(tileBase+vec2i(i32(lane%6u),i32(lane/6u)),vec2i(0),h-1);
   let coord=halfPoint(q);
   geoSamples[lane]=vec4f(normAt(coord),linearZ(textureLoad(depth,coord,0)));
   indirectSamples[lane]=textureLoad(gather,q,0);
   probeSamples[lane]=textureLoad(probes,q,0);
 }
 workgroupBarrier();
 if(any(p>=vec2i(textureDimensions(depth)))){return;}
 let z=textureLoad(depth,p,0);
 let raw=textureLoad(hdr,p,0);
 let e=textureLoad(energy,p,0);
 let debug=u32(frame.post.w+.5);
 let d=linearZ(z);
 let world=frame.flags.w>.5&&region.x!=0;
 let kind=u32(round(e.w))&15u;
 if(z<1.e-8||e.w==3.||(!world&&d>125.)||(world&&(kind==3u||kind==4u||kind==8u))){
  textureStore(targetColor,p,select(raw,vec4f(select(vec3f(.0),vec3f(1.),debug==9u||debug==15u),1.),(debug>=9u&&debug<=11u)||debug==14u||debug==15u));return;
 }
 let normal=normAt(p);
 let W=unproject(pix(p),z);
 let halfP=p>>vec2u(1);
 let coarse=vec2f(p-1)*.5;
 var mass=.0;var irradiance=vec4f(.0);var diffuse=vec4f(.0);
 let normLength=1./max(.018,d*.012);
 let remote=world&&d>117.;
 let start=select(-1,0,remote);
 let origin=select(halfP,vec2i(floor(coarse)),remote);
 let filterFade=select(.0,smoothstep(83.,117.,d),world);
 for(var y=start;y<=1;y++){
  for(var x=start;x<=1;x++){
   let q=clamp(origin+vec2i(x,y),vec2i(0),h-1);
   let localTap=origin+vec2i(x,y)-tileBase;
   let tapIndex=u32(localTap.x+localTap.y*6);
   let sampleGeo=geoSamples[tapIndex];
   let delta=abs(sampleGeo.w-d)*normLength;
   let facing=clamp(dot(sampleGeo.xyz,normal),0.,1.);
   let dist=coarse-vec2f(q);
   let fit=select(1.,1.-filterFade,any(abs(dist)>=vec2f(1.)));
   let weight=exp2(-1.36*dot(dist,dist)-delta*1.68)*facing*facing*fit;
   if(!remote){irradiance+=weight*indirectSamples[tapIndex];}
   diffuse+=weight*probeSamples[tapIndex];mass+=weight;
  }
 }
 let base=textureLoad(pigment,p,0);
 let ibl=textureLoad(ambient,p,0);
 let color=base.rgb*base.rgb*(1.-textureLoad(details,p,0).w);
 let contribution=smoothstep(.006,.237,mass);
 irradiance=mix(vec4f(.0,.0,.0,1.),irradiance/max(.0001,mass),contribution);
 if(remote){irradiance=vec4f(0.,0.,0.,1.);}
 let ao=mix(1.,irradiance.a,frame.flags.z);
 let probed=mix(vec4f(.0,.0,.0,1.),diffuse/max(.0001,mass),contribution);
 let oldOpen=mix(probed.a,probed.a*probed.a,select(.546,.314,e.w==1.));
 let openness=mix(1.,select(oldOpen,probed.a,world),frame.flags.w);
 let indirectScatter=probed.rgb+max(vec3f(0.),irradiance.rgb-.36*probed.rgb);
 let horizon=select(8400.,11520.,kind==1u||kind==7u);
 let farFade=select(1.,1.-smoothstep(.53346*horizon,horizon,distance(frame.eye.xyz,W)),world);
 let bounce=color*(1.-ibl.a)*indirectScatter*frame.flags.w*farFade;
 let c=select(contactShadow(p,W,normal,d),1.,e.w==1.);
 let sunlight=max(raw.rgb-ibl.rgb-e.rgb,vec3f(0.));
 let tint=vec3f(.943,.961,.917);
 let diffuseIrradiance=select(ibl.rgb,.32*max(vec3f(0.),raw.rgb-ibl.rgb),e.w==4.);
 let loss=(1.-openness)*mix(.791,.59,smoothstep(18.,138.,d))*farFade;
 let covered=max(1.-ao,loss)+.147*min(1.-ao,loss);
 let deficit=select(1.-ao*openness,min(.892,covered),world);
 let surface=raw.rgb-(1.-c)*sunlight*raw.a-deficit*diffuseIrradiance*tint;
 var result=max(vec3f(.0),surface+bounce*ao);
 if(debug==9u){result=vec3f(ao*ao);}
 if(debug==10u){result=irradiance.rgb*4.;}
 if(debug==11u){result=vec3f(c);}
 if(debug==14u){result=probed.rgb*3.;}
 if(debug==15u){result=vec3f(openness*openness);}
 textureStore(targetColor,p,vec4f(result,raw.a));
}
`;

  return { screenData, integrate, combine };
}

const defaults = createHorizonShaders();
export const screenData = defaults.screenData;
export const integrate = defaults.integrate;
export const combine = defaults.combine;
