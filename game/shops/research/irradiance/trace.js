import {shared,directions} from './shared.js';
import {sunColumns} from '../../../renderer/native/solar-disc.js';
import {tiltedBasis} from './world.js';

// Scene queries are in metres and use single-bounce Lambertian radiance.
// The screen colour buffer is intentionally absent: turning the camera
// cannot erase, duplicate or recolour an off-screen source.
export const geometry=tiltedBasis+/* wgsl */`
struct Bound { lo: vec4f, hi: vec4f, }
struct Panel { centre:vec4f, halfSize:vec4f, rho:vec4f, emission:vec4f, }
struct Lamp { centre:vec4f, flux:vec4f, }
struct Contact { normal:vec3f, t:f32, slot:u32, }
@group(0) @binding(4) var<storage,read> nodes:array<Bound>;
@group(0) @binding(5) var<storage,read> panels:array<Panel>;
@group(0) @binding(6) var<storage,read> lights:array<Lamp>;

fn reciprocal(v:vec3f)->vec3f{
  return select(vec3f(-1.),vec3f(1.),v>=vec3f(0.))/max(abs(v),vec3f(.000001));
}
fn enter(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
fn leave(v:vec3f)->f32{return min(v.x,min(v.y,v.z));}
fn localDir(v:vec3f,c:f32,s:f32)->vec3f{
  if(c>1.5){return bxTilt(v,c,s);}
  return vec3f(c*v.x-s*v.z,v.y,s*v.x+c*v.z);
}
fn hitBox(pos:vec3f,dir:vec3f,q:Panel,slot:u32)->Contact{
  let c=q.centre.w;let s=q.halfSize.w;
  let o=localDir(pos-q.centre.xyz,c,s);
  let d=localDir(dir,c,s);
  let inv=reciprocal(d);
  let a=(-q.halfSize.xyz-o)*inv;
  let b=(q.halfSize.xyz-o)*inv;
  let first=min(a,b);
  let near=enter(first);
  let far=leave(max(a,b));
  if(far<max(near,.0001)){return Contact(vec3f(0.),1.e7,slot);}
  if(near<.0001){return Contact(vec3f(0.),-1.,slot);}
  var normal=vec3f(0.,0.,-sign(d.z));
  if(first.y>=near){normal=vec3f(0.,-sign(d.y),0.);}
  if(first.x>=near){normal=vec3f(-sign(d.x),0.,0.);}
  return Contact(localDir(normal,c,-s),near,slot);
}
fn inWater(p:vec3f)->bool{
  for(var h=0u;h<conf.counts.z;h++){
    let region=panels[conf.counts.x+h];
    let point=localDir(p-region.centre.xyz,region.centre.w,region.halfSize.w);
    if(all(abs(point.xz)<=region.halfSize.xz)){return true;}
  }
  return false;
}
fn findFirst(o:vec3f,d:vec3f,limit:f32,shadow:bool)->Contact{
  let inv=reciprocal(d);
  // counts.x is the implicit ground; counts.x+1 means the ray escaped.
  var answer=Contact(vec3f(0.),limit,conf.counts.x+1u);
  if(!shadow&&conf.ground.w>.5&&d.y<-.001&&o.y>conf.params.x&&o.y> -1.){
    let t=(conf.params.x-o.y)/d.y;
    if(t<limit&&!inWater(o+d*t)){answer=Contact(vec3f(0.,1.,0.),t,conf.counts.x);}
  }
  var k=0u;
  loop {
    if(k>=conf.counts.y){break;}
    let box=nodes[k];
    let a=(box.lo.xyz-o)*inv;
    let b=(box.hi.xyz-o)*inv;
    let t=enter(min(a,b));
    let f=leave(max(a,b));
    if(t>=answer.t||f<max(t,.0001)){
      k=u32(box.lo.w);
      continue;
    }
    if(box.hi.w>.5){
      let slot=u32(box.hi.w)-1u;
      let hit=hitBox(o,d,panels[slot],slot);
      if(hit.t<answer.t){
        answer=hit;
        if(shadow||hit.t<0.){return answer;}
      }
    }
    k++;
  }
  return answer;
}
`;
const solar=/* wgsl */`
fn sunlight(p:vec3f,n:vec3f)->f32{
  if(frame.flags.y>.5&&conf.blend.w>.5){
    // CSM depth is conventional 0..1, unlike the reverse-Z G-buffer.
    let scaled=.046*(2048./f32(textureDimensions(cascades).x));
    for(var j=0;j<min(3,i32(textureNumLayers(cascades)));j++){
      let scale=array<f32,3>(1.,3.5,12.16667);
      let q=vec4f(p+n*min(.267,scaled*scale[j]),1.);
      var v=frame.shadow0*q;
      if(j==1){v=frame.shadow1*q;}
      if(j==2){v=frame.shadow2*q;}
      let uv=v.xy*vec2f(.5,-.5)+.5;
      if(all(uv>vec2f(.012))&&all(uv<vec2f(.988))&&v.z>0.&&v.z<1.){
        return textureSampleCompareLevel(cascades,compareDepth,uv,j,v.z-.000026*scale[j]);
      }
    }
  }
  // Standalone fixtures or a probe outside the light maps still have
  // real geometric occlusion. Do not assume uncovered space is sunlit.
  let hit=findFirst(p+n*.048,frame.sun.xyz,conf.params.y*1.63,true);
  return select(0.,1.,hit.slot>conf.counts.x);
}
`;
export const localLights=/* wgsl */`
fn lampPower(p:vec3f,n:vec3f)->vec3f{
  var sum=vec3f(0.);
  for(var j=0u;j<conf.counts.w;j++){
    let q=lights[j];
    let d=q.centre.xyz-p;
    let len2=dot(d,d);
    let reach=q.centre.w*q.centre.w;
    if(len2>reach||dot(n,d)<.018){continue;}
    let r=sqrt(max(.00001,len2));
    let dir=d/r;
    let shape=1.-len2*len2/(reach*reach);
    let scalar=shape*shape*max(0.,dot(dir,n))/max(.267,len2);
    if(scalar<.0015){continue;}
    let hit=findFirst(p+n*.036,dir,max(.002,r-.071),true);
    if(hit.slot>conf.counts.x){sum+=q.flux.rgb*scalar;}
  }
  return min(sum,vec3f(6.));
}
`;

