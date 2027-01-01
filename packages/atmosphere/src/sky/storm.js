import { common } from './atmosphere.js';

// Normalised ellipsoid controls for convective storm cloud archetypes.
const towers = [
  [
    [-0.08, 0.06, 0.127, 0.848, 0.668, 0.14], [-0.73, -0.09, 0.151, 0.194, 0.458, 0.12], [0.69, -0.174, 0.122, 0.211, 0.407, 0.107],
    [-0.485, -0.282, 0.244, 0.253, 0.413, 0.169], [-0.26, 0.166, 0.271, 0.401, 0.522, 0.264], [0.217, 0.109, 0.269, 0.503, 0.614, 0.224],
    [0.601, -0.113, 0.261, 0.225, 0.397, 0.126], [0.371, -0.266, 0.372, 0.298, 0.407, 0.214],
    [-0.178, 0.116, 0.483, 0.354, 0.545, 0.278], [0.092, 0.098, 0.612, 0.294, 0.518, 0.287],
    [-0.224, -0.324, 0.47, 0.221, 0.274, 0.196], [0.057, -0.251, 0.614, 0.223, 0.224, 0.203],
    [0.156, 0.144, 0.748, 0.212, 0.429, 0.194], [-0.038, 0.219, 0.819, 0.217, 0.341, 0.157],
    [-0.257, 0.014, 0.698, 0.162, 0.325, 0.161], [0.283, 0.201, 0.743, 0.144, 0.229, 0.113],
    [-0.067, -0.108, 0.753, 0.133, 0.214, 0.132], [0.439, -0.413, 0.299, 0.167, 0.217, 0.116],
    [0.186, -0.573, 0.217, 0.213, 0.206, 0.131], [-0.444, -0.464, 0.207, 0.151, 0.209, 0.149],
  ],
  [
    [0.063, 0.051, 0.148, 0.827, 0.627, 0.161], [-0.612, -0.231, 0.175, 0.307, 0.44, 0.149],
    [0.623, 0.042, 0.211, 0.255, 0.501, 0.203], [0.45, -0.231, 0.312, 0.288, 0.402, 0.226],
    [0.118, -0.351, 0.29, 0.287, 0.293, 0.264], [-0.329, -0.16, 0.256, 0.477, 0.515, 0.228],
    [-0.477, 0.113, 0.466, 0.256, 0.417, 0.277], [-0.201, 0.189, 0.598, 0.37, 0.538, 0.324],
    [-0.366, -0.208, 0.563, 0.213, 0.344, 0.21], [-0.133, -0.239, 0.44, 0.172, 0.251, 0.166],
    [0.156, 0.081, 0.511, 0.261, 0.293, 0.246], [0.226, 0.279, 0.737, 0.217, 0.448, 0.164],
    [-0.077, 0.221, 0.79, 0.332, 0.418, 0.177], [0.044, -0.198, 0.62, 0.161, 0.24, 0.196],
    [0.618, -0.361, 0.374, 0.164, 0.288, 0.146], [-0.705, 0.121, 0.393, 0.135, 0.228, 0.133],
    [-0.207, -0.532, 0.21, 0.262, 0.193, 0.153], [0.77, -0.154, 0.271, 0.102, 0.291, 0.12],
    [0.084, 0.21, 0.865, 0.158, 0.199, 0.114], [0.339, 0.241, 0.684, 0.161, 0.244, 0.119], [-0.61, 0.036, 0.358, 0.195, 0.352, 0.223],
  ],
  [
    [-0.02, 0.011, 0.207, 0.876, 0.536, 0.219], [-0.69, 0.073, 0.278, 0.246, 0.348, 0.229],
    [-0.491, -0.132, 0.397, 0.261, 0.413, 0.326], [-0.231, -0.159, 0.331, 0.202, 0.524, 0.272],
    [0.082, 0.131, 0.391, 0.228, 0.406, 0.318], [0.26, -0.176, 0.498, 0.225, 0.373, 0.384],
    [0.56, 0.009, 0.37, 0.263, 0.443, 0.291], [0.823, 0.081, 0.24, 0.113, 0.399, 0.183],
    [-0.48, -0.216, 0.277, 0.165, 0.461, 0.238], [-0.282, 0.184, 0.573, 0.163, 0.376, 0.184],
    [0.064, -0.376, 0.217, 0.226, 0.312, 0.18], [0.471, 0.246, 0.646, 0.127, 0.367, 0.133],
    [0.158, 0.117, 0.741, 0.17, 0.233, 0.162], [-0.163, -0.302, 0.302, 0.13, 0.238, 0.177],
  ],
  [
    [0.077, 0, 0.201, 0.87, 0.59, 0.214], [-0.732, 0.104, 0.136, 0.162, 0.366, 0.127],
    [-0.524, -0.196, 0.232, 0.272, 0.404, 0.216], [-0.157, 0.237, 0.32, 0.253, 0.336, 0.252],
    [0.212, -0.099, 0.409, 0.279, 0.419, 0.363], [0.416, 0.134, 0.328, 0.36, 0.397, 0.277],
    [0.773, 0.098, 0.307, 0.159, 0.351, 0.165], [0.537, -0.342, 0.294, 0.21, 0.268, 0.189],
    [0.089, -0.391, 0.289, 0.334, 0.277, 0.224], [0.164, 0.332, 0.629, 0.162, 0.173, 0.231],
    [-0.652, -0.133, 0.298, 0.168, 0.251, 0.114], [-0.271, -0.188, 0.324, 0.194, 0.257, 0.144],
  ],
];

