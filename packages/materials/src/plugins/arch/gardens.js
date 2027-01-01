// Imprint RGBA = impervious apron, overhead crowns, contact, planted beds.
// Decode in the surface shader before direct light, occlusion and probes.
// Edge-grade rim and site-imprint grid descriptors are injected via options.

export const DEFAULT_EDGE_GRADE = Object.freeze({
  left: -764,
  right: 943,
  north: -1030,
  split: 42,
  river: -392,
  sideCount: 32,
  bias: 0.081,
});

export const DEFAULT_NEIGHBORHOODS = Object.freeze({
  x: -800,
  z: -1056,
  width: 1792,
  height: 1184,
  pitch: 1,
});

export const DEFAULT_REGION_FIELD = Object.freeze({
  x: -4096,
  z: -5376,
  width: 2048,
  height: 1536,
  pitch: 4.5,
});

const survey = ({ x, z, width, height, pitch }) => /* wgsl */ `
fn groundMarks(p:vec2f,px:f32)->vec4f{
 if(textureDimensions(imprint).x<2u){return vec4f(0.);}
 let uv=(p-vec2f(${x}.,${z}.))/vec2f(${width * pitch}.,${height * pitch}.);
 let q=min(uv,1.-uv);
 let mask=textureSampleLevel(imprint,edge,uv,max(.0,log2(px/${pitch.toFixed(3)})));
 return mask*smoothstep(.0,.009,min(q.x,q.y));
}
`;

const grades = /* wgsl */ `
fn settle(raw:Surface,p:vec2f,px:f32,marks:vec4f,grass:f32,grain:vec3f,regional:f32)->Surface{
 var s=raw;
 let soil=clamp(marks.b+.22*(grain.x-.513),0.,1.);
 let edgeDirt=soil*soil;
 let hard=smoothstep(.283,.737,marks.r+.186*(grain.z-.565));
 let tree=smoothstep(.031,.93,marks.g);
 let field=smoothstep(.064,.817,marks.a);
 let gap=1.-smoothstep(.073,.263,px);
 let axis=vec2f(.842*p.x+.539*p.y,.842*p.y-.539*p.x);
 let stagger=axis/vec2f(1.71,1.136);
 let brick=abs(fract(stagger)-.5);
 let seam=smoothstep(.461,.497,max(brick.x,brick.y))*gap;
 let pad=abs(fract(axis/vec2f(8.52,5.68))-.5);
 let strip=smoothstep(.451,.482,max(pad.x,pad.y))*(1.-smoothstep(.149,1.16,px));
 let score=clamp(.732+1.21*(grain.x-.576)+.317*(grain.y-.611),.414,1.213);
 let warmth=smoothstep(.231,.926,.383*grain.z+.713*marks.r);
 let joints=1.-.131*seam-.104*strip-.198*edgeDirt;
 let dressed=mix(vec3f(.142,.157,.181),vec3f(.288,.26,.226),warmth)*score*joints;
 let roadAggregate=mix(vec3f(.102,.085,.063),dressed,.39)*(.917+.263*grain.z);
 let base=select(mix(raw.albedo,dressed,.358),raw.albedo,regional>.5);
 let earth=mix(vec3f(.026,.052,.033),vec3f(.095,.103,.057),smoothstep(.236,.787,grain.r));
 let weeds=mix(vec3f(.033,.079,.042),vec3f(.122,.177,.056),smoothstep(.314,.756,grain.b));
 let bed=mix(weeds,earth,soil*.719);
 let cover=clamp(max(field*.961,tree)-.94*hard,0.,1.);
 let mineral=mix(base,dressed,hard*.911);
 let meadow=mix(raw.albedo,dressed,hard*.927);
 let grassland=mix(mineral,meadow,grass);
 let border=mix(grassland,roadAggregate,edgeDirt*mix(.461,.187,hard));
 let sod=mix(border,bed,cover*(1.-.327*grass));
 // Diffuse contact survives all tree simplifications. Hue shifts from
 // dry meadow to peat at the outer drip line and cool interior shade.
 let interior=mix(vec3f(.014,.039,.031),vec3f(.031,.068,.045),grain.g);
 let leafLitter=mix(sod,interior,tree*mix(.937,.43,hard));
 s.albedo=leafLitter*(1.-.253*edgeDirt-.157*tree);
 s.ao*=1.-.379*tree-.317*edgeDirt;
 s.roughness=mix(s.roughness,.742+.116*grain.g,hard*.634);
 s.normal=normalize(raw.normal+vec3f(grain.x-.554,.0,grain.z-.512)*(.31*gap+.035)*(1.-.75*hard));
 return s;
}
`;

