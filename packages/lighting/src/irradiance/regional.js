import { shared } from './shared.js';
import { geometry, localLights } from './trace.js';
import { createSolarCoordinatesWGSL, resolveSolarProjection } from '../solar-map.js';
import { vectorTools, buildSunColumnsWGSL } from '../wgsl-common.js';
import { DEFAULT_WORLD_LATTICE_BOUNDS } from './strata.js';

/**
 * Parameterized regional diffuse probe structs and helpers.
 */
export function createRegionalWGSL(bounds = DEFAULT_WORLD_LATTICE_BOUNDS) {
  const ox = (bounds?.originXZ?.[0] ?? DEFAULT_WORLD_LATTICE_BOUNDS.originXZ[0]).toFixed(2);
  const oz = (bounds?.originXZ?.[1] ?? DEFAULT_WORLD_LATTICE_BOUNDS.originXZ[1]).toFixed(2);
  return /* wgsl */ `
struct Domain { first:vec4i, size:vec4i, pitch:vec4f, }
struct Scope { state:vec4i, layers:array<Domain,3>, }
struct Regional { key:vec4i, light:vec4u, reach:vec4u, }
fn address(q:vec3i,d:Domain)->vec3i{
 return vec3i((q.x&65535)|(q.z<<16u),q.y&65535,d.first.w);
}
fn sameCell(key:vec4i,tag:vec3i)->bool{
 return key.x==tag.x&&(key.y&65535)==tag.y&&key.z==tag.z&&key.w>0;
}
fn weatherShift(key:vec4i)->vec2f{
 let past=unpack4x8unorm(bitcast<u32>(key.y)).zw;
 let shade=(.703-.39*frame.clock.y)*(1.-.36*frame.clock.z);
 let beam=(1.-shade*frame.weather.z)/max(.19,1.-shade*past.x);
 let damp=(1.-.234*frame.weather.y)/(1.-.234*past.y);
 return vec2f(beam*damp,mix(1.,beam,.747));
}
fn slotIn(q:vec3i,d:Domain)->u32{
 let s=d.size.xyz;
 let r=(q%s+s)%s;
 return u32(d.size.w+r.x+s.x*(r.y+s.y*r.z));
}
fn site(q:vec3i,d:Domain,city:bool)->vec3f{
 let v=(vec3f(q)+vec3f(.5,0.,.5))*d.pitch.xyz;
 let y=select(v.y,10.*(exp2(v.y)-1.),city);
 return vec3f(v.x+(${ox}),y+1.,v.z+(${oz}));
}
fn relocation(data:u32,pitch:f32)->vec2f{
 let k=data&7u;
 return array<vec2f,5>(vec2f(.0),vec2f(1.,0.),vec2f(-1.,0.),vec2f(0.,1.),vec2f(0.,-1.))[min(4u,k)]*(pitch*.346);
}
`;
}

export const regional = createRegionalWGSL();

/**
 * Generate parameterized regional irradiance compute shader with zero
 * hardcoded city bounds or metro/region imports.
 */
