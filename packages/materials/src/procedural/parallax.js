/**
 * Relief shares the periodic height, tangent normals and slope-filtered mips of
 * the PBR array. All offsets are local to texture reads. Vertex positions,
 * projected shadows, G-buffer depth and motion vectors stay on the mesh.
 */
// The metric world array and authored ORMH charts use the same search.
// Height readers accept (uv, layer, lod). Layer zero permits a full 0..1
// range. The optional upper bound is specific to the procedural recipes.
export function intersectHeightWGSL(prefix) {
  if(!/^[a-zA-Z_]\w*$/.test(prefix)) throw Error('Invalid height reader');
  return /* wgsl */`
// March from the top of the relief volume down. The reference plane runs
// through the walking surface of the pavers, not the bottom of their joints.
// The first sign change brackets the visible surface even on a folded profile.
fn ${prefix}Intersect(start:vec2f,ray:vec2f,layer:u32,lod:f32,steps:u32)->f32{
  let stride=1./f32(steps);
  // generate.js bounds the UNORM heights of tile, concrete and panels
  // below .685 (including half a code of rounding). Skip empty space
  // above those recipes. Asphalt aggregate can reach the top, so keep it.
  let first=select(steps/3u,1u,layer==0u);
  var lo=f32(first-1u)*stride;var hi=1.;
  var a=1.;var b=-1.;var previous=1.;
  for(var i=first;i<=steps;i++){
    let t=f32(i)*stride;
    let err=1.-t-${prefix}Height(start-ray*t,layer,lod);
    if(err<=.0){hi=t;b=err;break;}
    // A grazing ray can enter and leave a rounded lip between two samples.
    // Only near a close local minimum, test the parabolic estimate against
    // the real height field before accepting the deeper valley behind it.
    if(a<.022&&previous>a&&err>a){
      let probe=lo+.5*stride*(previous-err)/max(1.e-6,previous+err-2.*a);
      let gap=1.-probe-${prefix}Height(start-ray*probe,layer,lod);
      if(gap<=.0){
        if(probe<lo){lo-=stride;a=previous;}
        hi=probe;b=gap;break;
      }
    }
    previous=a;lo=t;a=err;
  }
  // A bounded bisection keeps the secant from overshooting at sharp lips.
  let mid=(lo+hi)*.5;
  let err=1.-mid-${prefix}Height(start-ray*mid,layer,lod);
  if(err>.0){lo=mid;a=err;}else{hi=mid;b=err;}
  return 1.-mix(lo,hi,clamp(a/max(1.e-6,a-b),.0,1.));
}

`;
}