// The urban grid and outlying relief can share separate material families.
// Near the shared topographic grid, converge on one continuous soil
// response in world metres, including the same apron and canopy masks.
const join = (source, rimConfig, regionConfig) => /* wgsl */ `
@group(1) @binding(9) var groundCover:texture_2d<f32>;
fn rootedCover(p:vec2f,base:Surface,px:f32)->Surface{
 let living=smoothstep(.011,.088,base.albedo.g-max(base.albedo.r,base.albedo.b*.846));
 let up=smoothstep(.581,.91,base.normal.y);
 let weight=up*living*(1.-smoothstep(.16,.432,px));
 if(weight<.009){return base;}
 // Two non-coincident footprints. The larger one remains visible when
 // individual blades have integrated into an averaged mip level.
 let u=vec2f(.914*p.x+.404*p.y,.914*p.y-.404*p.x);
 let v=vec2f(.676*p.x-.737*p.y,.676*p.y+.737*p.x);
 let wide=textureSampleLevel(groundCover,rep,v*.0189,clamp(log2(px*9.679),0.,9.));
 let tufts=textureSampleLevel(groundCover,rep,u*.104+wide.rg*.008,clamp(log2(px*53.25),0.,9.));
 let tilt=(tufts.rg-.5)*.616+(wide.rg-.5)*.394;
 let gain=clamp(1.+1.056*(tufts.b-.435)+.868*(wide.b-.435),.572,1.492);
 let straw=.714*(tufts.a-.473)+.384*(wide.a-.473);
 let tint=vec3f(1.+straw*.718,1.+straw*.209,1.-straw*.459);
 var soil=base;
 soil.albedo*=mix(vec3f(1.),gain*tint,weight);
 soil.emission*=mix(1.,gain,weight*.576);
 soil.normal=normalize(base.normal+weight*vec3f(tilt.x,0.,tilt.y));
 return soil;
}
fn joinedGround(i:SurfaceIn,s:Surface,px:f32)->Surface{
 let p=i.world.xz;
 let margin=abs(max(max(${rimConfig.left}.-p.x,p.x-${rimConfig.right}.),${rimConfig.north}.-p.y));
 if(margin>67.||i.normal.y<.63){return rootedCover(p,s,px);}
 let uv=(p-vec2f(${regionConfig.x}.,${regionConfig.z}.))/vec2f(${regionConfig.width * regionConfig.pitch}.,${regionConfig.height * regionConfig.pitch}.);
 let marks=textureSampleLevel(${source},edge,uv,max(.0,log2(px/${regionConfig.pitch})));
 let d=textureSampleLevel(tex3,rep,p*.000823+vec2f(.41,.657),clamp(log2(max(.01,px*.843)),0.,9.));
 let m=textureSampleLevel(tex3,rep,p*.021+vec2f(.27,-.316),clamp(log2(max(.01,px*21.504)),0.,9.));
 let a=textureSampleLevel(tex3,rep,p*.203+vec2f(.311,.486),clamp(log2(max(.01,px*207.872)),0.,9.));
 let jitter=clamp(d.g*1.361-.113,.0,1.);
 let strength=1.-smoothstep(.7,34.+33.*jitter,margin);
 let broad=clamp(.53*d.rgb+.34*m.brg+.13*a.rgb,vec3f(.05),vec3f(.941));
 let vegetation=max(smoothstep(.16,4.6,i.world.y),smoothstep(482.,574.,-p.y));
 let warm=smoothstep(.292,.743,.59*d.b+.27*m.r+.14*a.b);
 // Fine exposed turf under every upright clump. Approximate the
 // horizontally integrated canopy colour once blades become subpixel.
 let bare=vegetation*(1.-.875*smoothstep(.07,.938,marks.g))*(1.-smoothstep(.09,.47,marks.r));
 let meadow=mix(vec3f(.038,.116,.061),vec3f(.154,.238,.083),warm);
 let stone=mix(vec3f(.134,.157,.176),vec3f(.241,.227,.183),broad.x);
 var l=s;
 l.albedo=mix(stone,meadow,vegetation)*(.658+.563*broad.y+.101*a.g);
 l.normal=normalize(mix(vec3f(.0,1.,.0),i.normal,smoothstep(.02,13.,margin))+vec3f(a.r-.5,0.,a.b-.5)*.194);
 l.ao=.867;l.roughness=.872;
 var f=settle(l,p,px,marks,vegetation,broad,1.);
 if(bare>.004){
   let stem=vec2f(.844*p.x+.537*p.y,.844*p.y-.537*p.x);
   let hair=textureSampleLevel(tex3,rep,stem*vec2f(.689,.168)+m.rg*.013,
                     clamp(log2(max(.01,px*475.)),0.,9.));
   let fieldLight=clamp(.308+.753*a.r+.562*m.g+.461*(hair.r-.42),.479,1.458);
   let stubble=mix(vec3f(.064,.178,.081),vec3f(.155,.282,.091),warm)*fieldLight;
   f.albedo=mix(f.albedo,stubble,bare*.845);
   let close=1.-smoothstep(.041,.264,px);
   f.normal=normalize(f.normal+bare*close*vec3f(hair.x-.47,.0,hair.z-.51)*.351);
   f.emission+=bare*stubble*vec3f(.143,.169,.167)*(1.-frame.clock.y)*(.79+.21*close);
   f.emission+=min(.026,bare*.047)*vec3f(.153,.201,.124)*(1.-frame.clock.y);
   f.emission+=smoothstep(.3,.89,marks.g)*vec3f(.005,.012,.005)*(1.-frame.clock.y);
 }
 var out=s;
 out.albedo=mix(s.albedo,f.albedo,strength);
 out.emission=mix(s.emission,f.emission,strength);
 out.roughness=mix(s.roughness,f.roughness,strength);
 out.normal=normalize(mix(s.normal,f.normal,strength));
 out.ao=mix(s.ao,f.ao,strength);
 out.kind=select(s.kind,7.,strength>.5);
 return rootedCover(p,out,px);
}
`;

