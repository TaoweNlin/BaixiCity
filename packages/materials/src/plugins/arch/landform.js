// Extract a continuous hillside normal from the same terrain survey used for
// sky occlusion. The two baselines span several crowns and a whole spur.
// Input is filtered elevation in metres. Outputs are XZ gradient, convexity
// and mean height. Independent of the time of day and camera trajectory.

export const DEFAULT_SURVEY_BOUNDS = Object.freeze({
  originX: 4096,
  originZ: 5376,
  sizeX: 9216,
  sizeZ: 6912,
  heightScale: 745,
});

function resolveBounds(bounds) {
  return { ...DEFAULT_SURVEY_BOUNDS, ...(bounds || {}) };
}

export function createSurveySlopeWGSL(bounds = DEFAULT_SURVEY_BOUNDS) {
  const b = resolveBounds(bounds);
  return /* wgsl */ `
@group(0) @binding(0) var field:texture_2d<f32>;
@group(0) @binding(1) var tap:sampler;
fn level(at:vec2f,mip:f32)->f32{return textureSampleLevel(field,tap,at,mip).r;}
fn grade(uv:vec2f,reach:f32,lod:f32,h:f32)->vec3f{
 var sum=vec2f(0.);
 var bend=.0;
 for(var i=0;i<8;i++){
   let a=(f32(i)+.33)*.7853982;
   let dir=vec2f(cos(a),sin(a));
   let q=uv+dir*reach/vec2f(${b.sizeX}.,${b.sizeZ}.);
   // Keep narrow masts and landmark crowns out of the slope estimate.
   let d=clamp((h-level(q,lod))/reach,-1.24,1.24);
   sum+=dir*d;
   bend+=d;
 }
 return vec3f(sum*.25,bend*.125);
}
@fragment fn pixel(i:Quad)->@location(0) vec4f{
 let bias=log2(4096./f32(textureDimensions(field).x));
 let h=level(i.uv,3.24-bias);
 let a=grade(i.uv,31.5,3.18-bias,h);
 let b=grade(i.uv,98.,4.61-bias,h);
 let c=grade(i.uv,190.,5.961-bias,h);
 let sample=a*.493+b*.351+c*.156;
 return vec4f(sample.xy*.419+.5,.5+sample.z*2.44,clamp(h/${b.heightScale}.,0.,1.));
}
`;
}

export function createUplandLightWGSL(bounds = DEFAULT_SURVEY_BOUNDS) {
  const b = resolveBounds(bounds);
  return /* wgsl */ `
@group(0) @binding(20) var valley:texture_2d<f32>;
fn topography(p:vec3f,n:vec3f,L:vec3f,S:f32,d:f32,leaf:bool,albedo:vec3f)->vec3f{
 let uv=(p.xz+vec2f(${b.originX}.,${b.originZ}.))/vec2f(${b.sizeX}.,${b.sizeZ}.);
 let edge=min(uv,1.-uv);
 let bounds=smoothstep(.004,.066,min(edge.x,edge.y));
 let q=textureSampleLevel(valley,envSampler,clamp(uv,vec2f(.003),vec2f(.997)),0.);
 let h=q.w*${b.heightScale}.;
 let agree=bounds*(1.-smoothstep(24.,73.,abs(h-p.y)));
 let line=q.xy*2.-1.;
 let direct=normalize(vec3f(line.x*3.89,1.,line.y*3.89));
 let proxy=normalize(mix(n,direct,agree));
 let sunlit=smoothstep(.131,.928,dot(proxy,L));
 let rolling=clamp((q.z-.5)*1.82,-.71,.69)*agree;
 let steep=smoothstep(.01,.28,length(proxy.xz));
 let opening=.248+.752*clamp(S,0.,1.);
 let warmth=clamp(sunlit*opening+.176*rolling,0.,1.);
 let broad=mix(vec3f(.487,.687,.987),vec3f(1.437,1.29,.84),warmth);
 let t=select(.721,1.,leaf);
 let shaped=mix(vec3f(1.),broad,t*(.472+.528*steep));
 let creek=1.+rolling*select(.293,.553,leaf);
 let wet=(1.-.781*frame.weather.z);
 let upland=select(1.,agree,leaf)*smoothstep(7.,66.,p.y);
 let range=smoothstep(54.,281.,d)*mix(.741,1.,smoothstep(280.,1017.,d));
 let alpine=upland*range*wet*(1.-.594*frame.clock.z)*(1.-frame.clock.y);
 // Read the hillside as a whole even when the upper leaves all face up.
 // Use the baked relief for this second lobe, independent of leaf normals.
 let facing=dot(direct,L);
 // Even under a cloud the uphill sky is brighter on the solar side.
 // A clamped direct beam alone leaves both slopes in the same tone.
 let back=1.-smoothstep(.404,.823,facing);
 let sun=smoothstep(.574,.977,facing)*(.887+.113*clamp(S,0.,1.));
 let slope=agree*smoothstep(.024,.292,length(direct.xz));
 let response=vec3f(1.)-vec3f(.471,.384,.164)*back+vec3f(.402,.271,-.093)*sun;
 let mass=select(.534,1.,leaf)*slope*smoothstep(29.,127.,p.y);
 let silhouette=shaped*creek*mix(vec3f(1.),response,mass);
 return mix(vec3f(1.),silhouette,alpine);
}
`;
}

export const surveySlope = createSurveySlopeWGSL();
export const uplandLight = createUplandLightWGSL();
