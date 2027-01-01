// The TAA pair already contains both true linear depths in alpha. Use its
// unjittered display grid. Do not feed a generated result back into TAA.
import {viewHeader} from './abi.js'
const geometry = viewHeader + /* wgsl */ `
@group(0) @binding(1) var vectors:texture_2d<f32>;
@group(0) @binding(2) var latest:texture_2d<f32>;
fn bounded(x:vec2i)->vec2i {
 return clamp(x,vec2i(0),vec2i(frame.screen.xy)-1);
}
fn uvAt(p:vec2i)->vec2f {
 return (vec2f(p)+.5)*frame.screen.zw;
}
fn samplePoint(uv:vec2f)->vec2i {
 return bounded(vec2i(uv*frame.screen.xy));
}
fn travelAt(p:vec2i,dist:f32)->vec2f {
 var velocity=textureLoad(vectors,p,0).xy;
 if(dist>=frame.clip.y*.997){
   // No geometry writes velocity for the sky. Only rotate its direction.
   let uv=uvAt(p);
   let h=frame.invVP*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.);
   let clip=frame.prevVP*vec4f(h.xyz-frame.eye.xyz*h.w,0.);
   velocity=uv-(clip.xy/max(.000001,clip.w)*vec2f(.5,-.5)+vec2f(.5));
 }
 return (velocity-frame.jitter.xy+frame.jitter.zw)*frame.screen.xy;
}
fn trusted(v:vec2f)->bool {
 return all(abs(v)<=min(frame.screen.xy*.42,vec2f(1018.)));
}
fn address(p:vec2i)->u32 { return u32(p.y)*u32(frame.screen.x)+u32(p.x); }
`

// Scatter current pixels to the intermediate time. One atomic word per
// destination chooses the closest surface, then the most centred sample.
// Store the relative source coordinate, not quantised sub-pixel velocity.
export const distribute = geometry + /* wgsl */ `
@group(0) @binding(3) var<storage,read_write> keys:array<atomic<u32>>;
@group(0) @binding(4) var previous:texture_2d<f32>;
@group(0) @binding(5) var<uniform> priorToNew:mat4x4f;
fn scatter(p:vec2i,z:f32,v:vec2f,priority:u32){
 if(!trusted(v)){return;}
 let shift=.5*v;
 let delta=vec2i(floor(shift+.5));
 let dest=p-delta;
 if(any(dest!=bounded(dest))){return;}
 let off=shift-vec2f(delta);
 // Float order is monotone on positive depths. Anchor the inverted range
 // above the far plane, so sub-metre geometry cannot wrap behind the sky.
 let dz=(0x48800000u-bitcast<u32>(clamp(z,.01,62000.)))>>18u;
 let rank=select(0u,1u,dot(off,off)<.13);
 let packed=priority|(dz<<21u)|(rank<<20u)|(u32(delta.y+512)<<10u)|u32(delta.x+512);
 atomicMax(&keys[address(dest)],packed);
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) id:vec3u){
 let p=vec2i(id.xy);
 if(any(p>=vec2i(frame.screen.xy))){return;}
 let z=textureLoad(latest,p,0).a;
 scatter(p,z,travelAt(p,z),0x80000000u);
 // Reproject the other endpoint as well. It can fill hidden background,
 // but is never allowed to overwrite a true per-object motion vector.
 let oldZ=textureLoad(previous,p,0).a;
 let uv=uvAt(p);
 let d=frame.clip.x*(frame.clip.y/max(frame.clip.x,oldZ)-1.)/(frame.clip.y-frame.clip.x);
 let next=priorToNew*vec4f((uv+frame.jitter.zw)*vec2f(2.,-2.)+vec2f(-1.,1.),d,1.);
 if(next.w>.001){
   let projected=next.xy/next.w*vec2f(.5,-.5)+.5-frame.jitter.xy;
   scatter(p,oldZ,(uv-projected)*frame.screen.xy,0u);
 }
}
`

