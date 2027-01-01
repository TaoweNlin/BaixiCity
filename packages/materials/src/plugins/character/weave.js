/**
 * Rest-space UV charts in metres for garment weave relief.
 * Differential mapping converts a slope in a cloth panel to a normal in the
 * deformed tangent plane. Procedural pores and yarns fade at Nyquist limits
 * prior to temporal anti-aliasing.
 */
export const weaveProgram = /* wgsl */`
fn textileHash(p:vec2f)->vec2f{
  var r=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
  r+=dot(r,r.yzx+33.33);
  return fract((r.xx+r.yz)*r.zy);
}
fn hideGrain(uv:vec2f)->vec2f{
  let ij=floor(uv);let st=fract(uv);
  var m=vec2f(6.);var d1=vec2f(0.);var d2=d1;
  for(var y=-1;y<=1;y++){
    for(var x=-1;x<=1;x++){
      let k=vec2f(f32(x),f32(y));
      let v=st-k-.154-.692*textileHash(ij+k);
      let q=dot(v,v);
      if(q<m.x){m=vec2f(q,m.x);d2=d1;d1=v;}
      else if(q<m.y){m.y=q;d2=v;}
    }
  }
  let seam=1.-smoothstep(.0,.243,m.y-m.x);
  return .218*d1+.149*seam*(d1-d2);
}
// weights.x/y/z/w = twill / rib knit / leather / stitched edge.
fn yarn(uv:vec2f,px:f32,w:vec4f)->vec3f{
  var slope=vec2f(0.);var tone=0.;
  let tau=6.28318531;
  if(w.x>.006){
    let d=dot(uv,vec2f(.747,.665))*(tau/.00373);
    let fine=1.-smoothstep(.00035,.00113,px);
    let weight=w.x*(1.-smoothstep(.001,.00216,px));
    let weft=uv.y*tau/.00186;
    let warp=uv.x*tau/.00186;
    let skip=.5+.5*cos(d);
    slope+=weight*(.179*sin(d)*vec2f(.747,.665)+
      .131*fine*vec2f(sin(warp)*skip,sin(weft)*(1.-skip)));
    tone+=weight*(.069*cos(d)+.064*fine*mix(cos(weft),cos(warp),skip));
  }
  if(w.y>.006){
    let q=uv*(tau/vec2f(.00412,.00556));
    let rib=q.x+.741*sin(q.y);
    let weight=w.y*(1.-smoothstep(.00131,.00234,px));
    slope+=weight*vec2f(.223*sin(rib),.114*cos(q.y)*sin(rib)+.063*sin(q.y));
    tone+=weight*(.082*cos(rib)+.054*cos(q.y)*cos(q.x));
  }
  if(w.z>.006&&px<.00232){
    let grain=hideGrain(uv*229.);
    let fade=w.z*(1.-smoothstep(.00091,.00232,px));
    slope+=grain*fade;tone+=fade*(.092*grain.x-.239*length(grain));
  }
  if(w.w>.014){
    let phase=dot(uv,vec2f(.874,.473))*tau/.00521;
    let band=w.w*(1.-smoothstep(.00117,.00293,px));
    slope+=.248*band*vec2f(sin(phase),cos(phase));
    tone+=band*(.183*cos(phase)+.042);
  }
  return vec3f(slope,tone);
}
fn panelNormal(i:Vertex,base:vec3f,weights:vec4f)->vec4f{
  let dx=dpdx(i.local);let dy=dpdy(i.local);
  let X=dpdx(i.world);let Y=dpdy(i.world);
  let px=max(length(dx),length(dy));
  if(px>.0031||dot(weights,vec4f(1.))<.006){return vec4f(base,0.);}
  // Smooth overlap across toe and sleeve bends using three metric projections
  // fixed to the undeformed garment rest frame.
  let pos=i.local;
  let q=i.e.xyz*i.e.xyz;
  let a=q*q*q;
  let uvw=a/max(1.e-7,dot(a,vec3f(1.)));
  var slope=vec3f(0.);var shade=0.;
  if(uvw.x>.011){
    let field=yarn(pos.zy,px,weights)*uvw.x;
    slope+=vec3f(0.,field.y,field.x);shade+=field.z;
  }
  if(uvw.y>.011){
    let field=yarn(pos.xz,px,weights)*uvw.y;
    slope+=vec3f(field.x,0.,field.y);shade+=field.z;
  }
  if(uvw.z>.011){
    let field=yarn(pos.xy,px,weights)*uvw.z;
    slope+=vec3f(field.xy,0.);shade+=field.z;
  }
  let r1=cross(Y,base);let r2=cross(base,X);
  let d=dot(X,r1);
  let grad=(r1*dot(slope,dx)+r2*dot(slope,dy))*(sign(d)/max(1.e-11,abs(d)));
  return vec4f(unit(base-grad*min(1.,.295/max(.001,length(grad)))),shade);
}
`;
