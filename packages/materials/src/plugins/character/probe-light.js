/**
 * Decoupled irradiance probe sampling WGSL for forward-shaded characters.
 *
 * Accepts optional `irradianceSharedWGSL` and `irradianceGatherWGSL` chunks
 * (for example from `@arcforge2/lighting`) so this package never imports
 * sibling Level 3 packages directly. Falls back to the matching ABI structs
 * and a neutral open-sky query `(0, 0, 0, 1)` when omitted.
 */
export const worldProbeBytes = 13 * 16;

const DEFAULT_CONFIG_WGSL = /* wgsl */`
struct Config {
  first: vec4i,    // lower cell XYZ, lighting revision
  dims: vec4u,     // number of probes XYZ, 0 off / 1 trilinear / 2 tetrahedral
  pitch: vec4f,    // spacing XYZ, base Y offset
  params: vec4f,   // fallback floor Y, ray length, gain, openness floor
  counts: vec4u,   // surface count, BVH count, water region count, lamps
  ground: vec4f,   // linear default ground colour, fallback floor enabled
  blend: vec4f,    // previous history, surface offset, border cells, reserved
}
struct Probe {
  position:vec4f,             // world-space centre and lighting revision
  incident:array<vec4f,6>,    // E/pi and openness on signed axes
  blocker:array<vec4f,6>,     // six first-hit tangent planes
}
`;

const DEFAULT_GATHER_WGSL = /* wgsl */`
fn signedAxis(dir:vec3f)->vec3u{
  return vec3u(0u,2u,4u)+select(vec3u(0u),vec3u(1u),dir<vec3f(0.));
}
fn sampleCache(surface:vec3f,n:vec3f)->vec4f{
  let blank=vec4f(0.,0.,0.,1.);
  let bias=n*conf.blend.y;
  let p=surface+bias;
  let spacing=conf.pitch.xyz;
  if(any(spacing<=vec3f(0.))){return blank;}
  let local=(p-vec3f(0.,conf.pitch.w,0.))/spacing-vec3f(.5,0.,.5);
  let cell=vec3i(floor(local));
  let delta=local-vec3f(conf.first.xyz);
  let upper=vec3f(conf.dims.xyz)-1.-delta;
  let border=min(delta,upper);
  if(any(border<=vec3f(0.))){return blank;}
  let edgeXZ=smoothstep(0.,conf.blend.z,min(border.x,border.z));
  let edgeY=smoothstep(0.,min(1.073,conf.blend.z),border.y);
  let frac=fract(local);
  let shape=vec3i(conf.dims.xyz);
  let start=vec3u((cell%shape+shape)%shape);
  let axis=signedAxis(n);
  let major=select(vec3f(0.),n*n,n*n>vec3f(.0001));
  let cosine=major/max(.0001,dot(major,vec3f(1.)));
  let tetra=conf.dims.w==2u;
  let greatest=max(frac.x,max(frac.y,frac.z));
  let least=min(frac.x,min(frac.y,frac.z));
  let middle=frac.x+frac.y+frac.z-greatest-least;
  let firstBit=select(select(4u,2u,frac.y>=frac.z),1u,frac.x>=greatest);
  let lastBit=select(select(1u,2u,frac.y<=frac.x),4u,frac.z<=least);
  let corners=vec4u(0u,firstBit,7u-lastBit,7u);
  let weights=vec4f(1.-greatest,greatest-middle,middle-least,least);
  var total=vec4f(0.);
  var weightSum=0.;
  for(var j=0u;j<select(8u,4u,tetra);j++){
    let k=select(j,corners[j&3u],tetra);
    let corner=vec3i(i32(k&1u),i32((k>>1u)&1u),i32(k>>2u));
    let weight=select(1.-frac,frac,corner>vec3i(0));
    let tri=select(weight.x*weight.y*weight.z,weights[j&3u],tetra);
    if(tri<.00017){continue;}
    let q=cell+corner;
    let offset=start+vec3u(corner);
    let key=select(offset,vec3u(0u),offset>=conf.dims.xyz);
    let idx=key.x+conf.dims.x*(key.y+conf.dims.y*key.z);
    let centre=cache[idx].position;
    if(centre.w!=f32(conf.first.w)||any(abs(centre.xyz-pivot(q))>vec3f(.003))){continue;}
    if(conf.ground.w>.5){
      if(surface.y< -1.&&centre.y>conf.params.x){continue;}
      if(surface.y>=conf.params.x&&centre.y<conf.params.x){continue;}
    }
    let toPoint=p-centre.xyz;
    let side=signedAxis(toPoint);
    let px=cache[idx].blocker[side.x];
    let py=cache[idx].blocker[side.y];
    let pz=cache[idx].blocker[side.z];
    let crossing=vec3f(dot(px.xyz,toPoint)-px.w,dot(py.xyz,toPoint)-py.w,dot(pz.xyz,toPoint)-pz.w);
    let behind=max(crossing.x,max(crossing.y,crossing.z));
    let visible=1.-smoothstep(-.026,.056,behind);
    if(visible<.0001){continue;}
    let forward=dot(centre.xyz-surface,n);
    let facing=smoothstep(-.085,.237,forward);
    let strength=tri*visible*(.019+.981*facing);
    var light=vec4f(0.);
    if(cosine.x>.0001){light+=cache[idx].incident[axis.x]*cosine.x;}
    if(cosine.y>.0001){light+=cache[idx].incident[axis.y]*cosine.y;}
    if(cosine.z>.0001){light+=cache[idx].incident[axis.z]*cosine.z;}
    total+=strength*light;
    weightSum+=strength;
  }
  if(weightSum<.00011){return blank;}
  let light=total/weightSum;
  let response=smoothstep(.001,.177,weightSum)*edgeXZ*edgeY;
  let openness=mix(conf.params.w,1.,clamp(light.a*1.00001,0.,1.));
  let colour=clamp(light.rgb*conf.params.z,vec3f(0.),vec3f(4.));
  return mix(blank,vec4f(colour,openness),response);
}
`;

