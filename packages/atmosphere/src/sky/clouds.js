import { common } from './atmosphere.js';
import { bankSource } from './storm.js';
import { boundLookup, boundedMarch, tightMarch } from './weather-bounds.js';

/**
 * Shared periodic 3D noise volume generated once on the GPU.
 * Decouples value fBM frequencies, cellular Worley distance, and fine erosion.
 */
export const noiseVolume =
  common +
  /* wgsl */ `
@group(0) @binding(0) var tiles:texture_storage_3d<rgba8unorm,write>;
fn randomCell(p:vec3i,n:i32)->vec3f{
 let tile=(p+vec3i(n))%vec3i(n);
 return rand3(vec3u(tile)+vec3u(193u,743u,421u));
}
fn valueNoise(pos:vec3f,n:i32)->f32{
 let p=pos*f32(n);
 let base=vec3i(floor(p));let d=fract(p);
 let f=d*d*d*(d*(6.*d-15.)+10.);
 let z0=mix(
  mix(randomCell(base,n).x,randomCell(base+vec3i(1,0,0),n).x,f.x),
  mix(randomCell(base+vec3i(0,1,0),n).x,randomCell(base+vec3i(1,1,0),n).x,f.x),f.y);
 let z1=mix(
  mix(randomCell(base+vec3i(0,0,1),n).x,randomCell(base+vec3i(1,0,1),n).x,f.x),
  mix(randomCell(base+vec3i(0,1,1),n).x,randomCell(base+vec3i(1,1,1),n).x,f.x),f.y);
 return mix(z0,z1,f.z);
}
fn cellular(pos:vec3f,n:i32)->f32{
 let p=pos*f32(n);
 let base=vec3i(floor(p));let d=fract(p);
 var d2=4.;
 for(var x=-1;x<=1;x++){
  for(var y=-1;y<=1;y++){
   for(var z=-1;z<=1;z++){
    let s=vec3i(x,y,z);
    let jitter=.166+randomCell(base+s,n)*.668;
    let delta=vec3f(s)+jitter-d;
    d2=min(d2,dot(delta,delta));
   }
  }
 }
 return sat(1.-1.076*sqrt(d2));
}
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(tiles);
 if(any(tid>=dims)){return;}
 let p=(vec3f(tid)+.5)/vec3f(dims);
 let low=valueNoise(p,4);
 let mid=valueNoise(p,8);
 let high=valueNoise(p,16);
 let edge=valueNoise(p,32);
 let worley=cellular(p,8);
 let detail=cellular(p,16);
 textureStore(tiles,tid,vec4f(low*.641+mid*.241+high*.118,worley,detail*.622+edge*.378,mid*.697+high*.303));
}
`;

