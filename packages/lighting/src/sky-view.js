/**
 * Parameterized horizon visibility integration over the static height pyramid.
 * Zero hardcoded city coordinates.
 */

export const DEFAULT_SKY_VIEW_BOUNDS = Object.freeze({
  originXZ: [-4096, -4096],
  spanXZ: [8192, 8192],
});

export function createReliefWGSL(bounds = DEFAULT_SKY_VIEW_BOUNDS) {
  const ox = (bounds?.originXZ?.[0] ?? DEFAULT_SKY_VIEW_BOUNDS.originXZ[0]).toFixed(2);
  const oz = (bounds?.originXZ?.[1] ?? DEFAULT_SKY_VIEW_BOUNDS.originXZ[1]).toFixed(2);
  const sx = Math.max(1, bounds?.spanXZ?.[0] ?? DEFAULT_SKY_VIEW_BOUNDS.spanXZ[0]).toFixed(2);
  const sz = Math.max(1, bounds?.spanXZ?.[1] ?? DEFAULT_SKY_VIEW_BOUNDS.spanXZ[1]).toFixed(2);
  // Fixed probe indices expose four independent filtered reads per
  // direction. Keep exactly the same directions and accumulation order.
  const directions = Array.from({ length: 8 }, (_, i) => /* wgsl */ `
 {
   let dir=probe[${i}];
   let facing=dot(dir,n.xz);
   let weight=max(.0,roof+1.33*facing);
   if(weight>=.032){
    let a=(elevation(origin+dir*6.76,.41)-height)/6.76;
    let b=(elevation(origin+dir*20.7,1.36)-height)/20.7;
    let c=(elevation(origin+dir*61.91,2.31)-height)/61.91;
    let d=(elevation(origin+dir*166.,3.32)-height)/166.;
    let horizon=max(.0,max(max(a,b*.783),max(c*.634,d*.418))+min(.0,facing*.717));
    let occupied=(horizon*horizon)/(.927+horizon*horizon);
    let wide=dot(-dir,frame.sun.xz);
    radiance+=occupied*weight*smoothstep(.06,.691,wide);
    unoccluded+=weight*(1.-occupied);
    norm+=weight;
   }
 }`).join('\n');
  return /* wgsl */ `
@group(0) @binding(16) var relief:texture_2d<f32>;
fn elevation(p:vec2f,l:f32)->f32{
 let q=(p-vec2f(${ox},${oz}))/vec2f(${sx},${sz});
 let limits=min(q,1.-q);
 return select(textureSampleLevel(relief,envSampler,q,l).r,-7.,min(limits.x,limits.y)<.003);
}
fn skylineVisibility(p:vec3f,n:vec3f)->vec2f{
 let roof=clamp(n.y,0.,1.);
 let origin=p.xz+n.xz*3.3;
 let height=p.y+1.532;
 var radiance=.0;
 var unoccluded=.0;
 var norm=.0;
 let probe=array<vec2f,8>(vec2f(.986,.167),vec2f(.579,.815),vec2f(-.167,.986),vec2f(-.815,.579),
    vec2f(-.986,-.167),vec2f(-.579,-.815),vec2f(.167,-.986),vec2f(.815,-.579));
 ${directions}
 let open=clamp((unoccluded+.001)/(norm+.001),.0,1.);
 return vec2f(open,radiance/max(.001,norm));
}
`;
}

export const reliefWGSL = createReliefWGSL();