const sculpt = towers
  .map(
    (family, k) => `fn shape${k}(p:vec3f)->f32{
 var d=-1.;
 ${family.map((a) => `d=max(d,lobe(p,vec3f(${a.slice(0, 3)}),vec3f(${a.slice(3)})));`).join('\n ')}
 return sat(.5+2.77*min(d,p.z*.57));
}`
  )
  .join('\n');

export const cloudAtlas =
  common +
  /* wgsl */ `
@group(0) @binding(0) var shapes:texture_storage_3d<rgba8unorm,write>;
fn lobe(p:vec3f,c:vec3f,r:vec3f)->f32{
 let d=(p-c)/r;
 return .54*min(r.x,min(r.y,r.z))*(1.-dot(d,d));
}
${sculpt}
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) gid:vec3u){
 let size=textureDimensions(shapes);
 if(any(gid>=size)){return;}
 let p=(vec3f(gid)+.5)/vec3f(size);
 let q=vec3f((p.xy*2.-1.)*vec2f(1.137,1.114),p.z*1.306-.144);
 textureStore(shapes,gid,vec4f(shape0(q),shape1(q),shape2(q),shape3(q)));
}`;

/**
 * Generate the depth-sorted horizon storm cell table + angular sector bitmasks.
 */
export function stormCells() {
  const profile = [
    [-171, 19.5, 8.37, 4.81, 9.42, 1.13, 1, -0.12],
    [-139, 26.5, 8.68, 5.17, 4.31, 0.638, 3, 0.11],
    [-109, 22.3, 10.04, 6.33, 11.89, 1.109, 0, 0.34, 0.317],
    [-78, 31.3, 10.44, 6.54, 6.371, 0.762, 2, -0.47],
    [-45, 14.4, 6.19, 4.867, 8.17, 1.32, 1, 0.341],
    [-21, 25.3, 8.6, 5.12, 5.57, 1.043, 3, -0.295],
    [9.4, 23.3, 7.77, 4.51, 5.64, 1.207, 2, -0.37],
    [38.6, 15.27, 7.71, 5.54, 10.25, .995, 0, 0.245, -0.287],
    [65.7, 28.1, 5.465, 4.882, 4.5, 0.766, 3, -0.16],
    [71.2, 25.76, 6.87, 4.946, 5.31, 0.762, 2, -0.42],
    [122.2, 18.46, 8.11, 5.34, 11.17, 1.32, 1, 0.13, -0.319],
    [141, 29.72, 7.536, 5.992, 4.274, 0.484, 3, -0.36],
    [165.1, 22.37, 7.18, 4.011, 5.216, 0.891, 2, 0.021],
    [101.68, 15.9, 3.63, 2.81, 3.74, 1.249, 3, -0.231],
    [153.5, 20.6, 9.19, 3.49, 5.81, 1.216, 2, 0.41],
    [-155.1, 15.72, 4.68, 4.22, 3.66, 0.96, 3, -0.063],
    [-14.1, 12.51, 2.57, 1.94, 4.47, 1.92, 3, 0.17],
    [17.74, 13.7, 3.42, 1.89, 4.22, 1.955, 2, -0.42],
    [167.14, 11.79, 3.14, 2.151, 5.74, 2.041, 3, -0.382],
  ];
  for (let j = 0; j < 11; j++) {
    const f = j * 3.814;
    profile.push([
      -178 + j * 32.73 + 4.29 * Math.sin(f),
      39.61 + 5.12 * Math.sin(f * 0.42),
      11.28 + 3.756 * Math.sin(f * 2),
      6.923 + Math.sin(f),
      3.36 + 1.18 * Math.cos(f),
      0.466 + 0.14 * Math.sin(f * 3),
      2 + (j % 2),
      0.387 * Math.cos(f * 0.3),
    ]);
  }
  for (const [j, row] of profile.entries()) {
    const strong = [0,2,4,7,10].includes(j);
    row[2] *= strong ? .975 : .897;
    row[4] *= strong ? .946 : j<19?.809:.77;
    if (j < 16) row[5] += 0.121 + 0.216 * (0.5 + 0.5 * Math.cos(j * 3.14));
  }
  profile.sort((a, b) => a[1] - b[1]);
  const sectors = 64;
  const data = new Float32Array(sectors + 12 * profile.length);
  const bins = new Uint32Array(data.buffer, 0, sectors);
  let index = 0;
  for (const [deg, d, w, h, top, floor, shape, angle, lean] of profile) {
    const a = (deg * Math.PI) / 180;
    const dir = a + angle;
    const slope = lean ?? (0.247 * Math.sin(d * 0.71) + 0.071 * angle);
    const flip = top < 7 && Math.sin(deg * 1.173 + d * 0.33) < -0.057 ? -1 : 1;
    const blend = (top < 7 ? 0.34 : 0.128) * (0.5 + 0.5 * Math.sin(deg * 0.391 + d * 0.237));
    const reach = Math.max(
      Math.hypot(w, h),
      ...towers[shape].map(
        ([x, y, z, rx, ry, rz]) =>
          Math.hypot((x - slope * (z - 0.184)) * w, y * h) +
          Math.max((rx + Math.abs(slope) * rz) * w, ry * h) +
          0.137 * Math.max(w, h)
      )
    );
    data.set(
      [
        Math.sin(a) * d, -Math.cos(a) * d, floor - 0.0000784 * d * d, 1 / (top - floor),
        (flip * Math.cos(dir)) / w, (flip * Math.sin(dir)) / w, Math.sin(dir) / h, -Math.cos(dir) / h,
        shape, reach, flip * slope, blend,
      ],
      sectors + 12 * index
    );
    const angular = Math.asin(Math.min(1, (reach + 5) / d)) + Math.PI / sectors;
    for (let i = 0; i < sectors; i++) {
      const center = ((i + 0.5) / sectors - 0.5) * Math.PI * 2;
      if (Math.cos(a - center) >= Math.cos(angular)) bins[i] |= 1 << index;
    }
    index++;
  }
  return data;
}

