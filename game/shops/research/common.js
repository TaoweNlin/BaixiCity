// Common WGSL helpers. Derivatives of unwrapped UVs are taken before the
// opening masks, the periodic tile-address split and any per-pixel branches.
export const sheet=/* wgsl */`
fn bxWidth(i: SurfaceIn) -> vec2f {
  let a=abs(i.localNormal);
  return max(select(select(i.dim.xy,i.dim.zy,a.x>.7),i.dim.xz,a.y>.7),vec2f(.0001));
}
fn bxFace(i: SurfaceIn)->vec3f{
  return select(i.normal, -i.normal, dot(i.normal,frame.eye.xyz-i.world)<0.);
}
fn bxUnit(v: vec3f, fallback: vec3f)->vec3f{
  let len2=dot(v,v);
  return select(fallback,v*inverseSqrt(max(1.e-21,len2)),len2>1.e-20);
}
fn bxAxes(i: SurfaceIn)->mat3x3f{
  let dx=dpdx(i.uv); let dy=dpdy(i.uv);
  let a=dpdx(i.world); let b=dpdy(i.world);
  let n=normalize(i.normal);
  let signDet=select(1.,-1.,dx.x*dy.y-dx.y*dy.x<0.);
  let tu=(a*dy.y-b*dx.y)*signDet;
  let tv=(b*dx.x-a*dy.x)*signDet;
  let t=bxUnit(tu-n*dot(n,tu),bxUnit(vec3f(n.z,0.,-n.x),vec3f(1.,0.,0.)));
  let s=bxUnit(tv-n*dot(n,tv),cross(n,t));
  return mat3x3f(t,s,n);
}
fn bxInside(v: f32, mid: f32, width: f32, fw: f32)->f32{
  return clamp(.5+(width*.5-abs(v-mid))/max(.00001,fw),0.,min(1.,width/max(.00001,fw)));
}
fn bxRect(p: vec2f, mid: vec2f, width: vec2f, fw: vec2f)->f32{
  return bxInside(p.x,mid.x,width.x,fw.x)*bxInside(p.y,mid.y,width.y,fw.y);
}
fn bxWave(x: f32, width: f32)->f32{
  return floor(x)*width+min(fract(x),width);
}
// Exact integral of a periodic band over a pixel-wide box filter. When
// an aperture drops below one pixel it converges to its fractional area.
fn bxPeriodic(v: f32, mid: f32, width: f32, fw: f32)->f32{
  let p=fract(v-mid+.5*width);
  let d=clamp(fw,.00008,8.);
  let coverage=(bxWave(p+d*.5,width)-bxWave(p-d*.5,width))/d;
  // Additional low pass across the Nyquist transition. A pure box has
  // side lobes, which produce a moving pattern at one bay per pixel.
  return mix(clamp(coverage,0.,1.),width,smoothstep(.303,.877,d));
}
`;

export const hash=/* wgsl */`
fn bxHash(k: vec2u)->vec3f{
  // Integer hashes use quantised bay IDs only. No raw interpolants as
  // seeds, even on curved sheets or a camera far from the world origin.
  var h=vec3u(k.x,k.y,k.x^k.y)*1664525u+1013904223u;
  h.x+=h.y*h.z; h.y+=h.z*h.x; h.z+=h.x*h.y;
  h=h^(h>>vec3u(16u));
  h.x+=h.y*h.z; h.y+=h.z*h.x; h.z+=h.x*h.y;
  return vec3f(h>>vec3u(8u))*(1./16777216.);
}
`;
