import { viewHeader } from '@arcforge2/gpu';

/**
 * WGSL port of the 10-type analytical combat particle system.
 * Kinds:
 *   0 spark        — velocity-aligned damped ballistic streak + ground bounce
 *   1 metal chip   — tumbling faceted metallic shard
 *   2 pin light    — gaussian radial core with hot center glow
 *   3 glint        — anisotropic four-point cross-star flare
 *   4 smoke        — sine-perturbed expanding mist puff
 *   5 flash blade  — tapered cross-slash impact highlight
 *   6 ground ring  — world-XZ expanding dashed shockwave ring
 *   7 air ring     — camera-facing expanding dashed shockwave ring
 *   8 hot core     — intense radial flash core
 *   9 afterimage   — velocity-aligned streak ribbon
 *
 * Uses closed-form analytical trajectories keyed to a fixed simulation clock
 * so 30 Hz and 144 Hz produce identical sprays. An optional compute shader
 * (`combatParticleComputeWGSL`) applies runtime ForceFieldConfig acceleration.
 */

export const combatParticleBaseWGSL = /* wgsl */ `
struct CombatParticle {
  source: vec4f,   // xyz birth position, w birth time
  flight: vec4f,   // xyz initial velocity, w lifetime (s)
  info: vec4f,     // x kind [0..9], y width/length, z height, w angle/phase
  pigment: vec4f,  // rgb linear HDR tint, w gravity (m/s^2)
}

struct CombatParams {
  timeAndCount: vec4f, // x sim clock (s), y active count, z softFade (m), w premultScale
  force0: vec4f,       // xyz origin, w strength
  force1: vec4f,       // xyz axis, w radius
  forceMeta: vec4f,    // x kind (0=none,1=dir,2=radial,3=vortex,4=curl), y falloff, z freq, w dt
}
`;

export const combatParticleComputeWGSL = viewHeader + combatParticleBaseWGSL + /* wgsl */ `
@group(0) @binding(1) var<storage, read_write> combatParticles: array<CombatParticle>;
@group(0) @binding(2) var<uniform> params: CombatParams;

fn combatCurl(p: vec3f) -> vec3f {
  let s = sin(p);
  let c = cos(p);
  return -s * s.yzx - c * c.zxy;
}

@compute @workgroup_size(64)
fn updateCombatParticles(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&combatParticles)) { return; }
  if (f32(i) >= params.timeAndCount.y) { return; }
  let forceKind = u32(params.forceMeta.x + 0.5);
  if (forceKind == 0u) { return; }

  var p = combatParticles[i];
  let clock = params.timeAndCount.x;
  let age = clock - p.source.w;
  if (p.flight.w <= 0.0 || age < 0.0 || age >= p.flight.w) { return; }

  let dt = min(0.1, max(0.0, params.forceMeta.w));
  if (dt <= 0.00001) { return; }

  let d = p.source.xyz - params.force0.xyz;
  let distSq = dot(d, d);
  let r = max(0.0001, params.force1.w);
  var atten = 1.0;
  if (forceKind != 1u) {
    if (distSq > r * r) { return; }
    let dist = sqrt(distSq);
    atten = pow(clamp(1.0 - dist / r, 0.0, 1.0), max(0.0, params.forceMeta.y));
  }
  let strength = params.force0.w * atten;
  var accel = vec3f(0.0);
  if (forceKind == 1u) {
    let al = max(0.0001, length(params.force1.xyz));
    accel = (params.force1.xyz / al) * strength;
  } else if (forceKind == 2u) {
    let dl = max(0.0001, sqrt(distSq));
    accel = (d / dl) * strength;
  } else if (forceKind == 3u) {
    let al = max(0.0001, length(params.force1.xyz));
    let ax = params.force1.xyz / al;
    let c = cross(ax, d);
    let cl = max(0.0001, length(c));
    accel = (c / cl) * strength;
  } else if (forceKind == 4u) {
    let freq = max(0.001, params.forceMeta.z);
    let q = p.source.xyz * freq + vec3f(0.71, -0.79, 0.46) * clock + vec3f(p.info.w, -p.info.w, p.info.w);
    accel = combatCurl(q) * strength;
  }

  p.flight = vec4f(p.flight.xyz + accel * dt, p.flight.w);
  combatParticles[i] = p;
}
`;