const DEFAULT_PIVOT_WGSL = /* wgsl */`
fn pivot(cell:vec3i)->vec3f{
  return (vec3f(cell)+vec3f(.5,0.,.5))*conf.pitch.xyz+vec3f(0.,conf.pitch.w,0.);
}
`;

/**
 * Build the WGSL snippet providing `actorProbe(point, direction)` along with
 * the `@group(0)` bindings for the world irradiance probe grid.
 *
 * @param {{
 *   irradianceSharedWGSL?: string,
 *   irradianceGatherWGSL?: string,
 *   configBinding?: number,
 *   cacheBinding?: number,
 * }} [options]
 * @returns {string}
 */
export function buildProbeLightWGSL(options = {}) {
  const configBinding = options.configBinding ?? 3;
  const cacheBinding = options.cacheBinding ?? 4;

  let configBlock;
  if (options.irradianceSharedWGSL) {
    const structStart = options.irradianceSharedWGSL.indexOf('struct Config');
    if (structStart < 0) {
      throw new Error('Injected irradianceSharedWGSL does not declare struct Config');
    }
    configBlock = options.irradianceSharedWGSL
      .slice(structStart)
      .replace('@binding(1)', `@binding(${configBinding})`);
  } else {
    configBlock =
      DEFAULT_CONFIG_WGSL +
      `@group(0) @binding(${configBinding}) var<uniform> conf: Config;\n` +
      DEFAULT_PIVOT_WGSL;
  }

  let gatherBlock;
  if (options.irradianceGatherWGSL) {
    const lookup = options.irradianceGatherWGSL.indexOf('fn signedAxis(');
    const end = options.irradianceGatherWGSL.indexOf('@compute', lookup);
    if (lookup < 0 || end <= lookup || !options.irradianceGatherWGSL.includes('fn sampleCache(')) {
      throw new Error('Injected irradianceGatherWGSL does not export a world sampleCache query');
    }
    gatherBlock = options.irradianceGatherWGSL.slice(lookup, end);
  } else {
    gatherBlock = DEFAULT_GATHER_WGSL;
  }

  return (
    configBlock +
    `\n@group(0) @binding(${cacheBinding}) var<storage,read> cache:array<Probe>;\n` +
    gatherBlock +
    /* wgsl */`
fn actorProbe(point:vec3f,direction:vec3f)->vec4f{
  if(f.tune.w<.5||conf.dims.w==0u){return vec4f(0.,0.,0.,1.);}
  let n=select(vec3f(0.,1.,0.),direction,dot(direction,direction)>.001);
  return sampleCache(point,n);
}
`
  );
}

export const probeSource = buildProbeLightWGSL();
