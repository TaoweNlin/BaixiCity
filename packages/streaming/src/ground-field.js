// 4-LOD toroidal ground clipmap shaders.
// Atlas contains physical 128x128 interiors plus 2 texels of gutter per side.
// Work in world metres (never physical tile indices) so adjacent gutters
// evaluate identical noise across negative coordinates and wrap seams.

export const groundBake = /* wgsl */`
struct Job { origin:vec2i,level:u32,slot:u32,first:u32,count:u32,panels:u32,unused:u32 }
struct Branch { low:vec4f, high:vec4f }
struct Obstacle { center:vec4f,halfSize:vec4f,rho:vec4f,lumens:vec4f }
@group(0) @binding(0) var<storage,read> jobs:array<Job>;
@group(0) @binding(1) var<storage,read> tree:array<Branch>;
@group(0) @binding(2) var<storage,read> solid:array<Obstacle>;
@group(0) @binding(3) var maps:texture_storage_2d_array<rgba8unorm,write>;

fn value(p:vec2i)->f32{
 let h=bitcast<vec2u>(p);
 var n=(h.x*1597334677u)^(h.y*3812015801u)^520619u;
 n=(n^(n>>16u))*2246822519u;
 n=(n^(n>>13u))*3266489917u;
 return f32(n^(n>>16u))*(1./4294967296.);
}
// Value and analytic differential in the same accumulation order.
fn layer(x:vec2f,metres:f32,foot:f32)->vec3f{
 let w=1.-smoothstep(.236,.778,foot/metres);
 if(w<1.e-5){return vec3f(.0);}
 let q=x*(1./metres);
 let c=vec2i(floor(q));let f=fract(q);
 let a=value(c);let b=value(c+vec2i(1,0));let d=value(c+1);let e=value(c+vec2i(0,1));
 let t=f*f*(3.-2.*f);
 let slopes=6.*f*(1.-f);
 let h=mix(mix(a,b,t.x),mix(e,d,t.x),t.y);
 return w*vec3f(h-.5,slopes*vec2f(mix(b-a,d-e,t.y),mix(e-a,d-b,t.x)));
}
// Integrate the blocked fraction of the ground hemisphere against oriented
// solids of this patch using stackless skip indices in the depth-first BVH.
fn contact(job:Job,x:vec2f)->vec4f{
 var node=0u;
 var lobes=vec4f(.0);
 var carve=.0;
 let horizontal=vec4f(1.,.0,-1.,.0);
 let vertical=vec4f(.0,1.,.0,-1.);
 loop{
    if(node>=job.count){break;}
    let a=tree[job.first+node];
    if(any(x<a.low.xz-3.77)||any(x>a.high.xz+3.77)){
       node=u32(a.low.w);continue;
    }
    node++;
    if(a.high.w<.5){continue;}
    let b=solid[job.panels+u32(a.high.w)-1u];
    let cs=b.center.w;let sn=b.halfSize.w;
    let delta=x-b.center.xz;
    let local=vec2f(cs*delta.x-sn*delta.y,sn*delta.x+cs*delta.y);
    let above=max(0.,b.center.y-b.halfSize.y-.112);
    let edge=local-clamp(local,-b.halfSize.xz,b.halfSize.xz);
    let gap=length(edge);
    if(gap>3.72){continue;}
    let off=vec2f(cs*edge.x+sn*edge.y,cs*edge.y-sn*edge.x);
    let facing=off/max(.0001,gap);
    let size=length(b.halfSize.xz);
    let diameter=min(size,2.97);
    let h=min(4.,b.halfSize.y*2.);
    let compression=gap+.68*above;
    let broad=diameter/(diameter+compression+.045);
    let coverage=(h+.036)/(h+compression+.081)*broad;
    let nearly=exp2(-2.04*compression)*.704+.296*(1.-smoothstep(.22,3.66,compression));
    let partial=coverage*nearly;
    // Carve out the inside of proxy hulls so overhangs never crush to black.
    let weight=mix(.124,.95,smoothstep(.001,.097,gap));
    let visibility=clamp(.36+.64*(horizontal*facing.x+vertical*facing.y),vec4f(.0),vec4f(1.));
    lobes=max(lobes,visibility*partial*weight);
    carve=max(carve,exp2(-compression*4.32)*coverage*weight);
 }
 let bent=(lobes.xy-lobes.zw)*.5+.5;
 return vec4f(bent,dot(lobes,vec4f(.25)),carve);
}
@compute @workgroup_size(8,8)
fn work(@builtin(global_invocation_id) p:vec3u){
 if(p.x>=132u||p.y>=132u){return;}
 let j=jobs[p.z];
 let width=16.*f32(1u<<(2u*j.level));
 let pixel=width/128.;
 let x=(vec2f(j.origin)*128.+vec2f(p.xy)-1.5)*pixel;
 let basis=mat2x2f(.872,-.489,.489,.872);
 let coarse=layer(x,38.,pixel);
 let broad=layer(basis*x+vec2f(2.31,5.7),6.75,pixel);
 let marks=layer(x+broad.x*.63,1.81,pixel);
 let fine=layer(basis*x+.149*marks.x,.392,pixel);
 let dust=layer(x,.084,pixel);
 let wobble=coarse.x*.486+broad.x*.287+marks.x*.173+fine.x*.272+dust.x*.196;
 let grain=clamp(.5+wobble,.0,1.);
 let depression=1.-smoothstep(-.363,.286,coarse.x*.44+broad.x*.832+marks.x*.313);
 let inv=transpose(basis);
 let delta=.068*coarse.yz+.114*inv*broad.yz+.177*marks.yz+.223*inv*fine.yz+.18*dust.yz;
 let relief=vec4f(.5+.94*delta,grain,depression);
 var occl=vec4f(.5,.5,.0,.0);
 if(j.count!=0u){occl=contact(j,x);}
 textureStore(maps,p.xy,j.slot,relief);
 textureStore(maps,p.xy+vec2u(132,0),j.slot,occl);
}
`;

