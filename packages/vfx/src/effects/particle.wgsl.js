// View is supplied by the render backend. Reverse Z, linear HDR.
export const base = /* wgsl */ `
@group(0) @binding(1) var sceneDepth:texture_depth_2d;
struct Particle {
  pos:vec4f, velocity:vec4f, rgba:vec4f, shape:vec4f, field:vec4f,
}
fn meters(z:f32)->f32{
  return frame.clip.x*frame.clip.y/max(.000001,frame.clip.x+z*(frame.clip.y-frame.clip.x));
}
fn safePixel(pixel:vec2i)->vec2i{return clamp(pixel,vec2i(0),vec2i(frame.screen.xy)-1);}
fn front(pixel:vec2i)->f32{return textureLoad(sceneDepth,safePixel(pixel),0);}
fn unproject(p:vec2i)->vec3f{
  let uv=(vec2f(safePixel(p))+.5)*frame.screen.zw;
  let v=frame.invVP*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),front(p),1.);
  return v.xyz/max(.000001,v.w);
}
fn hash(p:vec2f)->f32{
  var v=fract(vec3f(p.xyx)*vec3f(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
fn unit(v:vec3f)->vec3f{return v*inverseSqrt(max(.0000001,dot(v,v)));}
`;

export const integrate = /* wgsl */ `
@group(0) @binding(2) var<storage,read_write> particles:array<Particle>;
@group(0) @binding(3) var<uniform> air:vec4f;
fn eddy(p:vec3f)->vec3f{
  let s=sin(p);let c=cos(p);
  return -s*s.yzx-c*c.zxy;
}
@compute @workgroup_size(64) fn evolve(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&particles)){return;}
  var p=particles[i];
  let age=frame.clock.x-p.pos.w;
  if(p.velocity.w<=0.||age<0.||age>=p.velocity.w){return;}
  let dt=min(air.w,age);
  if(dt<.000001){return;}
  let start=p.pos.xyz;
  var v=p.velocity.xyz;
  let curl=eddy(start*3.74+vec3f(.71,-.79,.46)*frame.clock.x+vec3f(17.3,9.2,4.4)*p.field.w);
  let turbulence=p.field.z*curl;
  v+=dt*(turbulence+vec3f(0.,p.shape.z,0.)+(air.xyz-v)*min(8.,p.shape.w));
  var next=start+v*dt;
  let radius=clamp(p.shape.x*.36,.002,.055);
  let clip=frame.vp*vec4f(next,1.);
  if(clip.w>.12&&clip.w<68.){
    let uv=clip.xy/clip.w*vec2f(.5,-.5)+.5;
    if(all(uv>vec2f(.002))&&all(uv<vec2f(.998))){
      let px=vec2i(uv*frame.screen.xy);
      let diff=clip.w-meters(front(px));
      if(diff>-radius&&diff<min(.83,length(v)*dt+.026)){
        let centre=unproject(px);
        let tx=unproject(px+vec2i(1,0))-centre;
        let ty=unproject(px+vec2i(0,1))-centre;
        let n=unit(cross(ty,tx));
        let normal=select(-n,n,dot(n,frame.eye.xyz-centre)>0.);
        let oldSide=dot(start-centre,normal);
        if(oldSide>-.012&&dot(v,normal)<0.&&dot(tx,tx)+dot(ty,ty)<.055){
          next+=normal*clamp(radius-dot(next-centre,normal),0.,.42);
          v=reflect(v,normal)*.369;
        }
      }
    }
  }
  if(next.y<p.field.x+radius){
    next.y=p.field.x+radius;v=vec3f(v.x*.723,abs(v.y)*.314,v.z*.723);
  }
  p.pos=vec4f(next,p.pos.w);p.velocity=vec4f(v,p.velocity.w);particles[i]=p;
}
`;

export const output = /* wgsl */ `
struct Out {
  @location(0) light:vec4f,
  @location(1) bend:vec2f,
}
struct Interp {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) tint:vec4f,
  @location(2) params:vec4f,
  @location(3) motion:vec2f,
}
fn barrier(clip:vec4f,fade:f32)->f32{
  let frontZ=front(vec2i(clip.xy));
  let z=meters(clip.z);
  let d=meters(frontZ)-z;
  return smoothstep(.0001,max(.003,fade),d)*smoothstep(.138,.519,z);
}
fn ripple(uv:vec2f,t:f32)->vec2f{
  let a=vec2f(uv.x*21.6-t*14.,uv.y*4.36+3.2*t);
  return vec2f(sin(a.x+1.77*sin(a.y)),cos(.713*a.x+a.y*1.617))*.683+
         vec2f(cos(a.y*2.73-a.x*1.91),sin(.973*a.x-a.y*3.152))*.317;
}
`;

