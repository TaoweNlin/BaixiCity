import { viewHeader } from '@arcforge2/gpu';

/**
 * WGSL port of the dual-layer analytical slash trail (ArcTrail) and instanced motes.
 * Layer 0: sweep-plane broad band with multi-stripe analytical energy profile.
 * Layer 1: camera-facing crisp filament along the same circular arc for edge-on readability.
 */

const arcSharedWGSL = /* wgsl */ `
struct ArcUniform {
  axisA: vec4f,   // xyz primary sweep basis A, w radius
  axisB: vec4f,   // xyz primary sweep basis B, w width
  origin: vec4f,  // xyz arc center in local space, w scale
  span: vec4f,    // x tail rad, y head rad, z boundFrom rad, w boundTo rad
  look: vec4f,    // x palette (0 warm, 1 cold, 2 hybrid, 3 hostile), y power, z phase, w refraction
  model: mat4x4f, // actor local-to-world transform
}

fn arcRay(u: ArcUniform, a: f32) -> vec3f {
  return u.axisA.xyz * cos(a) + u.axisB.xyz * sin(a);
}

fn arcTangent(u: ArcUniform, a: f32) -> vec3f {
  return (u.axisB.xyz * cos(a) - u.axisA.xyz * sin(a)) * sign(u.span.y - u.span.x);
}

fn arcFall(x: f32) -> f32 {
  return pow(max(0.0, sin(pow(clamp(x, 0.0, 1.0), 1.49) * 3.14159265)), 0.58);
}

fn arcHue(mode: f32, x: f32) -> vec3f {
  let ice = select(select(smoothstep(0.12, 0.73, x), 1.0, mode < 1.5), 0.0, mode < 0.5);
  let warm = mix(vec3f(1.29, 0.008, 0.357), vec3f(1.77, 0.26, 0.008), smoothstep(0.17, 0.83, x));
  let cold = mix(vec3f(0.245, 0.031, 1.62), vec3f(0.004, 0.525, 1.69), smoothstep(0.09, 0.94, x));
  return select(mix(warm, cold, ice), vec3f(1.0, 0.028, 0.012), mode > 2.5);
}

fn arcLine(d: f32, width: f32, aa: f32) -> f32 {
  return 1.0 - smoothstep(width, width + aa, abs(d));
}
`;

export const slashTrailWGSL = viewHeader + arcSharedWGSL + /* wgsl */ `
@group(0) @binding(1) var<uniform> arc: ArcUniform;

struct ArcVertexIn {
  @location(0) pos: vec3f, // x = u [0..1], y = v [-1..1], z = layer (0 broad, 1 filament)
}

struct ArcInterp {
  @builtin(position) clip: vec4f,
  @location(0) arcUV: vec3f,
}

@vertex
fn vsSlashTrail(vin: ArcVertexIn) -> ArcInterp {
  let u = vin.pos.x;
  let v = vin.pos.y;
  let layer = vin.pos.z;
  let angle = mix(arc.span.x, arc.span.y, u);
  let taper = 0.054 + 0.946 * arcFall(u);
  let r = arcRay(arc, angle);
  let localP = arc.origin.xyz + r * arc.axisA.w;
  let mvMat = frame.view * arc.model;
  let mv3 = mat3x3f(mvMat[0].xyz, mvMat[1].xyz, mvMat[2].xyz);
  var mv = mvMat * vec4f(localP, 1.0);
  let radial = mv3 * r;
  let tang = mv3 * arcTangent(arc, angle);
  let facing = normalize(cross(tang, normalize(-mv.xyz)) + vec3f(0.000001));
  let width = arc.axisB.w * (0.24 + 0.76 * taper);
  if (layer < 0.5) {
    mv = vec4f(mv.xyz + radial * (v - 0.52) * 0.48 * width, mv.w);
  } else {
    mv = vec4f(mv.xyz + facing * v * 0.143 * width, mv.w);
  }
  return ArcInterp(frame.proj * mv, vec3f(u, v, layer));
}

@fragment
fn fsSlashTrail(inData: ArcInterp) -> @location(0) vec4f {
  let x = inData.arcUV.x;
  let v = inData.arcUV.y;
  let layer = inData.arcUV.z;
  let f = arcFall(x);
  var amp = arc.look.y * smoothstep(0.0, 0.13, x) * smoothstep(0.0, 0.024, 1.0 - x);
  let tint = arcHue(arc.look.x, x);
  let isCold = step(0.8, arc.look.x) * step(arc.look.x, 2.8);
  let inc = mix(vec3f(1.18, 0.95, 0.86), vec3f(0.77, 0.99, 1.18), isCold);
  var alpha = 0.0;
  var light = vec3f(0.0);

  if (layer < 0.5) {
    let d = v - 0.52;
    let aa = clamp(fwidth(d) * 0.83, 0.002, 0.088);
    let w = 0.021 + 0.092 * f;
    let white = arcLine(d, w * 0.43, aa);
    let edge = arcLine(d, w * 1.48, aa);
    let veil = exp(-max(0.0, -d) * 4.2) * step(d, 0.0) * smoothstep(0.0, 0.5, f);
    let ink = smoothstep(0.0, 0.21, -d) * (1.0 - smoothstep(0.17, 0.79, -d)) * f;
    let inner = arcLine(d + 0.24, 0.009, aa) * smoothstep(0.24, 0.37, x) * smoothstep(0.07, 0.30, 1.0 - x);
    let accent = arcLine(d - 0.173, 0.006, aa) * smoothstep(0.31, 0.63, x) * smoothstep(0.0, 0.09, 1.0 - x);
    let echo = arcLine(d + 0.75, 0.008, aa) * smoothstep(0.10, 0.22, x) * smoothstep(0.42, 0.71, 1.0 - x);
    let stripe = smoothstep(0.20, 0.69, f) * arcLine(d + 0.42, 0.011, aa) * smoothstep(0.06, 0.26, x);
    let fade = clamp(0.12 + 1.27 * f, 0.0, 1.0);
    let cut = ink * select(0.43, 0.68, abs(arc.look.x - 2.0) < 0.1);
    alpha = (0.88 * edge + 0.39 * veil + cut + 0.48 * (inner + stripe)) * 0.91;
    let under = mix(vec3f(0.063, 0.005, 0.109), vec3f(0.005, 0.021, 0.11), step(0.5, arc.look.x));
    light = under * cut + tint * (1.12 * edge + 0.68 * veil + 0.86 * inner + 0.92 * accent + 0.46 * echo + 0.55 * stripe);
    light += inc * (white * 1.36 + edge * 0.075);
    amp *= fade;
  } else {
    let d = abs(v);
    let aa = clamp(fwidth(v) * 0.83, 0.003, 0.18);
    let w = 0.056 + 0.107 * f;
    let core = arcLine(d, w, aa);
    let sharp = arcLine(d, w * 0.34, aa);
    let mist = exp(-5.5 * d) * smoothstep(0.0, 0.30, 1.0 - d);
    light = inc * (sharp * 1.55 + core * 0.47) + tint * (1.13 * mist + 0.44 * core);
    alpha = core * 0.32;
    amp *= 0.30 + 0.70 * f;
  }

  if (amp < 0.002) { discard; }
  return vec4f(light * amp, min(1.0, alpha) * amp);
}
`;

