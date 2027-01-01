/**
 * Linear radiance atmospheric scattering kernels.
 * Distances in kilometres; +Y up, -Z reference azimuth in panorama.
 */
export const common = /* wgsl */ `
const PI:f32=3.141592654;
const TAU:f32=6.283185307;
const RG:f32=6371.0;
const RT:f32=6471.0;
const betaR=vec3f(.005802,.013558,.033100);
const betaM=vec3f(.004440);
const betaA=vec3f(.000650,.001881,.000085);
struct State {
 sunClock:vec4f, // to-sun, render time
 eyeNight:vec4f, // observer in km, night
 grade:vec4f,    // golden hour, cloud coverage, wind rate in km/s, sky gain
 work:vec4f,     // captured advection in km, blend, tile phase and stride
 profile:vec4f,  // max LOD, cloud step count, solar angular radius, quality
 capture:vec4f,  // frozen cloud observer in km, specular intensity limit
 lightSnapshot:vec4f, // frozen sun direction, golden hour fraction
 skySnapshot:vec4f, // frozen night, travel (km), snapped wind XZ (km)
 motionA:vec4f, // eye translation since capture in km, delta advection
 motionB:vec4f,
}
fn sat(t:f32)->f32{return clamp(t,0.,1.);}
fn square(t:f32)->f32{return t*t;}
fn dirFromUV(uv:vec2f)->vec3f{
 let phi=(uv.x-.5)*TAU;
 let a=uv.y*PI;
 let s=sin(a);
 return vec3f(s*sin(phi),cos(a),-s*cos(phi));
}
fn uvFromDir(dir:vec3f)->vec2f{
 let az=select(atan2(dir.x,-dir.z),0.,dot(dir.xz,dir.xz)<1e-11);
 return vec2f(az/TAU+.5,acos(clamp(dir.y,-1.,1.))/PI);
}
fn sampleUV(ix:vec2u,dims:vec2u)->vec2f{
 return (vec2f(ix)+.5)/vec2f(dims);
}
fn hitOuter(r:f32,mu:f32,d:f32)->f32{
 let m=r*mu;
 let k=(d-r)*(d+r);
 return k/(sqrt(max(0.,m*m+k))+m+1e-5);
}
fn aerialHeight(r:f32,mu:f32,d:f32)->f32{
 let a=d*(d+2.*mu*r);
 return max(0.,r-RG+a/(sqrt(max(1.,r*r+a))+r));
}
fn hash(u:vec3u)->vec3u{
 var h=u*1664525u+vec3u(1013904223u);
 h.x+=h.y*h.z;h.y+=h.z*h.x;h.z+=h.x*h.y;
 h^=h>>vec3u(16u);
 h.x+=h.y*h.z;h.y+=h.z*h.x;h.z+=h.x*h.y;
 return h;
}
fn rand3(u:vec3u)->vec3f{return vec3f(hash(u)>>vec3u(8u))*(1./16777216.);}
fn extinction(h:f32)->vec3f{
 let r=exp(-h*.125);
 let m=exp(-h*.8333333);
 let ozone=sat(1.-abs(h-25.)/15.);
 return betaR*r+betaM*m+betaA*ozone;
}
fn encodeBeam(mu:f32,h:f32)->vec2f{
 return vec2f(.5+.5*sign(mu)*sqrt(abs(mu)),sqrt(sat(h*.01)));
}
`;

export const transmittance =
  common +
  /* wgsl */ `
@group(0) @binding(0) var destination:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(destination);
 if(any(tid.xy>=dims)){return;}
 let uv=sampleUV(tid.xy,dims);
 let mu=(2.*uv.x-1.)*abs(2.*uv.x-1.);
 let r=RG+100.*uv.y*uv.y;
 if(mu<0.&&r*r*max(0.,1.-mu*mu)<=RG*RG){
  textureStore(destination,tid.xy,vec4f(0.,0.,0.,1.));return;
 }
 let ray=hitOuter(r,mu,RT);
 var depth=vec3f(0.);
 var a=0.;
 for(var j=1u;j<=48u;j++){
  let b=ray*square(f32(j)/48.);
  depth+=extinction(aerialHeight(r,mu,(a+b)*.5))*(b-a);
  a=b;
 }
 textureStore(destination,tid.xy,vec4f(exp(-depth),1.));
}
`;