export const trace=shared+directions+geometry+solar+localLights+sunColumns(13,14,'skyFilter')+/* wgsl */`
@group(0) @binding(2) var<storage,read_write> cache:array<Probe>;
@group(0) @binding(3) var<storage,read> jobs:array<vec4i>;
@group(0) @binding(7) var cascades:texture_depth_2d_array;
@group(0) @binding(8) var compareDepth:sampler_comparison;
@group(0) @binding(9) var skyIrradiance:texture_2d<f32>;
@group(0) @binding(10) var<uniform> region:vec4i;
@group(0) @binding(11) var<storage,read> history:array<Probe>;
@group(0) @binding(12) var skyFilter:sampler;

// Previous-frame diffuse irradiance at the first contact. Reject a
// candidate behind this surface, behind a stored blocker, or reusing
// the same toroidal slot after a change of time or position.
fn scattered(p:vec3f,n:vec3f)->vec3f{
  let at=p+n*.173;
  let u=(at-vec3f(0.,conf.pitch.w,0.))/conf.pitch.xyz-vec3f(.5,0.,.5);
  let q=vec3i(round(u+n*.31));
  let size=vec3i(conf.dims.xyz);
  let key=(q%size+size)%size;
  let idx=u32(key.x+size.x*(key.y+size.y*key.z));
  let centre=history[idx].position;
  if(centre.w!=f32(conf.first.w)||any(abs(centre.xyz-pivot(q))>vec3f(.003))){return vec3f(0.);}
  let delta=at-centre.xyz;
  if(dot(n,delta)>.09){return vec3f(0.);}
  let side=vec3u(0u,2u,4u)+select(vec3u(0u),vec3u(1u),delta<vec3f(0.));
  let ax=history[idx].blocker[side.x];
  let ay=history[idx].blocker[side.y];
  let az=history[idx].blocker[side.z];
  if(dot(ax.xyz,delta)>ax.w||dot(ay.xyz,delta)>ay.w||dot(az.xyz,delta)>az.w){return vec3f(0.);}
  let axis=vec3u(0u,2u,4u)+select(vec3u(0u),vec3u(1u),n<vec3f(0.));
  let rgb=history[idx].incident[axis.x].rgb*n.x*n.x+
          history[idx].incident[axis.y].rgb*n.y*n.y+
          history[idx].incident[axis.z].rgb*n.z*n.z;
  return min(rgb,vec3f(.86))*(.47+.19*frame.clock.y);
}
fn outgoing(p:vec3f,hit:Contact)->vec3f{
  var rho=conf.ground.xyz;
  var selfLight=vec3f(0.);
  if(hit.slot<conf.counts.x){
    let q=panels[hit.slot];
    rho=q.rho.xyz;
    selfLight=q.emission.rgb*(1.-q.rho.w*(1.-frame.clock.y-.24*frame.clock.z));
  }
  let n=hit.normal;
  let ndl=max(0.,dot(n,frame.sun.xyz));
  var main=vec3f(0.);var indirect=vec3f(0.);
  if(ndl>.001){
    let floorBias=select(.0,.139,hit.slot==conf.counts.x);
    main=frame.key.xyz*ndl*sunlight(p+n*floorBias,n);
  }
  if(region.x!=0){
    if(ndl>.001&&windSlip.z>.001){main*=mix(1.,skyTransmission(p,frame.sun.xyz),windSlip.z);}
    if(region.w!=0){indirect=scattered(p,n);}
  }
  let projection=textureDimensions(skyIrradiance);
  var sky=frame.sky.xyz;
  if(projection.x>1u){
    let uv=vec2f(atan2(n.x+.00001,-n.z)*.159154943+.5,acos(clamp(n.y,-1.,1.))*.318309886);
    let q=min(vec2u(uv*vec2f(projection)),projection-1u);
    sky=mix(sky,textureLoad(skyIrradiance,q,0).rgb,.428);
  }
  let ambient=mix(frame.bounce.xyz,sky,clamp(.52+.5*n.y,0.,1.));
  // A sky miss never adds light. The only ambient contribution here is
  // a fraction of the sky already reflected off an actual hit surface.
  // In daylight the sky is cool while mineral aggregate reflects sunlight
  // with a warm bias. Limit the effect to lower, upward-facing non-water hits.
  let pavement=smoothstep(.727,.96,n.y)*(1.-smoothstep(.5,2.15,p.y))*(1.-frame.clock.y);
  let humidity=select(.0,frame.weather.y,region.x!=0&&n.y>.71&&hit.slot==conf.counts.x);
  let pigment=rho*mix(vec3f(1.),vec3f(1.28,1.074,.839),pavement)*(1.-.234*humidity);
  let diffuse=pigment*((main+lampPower(p,n))*.318309886+ambient*.221+indirect);
  return min(vec3f(3.5),selfLight+diffuse);
}

var<workgroup> incoming:array<vec4f,32>;
var<workgroup> barriers:array<vec4f,6>;
var<workgroup> buried:u32;
var<workgroup> historyWeight:f32;
@compute @workgroup_size(32)
fn work(@builtin(workgroup_id) workId:vec3u,@builtin(local_invocation_index) lane:u32){
  let job=jobs[workId.x];
  let centre=pivot(job.xyz);
  let ray=angles[lane];
  let hit=findFirst(centre,ray,conf.params.y,false);
  let inside=hit.t<0.;
  let touched=hit.slot<=conf.counts.x&&!inside;
  if(lane==0u){
    buried=select(0u,1u,inside);
    let current=vec4f(centre,f32(conf.first.w));
    historyWeight=select(0.,conf.blend.x,all(cache[u32(job.w)].position==current));
  }
  if(lane<6u){
    // A nearby plane clips probe support across the wall, even when
    // the wall is thinner than a grid cell and rotated relative to XZ.
    let dist=dot(-hit.normal,ray)*hit.t;
    barriers[lane]=select(vec4f(0.,0.,0.,1.e5),vec4f(-hit.normal,dist),touched);
  }
  var L=vec3f(0.);
  var openness=1.;
  if(touched){
    let p=centre+ray*hit.t;
    let reach=hit.t/conf.params.y;
    let fade=1.-smoothstep(.51,1.,reach);
    L=outgoing(p,hit)*fade;
    openness=smoothstep(.116,.953,reach);
  }
  incoming[lane]=vec4f(L,openness);
  workgroupBarrier();
  if(lane==0u&&buried==1u){cache[u32(job.w)].position=vec4f(centre,-1.);}
  if(lane>=6u||buried==1u){return;}
  let axis=angles[lane];
  var total=vec4f(0.);
  var norm=vec2f(0.);
  for(var j=0u;j<32u;j++){
    let d=angles[j];
    let w=max(0.,dot(d,axis));
    let openWeight=w*(.137+.863*smoothstep(-.23,.227,d.y));
    total+=incoming[j]*vec4f(w,w,w,openWeight);
    norm+=vec2f(w,openWeight);
  }
  let sample=total/vec4f(norm.xxx,norm.y);
  let slot=u32(job.w);
  let next=vec4f(centre,f32(conf.first.w));
  // historyWeight was fetched once, before the group rendezvous. Readers
  // of incoming[] never alias stores to the per-axis output.
  cache[slot].blocker[lane]=barriers[lane];
  cache[slot].incident[lane]=mix(sample,cache[slot].incident[lane],historyWeight);
  if(lane==0u){cache[slot].position=next;}
}
`;
