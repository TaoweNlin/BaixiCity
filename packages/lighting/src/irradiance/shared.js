import { viewHeader } from '@arcforge2/gpu';

// Six signed axis directions plus 13 antipodal Fibonacci pairs = 32 rays.
const vectors = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
for (let i = 0; i < 13; i++) {
  const h = (i + 0.5) / 13;
  const r = Math.sqrt(1 - h * h);
  const theta = 2.399963229728653 * (i + 0.117);
  const v = [r * Math.cos(theta), h, r * Math.sin(theta)];
  vectors.push(v, v.map((x) => -x));
}

export const directions =
  'const angles=array<vec3f,32>(\n' +
  vectors.map((v) => 'vec3f(' + v.map((q) => q.toFixed(8)).join(',') + ')').join(',\n') +
  ');\n';

export const bytesPerProbe = 13 * 16;

export const shared =
  viewHeader +
  /* wgsl */ `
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
@group(0) @binding(1) var<uniform> conf: Config;
fn pivot(cell:vec3i)->vec3f{
  return (vec3f(cell)+vec3f(.5,0.,.5))*conf.pitch.xyz+vec3f(0.,conf.pitch.w,0.);
}
`;