// Interleave the independent direct-light and sky probes. Each sample uses
// the same f32 turbulence expression as the view ray. The two light paths
// share a single branch only when both are outside the deformed core.
const pairedTurbulence = /* wgsl */ `
fn lightPair(q0:vec3f,q1:vec3f,c:Bank,travel:f32)->vec2f{
 let seed=vec3f(c.origin.xy*.139,c.params.z*.427);
 let wind=vec3f(travel*.084,travel*.033,-travel*.062);
 let a0=q0*vec3f(.75,.66,1.13)+seed;
 let a1=q1*vec3f(.75,.66,1.13)+seed;
 let puff0=flow(a0*.61+wind);
 let puff1=flow(a1*.61+wind);
 let shear0=(puff0.rag-.481)*vec3f(.214,.157,.128);
 let shear1=(puff1.rag-.481)*vec3f(.214,.157,.128);
 let d=vec2f(shapeDist(q0+shear0,c),shapeDist(q1+shear1,c));
 if(all(d<vec2f(-.096))){return d;}
 let n0=foldAir(a0+shear0*.86);
 let n1=foldAir(a1+shear1*.86);
 let cell0=flow(n0*1.17+wind*1.17);
 let cell1=flow(n1*1.17+wind*1.17);
 let fray0=flow((a0+shear0+vec3f(.201,.743,.316))*14.52+wind*4.11);
 let fray1=flow((a1+shear1+vec3f(.201,.743,.316))*14.52+wind*4.11);
 let parcel0=foldAir(n0+vec3f(.567,.891,.116)+(cell0.ara-.5)*.036);
 let parcel1=foldAir(n1+vec3f(.567,.891,.116)+(cell1.ara-.5)*.036);
 let small0=flow(parcel0*2.51+wind*1.71);
 let small1=flow(parcel1*2.51+wind*1.71);
 let fine0=flow(foldAir(parcel0)*5.324+vec3f(.571,.373,.471)+wind*2.02);
 let fine1=flow(foldAir(parcel1)*5.324+vec3f(.571,.373,.471)+wind*2.02);
 let breakup=.133*(vec2f(cell0.g,cell1.g)-.44)+.058*(vec2f(small0.g,small1.g)-.461)
            +.032*(vec2f(cell0.a,cell1.a)-.531)+.047*(vec2f(puff0.r,puff1.r)-.46);
 let erosion=.026*(vec2f(fine0.g,fine1.g)-.477)+.013*(vec2f(fray0.g,fray1.g)-.51)
            +.011*(vec2f(fine0.b,fine1.b)-.445);
 let anchor=smoothstep(vec2f(-.047),vec2f(.075),vec2f(q0.z,q1.z));
 let value=d+mix(vec2f(.35),vec2f(1.),anchor)*(breakup+erosion*1.24);
 return select(value,d,d<vec2f(-.096));
}
`;

