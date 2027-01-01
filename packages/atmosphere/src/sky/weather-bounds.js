// Conservative empty-space bounds for the immutable weather field. The
// first pass covers each 2^3 or 4^3 texel brick. A second pass adds one brick
// on every side, including the XY wrap used by the filtered sampler.
// Maxima are stored at the same UNORM8 precision as their source.
const readBrick = /* wgsl */ `
@group(0) @binding(0) var source:texture_3d<f32>;
@group(0) @binding(1) var result:texture_storage_3d<rgba8unorm,write>;
`;

function maxima(side) {
 return readBrick + /* wgsl */ `
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) id:vec3u){
 let size=textureDimensions(result);
 if(any(id>=size)){return;}
 let base=id*${side}u;
 var hi=vec4f(0.);
 for(var z=0u;z<${side}u;z++){
  for(var y=0u;y<${side}u;y++){
   for(var x=0u;x<${side}u;x++){
    hi=max(hi,textureLoad(source,base+vec3u(x,y,z),0));
   }
  }
 }
 textureStore(result,id,hi);
}`;
}
export const brickMax=maxima(4);
export const tightBrickMax=maxima(2);

export const brickHalo = readBrick + /* wgsl */ `
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) id:vec3u){
 let size=vec3i(textureDimensions(result));
 if(any(vec3i(id)>=size)){return;}
 var hi=vec4f(0.);
 for(var z=-1;z<=1;z++){
  for(var y=-1;y<=1;y++){
   for(var x=-1;x<=1;x++){
    let p=vec3i(id)+vec3i(x,y,z);
    let pos=select(p,p+size,p<vec3i(0));
    let q=select(pos,pos-size,pos>=size);
    hi=max(hi,textureLoad(source,q,0));
   }
  }
 }
 textureStore(result,id,hi);
}`;

// At high quality |i - centre| <= 3.5655 including the original jitter.
// dt/di <= 1.329 * (12.86/222) km and dy/di <= 1.329 *
// (4.718/134 + 2*12.86*.00007848*12.86/222). With a 192x192x56
// weather field this covers < 2.78 horizontal and < 2.62 height texels.
// Medium / low packets use four / two samples to respect the same bound.
// Adding the +/- .5 texel trilinear footprint remains inside the halo.
// At large coordinates, where f32 cancellation could matter, fail open.
export const boundLookup = /* wgsl */ `
@group(0) @binding(9) var maxField:texture_3d<f32>;
fn emptyParcel(p:vec3f)->bool{
 let dims=textureDimensions(maxField);
 let cell=min(dims-vec3u(1u),vec3u(fract(parcelUV(p))*vec3f(dims)));
 let limit=textureLoad(maxField,cell,0);
 // No optical contribution if even the maximum fails the old gate.
 // Leave a margin greater than one UNORM step for filtered rounding.
 return limit.w==0.||condensate(limit,0.)<-.085;
}`;

// For a 2^3 brick, one neighbouring brick covers two texels from
// the closest face. Reserve 0.5 for the filtered sampler and >0.07 for
// coordinate rounding. rayRate bounds the sample displacement in weather
// texels using the exact air transform and maximum time derivative.
// 8 / 4 / 2 samples have maximal jittered radii 3.5655 / 1.5655 / .5655
// in sample units. Even a one-sample tail retains its original jitter.
const tightRun=/* wgsl */ `
  let hor=max(abs(dir.x+.22*dir.z),abs(dir.z-.22*dir.x))*9.859;
  let vert=(abs(dir.y)+.0021)*15.6;
  let rayRate=max(hor,vert)*ds*1.3291;
  let run=select(select(1u,2u,rayRate<=2.5),select(4u,8u,rayRate<=.399),rayRate<=.905);
`;
const marchBody=/* wgsl */ `
  let bounded=all(abs(scene.capture.xyz)<vec3f(512.))&&abs(scene.work.x)<512.;
  let steps=u32(march);
  for(var base=0u;base<steps;base+=run){
   let last=min(steps,base+run);
   let mid=(f32(base)+f32(last))*.5/march;
   let mt=start+range*mid*(.671+.329*mid);
   var centre=scene.capture.xyz+dir*mt;
   centre.y+=mt*mt*(1.-dir.y*dir.y)*.00007848;
   if(bounded&&emptyParcel(locate(centre))){continue;}
   for(var i=base;i<last;i++){`;
export const boundedMarch='let run=select(2u,select(4u,8u,fine),scene.profile.w>.5);'+marchBody;
export const tightMarch=tightRun+marchBody;
