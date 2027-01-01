// Matrices are column-major. The camera is reverse Z, whereas each light
// projection is regular WebGPU Z. firstInstance packs [drawIndex, cascade].
function deform(prior,fast){
 const bank=prior?'olderBones':'bones'
 // Unorm16 vertex fetch yields exact 1 and 0 at the two endpoints. Only
 // that exact tuple can bypass all weighting. Keep the original evaluation
 // order for every nontrivial combination, including nearly-rigid vertices.
 const mixJoints=`
 let w=input.weight/max(.00001,dot(input.weight,vec4f(1.)));
 ${fast?'blend=blend':'var blend='+bank+'[joint.x]'}*w.x;
 if(w.y>.0){blend+=${bank}[joint.y]*w.y;}
 if(w.z>.0){blend+=${bank}[joint.z]*w.z;}
 if(w.w>.0){blend+=${bank}[joint.w]*w.w;}`
 return `
fn ${prior?'previousSkin':'skin'}(input:Source,job:Job)->Pose{
 var p=input.${prior?'olderPos':'pos'};
 var n=input.${prior?'olderN':'n'};
 var activeBits=job.flags.x;
 loop{
   if(activeBits==0u){break;}
   let j=firstTrailingBit(activeBits);
   let w=select(job.morphA[j&3u],job.morphB[j&3u],j>=4u);
   let addr=j*job.info.z+input.id;
   p+=morph[addr].xyz*w;
   if(job.flags.y!=0u){ n+=morph[addr+job.flags.y].xyz*w; }
   activeBits=activeBits&(activeBits-1u);
 }
 if(job.info.y==8u){
   let pivot=fields[input.id*3u+2u];
   if(pivot.w>.5){
     let swing=${prior?'olderRig':'rig'}[job.flags.z+12u+(u32(pivot.w)&31u)];
     let k=fract(pivot.w);
     let a=mix(swing.xy,swing.zw,k)*select(1.,smoothstep(0.,.46,k),pivot.w>32.);
     p=rotatePair(p-pivot.xyz,a)+pivot.xyz;
     n=rotatePair(n,a);
   }
 }
 let joint=input.joint+vec4u(job.info.x);
 ${fast?`
 var blend=${bank}[joint.x];
 if(any(input.weight!=vec4f(1.,0.,0.,0.))){${mixJoints}
 }
 var local=blend;
 if((job.info.w&0x40000000u)==0u){local=blend*job.bindRest;}
 let posed=local*vec4f(p,1.);
 var matrix=local;
 var world=posed.xyz;
 if((job.info.w&0x80000000u)==0u){
   matrix=job.model*local;
   world=(job.model*posed).xyz;
 }`:`${mixJoints}
 let local=blend*job.bindRest;
 let posed=local*vec4f(p,1.);
 let matrix=job.model*local;`}
 let basis=mat3x3f(matrix[0].xyz,matrix[1].xyz,matrix[2].xyz);
 return Pose(posed.xyz,unit(basis*n),${fast?'world':'(job.model*posed).xyz'},basis,p);
}
`}
export function vertexSource(motion=false,fast=false,nearZ=false){return `
${fast?'override surfaceKind:u32=0xffffffffu;':''}
struct Frame {
 vp:mat4x4f,
 prev:mat4x4f,
 lit:array<mat4x4f,3>,
 eye:vec4f,
 sun:vec4f,
 key:vec4f,
 sky:vec4f,
 bounce:vec4f,
 shadow:vec4f,
 tune:vec4f,
 previousEye:vec4f,
 crop:vec4f, lens:vec4f,
}
struct Job {
 model:mat4x4f,
 bindRest:mat4x4f,
 info:vec4u,
 flags:vec4u,
 morphA:vec4f,
 morphB:vec4f,
 head:vec4f,
 extra:vec4f,
 toRig:mat4x4f,
}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var shadowTex:texture_depth_2d_array;
@group(0) @binding(2) var shadowFilter:sampler_comparison;
@group(1) @binding(0) var<storage,read> jobs:array<Job>;
@group(1) @binding(1) var<storage,read> bones:array<mat4x4f>;
@group(1) @binding(2) var<storage,read> rig:array<vec4f>;
${motion?`
@group(1) @binding(3) var<storage,read> olderJobs:array<Job>;
@group(1) @binding(4) var<storage,read> olderBones:array<mat4x4f>;
@group(1) @binding(5) var<storage,read> olderRig:array<vec4f>;`:''}
@group(2) @binding(0) var<storage,read> fields:array<vec4f>;
@group(2) @binding(1) var<storage,read> morph:array<vec4f>;
@group(2) @binding(2) var plate:texture_2d<f32>;
@group(2) @binding(3) var plateSampler:sampler;
struct Source {
 @location(0) pos:vec3f, @location(1) n:vec3f,
 @location(2) joint:vec4u, @location(3) weight:vec4f, @location(4) color:vec3f,
 ${motion?'@location(5) olderPos:vec3f, @location(6) olderN:vec3f,':''}
 @builtin(vertex_index) id:u32, @builtin(instance_index) instance:u32,
}
// A depth draw uses today's position, joint indices and weights. Keep the
// exact same skin function, pivot, morph and job addresses as forward().
// Normals, tint and yesterday's attributes cannot affect position.
struct DepthSource {
 @location(0) pos:vec3f, @location(2) joint:vec4u, @location(3) weight:vec4f,
 @builtin(vertex_index) id:u32, @builtin(instance_index) instance:u32,
}
fn forDepth(v:DepthSource)->Source{
 var s:Source;
 s.pos=v.pos;s.joint=v.joint;s.weight=v.weight;
 s.id=v.id;s.instance=v.instance;
 return s;
}
struct Vertex {
 @builtin(position) ${nearZ?'@invariant ':''}clip:vec4f,
 @location(0) world:vec3f, @location(1) n:vec3f, @location(2) color:vec3f, @location(3) local:vec3f,
 @location(4) a:vec4f, @location(5) b:vec4f, @location(6) c:vec4f,
 @location(11) @interpolate(flat) coverage:u32,
 @location(7) d:vec4f, @location(8) e:vec4f, @location(9) @interpolate(flat) head:vec4f,
 ${motion?'@location(10) priorClip:vec4f,':''}
}
struct Contour { @builtin(position) clip:vec4f, @location(0) weight:f32, @location(3) @interpolate(flat) coverage:u32, @location(2) inkColor:vec3f, ${motion?'@location(1) priorClip:vec4f,':''} }
struct Pose { pos:vec3f, normal:vec3f, world:vec3f, basis:mat3x3f, rest:vec3f }
fn sat(v:f32)->f32{return clamp(v,0.,1.);}
fn sq(v:f32)->f32{return v*v;}
fn unit(v:vec3f)->vec3f{return v*inverseSqrt(max(.000000001,dot(v,v)));}
fn rotatePair(p:vec3f,a:vec2f)->vec3f{
 let c=cos(a);let s=sin(a);
 let b=vec2f(c.x*p.x-s.x*p.y,s.x*p.x+c.x*p.y);
 return vec3f(b.x,s.y*p.z+c.y*b.y,c.y*p.z-s.y*b.y);
}
${deform(false,fast)}
${motion?deform(true,fast):''}
fn contact(p:vec3f,i:u32,j:u32,r:f32,w:f32)->f32{
 let start=rig[i].xyz;
 let a=p-start;
 let b=rig[j].xyz-start;
 let d=length(a-b*sat(dot(a,b)/max(.0000001,dot(b,b))));
 let k=1.-smoothstep(r,r+w,d);
 return k*(.41+.59*k);
}
fn shadeFold(pos:vec3f,zone:f32,o:u32)->f32{
 if(zone<.5){
   let fore=max(contact(pos,o+1u,o+2u,.047,.099),contact(pos,o+4u,o+5u,.047,.099));
   let arms=max(contact(pos,o,o+1u,.054,.094),contact(pos,o+3u,o+4u,.054,.094));
   let braid=max(contact(pos,o+9u,o+10u,.064,.134),contact(pos,o+10u,o+11u,.047,.157));
   let chin=1.-smoothstep(.111,.227,length(pos-rig[o+8u].xyz));
   return max(max(.8*arms,fore),max(.66*braid,.74*chin));
 }
 if(zone<1.5){return .82*contact(pos,o+6u,o+7u,.135,.090);}
 if(zone<2.5){return .52*(1.-smoothstep(.002,.061,pos.y));}
 return 0.;
}
@vertex fn forward(input:Source)->Vertex{
 let job=jobs[input.instance>>2u];
 let pose=skin(input,job);
 let id=input.id;
 let kind=${fast?'surfaceKind':'job.info.y'};
 var o:Vertex;
 o.coverage=${fast?'(job.info.w>>8u)&0x003fffffu':'job.info.w>>8u'};
 o.world=pose.world;o.n=pose.normal;o.color=input.color;o.head=job.head;
 o.local=input.pos-vec3f(0.,1.6622,.026);
 o.clip=f.vp*vec4f(o.world,1.);
 o.e=vec4f(input.n,0.);
 if(kind==1u||kind==3u){
   // Shared basis for facial pigments and eyelids. Camera jitter does
   // not turn a cheek query into a different wall sample.
   o.d=vec4f(unit(vec3f(job.extra.z,-.287,job.extra.w)),0.);
 }
 if(kind==1u){
   let inverse=transpose(pose.basis);
   o.a=vec4f(.5+pose.rest.x/.21952,(.9615*1.96-pose.rest.y-.1372)/.21952,job.extra.xy);
   o.b=vec4f(unit(inverse*f.sun.xyz),0.);
   o.c=vec4f(unit(inverse*(f.eye.xyz-o.world)),0.);
 }else if(kind==2u){
   let i=id*5u;
   o.a=fields[i];
   o.b=vec4f(pose.basis*fields[i+1u].xyz,0.);
   o.c=vec4f(pose.basis*fields[i+2u].xyz,fields[i+2u].w);
   o.d=fields[i+3u];o.e=fields[i+4u];
 }else if(kind==5u||kind==6u||kind==10u){
   o.a=fields[id];
 }else if(kind==0u||kind==7u||kind==8u||kind==9u){
   let i=id*select(2u,3u,kind>=8u);
   let zone=fields[i+1u];
   let poseInRig=(job.toRig*vec4f(pose.pos,1.)).xyz;
   o.a=fields[i];
   o.b=vec4f(shadeFold(poseInRig,zone.x,job.flags.z),step(3.5,zone.x),zone.yz);
   if(kind==9u){o.c=fields[i+2u];}
 }
${motion?`
 if(job.flags.w>0u){
   let oldPose=previousSkin(input,olderJobs[job.flags.w-1u]);
   o.priorClip=f.prev*vec4f(oldPose.world,1.);
 }`:''}
 return o;
}
fn outline(input:Source,job:Job,pose:Pose,vp:mat4x4f,eye:vec3f)->Contour{
 var cp=vp*vec4f(pose.world,1.);
 let projected=vp*vec4f(pose.normal,0.);
 let nxy=projected.xy-.13*projected.w*(cp.xy/max(.0001,abs(cp.w)));
 let pt=input.pos;
 let kind=job.info.y;
 var width=job.head.w*(1.-.466*smoothstep(1.446,1.525,pt.y));
 var weight=1.;
 if(kind==1u){
   let look=unit(transpose(pose.basis)*(eye-pose.world));
   let nose=(1.-smoothstep(.022,.052,abs(pt.x)))*smoothstep(1.558,1.582,pt.y)*(1.-smoothstep(1.65,1.685,pt.y));
   let silhouette=1.-nose*smoothstep(.11,.61,look.z)*smoothstep(.064,.095,pt.z);
   let ear=smoothstep(.043,.079,abs(pt.x))*(1.-smoothstep(.015,.114,pt.z));
   let lid=smoothstep(.011,.022,abs(pt.x))*(1.-smoothstep(.074,.086,abs(pt.x)))*smoothstep(1.606,1.622,pt.y)*(1.-smoothstep(1.658,1.676,pt.y))*step(.052,pt.z);
   width*=.847*silhouette*(1.-.79*ear*(1.-smoothstep(-.032,.021,pt.x*look.x)))*(1.-lid);
 }
 let suit=kind==0u||kind>=6u;
 let bareLeg=kind==0u&&fields[input.id*2u+1u].x>4.5;
 let trainer=kind==0u&&(input.joint.x==11u||input.joint.x==19u)&&fields[input.id*2u+1u].x==3.;
 let stitch=select(0.,smoothstep(.025,.066,pt.y),trainer);
 width*=select(1.,.789,suit)*select(1.,.831,bareLeg)*(1.-.372*stitch);
 var amount=clamp(.0025*cp.w,.0017,.0082)*width*f.tune.x;
 if(kind==5u){weight=fields[input.id].z;amount=.00163*weight;}
 let signedZ=cp.z-min(.000088*max(cp.w,.03),.00032);
 var c:Contour;
 c.coverage=${fast?'(job.info.w>>8u)&0x003fffffu':'job.info.w>>8u'};
 let topTint=.47+.53*smoothstep(-.56,.88,pose.normal.y);
 let daylightTint=(.0095*f.sky.xyz+.0076*f.bounce.xyz)*topTint;
 let bodyEdge=vec3f(.008,.009,.024)+daylightTint+min(input.color,vec3f(.412))*.036;
 c.inkColor=select(vec3f(.005,.006,.021)+daylightTint*.36,bodyEdge,suit);
 c.inkColor=mix(c.inkColor,vec3f(.062,.054,.137)+daylightTint,stitch);
 if(kind==1u){c.inkColor=vec3f(.188,.043,.046)+daylightTint*.41;}
 if(bareLeg){c.inkColor=vec3f(.268,.081,.067)*(.55+.45*topTint)+daylightTint;}
 c.clip=vec4f(cp.xy+nxy*amount,signedZ,cp.w);c.weight=weight;
 return c;
}
@vertex fn ink(input:Source)->Contour{
 let job=jobs[input.instance>>2u];
 var c=outline(input,job,skin(input,job),f.vp,f.eye.xyz);
 ${motion?`
 if(job.flags.w>0u){
   let oldJob=olderJobs[job.flags.w-1u];
   let oldPose=previousSkin(input,oldJob);
   c.priorClip=outline(input,oldJob,oldPose,f.prev,f.previousEye.xyz).clip;
 }`:''}
 return c;
}
@vertex fn castVertex(input:Source)->@builtin(position) vec4f{
 let pose=skin(input,jobs[input.instance>>2u]);
 return f.lit[input.instance&3u]*vec4f(pose.world,1.);
}
@vertex fn castPosition(input:DepthSource)->@builtin(position) vec4f{
 let pose=skin(forDepth(input),jobs[input.instance>>2u]);
 return f.lit[input.instance&3u]*vec4f(pose.world,1.);
}
${nearZ?`
// Same current skin, pivot, morph, clip transform and rasterization as
// forward. No displacement from ink expansion or from shadow bias.
@vertex fn opaqueDepth(input:DepthSource)->@builtin(position) @invariant vec4f{
 let pose=skin(forDepth(input),jobs[input.instance>>2u]);
 return f.vp*vec4f(pose.world,1.);
}
@fragment fn depthNoColour(){}
`:''}
@fragment fn inkPixel(v:Contour)->@location(0) vec4f{
 if(v.weight<.01){discard;}
 return vec4f(v.inkColor,1.);
}
`}
