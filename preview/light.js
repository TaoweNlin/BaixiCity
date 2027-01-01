// Real-time studio for code recipes. The game keeps its own outdoor light,
// foliage transmission, indirect probes, decals and in-world material passes.
export const studioWGSL=/* wgsl */`
struct Frame {
  view:mat4x4f,
  light:mat4x4f,
  inverse:mat4x4f,
  eye:vec4f,
  sun:vec4f,
  halfSize:vec4f,
  resolution:vec4f,
}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var shade:texture_depth_2d;
@group(0) @binding(2) var compare:sampler_comparison;
@group(1) @binding(0) var paint:texture_2d<f32>;
@group(1) @binding(1) var relief:texture_2d<f32>;
@group(1) @binding(2) var roughMap:texture_2d<f32>;
@group(1) @binding(3) var rep:sampler;
struct Vertex {
  @location(0) p:vec3f, @location(1) n:vec3f,
  @location(2) c:vec4f, @location(3) uv:vec2f, @location(4) opt:vec4f
}
struct Pixel {
  @builtin(position) clip:vec4f,
  @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec4f,
  @location(3) uv:vec2f, @location(4) opt:vec4f
}
@vertex fn model(i:Vertex)->Pixel{
  return Pixel(f.view*vec4f(i.p,1.),i.p,i.n,i.c,i.uv,i.opt);
}
@vertex fn depth(i:Vertex)->Pixel{
  return Pixel(f.light*vec4f(i.p,1.),i.p,i.n,i.c,i.uv,i.opt);
}
fn visibility(p:vec3f,k:f32)->f32{
 let l=f.light*vec4f(p,1.);
 let uv=vec2f(.5)+l.xy*vec2f(.5,-.5);
 if(any(uv<vec2f(0.))||any(uv>vec2f(1.))||l.z<=0.||l.z>=1.){return 1.;}
 var a=0.;
 for(var y=-1;y<=1;y++){
   for(var x=-1;x<=1;x++){
     a+=textureSampleCompareLevel(shade,compare,uv+vec2f(f32(x),f32(y))*(k/2048.),l.z-.00027);
   }
 }
 return a/9.;
}
fn sky(r:vec3f,rough:f32)->vec3f{
 // Soft boxes, horizontal window slats and a dark strip below the horizon.
 let s=rough*rough;
 let above=smoothstep(-.28-s,.17+s,r.y);
 let horizon=1.-smoothstep(.01,.14+s*.4,abs(r.y+.078));
 let roof=1.-smoothstep(.285,.365+s,abs(dot(r,normalize(vec3f(.49,.29,.82)))));
 let panel=1.-smoothstep(.063,.099+s,abs(dot(r,normalize(vec3f(-.07,.39,.921)))));
 let west=smoothstep(.25,.8,r.x);
 return mix(vec3f(.096,.127,.154),vec3f(.54,.698,.84),above)*
    (1.-.89*horizon)+vec3f(1.,.955,.875)*roof*above*.92+
     vec3f(.82,.904,1.)*panel*(.35+west)*1.56;
}
@fragment fn mask(i:Pixel){
 let tex=textureSample(paint,rep,i.uv);
 if(tex.a<i.opt.y){discard;}
}
fn norm(x:vec3f)->vec3f{return x*inverseSqrt(max(1e-10,dot(x,x)));}
fn display(x:vec3f)->vec3f{
 let positive=max(vec3f(0.),x);
 let shoulder=positive*(1.+positive*.225)/(1.+positive*.745);
 return pow(clamp(shoulder,vec3f(0.),vec3f(1.)),vec3f(1./2.2));
}
@fragment fn solid(i:Pixel)->@location(0) vec4f{
 let tex=textureSample(paint,rep,i.uv);
 let dn=textureSample(relief,rep,i.uv).rgb*2.-1.;
 let roughField=textureSample(roughMap,rep,i.uv).g;
 let dx=dpdx(i.p);let dy=dpdy(i.p);
 let tx=dpdx(i.uv);let ty=dpdy(i.uv);
 let geometric=norm(cross(dx,dy));
 let mode=i32(round(i.opt.x));
 let flora=mode==2;
 let mapped=mode>0;
 let alpha=i.c.a*select(1.,tex.a,mapped);
 if(alpha<max(i.opt.y,.025)){discard;}
 let v=norm(f.eye.xyz-i.p);
 var n=select(geometric,norm(i.n),dot(i.n,i.n)>.002);
 if(dot(n,v)<0.){n=-n;}
 var rough=clamp(i.opt.z,.078,.98);
 if(mode==3){
    let u=norm(cross(dy,n)*tx.x+cross(n,dx)*ty.x);
    let b=norm(cross(dy,n)*tx.y+cross(n,dx)*ty.y);
    n=norm(n+(.75*dn.x*u+.75*dn.y*b));
    rough=clamp(rough*(.65+roughField*.7),.08,.98);
 }
 let metal=i.opt.w;
 let base=max(vec3f(.0005),i.c.rgb*select(vec3f(1.),tex.rgb,mapped));
 let l=f.sun.xyz;
 let facing=saturate(dot(n,l));
 let key=smoothstep(-.17,.25,dot(n,l));
 let nv=max(.002,dot(n,v));
 let fres=pow(1.-nv,4.);
 let edge=pow(1.-nv,3.4);
 let h=norm(v+l);
 let ray=reflect(-v,n);
 let k=visibility(i.p+n*.0012,1.36);
 let occ=.37+.63*k;
 let down=clamp((i.p.y-f.halfSize.w)/max(.12,f.halfSize.y*.69),0.,1.);
 let ao=.77+.23*smoothstep(0.,.8,down);
 let ambient=mix(vec3f(.254,.264,.314),vec3f(.8,.895,1.1),n.y*.5+.5);
 let spec=pow(max(0.,dot(n,h)),mix(271.,4.,sqrt(rough)))*(.075+(1.-rough)*1.61);
 let strip=sky(ray,rough);
 let flake=.04+metal*.73;
 let reflectivity=mix(vec3f(.045),mix(base,vec3f(.82),.38),metal);
 var color=base*(ambient*(.79-.32*metal)+vec3f(1.14,1.015,.88)*(.64*facing+.36*key)*occ)*(1.-metal*.36);
 color+=strip*(reflectivity+fres*(.24+metal*.3))*pow(1.-rough,1.4)*(.68+.4*occ);
 color+=spec*(.5+2.*flake)*occ*vec3f(1.,.975,.916);
 color+=vec3f(.42,.71,.888)*edge*(.07+.15*metal)*(.5+.5*n.y);
 if(flora){color+=base*vec3f(1.,.74,.46)*pow(max(0.,-dot(n,l)),2.)*.79;}
 if(mode==4){color=mix(color,base*1.24,.54);}
 color*=ao;
 return vec4f(display(color),alpha);
}
@vertex fn room(@builtin(vertex_index) j:u32)->@builtin(position) vec4f{
  return vec4f(f32((j<<1u)&2u)*2.-1.,1.-f32(j&2u)*2.,0.,1.);
}
@fragment fn floorLight(@builtin(position) clip:vec4f)->@location(0) vec4f{
 let uv=clip.xy/f.resolution.xy;
 let ndc=vec2f(uv.x,1.-uv.y)*2.-1.;
 let projected=f.inverse*vec4f(ndc,.999,1.);
 let ray=norm(projected.xyz/projected.w-f.eye.xyz);
 let t=(f.halfSize.w-f.eye.y)/min(-.00001,ray.y);
 let p=f.eye.xyz+t*ray;
 let grid=abs(fract(p.xz*3.5+.5)-.5)/max(fwidth(p.xz*3.5),vec2f(.001));
 let line=1.-smoothstep(.0,1.,min(grid.x,grid.y));
 let r=length(p.xz);
 let fade=1.-smoothstep(.97,3.4,r);
 var bg=mix(vec3f(.969,.973,.957),vec3f(.909,.926,.922),smoothstep(.07,1.34,length(ndc*vec2f(.78,.91))));
 if(ray.y<-.0005&&t>0.){
    let d=length(p.xz/(f.halfSize.xz+vec2f(.095)));
    let ao=.13*exp(-d*d*1.77)+.07*exp(-d*d*.75);
    let phi=smoothstep(.0,.17,-ray.y);
    let v=visibility(p,3.8);
    let ring=1.-smoothstep(.0004,.004,abs(r-1.24));
    let floor=vec3f(.867,.888,.891)-vec3f(.042,.039,.035)*line-
       ring*vec3f(.068,.069,.06);
    bg=mix(bg,floor,fade*phi*.59);
    bg-=vec3f(1.,.918,.793)*((1.-v)*.162*fade+ao)*phi;
 }
 return vec4f(bg,1.);
}
`