export function createRegionalTraceWGSL({
  bounds = DEFAULT_WORLD_LATTICE_BOUNDS,
  solarProjection = undefined,
  sunColumnsWGSL = null,
  cloudDomain = undefined,
  groundCutout = null,
} = {}) {
  const ox = (bounds?.originXZ?.[0] ?? DEFAULT_WORLD_LATTICE_BOUNDS.originXZ[0]).toFixed(2);
  const oz = (bounds?.originXZ?.[1] ?? DEFAULT_WORLD_LATTICE_BOUNDS.originXZ[1]).toFixed(2);
  const sx = Math.max(1, bounds?.spanXZ?.[0] ?? DEFAULT_WORLD_LATTICE_BOUNDS.spanXZ[0]).toFixed(2);
  const sz = Math.max(1, bounds?.spanXZ?.[1] ?? DEFAULT_WORLD_LATTICE_BOUNDS.spanXZ[1]).toFixed(2);
  const proj = resolveSolarProjection(solarProjection);
  const coordsWGSL = createSolarCoordinatesWGSL(proj);
  const columns = sunColumnsWGSL ?? buildSunColumnsWGSL(13, 14, 'linearTap', cloudDomain);
  const cutoutCheck = groundCutout
    ? `if(conf.ground.w>.5&&p.x>=${groundCutout.west}.&&p.x<=${groundCutout.east}.&&p.z>=${groundCutout.north}.&&p.z<=${groundCutout.south}.){floorY=max(floorY,conf.params.x);}`
    : '';

  return (
    shared +
    createRegionalWGSL(bounds) +
    geometry +
    localLights +
    vectorTools +
    coordsWGSL +
    columns +
    /* wgsl */ `
@group(0) @binding(2) var<storage,read_write> cells:array<Regional>;
@group(0) @binding(3) var<storage,read> tasks:array<vec4i>;
@group(0) @binding(7) var linearTap:sampler;
@group(0) @binding(8) var roofs:texture_2d<f32>;
@group(0) @binding(9) var skyline:texture_depth_2d;
@group(0) @binding(10) var district:texture_depth_2d_array;
@group(0) @binding(11) var<uniform> scope:Scope;
@group(0) @binding(12) var terrain:texture_2d<f32>;

fn reliefUV(p:vec2f)->vec2f{
 return (p-vec2f(${ox},${oz}))/vec2f(${sx},${sz});
}
fn heightAt(p:vec2f,mip:f32)->f32{
 let uv=reliefUV(p);
 if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){return -7.;}
 return textureSampleLevel(roofs,linearTap,uv,max(0.,mip)).r;
}
fn beam(p:vec3f,n:vec3f)->f32{
 let ndl=dot(n,frame.sun.xyz);
 if(ndl<=0.){return 0.;}
 var shade=1.;
 if(frame.flags.y>.5){
   let fine=blockSun(p+n*.36,1024.);
   if(all(abs(fine.xy)<vec2f(.98))&&fine.z>0.&&fine.z<1.){
     let at=vec2i((fine.xy*.5+.5)*vec2f(textureDimensions(district)));
     let depth=textureLoad(district,at,0,0);
     shade=smoothstep(-.25,.16,(depth-fine.z)*${proj.depthRange.toFixed(2)}+.21);
   }else{
     let wide=projectedMetres(p+n*1.21);
     if(all(abs(wide.xy)<vec2f(.994))&&wide.z>0.&&wide.z<1.){
       let at=vec2i((wide.xy*.5+.5)*vec2f(textureDimensions(skyline)));
       let depth=textureLoad(skyline,at,0);
       shade=smoothstep(-1.11,.67,(depth-wide.z)*${proj.altitudeSpan.toFixed(2)}+1.18);
     }
   }
 }
 if(windSlip.z>.001){shade*=mix(1.,skyTransmission(p,frame.sun.xyz),windSlip.z);}
 return ndl*shade;
}

const compass=array<vec2f,8>(vec2f(1.,0.),vec2f(-1.,0.),vec2f(0.,1.),vec2f(0.,-1.),
 vec2f(.707107,.707107),vec2f(-.707107,-.707107),vec2f(.707107,-.707107),vec2f(-.707107,.707107));
@compute @workgroup_size(64)
fn work(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=u32(scope.state.z)){return;}
 let job=tasks[id.x];
 let layer=job.w;
 let d=scope.layers[layer];
 let pitch=d.pitch.x;
 let idx=slotIn(job.xyz,d);
 var tag=address(job.xyz,d);
 let prev=cells[idx];
 let reuse=sameCell(prev.key,tag);
 tag.y|=bitcast<i32>(pack4x8unorm(vec4f(0.,0.,frame.weather.z,frame.weather.y)));
 let born=select(scope.state.y,prev.key.w,reuse);
 var p=site(job.xyz,d,layer==2);
 var floorY=heightAt(p.xz,0.);
 var shape=0u;
 let near=layer==0&&distance(p,frame.eye.xyz)<37.;
 var above=4096.;
 if(near){
   let up=findFirst(p,vec3f(0.,1.,0.),conf.params.y,false);
   if(up.slot<conf.counts.x&&up.t>.04){
     above=up.t;
     if(floorY>=p.y-.09){floorY=-7.;}
   }
 }
 if(floorY>p.y-.09){
   for(var k=0;k<4;k++){
      let offset=compass[k]*pitch*.346;
      let h=heightAt(p.xz+offset,.0);
      if(h<floorY){floorY=h;shape=u32(k)+1u;}
   }
   let shift=relocation(shape,pitch);
   p+=vec3f(shift.x,0.,shift.y);
 }
 if(floorY>p.y-.09){cells[idx].key=vec4i(tag,0);return;}
 ${cutoutCheck}
 let mapLod=log2(pitch*f32(textureDimensions(roofs).x)/${sx});
 let terrainData=textureSampleLevel(terrain,linearTap,clamp(reliefUV(p.xz),vec2f(0.),vec2f(1.)),0.);
 let hillside=smoothstep(10.,58.,floorY)*(1.-smoothstep(9.,44.,abs(terrainData.w*${proj.altitudeTop.toFixed(1)}-floorY)));
 let slope=(terrainData.xy-.5)*7.78*hillside;
 var floorN=normalize(vec3f(slope.x,1.,slope.y));
 var pigment=mix(conf.ground.xyz*vec3f(1.237,1.073,.87),vec3f(.106,.177,.071),hillside);
 var emission=vec3f(.0);
 if(near){
   let down=findFirst(p,vec3f(0.,-1.,0.),24.,false);
   if(down.t<0.){cells[idx].key=vec4i(tag,0);return;}
   if(down.slot<=conf.counts.x&&p.y-down.t>floorY-.28){
     floorY=p.y-down.t;floorN=down.normal;
     if(down.slot<conf.counts.x){pigment=panels[down.slot].rho.rgb;}
   }
   if(shape!=0u){
     let up=findFirst(p,vec3f(0.,1.,0.),conf.params.y,false);
     if(up.slot<conf.counts.x){above=up.t;}
   }
 }
 let covered=above<4096.;
 if(covered){shape|=8u;}
 let floorP=vec3f(p.x,floorY,p.z);
 let floorGap=p.y-floorY;
 let dry=smoothstep(-1.5,-.25,floorY);
 var sun=beam(floorP,floorN);
 if(covered&&sun>.001&&findFirst(floorP+floorN*.053,frame.sun.xyz,conf.params.y,true).slot<conf.counts.x){
   sun=0.;
 }
 if(near&&frame.clock.y+frame.clock.z>.01&&floorGap<16.){
    emission=lampPower(floorP,floorN);
 }
 let floorLight=pigment*dry*(1.-.234*frame.weather.y)*
   ((frame.key.rgb*sun+emission)*.31831+frame.sky.rgb*.218*mix(.344,1.,smoothstep(0.,12.,above)));
 var edge=vec4f(4096.);
 var reflected=vec3f(0.);
 var occupied=.0;
 var closest=31.99;
 let baseRadius=clamp(.471*pitch,3.02,29.);
 for(var j=0;j<8;j++){
   let dir=compass[j];
   var gap=4096.;
   var tangent=.0;
   var normal=vec3f(-dir.x,0.,-dir.y);
   var wall=vec3f(.334,.302,.263);
   var radiance=vec3f(.0);
   for(var k=0;k<4;k++){
     let reach=baseRadius*array<f32,4>(1.,2.32,5.36,12.73)[k];
     if(covered&&reach<conf.params.y){continue;}
     let high=heightAt(p.xz+dir*reach,mapLod-2.45+f32(k)*.926);
     let slopeAt=(high-p.y)/reach;
     if(slopeAt>.023){
       if(gap>reach){gap=reach;}
       tangent=max(tangent,slopeAt);
     }
   }
   if(near){
     let hit=findFirst(p,-normal,conf.params.y,false);
     if(hit.slot<conf.counts.x&&hit.t>0.){
       let panel=panels[hit.slot];
       let plane=dot(normal,hit.normal)*hit.t;
       if(plane>.018&&plane<closest){
         closest=plane;
         let axis=pack4x8snorm(vec4f(normalOctEncoded(-hit.normal),0.,0.))&65535u;
         shape=(shape&15u)|(axis<<4u)|(u32(round(plane*128.))<<20u);
       }
       if(hit.t<gap){
         gap=hit.t;normal=hit.normal;
         let roof=select(panel.halfSize.y,-panel.emission.w,panel.centre.w>1.5);
         tangent=max(tangent,(panel.centre.y+roof-p.y)/max(.125,gap));
         wall=panel.rho.rgb;
         radiance=panel.emission.rgb*(1.-panel.rho.w*(1.-frame.clock.y-.24*frame.clock.z));
       }
     }
   }
   if(j<4){edge[j]=gap;}
   if(gap>=4096.){continue;}
   let blocked=tangent*inverseSqrt(1.+tangent*tangent);
   let contact=p+vec3f(dir.x,0.,dir.y)*gap;
   let key=beam(contact,normal)*mix(.282,1.,smoothstep(0.,12.,above));
   let ambient=mix(frame.bounce.rgb,frame.sky.rgb,.46);
   let albedo=mix(wall,vec3f(.137,.207,.094),.73*hillside);
   let incoming=albedo*(frame.key.rgb*(key*.31831)+ambient*.214)+radiance;
   reflected+=incoming*blocked;occupied+=blocked;
 }
 let shade=1.-.125*occupied;
 let opening=shade*smoothstep(.0,6.,above);
 let bounce=floorLight*(1.-smoothstep(3.,max(49.,pitch*4.),floorGap));
 let sides=reflected*.125;
 var lower=vec4f(bounce,opening);
 var lateral=vec4f(sides,clamp(dry+.42,.0,1.));
 if(reuse&&prev.reach.w==shape){
   let gain=weatherShift(prev.key);
   lower=mix(lower,vec4f(unpack2x16float(prev.light.x),unpack2x16float(prev.light.y))*vec4f(vec3f(gain.x),1.),.268);
   lateral=mix(lateral,vec4f(unpack2x16float(prev.light.z),unpack2x16float(prev.light.w))*vec4f(vec3f(gain.y),1.),.268);
 }
 cells[idx]=Regional(vec4i(tag,born),
   vec4u(pack2x16float(lower.xy),pack2x16float(lower.zw),pack2x16float(lateral.xy),pack2x16float(lateral.zw)),
   vec4u(pack2x16float(edge.xy),pack2x16float(edge.zw),pack2x16float(vec2f(floorGap,above)),shape));
}
`
  );
}

export const regionalTrace = createRegionalTraceWGSL();