const field =
  common +
  /* wgsl */ `
@group(0) @binding(0) var<uniform> scene:State;
@group(0) @binding(1) var wrap3:sampler;
@group(0) @binding(2) var tiles:texture_3d<f32>;
fn flow(pp:vec3f)->vec4f{return textureSampleLevel(tiles,wrap3,pp,0.);}
const MET=1.643;
const WEATHER=vec2f(-.39,1.8);
fn airCoord(p:vec3f)->vec3f{
 return vec3f(MET*(p.x+.22*p.z),MET*(p.z-.22*p.x),p.y);
}
fn locate(p:vec3f)->vec3f{
 let tx=scene.work.x;
 return airCoord(p+vec3f(WEATHER.x+.843*tx,0.,WEATHER.y-.466*tx));
}
// A high ice veil in its own shearing wind. Distort a broad 3-D field
// before stretching it, instead of bending parallel texture stripes.
fn cirrus(q:vec3f,elevation:f32)->f32{
 let d=q.xy*.0213;
 let a=vec2f(.838*d.x+.546*d.y,-.546*d.x+.838*d.y);
 let large=flow(vec3f(a*.371+vec2f(.269,.127),.438));
 let curl=flow(vec3f(a*.878+vec2f(.13,.49),.196));
 let raw=.57*large.r+.28*curl.r+.15*large.a;
 let cover=smoothstep(.428,.695,raw);
 if(cover<.004&&raw<.246){return 0.;}
 let warped=a+(.107*(large.ra-.5)+.033*(curl.ar-.5));
 let veil=flow(vec3f(warped*vec2f(.713,1.182),.335));
 let w=warped+.025*vec2f(curl.r,veil.r)+vec2f(.31,.57);
 let first=flow(vec3f(w*vec2f(1.641,4.135),.192));
 let edge=flow(vec3f(w*vec2f(2.71,7.674)+first.rr*.024,.41));
 let ice=flow(vec3f(w*vec2f(6.078,13.127)+edge.ra*.043,.715));
 let soft=smoothstep(.32,.753,.51*veil.r+.27*first.r+.22*curl.a);
 let fray=smoothstep(.244,.776,.42*edge.a+.29*ice.b+.29*first.a);
 // Broken ice patches above the boundary layer. The wind direction
 // differs from the low level flow and never changes with view azimuth.
 let jet=vec2f(.855*a.x-.518*a.y,.518*a.x+.855*a.y);
 let crown=flow(vec3f(jet*.49+vec2f(.238,.564),.81));
 let plume=flow(vec3f(jet*1.197+.112*crown.ar,.38));
 let u=jet+.046*(plume.ar-.5)+.031*(curl.ra-.5);
 let knots=flow(vec3f(u*vec2f(3.74,6.115),.207));
 let slant=vec2f(.547*u.x+.837*u.y,-.837*u.x+.547*u.y);
 let filaments=flow(vec3f(slant*vec2f(4.72,6.969)+knots.aa*.04,.574));
 let shreds=flow(vec3f(u*vec2f(8.23,12.5)+filaments.ar*.132,.672));
 let iceMass=.35*plume.r+.153*knots.g+.16*knots.r+.154*filaments.a+.072*filaments.g+.111*shreds.b;
 let plates=smoothstep(.446,.71,crown.r)*smoothstep(.453,.648,iceMass);
 let veilIce=cover*(.024+.247*soft)*(.56+.89*fray);
 return (veilIce+.152*plates)*smoothstep(.042,.33,elevation);
}
`;

// A wrapped 19 km convective boundary layer in wind coordinates. The GPU
// stores signed mass, potential updraft, height and cloud-base transition.
// Erosion, lighting and weather remain live. Cloud shadows and sky sampling
// address the same parcel even when the panorama is being rebuilt in stripes.
export const weatherVolume = common + /* wgsl */ `
@group(0) @binding(0) var samp:sampler;
@group(0) @binding(1) var noise:texture_3d<f32>;
@group(0) @binding(2) var dest:texture_storage_3d<rgba8unorm,write>;
fn layer(p:vec3f)->vec4f{return textureSampleLevel(noise,samp,p,0.);}
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) id:vec3u){
 let size=textureDimensions(dest);
 if(any(id>=size)){return;}
 let q=(vec3f(id)+.5)/vec3f(size);
 let alt=1.19+q.z*3.59;
 let broad=layer(vec3f(q.xy+vec2f(.175,.72),.381));
 let seabreeze=layer(vec3f(q.xy*2.+vec2f(.582,.921),.114));
 let moisture=sat(.45+(broad.r-.5)*1.61+.71*(seabreeze.r-.51)+.23*(broad.a-.487));
 let updraft=smoothstep(.162,.92,moisture);
 let bottom=1.919+.227*seabreeze.r+.241*broad.a-.142*updraft;
 let height=.448+.868*updraft+.211*seabreeze.g;
 let h=(alt-bottom)/height;
 let low=smoothstep(-.048,.172,h);
 let summit=1.-smoothstep(.332,1.024,h);
 let gradient=low*summit;
 let shear=vec2f(.025,-.009)*q.z;
 let parcel=vec3f(q.xy+shear+vec2f(.168,.61),q.z*.144+.748);
 let curl=layer(parcel+vec3f(.16,.27,.46));
 let w=parcel+(curl.rag-.5)*vec3f(.041,.038,.042);
 let plumes=layer(w*2.);
 let groups=layer(w*3.+vec3f(.621,.89,.029));
 let lobes=layer(w*5.+vec3f(.217,.613,.717));
 let fbm=.487*plumes.r+.199*plumes.g+.148*groups.r+.118*groups.g+.048*lobes.g;
 let shape=(fbm-.659)+.231*(moisture-.5)-.297*(1.-gradient)+.082*(seabreeze.a-.5);
 textureStore(dest,id,vec4f(sat(.5+shape*1.721),updraft,sat(h),low));
}`;