export function bankSource(interleave=false,gather=false){
 return /* wgsl */ `
struct Bank{origin:vec4f,axis:vec4f,params:vec4f}
@group(0) @binding(4) var atlas:texture_3d<f32>;
@group(0) @binding(5) var clamp3:sampler;
struct BankTable{bins:array<u32,64>,fields:array<Bank>}
@group(0) @binding(6) var<storage,read> bankTable:BankTable;
fn localRay(p:vec3f,c:Bank)->vec3f{
 let z=p.y*c.origin.w;
 return vec3f(dot(p.xz,c.axis.xy)+z*c.params.z,dot(p.xz,c.axis.zw),z);
}
fn shapeDist(q:vec3f,c:Bank)->f32{
 let u=vec3f(q.xy*vec2f(.5/1.137,.5/1.114)+.5,(q.z+.144)/1.306);
 ${gather?'':'if(any(u>=vec3f(1.))||any(u<=vec3f(0.))){return -.191;}'}
 let lobes=textureSampleLevel(atlas,clamp3,u,0.);
 let i=u32(c.params.x);
 ${gather?`
 // Each authored bank uses adjacent channels 01, 12, 23 or 30. Speculate
 // the clamp-sampled read, keeping the old outside value at both endpoints.
 let even=select(lobes.xy,lobes.zw,i>=2u);
 let odd=select(lobes.yz,lobes.wx,i>=2u);
 let pair=select(even,odd,(i&1u)!=0u);
 let delta=clamp(pair.y-pair.x,-.132,.171);
 let value=(pair.x+delta*c.params.w-.5)*.361;
 return select(value,-.191,any(u>=vec3f(1.))||any(u<=vec3f(0.)));
 `:`
 let main=lobes[i];
 let delta=clamp(lobes[(i+1u)&3u]-main,-.132,.171);
 return (main+delta*c.params.w-.5)*.361;
 `}
}
// The atlas is an envelope, not an opacity. A slowly rising, sheared
// parcel carries the small-scale erosion. Rotate each octave independently
// so the cellular grid cannot show through on the lower portions of a bank.
fn foldAir(p:vec3f)->vec3f{
 return vec3f(dot(p,vec3f(.80,.0,.60)),dot(p,vec3f(.36,.80,-.48)),dot(p,vec3f(-.48,.60,.64)));
}
fn turbulence(q:vec3f,c:Bank,travel:f32)->f32{
 let seed=vec3f(c.origin.xy*.139,c.params.z*.427);
 let wind=vec3f(travel*.084,travel*.033,-travel*.062);
 let a=q*vec3f(.75,.66,1.13)+seed;
 let puff=flow(a*.61+wind);
 let shear=(puff.rag-.481)*vec3f(.214,.157,.128);
 let u=q+shear;
 let d=shapeDist(u,c);
 if(d<-.096){return d;}
 let n=foldAir(a+shear*.86);
 let cell=flow(n*1.17+wind*1.17);
 let parcel=foldAir(n+vec3f(.567,.891,.116)+(cell.ara-.5)*.036);
 let small=flow(parcel*2.51+wind*1.71);
 let fine=flow(foldAir(parcel)*5.324+vec3f(.571,.373,.471)+wind*2.02);
 let fray=flow((a+shear+vec3f(.201,.743,.316))*14.52+wind*4.11);
 let breakup=.133*(cell.g-.44)+.058*(small.g-.461)+.032*(cell.a-.531)+.047*(puff.r-.46);
 let erosion=.026*(fine.g-.477)+.013*(fray.g-.51)+.011*(fine.b-.445);
 let anchor=smoothstep(-.047,.075,q.z);
 return d+mix(.35,1.,anchor)*(breakup+erosion*1.24);
}
${interleave?pairedTurbulence:''}
fn softColumn(q:vec3f,c:Bank,growth:f32)->f32{
 return smoothstep(-.023,.062,shapeDist(q,c)+growth);
}
fn scatterBank(id:u32,hit:vec2f,ro:vec3f,rd:vec3f,dir:vec3f)->vec4f{
 let c=bankTable.fields[id];
 let dusk=scene.lightSnapshot.w;
 let night=scene.skySnapshot.x;
 let light=scene.lightSnapshot.xyz;
 let beam=localRay(light,c);
 let mu=clamp(dot(light,dir),-1.,1.);
 let solar=max(0.,mu);
 let forward=pow(solar,7.);
 let aureole=pow(solar,34.);
 let sunset=vec3f(2.41,.893,.336);
 let direct=mix(mix(vec3f(1.526,1.458,1.379),sunset,dusk),vec3f(.071,.125,.209),night);
 let ambient=mix(mix(vec3f(.137,.22,.434),vec3f(.176,.123,.213),dusk),vec3f(.006,.014,.033),night);
 let bounce=mix(mix(vec3f(.091,.132,.241),vec3f(.242,.094,.107),dusk),vec3f(.004,.009,.018),night);
 let horizon=1.-smoothstep(-.011,.427,dir.y);
 let haze=mix(mix(mix(vec3f(.086,.296,.71),vec3f(.628,.929,1.23),horizon),
      mix(vec3f(.31,.19,.34),vec3f(.976,.484,.251),solar*.61+horizon*.32),dusk),vec3f(.023,.048,.089),night);
 let quality=scene.profile.w;
 let high=quality>1.5;
 let size=select(25.,select(36.,57.,high),quality>.5);
 let ds=clamp((hit.y-hit.x)/size,.046,.443);
 let growth=clamp((scene.grade.y-.552)*.137,-.058,.051);
 let travel=scene.work.x;
 let random=rand3(vec3u((dir+1.)*864.)).x;
 var t=hit.x+(.311+.091*random)*ds;
 var T=1.;var rgb=vec3f(0.);
 let fogBase=1.-exp(-max(0.,hit.x-4.)*(.0041+.0096*horizon));
 let boost=1.+.51*forward+1.58*aureole;
 for(var i=0u;i<91u;i++){
    if(t>=hit.y||T<.008){break;}
    let q=ro+t*rd;
    let approx=shapeDist(q,c);
    if(approx<-.119){t+=ds*1.66;continue;}
    let surface=turbulence(q,c,travel)+growth;
    let face=min(min(1.089-abs(q.x),1.037-abs(q.y)),min(q.z+.061,1.095-q.z));
    let density=smoothstep(-.014,.044,min(surface,face*.46-.012));
    let stepLength=min(hit.y-t,ds*mix(1.21,.631,smoothstep(-.073,-.007,surface))*(1.+.39*smoothstep(.018,.084,surface)));
    if(density<.0012){t+=stepLength;continue;}
    let height=smoothstep(.007,.868,q.z);
    let up=localRay(vec3f(-.056,.226,.035),c);
    ${interleave?'let shadows=lightPair(q+beam*.134,q+up,c,travel);':''}
    let s0=${interleave?'shadows.x':'turbulence(q+beam*.134,c,travel)'}+growth;
    let a=smoothstep(-.022,.046,s0);
    let b=softColumn(q+beam*.427,c,growth);
    let d=softColumn(q+beam*.98,c,growth);
    let e=softColumn(q+beam*2.097,c,growth);
    let f=softColumn(q+beam*4.16,c,growth);
    // Cone transmittance with a softer second and third scattering order.
    // Trace the first shadow tap through the same highly eroded surface.
    let tau=(.071*density+.221*a+.437*b+.815*d+1.481*e+1.733*f);
    let slope=smoothstep(-.009,.025,surface-s0);
    let tSky=${interleave?'shadows.y':'turbulence(q+up,c,travel)'}+growth;
    let skyFlux=1.-smoothstep(-.018,.035,tSky);
    let rimFacing=smoothstep(-.026,.046,surface-tSky);
    let well=softColumn(q+4.7*up,c,growth);
    let openSky=.72*skyFlux+.28*(1.-well);
    let envelope=1.-smoothstep(-.018,.095,surface);
    let core=exp(-tau*3.74);
    let multi=exp(-tau*.883);
    let broad=exp(-tau*.234);
    let soft=.12+.88*slope;
    let baseShade=.31+.69*smoothstep(-.074,.461,q.z);
    let scatter=(1.02*core*soft+.094*multi+.053*broad)*boost*baseShade;
    let silver=(1.-density)*core*(.098+1.248*forward+2.38*aureole);
    let under=(1.-height)*(1.-broad);
    let glow=direct*(scatter+silver);
    let crown=.218*rimFacing+.568*openSky+.133*envelope;
    let bounceSky=ambient*(.384+.286*height+.183*broad+.739*crown);
    let horizonLight=bounce*(.183+.34*multi+.22*under+.443*crown);
    let diffuse=bounceSky+horizonLight+direct*(.061+.084*dusk)*crown*height;
    let powder=1.-exp(-5.1*density);
    let lightOut=glow*mix(.828+.172*powder,1.,forward)+diffuse;
    let mist=min(.82,fogBase+(1.-height)*.094*horizon+.097*smoothstep(22.,45.,t));
    let source=mix(lightOut,haze,mist);
    let sigma=3.68+1.964*height;
    let alpha=1.-exp(-sigma*density*stepLength);
    rgb+=source*(T*alpha);
    T*=1.-alpha;
    t+=stepLength;
 }
 let edge=4.*T*(1.-T);
 rgb+=direct*edge*(.043+.201*forward+.416*aureole);
 let lift=smoothstep(.002,.058,dir.y)*smoothstep(.038,.391,scene.grade.y);
 return vec4f(rgb*lift,1.-(1.-T)*lift);
}
fn distantClouds(dir:vec3f,longitude:f32)->vec4f{
 if(dir.y<.001||dir.y>.901||scene.grade.y<.04){return vec4f(0.,0.,0.,1.);}
 let wave=scene.work.x*.17;
 let origin=scene.capture.xyz+vec3f(1.7*sin(wave),0.,-.853*sin(.8*wave));
 let count=arrayLength(&bankTable.fields);
 let bin=u32(longitude*64.)&63u;
 var mask=select((1u<<count)-1u,bankTable.bins[bin],dot(origin.xz,origin.xz)<=25.);
 var result=vec4f(0.,0.,0.,1.);
 let flat=normalize(dir.xz);
 for(var k=0u;k<count;k++){
  if(mask==0u||result.a<.015){break;}
  let i=firstTrailingBit(mask);
  mask&=mask-1u;
  let c=bankTable.fields[i];
  let center=c.origin.xy-origin.xz;
  if(dot(center,flat)<=0.||abs(center.x*flat.y-center.y*flat.x)>c.params.y){continue;}
  let ro=localRay(origin-vec3f(c.origin.x,c.origin.z,c.origin.y),c)-vec3f(c.params.z*.184,0.,0.);
  let rd=localRay(dir,c);
  let safe=select(rd,vec3f(1e-7),abs(rd)<vec3f(1e-7));
  let entry=(vec3f(-1.113,-1.041,-.073)-ro)/safe;
  let leave=(vec3f(1.113,1.041,1.112)-ro)/safe;
  let low=min(entry,leave);let high=max(entry,leave);
  let l=max(0.,max(low.x,max(low.y,low.z)));
  let h=min(high.x,min(high.y,high.z));
  if(h<=l){continue;}
  let add=scatterBank(i,vec2f(l,h),ro,rd,dir);
  result=vec4f(result.rgb+result.a*add.rgb,result.a*add.a);
 }
 return result;
}
`;
}
export const banks=bankSource();