function resolveGardenOptions(options = {}) {
  const rimConfig = options.edgeGrade?.rim ?? options.edgeGrade ?? DEFAULT_EDGE_GRADE;
  const localField = options.siteImprint?.neighborhoods ?? options.neighborhoods ?? DEFAULT_NEIGHBORHOODS;
  const regionConfig = options.siteImprint?.regionField ?? options.regionField ?? DEFAULT_REGION_FIELD;
  return {
    rim: { ...DEFAULT_EDGE_GRADE, ...rimConfig },
    neighborhoods: { ...DEFAULT_NEIGHBORHOODS, ...localField },
    regionField: { ...DEFAULT_REGION_FIELD, ...regionConfig },
  };
}

export function createRegionSoilWGSL(options = {}) {
  const { rim, regionField } = resolveGardenOptions(options);
  return (
    survey(regionField) +
    grades +
    join('imprint', rim, regionField) +
    /* wgsl */ `
fn regionalFloor(i:SurfaceIn,s:Surface,px:f32,wild:f32)->Surface{
 let p=i.world;
 let weight=(1.-smoothstep(25.,107.,p.y))*smoothstep(.526,.922,i.normal.y);
 if(weight<.001){return s;}
 let stamp=groundMarks(p.xz,px);
 let m=cityWear(p.xz,px,.047);
 let a=cityWear(p.xz+vec2f(81.79,137.81),px,.00357);
 let noise=(.41*m.rgb+.59*a.brg)*.92+vec3f(.091);
 let finish=settle(s,p.xz,px,stamp,wild,noise,1.);
 var out=s;
 out.albedo=mix(s.albedo,finish.albedo,weight);
 out.ao=mix(s.ao,finish.ao,weight);
 out.roughness=mix(s.roughness,finish.roughness,weight);
 out.normal=normalize(mix(s.normal,finish.normal,weight));
 if(mat.extra[0].y>.5){return joinedGround(i,out,px);}
 return out;
}
`
  );
}

export function createGardensWGSL(options = {}) {
  const { rim, neighborhoods, regionField } = resolveGardenOptions(options);
  return (
    survey(neighborhoods) +
    grades +
    join('tex1', rim, regionField) +
    /* wgsl */ `
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let p=i.world.xz;
 let dx=fwidth(p);
 let px=max(.001,max(dx.x,dx.y));
 let hardtop=mat.extra[0].x;
 let axis=mat2x2f(vec2f(.791,-.612),vec2f(.612,.791))*p;
 let fine=textureSample(tex0,rep,p*.287).rgb;
 let small=textureSample(tex0,rep,axis*.147+vec2f(.315,.136)).rgb;
 let coarse=textureSample(tex0,rep,axis*.003253).rgb;
 let regional=textureSample(tex0,rep,p*.000947).rgb;
 let cells=groundMarks(p,px);
 let gr=mix(fine,small,.469);
 let middle=textureSample(tex0,rep,p*.0267+coarse.xz*.019).bgr;
 let noise=clamp(vec3f(.541)+1.052*(gr-.717)+1.02*(coarse-.717)+1.12*(regional-.716)+1.312*(middle-.721),vec3f(.071),vec3f(.973));
 let natural=(1.-hardtop)*smoothstep(.008,.068,s.albedo.g-s.albedo.b);
 let drift=smoothstep(.232,.748,noise.g+.234*(regional.r-.698));
 let gain=.593+noise.x*.557+noise.z*.23;
 let damp=mix(vec3f(1.097,1.021,.883),vec3f(.742,.903,1.045),noise.g);
 let grassHue=mix(vec3f(1.09,1.024,.871),vec3f(.794,.961,1.051),drift);
 let body=s.albedo*mix(vec3f(.617,.624,.64),grassHue*damp,natural)*gain;
 s.albedo=body;
 s.emission=vec3f(0.);
 s.ao=.917;
 s.roughness=.853;
 s.kind=7.;
 return joinedGround(i,settle(s,p,px,cells,natural,noise,0.),px);
}
`
  );
}

export const regionSoil = createRegionSoilWGSL();
export const gardens = createGardensWGSL();