export const slashMotesWGSL = viewHeader + arcSharedWGSL + /* wgsl */ `
@group(0) @binding(1) var<uniform> arc: ArcUniform;
@group(0) @binding(2) var<storage, read> seeds: array<vec4f>;

struct MoteInterp {
  @builtin(position) clip: vec4f,
  @location(0) sparkUV: vec4f,
}

@vertex
fn vsArcMote(
  @builtin(vertex_index) vertexId: u32,
  @builtin(instance_index) instanceId: u32
) -> MoteInterp {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let corner = corners[vertexId];
  let seed = seeds[instanceId];
  let elapsed = arc.look.z - seed.x * 0.93;
  let age = clamp(elapsed / 0.56, 0.0, 1.0);
  let pct = clamp(seed.x * 0.93, 0.0, 1.0);
  let angle = mix(arc.span.z, arc.span.w, pct);
  let d = arcRay(arc, angle);
  let along = arcTangent(arc, angle);
  let n = cross(arc.axisA.xyz, arc.axisB.xyz);
  var p = arc.origin.xyz + d * (arc.axisA.w - 0.15 + seed.y * 0.24);
  p += along * (0.16 + 0.69 * seed.w) * age * (1.0 - 0.32 * age);
  p += d * (seed.w - 0.36) * age * 0.49 + n * (seed.z - 0.46) * (0.44 + 1.55 * seed.y) * age;
  p.y += 0.23 * age - 0.29 * age * age;

  let mvMat = frame.view * arc.model;
  let mv3 = mat3x3f(mvMat[0].xyz, mvMat[1].xyz, mvMat[2].xyz);
  var mv = mvMat * vec4f(p, 1.0);
  let side = normalize((mv3 * along).xy + vec2f(0.0001));
  let a = arc.look.y * smoothstep(0.0, 0.08, elapsed) * sqrt(max(0.0, 1.0 - age));
  let isChip = seed.y < 0.47;
  let size = select(0.007, 0.017, isChip) * (0.81 + seed.w) * arc.axisB.w;
  let len = select((0.029 + 0.189 * seed.z) * (1.0 - 0.8 * age) * arc.axisB.w, size * (0.76 + seed.z), isChip);
  let offset = side * corner.x * len + vec2f(-side.y, side.x) * corner.y * size;
  mv = vec4f(mv.xy + offset, mv.zw);
  return MoteInterp(frame.proj * mv, vec4f(corner, pct, a));
}

@fragment
fn fsArcMote(inData: MoteInterp) -> @location(0) vec4f {
  let d = abs(inData.sparkUV.x) * 0.84 + abs(inData.sparkUV.y);
  let a = inData.sparkUV.w * (1.0 - smoothstep(0.34, 1.05, d));
  if (a < 0.01) { discard; }
  let rgb = arcHue(arc.look.x, inData.sparkUV.z) * 2.04 + vec3f(0.70, 0.63, 0.52) * max(0.0, 1.0 - 1.51 * d);
  return vec4f(rgb * a, a);
}
`;