export const interpolate = geometry + /* wgsl */ `
@group(0) @binding(3) var<storage,read> keys:array<u32>;
@group(0) @binding(4) var previous:texture_2d<f32>;
@group(0) @binding(5) var oldColour:texture_2d<f32>;
@group(0) @binding(6) var newColour:texture_2d<f32>;
@group(0) @binding(7) var linear:sampler;

fn atPoint(key:u32,at:vec2i)->vec2i {
 return at+vec2i(i32(key&1023u)-512,i32((key>>10u)&1023u)-512);
}
fn inFrame(uv:vec2f)->bool {
 let lo=frame.screen.zw*.5;
 return all(uv>=lo) && all(uv<=vec2f(1.)-lo);
}
fn oldDepth(uv:vec2f,z:f32)->f32{
 let near=frame.clip.x;
 let far=frame.clip.y;
 let depth=near*(far/max(near,z)-1.)/(far-near);
 let w=frame.invVP*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),depth,1.);
 return (frame.prevVP*w).w/max(.000001,w.w);
}
fn mismatch(a:f32,b:f32)->f32{
 return abs(a-b)/max(.14,min(a,b));
}
@fragment fn pixel(i:Quad)->@location(0) vec4f{
 let p=vec2i(i.pos.xy);
 let uv=uvAt(p);
 let key=keys[address(p)];
 var q=p;
 if(key!=0u){
   q=atPoint(key,p);
   if((key&0x80000000u)==0u){return textureLoad(oldColour,q,0);}
 }else{
   // Neither surface covered this texel. First search the unobstructed
   // background at a neighbouring location. Prefer the more distant plane.
   var score=0xffffffffu;
   var pick=p;
   for(var n=0;n<4;n++){
     let offset=array<vec2i,4>(vec2i(-1,0),vec2i(1,0),vec2i(0,1),vec2i(0,-1))[n];
     let r=bounded(p+offset);
     let k=keys[address(r)];
     let rank=k&0x7fffffffu;
     if(k!=0u&&rank<score){score=rank;pick=r;}
   }
   if(score!=0xffffffffu){
     let keep=keys[address(pick)];
     let hit=atPoint(keep,pick);
     if((keep&0x80000000u)==0u){return textureLoad(oldColour,hit,0);}
     return textureLoad(newColour,hit,0);
   }
   for(var j=0;j<2;j++){
      let dv=travelAt(q,textureLoad(latest,q,0).a);
      if(!trusted(dv)){return textureLoad(newColour,p,0);}
      q=bounded(p+vec2i(floor(dv*.5+.5)));
   }
 }
 let z=textureLoad(latest,q,0).a;
 let v=travelAt(q,z);
 if(!trusted(v)){return textureLoad(newColour,p,0);}
 let delta=.5*v*frame.screen.zw;
 let a=uv-delta;
 let b=uv+delta;
 if(!inFrame(a)){
    return textureSampleLevel(newColour,linear,b,0.);
 }
 if(!inFrame(b)){
    return textureSampleLevel(oldColour,linear,a,0.);
 }
 let zB=textureLoad(latest,samplePoint(b),0).a;
 let zA=textureLoad(previous,samplePoint(a),0).a;
 let residual=length(vec2f(q-p)-v*.5);
 let edge=max(smoothstep(.026,.17,mismatch(zB,z)),smoothstep(.7,1.64,residual));
 let currentUV=mix(b,uvAt(q),edge);
 let B=textureSampleLevel(newColour,linear,currentUV,0.).rgb;
 let predicted=oldDepth(uvAt(q),z);
 let err=mismatch(predicted,zA);
 // A depth discontinuity invalidates the old endpoint. Drop it instead
 // of painting two copies of a passing character over the storefront.
 if(err>.21||edge>.96){return vec4f(B,1.);}
 let A=textureSampleLevel(oldColour,linear,a,0.).rgb;
 let diff=abs(B-A);
 let colourError=max(diff.x,max(diff.y,diff.z));
 let coherence=(1.-smoothstep(.048,.21,err))*(1.-edge);
 let disagreement=smoothstep(.105,.334,colourError);
 let weight=.5*coherence*(1.-disagreement);
 return vec4f(mix(B,A,weight),1.);
}
`

export const present = /* wgsl */ `
@group(0) @binding(0) var image:texture_2d<f32>;
@fragment fn pixel(i:Quad)->@location(0) vec4f{
 return textureLoad(image,vec2i(i.pos.xy),0);
}
`
