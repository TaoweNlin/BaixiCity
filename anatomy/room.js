export const room=/* wgsl */`
struct Scene{
 inv:mat4x4f, sun:mat4x4f, eye:vec4f, plane:vec4f,
 supports:array<vec4f,4>, center:vec4f, spare:vec4f
}
@group(0) @binding(0) var<uniform> S:Scene;
@group(0) @binding(1) var person:texture_2d<f32>;
@group(0) @binding(2) var depth:texture_depth_2d;
@group(0) @binding(3) var shadow:texture_depth_2d;
@group(0) @binding(4) var filterSun:sampler_comparison;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(f32(i&1u)*4.-1.,f32(i&2u)*2.-1.,0.,1.);
}
fn studio(p:vec3f,screenUV:vec2f)->vec3f{
 let local=p.xz;
 let ramp=length(screenUV-vec2f(.5,.423));
 let backdrop=mix(vec3f(.963,.978,.986),vec3f(.836,.869,.912),smoothstep(.09,.829,ramp));
 let base=vec3f(.91,.929,.944);
 let ground=1.-smoothstep(1.7,6.2,length(local-S.center.xz));
 var c=mix(backdrop,base,ground*.77);
 let grad=max(fwidth(local),vec2f(.0001));
 let grid=abs(fract(local*2.+.5)-.5)/(grad*2.);
 let line=1.-smoothstep(.0,.875,min(grid.x,grid.y));
 let band=abs(length(local)-1.11);
 let aa=max(fwidth(band),.0005);
 let ring=1.-smoothstep(.0019,.0024+aa,band);
 let angle=atan2(local.x,local.y);
 let phase=fract(angle*15.278875+.5)-.5;
 let tick=(1.-smoothstep(.009,.038,abs(phase)))*(1.-smoothstep(.002,.032,band));
 c-=vec3f(.067,.042,.018)*ground*S.plane.w*(.65*line+.81*ring+tick);
 let L=S.sun*vec4f(p,1.);
 let coord=L.xy*.5*vec2f(1.,-1.)+.5;
 var ao=0.;
 if(min(coord.x,coord.y)>.002&&max(coord.x,coord.y)<.998&&L.z>0.&&L.z<1.){
   var value=0.;
   for(var i=0u;i<14u;i++){
      let a=2.399963*f32(i);
      let s=(.00114+.00148*sqrt(f32(i)))*vec2f(cos(a),sin(a));
      value+=textureSampleCompareLevel(shadow,filterSun,coord+s,L.z-.00036);
   }
   ao=.155*(1.-value/14.);
 }
 for(var i=0u;i<4u;i++){
    let site=S.supports[i].xyz;
    let pad=mix(.081,.049,step(2.,f32(i)));
    let d=length(local-site.xz);
    let weight=exp(-max(0.,site.y-pad)*14.);
    ao+=weight*(.148*exp(-48.*d*d)+.124*exp(-223.*d*d));
 }
 c-=vec3f(.986,.871,.669)*ao*ground*S.center.w;
 return c;
}
fn grade(x:vec3f)->vec3f{
 let l=max(x,vec3f(0.));
 let z=clamp(l*(2.51*l+.03)/(l*(2.43*l+.59)+.14),vec3f(0.),vec3f(1.));
 return pow(z,vec3f(.454545));
}
@fragment fn colour(@builtin(position) frag:vec4f)->@location(0) vec4f{
 let uv=frag.xy/S.plane.xy;
 let pix=vec2i(frag.xy);
 let far=S.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),.3,1.);
 let dir=normalize(far.xyz/far.w-S.eye.xyz);
 let hit=S.eye.xyz+dir*S.eye.y/max(.0001,-dir.y);
 let mat=studio(hit,uv);
 let z=textureLoad(depth,pix,0);
 let v=textureLoad(person,pix,0);
 let c=select(mat,grade(v.rgb),z>.000001||v.a>.02);
 return vec4f(c,1.);
}
`