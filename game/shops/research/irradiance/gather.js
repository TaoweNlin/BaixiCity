import {shared} from './shared.js';
import {interpolate} from './interpolate.js';
import {vectorTools} from '../../../renderer/native/mesh.wgsl.js';

// One filtered diffuse query per 2x2 block. RGB is additional E/pi in
// linear space. Alpha attenuates diffuse skylight only. Never apply it to
// point lights, direct sun, emission, specular or the extra bounce itself.
export const gather=shared+vectorTools+interpolate+/* wgsl */`
@group(0) @binding(2) var<storage,read> cache:array<Probe>;
@group(0) @binding(3) var geometryNormal:texture_2d<f32>;
@group(0) @binding(4) var cameraDepth:texture_depth_2d;
@group(0) @binding(5) var result:texture_storage_2d<rgba16float,write>;

fn signedAxis(dir:vec3f)->vec3u{
  return vec3u(0u,2u,4u)+select(vec3u(0u),vec3u(1u),dir<vec3f(0.));
}
fn sampleCache(surface:vec3f,n:vec3f)->vec4f{
  let blank=vec4f(0.,0.,0.,1.);
  let bias=n*conf.blend.y;
  let p=surface+bias;
  let spacing=conf.pitch.xyz;
  let local=(p-vec3f(0.,conf.pitch.w,0.))/spacing-vec3f(.5,0.,.5);
  let cell=vec3i(floor(local));
  let delta=local-vec3f(conf.first.xyz);
  let upper=vec3f(conf.dims.xyz)-1.-delta;
  let border=min(delta,upper);
  if(any(border<=vec3f(0.))){return blank;}
  let edgeXZ=smoothstep(0.,conf.blend.z,min(border.x,border.z));
  let edgeY=smoothstep(0.,min(1.073,conf.blend.z),border.y);
  let frac=fract(local);
  let shape=vec3i(conf.dims.xyz);
  let start=vec3u((cell%shape+shape)%shape);
  let axis=signedAxis(n);
  let major=select(vec3f(0.),n*n,n*n>vec3f(.0001));
  let cosine=major/dot(major,vec3f(1.));
  // Low tier samples the tetrahedron containing the query. Its four
  // barycentric weights are continuous along shared simplex boundaries.
  let tetra=conf.dims.w==2u;
  let greatest=max(frac.x,max(frac.y,frac.z));
  let least=min(frac.x,min(frac.y,frac.z));
  let middle=frac.x+frac.y+frac.z-greatest-least;
  let firstBit=select(select(4u,2u,frac.y>=frac.z),1u,frac.x>=greatest);
  let lastBit=select(select(1u,2u,frac.y<=frac.x),4u,frac.z<=least);
  let corners=vec4u(0u,firstBit,7u-lastBit,7u);
  let weights=vec4f(1.-greatest,greatest-middle,middle-least,least);
  var total=vec4f(0.);
  var weightSum=0.;
  for(var j=0u;j<select(8u,4u,tetra);j++){
    let k=select(j,corners[j&3u],tetra);
    let corner=vec3i(i32(k&1u),i32((k>>1u)&1u),i32(k>>2u));
    let weight=select(1.-frac,frac,corner>vec3i(0));
    let tri=select(weight.x*weight.y*weight.z,weights[j&3u],tetra);
    if(tri<.00017){continue;}
    let q=cell+corner;
    let offset=start+vec3u(corner);
    let key=select(offset,vec3u(0u),offset>=conf.dims.xyz);
    let idx=key.x+conf.dims.x*(key.y+conf.dims.y*key.z);
    let centre=cache[idx].position;
    // A physical slot may still belong to the opposite side of the ring.
    // Reject it while its replacement is queued. No camera cut dependency.
    if(centre.w!=f32(conf.first.w)||any(abs(centre.xyz-pivot(q))>vec3f(.003))){continue;}
    // Implicit road elevation is not a submerged ceiling. Never borrow
    // probes from the opposite side of it for an underwater query.
    if(conf.ground.w>.5){
      if(surface.y< -1.&&centre.y>conf.params.x){continue;}
      if(surface.y>=conf.params.x&&centre.y<conf.params.x){continue;}
    }
    let toPoint=p-centre.xyz;
    let side=signedAxis(toPoint);
    let px=cache[idx].blocker[side.x];
    let py=cache[idx].blocker[side.y];
    let pz=cache[idx].blocker[side.z];
    let crossing=vec3f(dot(px.xyz,toPoint)-px.w,dot(py.xyz,toPoint)-py.w,dot(pz.xyz,toPoint)-pz.w);
    let behind=max(crossing.x,max(crossing.y,crossing.z));
    let visible=1.-smoothstep(-.026,.056,behind);
    if(visible<.0001){continue;}
    let forward=dot(centre.xyz-surface,n);
    let facing=smoothstep(-.085,.237,forward);
    let strength=tri*visible*(.019+.981*facing);
    var light=vec4f(0.);
    if(cosine.x>.0001){light+=cache[idx].incident[axis.x]*cosine.x;}
    if(cosine.y>.0001){light+=cache[idx].incident[axis.y]*cosine.y;}
    if(cosine.z>.0001){light+=cache[idx].incident[axis.z]*cosine.z;}
    total+=strength*light;
    weightSum+=strength;
  }
  if(weightSum<.00011){return blank;}
  let light=total/weightSum;
  let response=smoothstep(.001,.177,weightSum)*edgeXZ*edgeY;
  let openness=mix(conf.params.w,1.,clamp(light.a*1.00001,0.,1.));
  let colour=clamp(light.rgb*conf.params.z,vec3f(0.),vec3f(4.));
  return mix(blank,vec4f(colour,openness),response);
}

@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) group:vec3u){
  let pixel=group.xy;
  if(any(pixel>=textureDimensions(result))){return;}
  let src=min(pixel*2u+1u,textureDimensions(cameraDepth)-1u);
  let z=textureLoad(cameraDepth,src,0);
  if(conf.dims.w==0u||z<1.e-9){
    textureStore(result,pixel,vec4f(0.,0.,0.,1.));
    return;
  }
  if(scope.state.x!=0){
    let kind=u32(round(textureLoad(materialID,src,0).w))&15u;
    if(kind==3u||kind==4u||kind==8u){
      textureStore(result,pixel,vec4f(0.,0.,0.,1.));return;
    }
  }
  let n=cameraNormal(textureLoad(geometryNormal,src,0).xy*2.-1.);
  let pos=unproject((vec2f(src)+.5)*frame.screen.zw,z);
  var value=sampleCache(pos,n);
  if(scope.state.x!=0){value=extendedSample(pos,n,value);}
  textureStore(result,pixel,value);
}
`;