function volumeRead(slot){
 return /* wgsl */ `
@group(0) @binding(${slot}) var weatherField:texture_3d<f32>;
fn parcelUV(p:vec3f)->vec3f{
 return vec3f(p.xy*(1./32.)+vec2f(.453,.036),clamp((p.z-1.19)*(1./3.59),.016,.984));
}
fn parcelAt(p:vec3f)->vec4f{
 return textureSampleLevel(weatherField,wrap3,parcelUV(p),0.);
}
fn vapor(p:vec3f,w:vec4f,raw:f32)->f32{
 let v=vec3f(p.xy*.279,p.z*.355);
 let shear=flow(v*.562+vec3f(.19,.314,.068));
 let uplift=vec3f(.003,-.004,-.038)*scene.work.x;
 let j=v+(shear.arg-.498)*.171+uplift;
 let tuft=flow(j+vec3f(.232,.579,.479));
 let foam=flow(vec3f(j.y,-j.z,j.x)*2.413+shear.ara*.076);
 let fringe=flow(j*5.631+foam.gra*.068+uplift);
 let detail=flow(vec3f(j.z,-j.x,j.y)*9.67+fringe.rrg*.041+uplift*.926);
 let air=.106*(tuft.g-.446)+.067*(tuft.r-.472)+.051*(foam.g-.482)+.022*(foam.b-.488)+.026*(fringe.g-.48)+.014*(detail.g-.465);
 let core=smoothstep(-.079,.025,raw);
 let heat=smoothstep(-.03,.053,raw+air);
 return heat*w.w*core;
}
fn condensate(w:vec4f,clearance:f32)->f32{
 return (w.x-.5)*.58106+(scene.grade.y-.552)*.662-clearance;
}
fn density(p:vec3f,fine:bool,clearance:f32)->f32{
 if(p.z<1.21||p.z>4.74){return 0.;}
 let w=parcelAt(p);
 let raw=condensate(w,clearance);
 // vapor.core and the coarse density ramp both equal zero at this bound.
 if(w.w<=.001||raw<=-.079){return 0.;}
 if(fine){return vapor(p,w,raw);}
 return smoothstep(-.062,.058,raw)*w.w;
}
`;
}