export const combatParticleRenderWGSL = viewHeader + combatParticleBaseWGSL + /* wgsl */ `
@group(0) @binding(1) var<storage, read> combatParticles: array<CombatParticle>;
@group(0) @binding(2) var<uniform> params: CombatParams;
@group(0) @binding(3) var sceneDepth: texture_depth_2d;

struct CombatInterp {
  @builtin(position) clip: vec4f,
  @location(0) uv: vec2f,
  @location(1) tint: vec4f,
  @location(2) life: vec3f, // x kind, y normalized age, z phase
}

fn combatDepthMeters(z: f32) -> f32 {
  return frame.clip.x * frame.clip.y / max(0.000001, frame.clip.x + z * (frame.clip.y - frame.clip.x));
}

fn combatSoftDepth(clipPos: vec4f, fade: f32) -> f32 {
  let maxPx = max(vec2i(0), vec2i(frame.screen.xy) - vec2i(1));
  let px = clamp(vec2i(clipPos.xy), vec2i(0), maxPx);
  let sceneZ = combatDepthMeters(textureLoad(sceneDepth, px, 0));
  let fragZ = combatDepthMeters(clipPos.z);
  return smoothstep(0.0, max(0.004, fade), sceneZ - fragZ);
}

@vertex
fn vsCombatParticle(
  @builtin(vertex_index) vertexId: u32,
  @builtin(instance_index) instanceId: u32
) -> CombatInterp {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let pIn = combatParticles[instanceId];
  let clock = params.timeAndCount.x;
  let dt = clock - pIn.source.w;
  let life = pIn.flight.w;
  if (life <= 0.0 || dt < 0.0 || dt >= life) {
    return CombatInterp(vec4f(2.0, 2.0, 0.0, 1.0), vec2f(0.0), vec4f(0.0), vec3f(0.0));
  }
  let t = clamp(dt / life, 0.0, 1.0);
  let kind = pIn.info.x;
  var theta = pIn.info.w;
  let g = pIn.pigment.w;
  let start = pIn.source.xyz;
  let vel = pIn.flight.xyz;

  // Exact closed-form exponential drag + vertical ballistic gravity with bounce.
  let damp = select(1.95, 4.4, kind < 0.5);
  let travel = (1.0 - exp(-dt * damp)) / damp;
  var worldPos = start + vel * travel;
  let h0 = max(start.y - 0.032, 0.0);
  worldPos.y = start.y + vel.y * dt - 0.5 * g * dt * dt;
  if (g > 0.0 && worldPos.y < 0.032) {
    let s = sqrt(vel.y * vel.y + 2.0 * g * h0);
    let touch = (vel.y + s) / g;
    let next = max(0.0, dt - touch);
    worldPos.y = 0.032 + max(0.0, next * (s * 0.28 - 0.5 * g * next));
  }

  var viewPos = frame.view * vec4f(worldPos, 1.0);
  var a = pow(max(0.0, 1.0 - t), 1.33);
  var dim = pIn.info.yz;
  var axis = vec2f(1.0, 0.0);
  let viewMat3 = mat3x3f(frame.view[0].xyz, frame.view[1].xyz, frame.view[2].xyz);

  if (kind < 0.5 || kind > 8.5) {
    // Kind 0 (spark) and Kind 9 (afterimage): velocity-aligned streak.
    var vNow = vel * exp(-dt * damp);
    vNow.y = vel.y - g * dt;
    let q = viewMat3 * vNow;
    let raw = q.xy - viewPos.xy * q.z / min(-0.001, viewPos.z) + vec2f(0.0001);
    axis = normalize(raw);
    dim.x *= mix(1.0, 0.05, t);
    dim.y *= 1.0 - 0.51 * t;
    a = sqrt(a);
  } else if (kind < 1.5) {
    // Kind 1 (metal chip): tumbling shard.
    theta += dt * (15.0 + theta * 4.0);
    dim.y *= 0.53 + 0.47 * abs(cos(theta * 0.89));
    a *= 0.5 + 0.5 * abs(sin(theta));
  } else if (kind < 3.5) {
    // Kind 2 (pin light) and Kind 3 (glint): shimmering flare.
    a *= 0.62 + 0.38 * abs(cos(t * 10.0 + theta));
    dim *= 1.0 - 0.44 * t;
  } else if (kind < 4.5) {
    // Kind 4 (smoke): soft expanding curl puff.
    a *= smoothstep(0.0, 0.23, t);
    dim *= 0.52 + 0.93 * t;
    theta += t * 0.68;
  } else if (kind < 5.5) {
    // Kind 5 (flash blade): snappy impact cross-slash.
    dim.x *= 0.32 + 0.76 * (1.0 - pow(1.0 - min(1.0, t * 3.7), 3.0));
    dim.y *= 1.0 - t * 0.92;
  } else if (kind < 7.5) {
    // Kind 6 (ground ring) and Kind 7 (air ring): expanding shockwave.
    dim *= 0.17 + 0.83 * (1.0 - pow(1.0 - t, 3.0));
    a *= 1.0 - t * 0.32;
  } else {
    // Kind 8 (hot core): radiant flash.
    dim *= 0.82 + 0.27 * t;
  }

  if (kind > 0.5 && kind < 8.5) {
    axis = vec2f(cos(theta), sin(theta));
  }

  let corner = corners[vertexId];
  let offset = corner * dim;
  let d = axis * offset.x + vec2f(-axis.y, axis.x) * offset.y;

  if (kind > 5.5 && kind < 6.5) {
    // Kind 6 lies flat on the world XZ ground plane.
    viewPos = frame.view * vec4f(worldPos + vec3f(d.x, 0.0, d.y), 1.0);
  } else {
    viewPos = vec4f(viewPos.xy + d, viewPos.zw);
  }

  return CombatInterp(frame.proj * viewPos, corner, vec4f(pIn.pigment.rgb, a), vec3f(kind, t, theta));
}

@fragment
fn fsCombatParticle(v: CombatInterp) -> @location(0) vec4f {
  let q = abs(v.uv);
  let kind = v.life.x;
  let t = v.life.y;
  let phase = v.life.z;
  let r = length(v.uv);
  let a = v.tint.a * combatSoftDepth(v.clip, params.timeAndCount.z);
  let rgb = v.tint.rgb;
  var opacity = 0.22;
  var amp = 0.0;
  var glow = 0.0;

  if (kind < 0.5) {
    let tail = 1.0 - smoothstep(0.06, 0.99, q.x);
    amp = tail * (1.0 - smoothstep(0.15, 1.0, q.y + 0.18 * q.x));
    glow = 0.83 * tail * (1.0 - smoothstep(0.02, 0.34, q.y));
  } else if (kind < 1.5) {
    let edge = max(q.x, 0.84 * q.y + 0.63 * q.x);
    amp = (1.0 - smoothstep(0.76, 0.95, edge)) * (0.52 + 0.48 * step(-0.03, v.uv.x * 0.57 + v.uv.y));
    glow = 0.42 * amp * step(0.12, v.uv.y);
    opacity = 0.77;
  } else if (kind < 2.5) {
    amp = exp(-6.2 * r * r);
    glow = 1.0 - smoothstep(0.0, 0.27, r);
  } else if (kind < 3.5) {
    amp = exp(-34.0 * q.x) * (1.0 - smoothstep(0.0, 0.9, q.y)) + exp(-29.0 * q.y) * (1.0 - smoothstep(0.0, 0.96, q.x));
    glow = 1.44 * exp(-65.0 * r * r);
  } else if (kind < 4.5) {
    let e = 0.15 * sin(10.0 * v.uv.x + phase) * cos(8.0 * v.uv.y + t * 4.0);
    amp = (1.0 - smoothstep(0.04, 1.0, r + e * r)) * 0.36;
    opacity = 0.87;
  } else if (kind < 5.5) {
    let w = q.y / max(0.002, 1.0 - q.x);
    amp = (1.0 - smoothstep(0.01, 0.115, w)) + 0.86 * exp(-w * 5.0);
    amp *= 1.0 - smoothstep(0.14, 1.0, q.x);
    glow = amp * (1.0 - smoothstep(0.015, 0.074, w));
    opacity = 0.29;
  } else if (kind < 7.5) {
    let edge = r - 0.87;
    let ang = atan2(v.uv.y, v.uv.x);
    let dash = 0.49 + 0.51 * smoothstep(0.12, 0.24, fract(ang * 1.91 + phase));
    let d = abs(edge);
    let band = 0.85 * exp(-99.0 * d) + 0.32 * exp(-19.0 * d);
    let inner = exp(-abs(edge + 0.07) * 164.0);
    amp = dash * (band + 0.34 * inner) * (0.28 + 0.72 * abs(sin(phase + ang * 3.0)));
    glow = band * 0.29;
  } else if (kind < 8.5) {
    amp = exp(-6.7 * r * r);
    glow = exp(-43.0 * r * r) * 2.15;
  } else {
    amp = (1.0 - smoothstep(0.05, 0.95, q.y)) * (1.0 - smoothstep(0.18, 1.0, q.x));
    glow = 0.37 * amp;
  }

  let cover = clamp(a * amp * opacity, 0.0, 1.0);
  if (a * (amp + glow) < 0.007) { discard; }
  let hdr = rgb * amp + vec3f(1.0, 0.905, 0.76) * glow;
  return vec4f(hdr * a * params.timeAndCount.w, cover);
}
`;