export const skyView =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> scene:State;
@group(0) @binding(1) var linearSampler:sampler;
@group(0) @binding(2) var beam:texture_2d<f32>;
@group(0) @binding(3) var destination:texture_storage_2d<rgba16float,write>;
fn lightPath(h:f32,mu:f32)->vec3f{
 return textureSampleLevel(beam,linearSampler,encodeBeam(mu,h),0.).rgb;
}
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(destination);
 if(any(tid.xy>=dims)){return;}
 let uv=sampleUV(tid.xy,dims);
 let dir=dirFromUV(uv);
 let sun=scene.sunClock.xyz;
 let dusk=scene.grade.x;
 let night=scene.eyeNight.w;
 let mu=max(.001,dir.y);
 let r=RG+scene.eyeNight.y;
 let ray=hitOuter(r,mu,RT);
 let ct=clamp(dot(dir,sun),-1.,1.);
 let phaseR=3./(16.*PI)*(1.+ct*ct);
 let g=mix(.765,.813,dusk);
 let ms=1.+g*g-2.*g*ct;
 let phaseM=3./(8.*PI)*(1.-g*g)*(1.+ct*ct)/((2.+g*g)*ms*sqrt(ms));
 var sum=vec3f(0.);
 var viewT=vec3f(1.);
 var t=0.;
 let count=select(12u,21u,scene.profile.w>1.5);
 if(dir.y>-.162){
  for(var i=1u;i<=count;i++){
   let t1=ray*square(f32(i)/f32(count));
   let m=(t+t1)*.5;
   let h=aerialHeight(r,mu,m);
   let a=exp(-h*.125);
   let b=exp(-h*.8333333);
   let sigma=extinction(h);
   let through=exp(-sigma*(t1-t));
   let direct=lightPath(h,(r*sun.y+m*ct)/(RG+h));
   let sunSingle=(betaR*a*phaseR+betaM*.908*b*phaseM)*direct;
   let higher=(betaR*a+betaM*b)*vec3f(.0076,.0124,.0174)*(1.-.59*dusk);
   sum+=viewT*(sunSingle+higher)*(1.-through)/max(sigma,vec3f(1e-7));
   viewT*=through;t=t1;
  }
 }
 let zenith=pow(mu,.584);
 let dayRamp=mix(vec3f(.743,1.108,1.421),vec3f(.012,.137,.537),zenith);
 let azure=mix(vec3f(.941,1.,1.018),vec3f(.282,.717,1.162),smoothstep(.04,.613,mu));
 let overhead=mix(vec3f(1.),vec3f(.782,.796,.917),smoothstep(.131,.498,mu));
 let blue=(sum*vec3f(5.41,9.64,17.36)+dayRamp*.199)*azure*overhead;
 let scatter=mix(blue,vec3f(.698,1.039,1.278),.53*exp(-mu*9.6));
 // Maritime skylight has a pale, hydrated band under the dry upper sky.
 let depth=smoothstep(.013,.775,mu);
 let horizon=vec3f(.715,1.107,1.391);
 let drySky=vec3f(.017,.151,.457);
 let ramp=mix(horizon,drySky,1.-pow(1.-mu,5.07));
 var coast=mix(scatter*vec3f(1.285,1.129,1.),ramp,.211+.183*depth);
 coast+=vec3f(.012,.023,.026)*(1.-depth);
 let hot=pow(sat(.5+.5*ct),5.);
 let facing=smoothstep(-.44,.884,ct);
 let edge=mix(vec3f(.649,.414,.487),vec3f(1.173,.504,.221),facing);
 let sunsetRamp=mix(edge,vec3f(.034,.096,.381),smoothstep(.002,.642,mu));
 let sunset=mix(sum*vec3f(10.18,7.89,7.56),sunsetRamp,.486)
     +hot*exp(-mu*3.01)*vec3f(.841,.314,.071);
 let moonSky=mix(vec3f(.014,.042,.083),vec3f(.0011,.0057,.0229),pow(mu,.487));
 let nightSky=moonSky+sum*vec3f(.055,.156,.328)+vec3f(.008,.019,.036)*exp(-mu*18.);
 let sky=mix(mix(coast,sunset,dusk),nightSky,night);
 let ground=mix(mix(vec3f(.097,.122,.163),vec3f(.126,.084,.068),dusk),vec3f(.012,.017,.032),night);
 let lower=ground*(.719+.61*sat(1.+dir.y));
 let color=mix(lower,sky,smoothstep(-.148,.019,dir.y));
 textureStore(destination,tid.xy,vec4f(clamp(color,vec3f(.00016),vec3f(38.)),1.));
}`;