export function createCloudLayerWGSL(bounded, tight = false, interleave = false, gather = false) {
 return field + bankSource(interleave,gather) + volumeRead(7) + (bounded ? boundLookup : '') +
  /* wgsl */ `
@group(0) @binding(3) var destination:texture_storage_2d<rgba16float,write>;
@group(0) @binding(8) var shelf:texture_storage_2d<rgba8unorm,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(destination);
 let stride=u32(scene.work.w);
 let tilePhase=(u32(scene.work.z)+(tid.y>>3u)*5u)%stride;
 let ix=vec2u((((tid.x>>3u)*stride+tilePhase)<<3u)+(tid.x&7u),tid.y);
 if(any(ix>=dims)){return;}
 let uv=sampleUV(ix,dims);
 let dir=dirFromUV(uv*vec2f(1.,.5));
 let night=scene.skySnapshot.x;
 let dusk=scene.lightSnapshot.w;
 let r=RG+scene.capture.y;
 let sun=scene.lightSnapshot.xyz;
 let dotL=clamp(dot(sun,dir),-1.,1.);
 let sunColor=mix(mix(vec3f(1.75,1.67,1.578),vec3f(2.467,.914,.376),dusk),vec3f(.074,.146,.25),night);
 let skyColor=mix(mix(vec3f(.213,.347,.622),vec3f(.254,.145,.25),dusk),vec3f(.006,.016,.039),night);
 var scatter=vec3f(0.);
 var T=1.;
 let lower=RG+1.496;
 let upper=RG+4.718;
 let start=select(hitOuter(r,dir.y,lower),0.,r>=lower);
 let finish=min(12.86,select(hitOuter(r,dir.y,upper),0.,r>=upper));
 let fine=scene.profile.w>1.5;
 let rayQuality=select(.281,select(.522,1.,fine),scene.profile.w>.5);
 let windSun=airCoord(vec3f(sun.x,max(.055,sun.y),sun.z));
 let cosine=sat(dotL);
 let forward=pow(cosine,5.);
 let haze=mix(mix(vec3f(.541,.833,1.11),vec3f(.917,.433,.32),dusk),vec3f(.012,.04,.081),night);
 let jitter=fract(52.982*fract(dot(vec2f(ix),vec2f(.06711056,.00583715))));
 if(finish>start&&scene.grade.y>.006){
  let range=finish-start;
  let march=clamp(range*46.,134.,222.)*rayQuality;
  let ds=range/march;
  let phase=.788+.317*forward+1.283*pow(cosine,23.);
  ${bounded ? (tight ? tightMarch : boundedMarch) : 'for(var i=0u;i<u32(march);i++){'}
   let fraction=(f32(i)+.5+.131*(fract(jitter+.618034*f32(i))-.5))/march;
   let t=start+range*fraction*(.671+.329*fraction);
   var p=scene.capture.xyz+dir*t;
   p.y+=t*t*(1.-dir.y*dir.y)*.00007848;
   let q=locate(p);
   let field=parcelAt(q);
   let raw=condensate(field,0.);
   if(raw<-.08||field.w<.005){continue;}
   let d=vapor(q,field,raw);
   if(d<.002){continue;}
   let stepSize=ds*(.671+.658*fraction);
   let h=field.z;
   let d0=density(q+windSun*.072,true,0.);
   let d1=density(q+windSun*.202,false,0.);
   let d2=density(q+windSun*.552,false,0.);
   let d3=density(q+windSun*1.197,false,0.);
   let optical=.051*d+.159*d0+.337*d1+.62*d2+.822*d3;
   let beam=exp(-5.92*optical);
   let second=exp(-1.43*optical);
   let third=exp(-.479*optical);
   let edge=smoothstep(-.18,.336,d-d0);
   let rim=(1.-d)*(.13+.76*forward)*(.18+.82*second);
   let light=beam*(.323+.814*edge)+.121*second+.059*third;
   let key=sunColor*(light*phase+rim);
   let up=1.-density(q+vec3f(.0,.0,.138),false,0.);
   let indirect=skyColor*(.374+.276*h+.243*second+.228*third+.332*up);
   let mist=(1.-exp(-.039*max(0.,t-1.3)))*(.61+.39*(1.-h));
   let radiance=mix(key+indirect,haze,mist);
   let edgeOfLayer=(1.-smoothstep(6.347,12.78,t))*(.754+.246*field.y);
   let a=1.-exp(-8.382*d*stepSize*edgeOfLayer);
   scatter+=radiance*(T*a);
   T*=1.-a;
   if(T<.008){break;}
  }
  ${bounded ? 'if(T<.008){break;}}' : ''}
 }
 // Square-root encoding preserves low radiance while keeping the three
 // staging snapshots under a 4-byte-per-texel budget per foreground.
 let scale=mix(4.8,.428,night);
 textureStore(shelf,ix,vec4f(sqrt(max(scatter/scale,vec3f(0.))),T));
 let beam=sunColor;
 let ambient=skyColor;
 let large=distantClouds(dir,uv.x);
 scatter=large.rgb;T=large.a;
 if(T>.019&&dir.y>.025){
 let highTrace=hitOuter(r,dir.y,RG+9.66);
 let q=scene.capture.xyz+dir*highTrace;
 let cir=cirrus(locate(q)*vec3f(.721,.721,1.)+vec3f(scene.work.x*.362,0.,0.),dir.y)*.863*smoothstep(.029,.197,dir.y)*sat(scene.grade.y*2.47);
 scatter+=T*cir*(beam*.321+ambient*.751);
 T*=1.-cir;
 }
 textureStore(destination,ix,vec4f(max(vec3f(0.),scatter),sat(T)));
}
`;
}

// Keep the public standalone WGSL's original binding contract.
export const cloudLayer = createCloudLayerWGSL(false);

