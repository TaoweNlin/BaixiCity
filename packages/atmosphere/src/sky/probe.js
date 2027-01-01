import { common } from './atmosphere.js';

export const resolve =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> scene:State;
@group(0) @binding(1) var wrap2:sampler;
@group(0) @binding(2) var air:texture_2d<f32>;
@group(0) @binding(3) var cloudsA:texture_2d<f32>;
@group(0) @binding(4) var cloudsB:texture_2d<f32>;
@group(0) @binding(5) var dest:texture_storage_2d<rgba16float,write>;
@group(0) @binding(6) var shelfA:texture_2d<f32>;
@group(0) @binding(7) var shelfB:texture_2d<f32>;
// Translation-only reprojection in panoramic coordinates. Rotation is
// already exact because the maps are in world space. Near condensate is
// tied to a height field. Horizon banks use an effective depth in km.
fn parallax(dir:vec3f,uv:vec2f,motion:vec4f,near:bool)->vec2f{
 let drift=select(vec2f(.297,-.154),vec2f(.843,-.466),near)*motion.w;
 let delta=motion.xyz+vec3f(drift.x,0.,drift.y);
 let inv=select(.056,max(.0,dir.y)/max(.685,2.539-scene.eyeNight.y),near);
 let correction=delta*inv;
 let len=length(correction);
 if(len<.000009){return uv;}
 let offset=correction*min(1.,.156/max(.00001,len));
 return uvFromDir(normalize(dir+offset))*vec2f(1.,2.);
}
// Integrate the actual extinction between the solar disc and the view.
// Both layers use the same shifted coordinates as the panorama. The angular
// window keeps this work inside the sun's forward scattering lobe.
fn sunShaft(dir:vec3f,sun:vec3f,d:f32,night:f32,dusk:f32,ax:vec2f,bx:vec2f)->f32{
 let mask=(1.-smoothstep(.19,.636,d))*(1.-night)*(1.-smoothstep(.65,.94,scene.grade.y));
 if(mask<.003||dir.y<.005){return 0.;}
 let blend=scene.work.y;
 var light=.0;
 var weights=.0;
 let radius=max(.001,d);
 let random=rand3(vec3u((1.+dir)*1356.)).r;
 for(var i=0u;i<8u;i++){
    let f=(f32(i)+.42+random*.18)*.125;
    let q=uvFromDir(normalize(mix(dir,sun,f)))*vec2f(1.,2.);
    let farA=textureSampleLevel(cloudsA,wrap2,q,0.).a;
    let farB=textureSampleLevel(cloudsB,wrap2,q,0.).a;
    let nearA=textureSampleLevel(shelfA,wrap2,q+ax,0.).a;
    let nearB=textureSampleLevel(shelfB,wrap2,q+bx,0.).a;
    let weight=.65+f;
    light+=mix(farA*nearA,farB*nearB,blend)*weight;
    weights+=weight;
 }
 let exposure=light/weights;
 return mask*(exposure-.644)*mix(.054,.169,dusk)*smoothstep(.002,.046,radius);
}
fn stars(dir:vec3f)->vec3f{
 let p=(dir+1.21)*103.;
 let cell=vec3u(floor(p));
 let r=rand3(cell);
 let delta=fract(p)-.5;
 let sharp=1.-smoothstep(.006,.143,length(delta));
 let broad=.11*(1.-smoothstep(.009,.342,length(delta)))+sharp;
 let mask=smoothstep(.904,.997,r.x)*(.16+.84*pow(r.z,5.));
 let flicker=.789+.211*cos(scene.sunClock.w*1.81+r.z*81.);
 return mix(vec3f(.733,.849,1.),vec3f(1.,.866,.632),r.y)*mask*broad*flicker;
}
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(dest);
 if(any(tid.xy>=dims)){return;}
 let uv=sampleUV(tid.xy,dims);
 let dir=dirFromUV(uv);
 let sun=scene.sunClock.xyz;
 let d=length(dir-sun);
 let night=scene.eyeNight.w;
 let dusk=scene.grade.x;
 var sky=textureSampleLevel(air,wrap2,uv,0.).rgb;
 if(dir.y>0.){
  let radius=scene.profile.z*(1.+dusk*.351+night*.241);
  let feather=max(.000713,PI*.671/f32(dims.y));
  let disk=1.-smoothstep(radius-feather,radius+feather,d);
  let pixel=PI/f32(dims.y);
  let area=radius*radius+.264*pixel*pixel;
  let qSun=d*d/area;
  let solarCore=exp2(-qSun*(.846+.568*qSun))*(radius*radius/area);
  let solarColor=mix(vec3f(1.,.935,.798),vec3f(1.,.562,.209),dusk);
  let sunHalo=solarColor*(1.062*exp(-d*21.)+.349*exp(-d*7.21));
  let coreTint=mix(solarColor,vec3f(1.,.966,.889),.778*exp2(-qSun*.904));
  let light=coreTint*solarCore*36.23+sunHalo;
  let lunar=vec3f(.672,.854,1.)*(3.19*disk+.311*exp(-d*19.)+.061*exp(-d*4.69));
  sky+=mix(light,lunar,night)*smoothstep(-.003,.024,dir.y);
  if(night>.01){sky+=stars(dir)*night*smoothstep(.016,.291,dir.y);}
  let q=uv*vec2f(1.,2.);
  let a=textureSampleLevel(cloudsA,wrap2,parallax(dir,q,scene.motionA,false),0.);
  let b=textureSampleLevel(cloudsB,wrap2,parallax(dir,q,scene.motionB,false),0.);
  let uvA=parallax(dir,q,scene.motionA,true);
  let uvB=parallax(dir,q,scene.motionB,true);
  let x=textureSampleLevel(shelfA,wrap2,uvA,0.);
  let y=textureSampleLevel(shelfB,wrap2,uvB,0.);
  let remote=mix(a,b,scene.work.y);
  let tx=mix(x.a,y.a,scene.work.y);
  let close=mix(x.rgb*x.rgb,y.rgb*y.rgb,scene.work.y)*mix(4.8,.428,night);
  let cloud=vec4f(close+tx*remote.rgb,tx*remote.a);
  let T=clamp(cloud.a,0.,1.);
  sky=sky*T+cloud.rgb;
  let shaft=sunShaft(dir,sun,d,night,dusk,uvA-q,uvB-q);
  let lining=(1.-night)*.524*exp(-d*7.9)*T*(1.-T);
  sky+=solarColor*(lining+shaft*(.18+.82*T))*smoothstep(.005,.065,dir.y);
  sky=max(sky,vec3f(.0001));
 }
 let overcast=smoothstep(.611,.988,scene.grade.y);
 let diff=dot(sky,vec3f(.2126,.7152,.0722));
 let grey=mix(vec3f(.712,.821,.897),vec3f(.611,.811,1.171),night);
 let cloudTint=grey*min(diff,mix(1.18,.337,night));
 sky=mix(sky,cloudTint,overcast*.864);
 textureStore(dest,tid.xy,vec4f(max(vec3f(0.),sky*scene.grade.w),1.));
}`;

export const seedLight =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> scene:State;
@group(0) @binding(1) var radiance:texture_2d<f32>;
@group(0) @binding(2) var dest:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(dest);
 if(any(tid.xy>=dims)){return;}
 let ix=vec2i(tid.xy)*2;
 let a=textureLoad(radiance,ix,0).rgb;
 let b=textureLoad(radiance,ix+vec2i(1,0),0).rgb;
 let c=textureLoad(radiance,ix+vec2i(0,1),0).rgb;
 let d=textureLoad(radiance,ix+vec2i(1,1),0).rgb;
 let v=(a+b+c+d)*.25;
 let hi=max(v.r,max(v.g,v.b));
 let cap=scene.capture.w*scene.grade.w;
 let soft=cap*(.781+.219*(1.-exp(-max(0.,hi/cap-.781)*4.564)));
 let rgb=v*min(1.,soft/max(hi,.000001));
 textureStore(dest,tid.xy,vec4f(rgb,1.));
}`;

