import {volumes,bevels} from './district-palettes.js'

// One compact uniform shared by the surface and the final camera pass.
// Only nearby boxes are uploaded. The CPU culling band lies wholly beyond
// the per-receiver fade, so a volume leaving the list cannot flash.
export const headerSize=20+bevels.length*4,cellSize=20,reach=248
function block(binding){
 return /* wgsl */ `
struct DistrictCell{
  bounds:vec4f, ramp:vec4f,
  sky:vec4f, ground:vec4f, lamp:vec4f,
}
struct DistrictField{
  control:vec4f,
  lows:vec4f, highs:vec4f,
  roomLows:vec4f, roomHighs:vec4f,
  planes:array<vec4f,${bevels.length}>,
  cells:array<DistrictCell,${volumes.length}>,
}
@group(0) @binding(${binding}) var<uniform> district:DistrictField;
fn districtCoverage(w:vec3f,index:u32)->f32{
  let bounds=district.cells[index].bounds;
  let ramp=district.cells[index].ramp;
  let q=min(w.xz-bounds.xy,bounds.zw-w.xz);
  var d=min(q.x,q.y);
  let e=ramp.x;
  if(d<= -e||w.y>=ramp.z||w.y<=ramp.w-.5){return 0.;}
  if(district.cells[index].lamp.w>.5){
    for(var j=0u;j<${bevels.length}u;j++){
      d=min(d,dot(vec3f(w.xz,1.),district.planes[j].xyz));
    }
  }
  let footprint=smoothstep(-e,e,d)*smoothstep(ramp.w-.5,ramp.w,w.y);
  return footprint*(1.-smoothstep(ramp.y,ramp.z,w.y))*district.cells[index].ground.w;
}
`
}
export function districtLightingWGSL(binding){
 return block(binding)+/* wgsl */ `
struct DistrictResponse{sky:vec3f, ground:vec3f, local:vec3f, direct:f32}
fn sampleDistrictLight(w:vec3f,range:f32,kind:i32)->DistrictResponse{
  let gain=district.control.x*(1.-smoothstep(114.,${reach}.,range));
  var result=DistrictResponse(vec3f(1.),vec3f(1.),vec3f(1.),1.);
  if(kind==3||kind==4||gain<=0.){return result;}
  var remaining=1.;
  for(var j=0u;j<u32(district.control.z);j++){
    let amount=remaining*districtCoverage(w,j);
    if(amount<=0.){continue;}
    let box=district.cells[j];
    let share=amount*gain;
    result.sky+=box.sky.rgb*share;
    result.direct+=box.sky.w*share;
    result.ground+=box.ground.rgb*share;
    result.local+=box.lamp.rgb*share;
    remaining-=amount;
    if(remaining<=0.){break;}
  }
  return result;
}
`
}
export function districtGradeWGSL(binding){
 return block(binding)+/* wgsl */ `
fn gradeLinear(c:vec3f,pixel:vec2i,uv:vec2f)->vec3f{
  let amount=district.control.y*clamp(frame.sky.w,0.,1.);
  if(amount<=0.||district.control.z<=0.){return c;}
  // Sky pixels have zero reverse depth. Also taper out before the far haze,
  // preserving the sky model and its existing horizon blend.
  let z=textureLoad(depth,pixel,0);
  if(z<1.e-9){return c;}
  let w=unproject(uv,z);
  let delta=w-frame.eye.xyz;
  let r2=dot(delta,delta);
  let mist=1.-smoothstep(104.*104.,${reach}.*${reach}.,r2);
  if(mist<=0.){return c;}
  var low=district.lows;
  var high=district.highs;
  if(district.cells[0].lamp.w>.5){
    let inside=districtCoverage(w,0u);
    let influence=inside*(.79+.21*district.control.w);
    low=mix(low,district.roomLows,influence);
    high=mix(high,district.roomHighs,influence);
  }
  // The forward character pass has written depth, but not a G-buffer ID.
  // Soften grading inside the tracked standing capsule and protect skin
  // chroma for all characters in splitGrade.
  let body=frame.sweep[0];
  let rel=w-body.xyz;
  let d=vec3f(rel.x,rel.y-clamp(rel.y,.24,1.58),rel.z);
  let hero=select(0.,1.-smoothstep(.085,.59,dot(d,d)),body.w>.0&&body.w<.62);
  return splitGrade(c,low,high,amount*mist*(1.-.81*hero));
}
`
}