export const surface = /* wgsl */ `
struct Vertex {
  @location(0) pos:vec4f,@location(1) rgba:vec4f,@location(2) norm:vec4f,@location(3) info:vec4f,
}
@vertex fn strip(v:Vertex)->Interp{
  let p=frame.vp*vec4f(v.pos.xyz,1.);
  let n=(frame.view*vec4f(v.norm.xyz,0.)).xy*vec2f(1.,-1.);
  return Interp(p,vec2f(v.pos.w,v.norm.w),v.rgba,v.info,n);
}
@fragment fn ribbon(v:Interp)->Out{
  let across=abs(v.uv.y);
  let t=frame.clock.x+v.params.w;
  let wave=ripple(v.uv,t);
  let haze=(1.-smoothstep(.11,1.,across));
  let core=pow(max(0.,1.-across),4.61);
  let fiber=.74+.26*cos(v.uv.y*17.-t*7.1+v.uv.x*16.+wave.x);
  let alpha=barrier(v.clip,v.params.y)*max(0.,v.tint.w)*(.573*haze+.427*core);
  let fiberGain=mix(1.,fiber,clamp(abs(v.params.z),0.,1.));
  let bright=select(1.,.69,frame.clock.y>.53);
  let bound=select(0.,1.,v.params.z<0.);
  let wall=smoothstep(.12,.53,across)*(1.-smoothstep(.53,.964,across));
  let film=clamp(bound*wall*alpha*.515,0.,.193);
  let light=v.tint.rgb*fiberGain*(1.+.46*core)*alpha*bright*(1.+bound*(.192*core-.593*wall));
  let refraction=(.4*v.motion+.94*wave)*alpha*v.params.x;
  return Out(vec4f(light,film),refraction);
}
`;

export const sprites = /* wgsl */ `
@group(0) @binding(2) var<storage,read> particles:array<Particle>;
@vertex fn sprite(@builtin(vertex_index) vertex:u32,@builtin(instance_index) id:u32)->Interp{
  let p=particles[id];let age=frame.clock.x-p.pos.w;
  if(p.velocity.w<=0.||age>=p.velocity.w||age<0.){
    return Interp(vec4f(2.,2.,0.,1.),vec2f(0.),vec4f(0.),vec4f(0.),vec2f(0.));
  }
  let k=clamp(age/p.velocity.w,0.,1.);
  let corner=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[vertex];
  let local=(frame.view*vec4f(p.velocity.xyz,0.)).xy;
  let kind=p.shape.y;
  let link=kind>.5&&kind<1.5;
  let ph=frame.clock.x*1.79+p.field.w*31.548;
  let axis=select(vec2f(cos(ph),sin(ph)),local/max(length(local),.01),link);
  let side=vec2f(-axis.y,axis.x);
  let elongate=select(1.,1.+min(5.,length(local)*.143),link);
  let width=p.shape.x*select(.72+k*1.8,1.-k*.752,link||kind>1.5);
  let offsets=(side*corner.x+axis*corner.y*elongate)*width;
  let pos=frame.view*vec4f(p.pos.xyz,1.);
  let clip=frame.proj*(pos+vec4f(offsets,0.,0.));
  let fade=smoothstep(0.,.084,k)*(1.-smoothstep(.036,1.,k));
  return Interp(clip,corner,vec4f(p.rgba.rgb,p.rgba.w*fade),vec4f(width,kind,p.field.y,p.field.w),axis);
}
@fragment fn mote(v:Interp)->Out{
  let mist=v.params.y<.5;
  let r=dot(v.uv,v.uv);
  let shape=select(1.-smoothstep(.071,1.,r),exp(-r*3.846)*(1.-smoothstep(.56,1.,r)),mist);
  let n=ripple(v.uv*.232,frame.clock.x+.141*v.params.w);
  let soften=barrier(v.clip,max(.017,v.params.x*1.46));
  let alpha=shape*soften*v.tint.w;
  let color=alpha*v.tint.rgb*(.939+n.x*.143);
  return Out(vec4f(color,0.),alpha*(v.motion*.21+n)*v.params.z);
}
`;