export function parallaxWGSL(sampler) {
  return /* wgsl */`
struct AfReliefHit {
  duv:vec2f, metres:vec2f, cavity:f32, shade:f32,
}
struct AfPbrMap {
  at:vec2f, slope:vec2f, travel:vec2f,
}

// Differentiate the same continuous warp used by afPbrChart. Applying it to
// both rays keeps the direction of travel consistent with the filtered chart.
fn afPbrWarpRay(m:vec4f,grad:vec2f,ray:vec2f)->vec2f{
  let uv=ray/m.xy;
  return uv+vec2f(.784,-.621)*(m.w*dot(grad,uv));
}

fn afPbrHeight(uv:vec2f,layer:u32,lod:f32)->f32{
  return textureSampleLevel(afTone,${sampler},fract(uv),layer,lod).a;
}

${intersectHeightWGSL('afPbr')}
fn afPbrTrace(recipe:u32,chart:AfPbrChart,viewTS:vec3f,lightTS:vec3f,distanceM:f32,strength:f32)->AfReliefHit{
  let layer=recipe-1u;
  let m=afPbrMetric[layer];
  let chip=recipe==1u;
  let tile=recipe==2u;
  let panel=recipe==4u;
  let radius=select(select(15.,10.,chip),22.,panel);
  let proximity=1.-smoothstep(radius*.32,radius,distanceM);
  let facing=smoothstep(.075,.245,viewTS.z);
  let span=max(dot(chart.gx,chart.gx),dot(chart.gy,chart.gy));
  let area=abs(chart.gx.x*chart.gy.y-chart.gx.y*chart.gy.x);
  // Preserve moderately oblique detail. At extreme foreshortening the
  // elongated footprint, not just its area, must attenuate the relief.
  let footprint2=max(area,.16*span);
  let px=sqrt(footprint2*m.x*m.y);
  let pitch=select(select(.021,.015,chip),select(.033,.047,panel),tile||panel);
  let weight=strength*proximity*facing*(1.-smoothstep(.28*pitch,pitch,px));
  if(weight<.006){return AfReliefHit();}
  let side=f32(textureDimensions(afTone,0).x);
  let lod=.5*log2(max(1.,footprint2*side*side));
  let height=m.z*select(1.,1.32,tile);
  let plane=select(128./255.,128./255.+.114,tile);
  let slope=viewTS.xy*(height*weight/max(.17,viewTS.z));
  // Soft bound across the volume. The grout chart stretches near a lip.
  // Bound its travel more tightly so the visible groove stays in the cut.
  let metres=slope*inverseSqrt(1.+dot(slope,slope)*select(692.52,1350.,tile));
  let ray=afPbrWarpRay(m,chart.grad,metres);
  let start=chart.uv+ray*(1.-plane);
  var h=0.;
  if(dot(ray,ray)*side*side<.012){
    h=afPbrHeight(chart.uv,layer,lod);
  }else{
    h=afPbrIntersect(start,ray,layer,lod,select(6u,9u,chip||tile));
  }
  let rise=h-plane;
  let duv=ray*rise;
  let trough=smoothstep(.035,.394,-rise);
  var shade=.0;
  // Trace towards the actual key light from below the panel lip. Height
  // bias scales with the footprint. Unlit/backlit surfaces have no key shadow.
  if(trough>.003&&lightTS.z>.038){
    let keyM=lightTS.xy*(height/max(.152,lightTS.z));
    let keyRay=afPbrWarpRay(m,chart.grad,keyM);
    let bias=.023+.036*min(1.,px/pitch);
    var barrier=.0;
    for(var k=1u;k<=3u;k++){
      let stepH=f32(k)*(.044+.246*(plane-h));
      let cover=afPbrHeight(chart.uv+duv+keyRay*stepH,layer,lod)-(h+stepH+bias);
      barrier=max(barrier,cover);
    }
    shade=smoothstep(.0,.156,barrier)*smoothstep(.038,.25,lightTS.z)*trough*weight;
  }
  return AfReliefHit(duv,metres*rise,trough*weight,shade);
}

fn afPbrSurface(recipe:u32,p:vec2f,dx:vec2f,dy:vec2f,viewTS:vec3f,lightTS:vec3f,distanceM:f32,controls:vec2f,mapping:AfPbrMap)->AfPbr{
  if(recipe==0u||recipe>5u){return afPbrRead(recipe,p,dx,dy);}
  let layer=recipe-1u;
  let chart=afPbrChart(recipe,mapping.at,dx*mapping.slope,dy*mapping.slope);
  if(chart.gain<=0.){return afNeutralPbr;}
  var hit=AfReliefHit();
  if(recipe<=4u&&controls.x>.0&&distanceM<22.&&viewTS.z>.075){
    hit=afPbrTrace(recipe,chart,viewTS,lightTS,distanceM,controls.x);
  }
  var f=afPbrSample(layer,chart.uv+hit.duv,chart);
  if(recipe==2u){
    f.normal=normalize(vec3f(f.normal.xy*clamp(mapping.slope,vec2f(-2.4),vec2f(2.4)),f.normal.z));
  }
  if(controls.y>.0){
    // Keep deposits continuous across staggered rows. Only the primary
    // fired tile chart uses a row offset or a non-uniform edge profile.
    f=afPbrLayers(f,recipe,p+hit.metres/mapping.travel,dx,dy,distanceM,controls.y);
  }
  // The cavity estimate remains independent of the sun shadow maps.
  f.ao=min(f.ao,1.-.62*hit.cavity);
  f.keyLoss=.624*hit.shade;
  return f;
}

fn afPbrAxis(v:vec3f,axis:vec3f)->vec2f{
  if(axis.y>=max(axis.x,axis.z)){return v.xz;}
  return select(v.xy,v.zy,axis.x>axis.z);
}

// The receiver projects its chart onto the dominant world plane. Use the
// same two axes for tangential motion, including opposite-facing walls.
fn afPbrWorld(recipe:u32,p:vec2f,dx:vec2f,dy:vec2f,n:vec3f,toEye:vec3f,toKey:vec3f,distanceM:f32,mode:u32,controls:vec2f)->AfPbr{
  let axis=abs(n);
  var mapping=AfPbrMap(p,vec2f(1.),vec2f(1.));
  if(recipe==2u&&mode>=2u&&mode<=4u){
    // Match the mineral shader's physical joints. The stagger is applied
    // after derivatives so a row transition never forces the coarsest mip.
    var cell=vec2f(.6,.45);
    if(mode==2u){cell=vec2f(.312,.156);}
    if(mode==4u){cell=vec2f(.634,.321);}
    let unit=afPbrMetric[1].x*.25;
    let chartSign=select(select(vec2f(1.),vec2f(-1.,1.),axis.x>.71),vec2f(1.,-1.),axis.y>=max(axis.x,axis.z));
    var q=p*chartSign/cell;
    if(mode!=3u&&i32(floor(q.y))%2!=0){q.x+=.5;}
    // A single 36 cm tile recipe covers several physical slab sizes. This
    // monotone remap keeps a joint 4-6 mm wide even on the largest slabs.
    // Its analytic derivative is continuous at centres and grout edges.
    let center=fract(q+.5)-.5;
    let r=abs(center);
    let fall=(1.-2.*r)/(1.+22.*r);
    let density=unit/cell;
    let stretch=select(3.35,4.25,mode==3u)-density;
    let secant=density+stretch*fall*(1.-2.*r);
    let derivative=density+stretch*fall*(fall-4.*r);
    mapping=AfPbrMap((q-center)*unit+center*cell*secant,chartSign*derivative,chartSign*secant);
  }
  let nv=dot(toEye,n);
  let nl=dot(toKey,n);
  let v=vec3f(afPbrAxis(toEye-n*nv,axis)*mapping.travel,nv);
  let l=vec3f(afPbrAxis(toKey-n*nl,axis)*mapping.travel,nl);
  return afPbrSurface(recipe,p,dx,dy,v,l,distanceM,controls,mapping);
}
`;
}