export const readGround = /* wgsl */`
struct Register {blend:vec4f, slots:array<vec4f,196>}
@group(0) @binding(22) var chart:texture_2d_array<f32>;
@group(0) @binding(23) var<storage,read> registry:Register;
struct Exposure {grain:vec4f,contact:vec4f}
fn groundAge(tag:vec2f,l:i32)->f32{
 let k=vec2i(tag)-7*vec2i(floor(tag*(1./7.)+vec2f(.00001)));
 let other=registry.slots[k.x+7*k.y+l*49];
 if(other.w<.5||any(other.xy!=tag)){return 0.;}
 return smoothstep(.0,.185,registry.blend.x-other.z);
}
// Both neighbours evaluate the exact same border weight across wrap seams.
fn groundBlend(st:vec2f,tag:vec2f,l:i32,age:f32)->f32{
 let f=fract(st);
 let edgeDist=abs(f-.5);
 if(max(edgeDist.x,edgeDist.y)<.353){return age;}
 let fade=smoothstep(vec2f(.353),vec2f(.5),edgeDist);
 let next=select(vec2f(-1.),vec2f(1.),f>vec2f(.5));
 var ax=age;var az=age;var corner=age;
 if(fade.x>0.){ax=min(age,groundAge(tag+vec2f(next.x,0.),l));}
 if(fade.y>0.){az=min(age,groundAge(tag+vec2f(0.,next.y),l));}
 if(fade.x*fade.y>0.){corner=min(min(ax,az),groundAge(tag+next,l));}
 return mix(mix(age,ax,fade.x),mix(az,corner,fade.x),fade.y);
}
fn sampleRanges(xz:vec2f,d:f32)->Exposure{
 let range=clamp(log2(max(1.,d*(1./23.)))*.5,0.,3.);
 let level=i32(floor(range));
 let fade=smoothstep(.0,.424,fract(range));
 var field=vec4f(.0);
 var contactTint=vec4f(.0);
 var balance=1.;
 for(var l=level;l<4;l++){
    let size=16.*f32(1u<<(2u*u32(l)));
    let st=xz/size;
    let tag=floor(st);
    let k=vec2i(tag)-7*vec2i(floor(tag*(1./7.)+vec2f(.00001)));
    let id=k.x+7*k.y+l*49;
    let entry=registry.slots[id];
    if(entry.w<.5||any(entry.xy!=tag)){continue;}
    let q=(fract(st)*128.+2.)/132.;
    let age=smoothstep(.0,.185,registry.blend.x-entry.z);
    let mixWeight=groundBlend(st,tag,l,age)*select(1.,1.-fade,l==level&&l<3);
    let w=mixWeight*balance;
    if(w>.0001){
       let pixel=textureSampleLevel(chart,envSampler,vec2f(q.x*.5,q.y),id,0.);
       field+=(pixel-vec4f(128./255.,128./255.,.5,.5))*w;
       if(l==0){
          let mask=textureSampleLevel(chart,envSampler,vec2f(q.x*.5+.5,q.y),id,0.);
          contactTint+=(mask-vec4f(128./255.,128./255.,0.,0.))*w;
       }
       balance-=w;
    }
    if(balance<.001){break;}
 }
 return Exposure(field*(1.-smoothstep(980.,1440.,d)),contactTint);
}
`;