export const probe =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> scene:State;
@group(0) @binding(1) var linearWrap:sampler;
@group(0) @binding(2) var probeBase:texture_2d<f32>;
@group(0) @binding(3) var dest:texture_storage_2d<rgba16float,write>;
fn basis(n:vec3f)->mat3x3f{
 let helper=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.998);
 let tangent=normalize(cross(helper,n));
 return mat3x3f(tangent,cross(n,tangent),n);
}
// The distribution depends on the mip, not on the output normal. Build
// its f32 directions once per 8 x 8 workgroup. The largest profile uses
// floor(1.37 * 208) = 284 samples. The table occupies 4608 bytes.
var<workgroup> directions:array<vec4f,288>;
fn prepareDirections(lane:u32,cosineWeighted:bool)->u32{
 let dims=textureDimensions(dest);
 let level=1.+log2(f32(textureDimensions(probeBase).x)/f32(dims.x));
 let rough=sat(level/scene.profile.x);
 let a2=square(square(rough));
 let quality=scene.profile.w;
 let scale=select(select(.517,1.0,quality>.5),1.37,quality>1.5);
 let baseCount=select(select(24.,48.,level>=4.),84.,level>=5.);
 let count=u32(max(12.,scale*select(baseCount,208.,cosineWeighted)));
 for(var j=lane;j<count;j+=64u){
  let x=(f32(j)+.5)/f32(count);
  let phase=TAU*fract(f32(reverseBits(j))*2.3283064365386963e-10+.0717);
  let v=vec2f(cos(phase),sin(phase));
  var z=0.;var radius=0.;var weight=1.;
  if(cosineWeighted){
   z=sqrt(1.-x);radius=sqrt(x);
  }else{
   let h2=(1.-x)/max(.000001,1.+(a2-1.)*x);
   z=2.*h2-1.;
   if(z<=0.){directions[j]=vec4f(0.);continue;}
   radius=sqrt(max(0.,1.-z*z));
   weight=z;
  }
  directions[j]=vec4f(v*radius,z,weight);
 }
 return count;
}
fn integrate(ix:vec2u,count:u32)->vec3f{
 let dims=textureDimensions(dest);
 let n=dirFromUV(sampleUV(ix,dims));
 let frame=basis(n);
 var sum=vec3f(0.);
 var total=0.;
 for(var j=0u;j<count;j++){
  let tap=directions[j];
  let weight=tap.w;
  if(weight<=0.){continue;}
  let l=frame*tap.xyz;
  let c=textureSampleLevel(probeBase,linearWrap,uvFromDir(l),0.).rgb;
  sum+=weight*c;total+=weight;
 }
 return sum/max(total,.0001);
}
@compute @workgroup_size(8,8)
fn ggx(@builtin(global_invocation_id) tid:vec3u,@builtin(local_invocation_index) lane:u32){
 let count=prepareDirections(lane,false);
 workgroupBarrier();
 if(any(tid.xy>=textureDimensions(dest))){return;}
 textureStore(dest,tid.xy,vec4f(integrate(tid.xy,count),1.));
}
@compute @workgroup_size(8,8)
fn diffuse(@builtin(global_invocation_id) tid:vec3u,@builtin(local_invocation_index) lane:u32){
 let count=prepareDirections(lane,true);
 workgroupBarrier();
 if(any(tid.xy>=textureDimensions(dest))){return;}
 textureStore(dest,tid.xy,vec4f(integrate(tid.xy,count),1.));
}`;