export const DEFAULT_CLOUD_SHADOW_BOUNDS = Object.freeze({
  originXZ: [0, 0],
  spanXZ: [11520, 8640],
});

/**
 * Parameterized solar cloud transmittance compute shader (world-space metres -> km).
 */
export function createSunlightMapWGSL(bounds = DEFAULT_CLOUD_SHADOW_BOUNDS) {
  const oxKm = ((bounds?.originXZ?.[0] ?? 0) * 0.001).toFixed(4);
  const ozKm = ((bounds?.originXZ?.[1] ?? 0) * 0.001).toFixed(4);
  const sxKm = (Math.max(1, bounds?.spanXZ?.[0] ?? 11520) * 0.001).toFixed(4);
  const szKm = (Math.max(1, bounds?.spanXZ?.[1] ?? 8640) * 0.001).toFixed(4);
  return (
    field + volumeRead(4) +
    /* wgsl */ `
@group(0) @binding(3) var exposureMap:texture_storage_2d<rgba8unorm,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) tid:vec3u){
 let dims=textureDimensions(exposureMap);
 if(any(tid.xy>=dims)){return;}
 let uv=(vec2f(tid.xy)+.5)/vec2f(dims);
 let foot=(uv-.5)*vec2f(${sxKm},${szKm})+vec2f(${oxKm},${ozKm});
 let beam=scene.sunClock.xyz;
 let travel=1./max(.17,beam.y);
 let slope=beam.xz*travel;
 let origin=foot+WEATHER+scene.skySnapshot.zw;
 var depth=.0;
 for(var i=0;i<17;i++){
    let height=1.381+(f32(i)+.5)*.192;
    let xy=origin+height*slope;
    let p=airCoord(vec3f(xy.x,height,xy.y));
    depth+=density(p,false,.0);
 }
 let trans=exp(-.966*depth*travel);
 let xy=origin+1.874*slope;
 let cur=airCoord(vec3f(xy.x,1.874,xy.y));
 let vapour=flow(vec3f(cur.xy*.153+vec2f(.416,.017),.383));
 let small=flow(vec3f(cur.xy*.421+vapour.ba*.047,.516));
 let veil=smoothstep(.356,.639,vapour.r*.579+small.a*.266+vapour.a*.155);
 let upper=cirrus(cur+airCoord(vec3f(slope.x,1.,slope.y)*6.82),beam.y);
 textureStore(exposureMap,tid.xy,vec4f(trans,veil,upper,1.));
}`
  );
}

/**
 * Parameterized cloud shadow penumbra filter compute shader.
 */
export function createCloudFilterWGSL(bounds = DEFAULT_CLOUD_SHADOW_BOUNDS) {
  const sx = Math.max(1, bounds?.spanXZ?.[0] ?? 11520).toFixed(1);
  const sz = Math.max(1, bounds?.spanXZ?.[1] ?? 8640).toFixed(1);
  return /* wgsl */ `
@group(0) @binding(0) var beam:texture_2d<f32>;
@group(0) @binding(1) var tap:sampler;
@group(0) @binding(2) var dest:texture_storage_2d<rgba8unorm,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) id:vec3u){
 let dims=textureDimensions(beam);
 if(any(id.xy>=dims)){return;}
 let uv=(vec2f(id.xy)+.5)/vec2f(dims);
 let scale=vec2f(1./${sx},1./${sz});
 let center=textureLoad(beam,id.xy,0).rgb;
 var pen=center*2.;
 var broad=.0;
 for(var i=0u;i<10u;i++){
   let a=f32(i)*2.39996323;
   let r=sqrt((f32(i)+.5)*.1);
   let delta=vec2f(cos(a),sin(a))*scale*r;
   pen+=textureSampleLevel(beam,tap,uv+delta*73.,0.).rgb;
   broad+=textureSampleLevel(beam,tap,uv+delta*169.,0.).r;
 }
 pen/=12.;
 textureStore(dest,id.xy,vec4f(pen.x,pen.y,pen.z,mix(pen.x,broad*.1,.679)));
}`;
}

export const sunlightMap = createSunlightMapWGSL();
export const cloudFilter = createCloudFilterWGSL();
