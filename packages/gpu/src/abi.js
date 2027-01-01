/**
 * Host / WGSL contract shared by ArcForge 2.0 native material and render kernels.
 * Units: metres, seconds, linear RGB.
 * VP maps a world-space point to WebGPU clip with Reverse-Z (1 = near, 0 = far).
 * Directional shadow cascades use ordinary orthographic clip (0 = near, 1 = far).
 */

export const frameFloats = 9 * 16 + 28 * 4; // 256 f32 = 1024 bytes (the original 252 offsets are unchanged)
export const materialFloats = 32;            // 32 f32 = 128 bytes

/**
 * Exact float offsets within the 256-float WGSL `View` uniform struct.
 * Matches the 17.0 binary layout bit-for-bit.
 */
export const VIEW_OFFSETS = Object.freeze({
  vp: 0,           // mat4x4f (0..15)
  invVP: 16,       // mat4x4f (16..31)
  prevVP: 32,      // mat4x4f (32..47)
  view: 48,        // mat4x4f (48..63)
  proj: 64,        // mat4x4f (64..79)
  invProj: 80,     // mat4x4f (80..95)
  shadow0: 96,     // mat4x4f (96..111)
  shadow1: 112,    // mat4x4f (112..127)
  shadow2: 128,    // mat4x4f (128..143)
  eye: 144,        // vec4f: xyz eye position, w airDensity
  sun: 148,        // vec4f: xyz sun dir (to sun), w bloomStrength
  key: 152,        // vec4f: rgb key light, w adapt
  sky: 156,        // vec4f: rgb sky ambient, w color
  bounce: 160,     // vec4f: rgb bounce ambient, w sharpen
  haze: 164,       // vec4f: rgb fog color, w fog density
  screen: 168,     // vec4f: width, height, 1/width, 1/height
  clock: 172,      // vec4f: seconds, night, evening, frameIndex
  jitter: 176,     // vec4f: currX, currY, prevX, prevY (UV units)
  clip: 180,       // vec4f: near, far, dt, historyOK
  flags: 184,      // vec4f: wet, shadows, ao, gi
  post: 188,       // vec4f: exposure, reflections, bloom, debug
  sweep: 192,      // array<vec4f, 6>: 3 current + 3 previous capsules (192..215)
  posts: 216,      // array<vec4f, 2>: post-fx anchor slots (216..223)
  weather: 224,    // vec4f: rain, wet, cloud, umbrella
  rainTile: 228,   // vec4f: originX, originZ, shelterHeight, covered
  lens: 232,       // vec4f: aperture/focus/focal/etc.
  travel: 236,     // vec4f: blur, run, boost, distortion
  airstream: 240,  // vec4f: pressure, burst, airX, airY
  sight: 244,      // vec4f: visibility / sightline parameters
  optics: 248,     // vec4f: forms, transfer, virtualGround, worldGI
  surfaceFX: 252,  // vec4f: parallax, layers, localShadows, reserved
});

export const viewHeader = /* wgsl */ `
struct View {
  vp: mat4x4f, invVP: mat4x4f, prevVP: mat4x4f,
  view: mat4x4f, proj: mat4x4f, invProj: mat4x4f,
  shadow0: mat4x4f, shadow1: mat4x4f, shadow2: mat4x4f,
  eye: vec4f, sun: vec4f, key: vec4f, sky: vec4f,
  bounce: vec4f, haze: vec4f, screen: vec4f, clock: vec4f,
  jitter: vec4f, clip: vec4f, flags: vec4f, post: vec4f,
  sweep: array<vec4f, 6>, posts: array<vec4f, 2>,
  weather: vec4f, rainTile: vec4f, lens: vec4f, travel: vec4f, airstream: vec4f, sight: vec4f, optics: vec4f, surfaceFX: vec4f,
}
@group(0) @binding(0) var<uniform> frame: View;
// eye.xyz (m), sun.xyz unit direction TO sun, key/sky/bounce.rgb linear.
// haze.rgb mist, haze.w density. screen.xy pixels, zw reciprocal.
// clock = (seconds, night 0..1, evening 0..1, frameIndex).
// jitter.xy current, zw previous (in UV units); clip = near,far,dt,historyOK.
`;

export const surfaceHeader = /* wgsl */ `
struct SurfaceIn {
  world: vec3f,
  normal: vec3f,
  local: vec3f,
  localNormal: vec3f,
  dim: vec3f,
  uv: vec2f,
  instanceColor: vec3f,
  vertexColor: vec4f,
  finish: vec4f,
}
struct Surface {
  albedo: vec3f,
  roughness: f32,
  normal: vec3f,
  metallic: f32,
  emission: vec3f,
  ao: f32,
  alpha: f32,
  kind: f32,
}
// Normal is in world space. albedo/roughness/metallic/ao are linear [0..1].
// emission RGB in linear HDR. alpha<0.001 is clipped. kind=0 standard,
// 1 leaf, 2 glass, 3 unlit, 4 water, 5 cloth, 6 paint/clearcoat.
// 7 earth, 8 mirror, 9 glazed elevation. Round kind to recover the ID.
// 10 opaque elevations, 11 coastal curtain wall (glass response in SSR).
// Bits 0..3 of the rounded value are the ID. Bits 4..6 store the return
// from a neighbouring occluder (0 = open sky, 7 = fully blocked).
struct Material {
  tint: vec4f, light: vec4f, pbr: vec4f, features: vec4f,
  extra: array<vec4f, 4>,
}
@group(1) @binding(0) var<uniform> mat: Material;
@group(1) @binding(1) var tex0: texture_2d<f32>;
@group(1) @binding(2) var tex1: texture_2d<f32>;
@group(1) @binding(3) var tex2: texture_2d<f32>;
@group(1) @binding(4) var tex3: texture_2d<f32>;
@group(1) @binding(5) var rep: sampler;
@group(1) @binding(6) var edge: sampler;
@group(1) @binding(8) var imprint: texture_2d<f32>;
fn newSurface(i: SurfaceIn) -> Surface {
  return Surface(
    i.instanceColor * i.vertexColor.rgb * mat.tint.rgb,
    mat.pbr.x,
    normalize(i.normal),
    mat.pbr.y,
    mat.light.rgb,
    1.,
    mat.tint.a * i.vertexColor.a,
    0.
  );
}
`;

export const shelterWGSL = /* wgsl */ `
fn shelterHeight(p: vec2f) -> f32 {
  let q = vec2i(floor((p - frame.rainTile.xy) * 4.));
  if (any(q < vec2i(0)) || any(q > vec2i(255))) { return -12.; }
  return f32(textureLoad(roofs, q, 0).x) / 256. - 12.;
}
`;

/**
 * WGSL helper: convert clip-space XY (NDC) to texture UV coordinates (top-left origin).
 */
export const clipUV = /* wgsl */ `
fn clipUV(clipXY: vec2f) -> vec2f {
  return vec2f(clipXY.x * 0.5 + 0.5, 0.5 - clipXY.y * 0.5);
}
`;

/**
 * WGSL helper: reconstruct world-space position from UV and Reverse-Z depth using frame.invVP.
 */
export const unproject = /* wgsl */ `
fn unproject(uv: vec2f, depth: f32) -> vec3f {
  let ndc = vec4f(uv.x * 2. - 1., 1. - uv.y * 2., depth, 1.);
  let world = frame.invVP * ndc;
  return world.xyz / max(abs(world.w), 1e-6);
}
`;

/**
 * Extract 16 floats from a Three Matrix4 or array-like into the destination buffer.
 */
function writeMat4(target, offset, mat) {
  if (!mat) {
    target.fill(0, offset, offset + 16);
    return;
  }
  if (typeof mat.toArray === 'function') {
    mat.toArray(target, offset);
  } else if (mat.elements) {
    for (let i = 0; i < 16; i += 1) target[offset + i] = mat.elements[i];
  } else {
    for (let i = 0; i < 16; i += 1) target[offset + i] = mat[i] ?? 0;
  }
}

function writeRGB(target, offset, color) {
  if (!color) {
    target[offset] = 0;
    target[offset + 1] = 0;
    target[offset + 2] = 0;
    return;
  }
  if (typeof color.r === 'number') {
    target[offset] = color.r;
    target[offset + 1] = color.g;
    target[offset + 2] = color.b;
  } else if (typeof color.x === 'number') {
    target[offset] = color.x;
    target[offset + 1] = color.y;
    target[offset + 2] = color.z;
  } else {
    target[offset] = color[0] ?? 0;
    target[offset + 1] = color[1] ?? 0;
    target[offset + 2] = color[2] ?? 0;
  }
}

function writeXYZ(target, offset, v) {
  if (!v) {
    target[offset] = 0;
    target[offset + 1] = 0;
    target[offset + 2] = 0;
    return;
  }
  if (typeof v.x === 'number') {
    target[offset] = v.x;
    target[offset + 1] = v.y;
    target[offset + 2] = v.z;
  } else {
    target[offset] = v[0] ?? 0;
    target[offset + 1] = v[1] ?? 0;
    target[offset + 2] = v[2] ?? 0;
  }
}

function writeVec4(target, offset, a, b, c, d) {
  target[offset] = a;
  target[offset + 1] = b;
  target[offset + 2] = c;
  target[offset + 3] = d;
}

/**
 * Strongly typed writer over the 256-float WGSL `View` uniform buffer.
 * Eliminates raw magic array indices across the engine.
 */
export class FrameUniformWriter {
  /**
   * @param {Float32Array} [data]
   */
  constructor(data = new Float32Array(frameFloats)) {
    if (!(data instanceof Float32Array) || data.length < frameFloats) {
      throw new RangeError(
        `FrameUniformWriter requires a Float32Array of at least ${frameFloats} floats`
      );
    }
    this.data = data;
  }

  get buffer() {
    return this.data;
  }

  get byteLength() {
    return frameFloats * 4;
  }

  setViewMatrices({ vp, invVP, prevVP, view, proj, invProj }) {
    writeMat4(this.data, VIEW_OFFSETS.vp, vp);
    writeMat4(this.data, VIEW_OFFSETS.invVP, invVP);
    writeMat4(this.data, VIEW_OFFSETS.prevVP, prevVP);
    writeMat4(this.data, VIEW_OFFSETS.view, view);
    writeMat4(this.data, VIEW_OFFSETS.proj, proj);
    writeMat4(this.data, VIEW_OFFSETS.invProj, invProj);
    return this;
  }

  setShadowCascades(cascades) {
    writeMat4(this.data, VIEW_OFFSETS.shadow0, cascades?.[0]);
    writeMat4(this.data, VIEW_OFFSETS.shadow1, cascades?.[1]);
    writeMat4(this.data, VIEW_OFFSETS.shadow2, cascades?.[2]);
    return this;
  }

  setEye(position, airDensity = 1) {
    writeXYZ(this.data, VIEW_OFFSETS.eye, position);
    this.data[VIEW_OFFSETS.eye + 3] = airDensity;
    return this;
  }

  setSun(direction, bloomStrength = 0.24) {
    writeXYZ(this.data, VIEW_OFFSETS.sun, direction);
    this.data[VIEW_OFFSETS.sun + 3] = bloomStrength;
    return this;
  }

  setKeyLight(color, adapt = 1) {
    writeRGB(this.data, VIEW_OFFSETS.key, color);
    this.data[VIEW_OFFSETS.key + 3] = adapt;
    return this;
  }

  setSkyAmbient(color, colorGrade = 1) {
    writeRGB(this.data, VIEW_OFFSETS.sky, color);
    this.data[VIEW_OFFSETS.sky + 3] = colorGrade;
    return this;
  }

  setBounceAmbient(color, sharpen = 0.21) {
    writeRGB(this.data, VIEW_OFFSETS.bounce, color);
    this.data[VIEW_OFFSETS.bounce + 3] = sharpen;
    return this;
  }

  setHaze(color, density = 0) {
    writeRGB(this.data, VIEW_OFFSETS.haze, color);
    this.data[VIEW_OFFSETS.haze + 3] = density;
    return this;
  }

  setScreen(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    writeVec4(this.data, VIEW_OFFSETS.screen, w, h, 1 / w, 1 / h);
    return this;
  }

  setClock(seconds, night, evening, frameIndex) {
    writeVec4(this.data, VIEW_OFFSETS.clock, seconds, night, evening, frameIndex);
    return this;
  }

  setJitter(currX, currY, prevX, prevY) {
    writeVec4(this.data, VIEW_OFFSETS.jitter, currX, currY, prevX, prevY);
    return this;
  }

  setClip(near, far, dt, historyOk) {
    writeVec4(this.data, VIEW_OFFSETS.clip, near, far, dt, historyOk ? 1 : 0);
    return this;
  }

  setFlags(wet, shadows, ao, gi) {
    writeVec4(this.data, VIEW_OFFSETS.flags, wet, shadows ? 1 : 0, ao ? 1 : 0, gi ? 1 : 0);
    return this;
  }

  setWetness(wet) {
    this.data[VIEW_OFFSETS.flags] = wet;
    return this;
  }

  setPost(exposure, reflections, bloom, debug = 0) {
    writeVec4(this.data, VIEW_OFFSETS.post, exposure, reflections ? 1 : 0, bloom ? 1 : 0, debug);
    return this;
  }

  clearSweep() {
    this.data.fill(0, VIEW_OFFSETS.sweep, VIEW_OFFSETS.sweep + 24);
    return this;
  }

  /**
   * Shift the current 3 capsules (192..203) into the previous slots (204..215).
   */
  rotateSweepHistory() {
    this.data.copyWithin(VIEW_OFFSETS.sweep + 12, VIEW_OFFSETS.sweep, VIEW_OFFSETS.sweep + 12);
    return this;
  }

  /**
   * Copy current 3 capsules to previous slots to suppress velocity spikes on discontinuity.
   */
  snapSweepHistory() {
    this.data.copyWithin(VIEW_OFFSETS.sweep + 12, VIEW_OFFSETS.sweep, VIEW_OFFSETS.sweep + 12);
    return this;
  }

  setSweepCapsule(slotIndex, x, y, z, radius) {
    const base = VIEW_OFFSETS.sweep + slotIndex * 4;
    writeVec4(this.data, base, x, y, z, radius);
    return this;
  }

  getSweepCapsule(slotIndex) {
    const base = VIEW_OFFSETS.sweep + slotIndex * 4;
    return [
      this.data[base],
      this.data[base + 1],
      this.data[base + 2],
      this.data[base + 3],
    ];
  }

  setPosts(values) {
    const off = VIEW_OFFSETS.posts;
    if (!values) {
      this.data.fill(0, off, off + 8);
      return this;
    }
    for (let i = 0; i < 8; i += 1) this.data[off + i] = values[i] ?? 0;
    return this;
  }

  setWeather(rain, wet, cloud, umbrella = 0) {
    writeVec4(this.data, VIEW_OFFSETS.weather, rain, wet, cloud, umbrella);
    return this;
  }

  setRainTile(originX, originZ, shelterHeight, covered = false) {
    writeVec4(this.data, VIEW_OFFSETS.rainTile, originX, originZ, shelterHeight, covered ? 1 : 0);
    return this;
  }

  clearWeather() {
    this.data.fill(0, VIEW_OFFSETS.weather, VIEW_OFFSETS.weather + 8);
    return this;
  }

  setLens(values) {
    const off = VIEW_OFFSETS.lens;
    if (!values) {
      this.data.fill(0, off, off + 4);
      return this;
    }
    for (let i = 0; i < 4; i += 1) this.data[off + i] = values[i] ?? 0;
    return this;
  }

  setTravel(blur = 0, run = 0, boost = 0, distortion = false) {
    writeVec4(this.data, VIEW_OFFSETS.travel, blur, run, boost, distortion ? 1 : 0);
    return this;
  }

  setAirstream(pressure = 0, burst = 0, airX = 0, airY = 0) {
    writeVec4(this.data, VIEW_OFFSETS.airstream, pressure, burst, airX, airY);
    return this;
  }

  setSight(values) {
    const off = VIEW_OFFSETS.sight;
    if (!values) {
      this.data.fill(0, off, off + 4);
      return this;
    }
    if (typeof values.toArray === 'function') {
      values.toArray(this.data, off);
    } else {
      for (let i = 0; i < 4; i += 1) this.data[off + i] = values[i] ?? 0;
    }
    return this;
  }

  setOptics(forms = true, transfer = true, virtualGround = true, worldGI = true) {
    writeVec4(
      this.data,
      VIEW_OFFSETS.optics,
      forms ? 1 : 0,
      transfer ? 1 : 0,
      virtualGround ? 1 : 0,
      worldGI ? 1 : 0
    );
    return this;
  }

  setSurfaceFX(parallax = true, layers = true, localShadows = true) {
    writeVec4(this.data, VIEW_OFFSETS.surfaceFX, +!!parallax, +!!layers, +!!localShadows, 0);
    return this;
  }

  /**
   * Apply cloud cover attenuation across key, sky, bounce, and haze channels
   * matching the exact 17.0 atmospheric dimming model.
   */
  applyCloudDimming(cloudCover, { night = false, evening = false } = {}) {
    if (cloudCover <= 0.001) return this;
    const clouded = night
      ? [0.033, 0.066, 0.134]
      : evening
        ? [0.346, 0.322, 0.427]
        : [0.436, 0.555, 0.693];
    const keyFactor = 1 - cloudCover * (night ? 0.48 : 0.815);
    const skyFactor = 1 - cloudCover * (night ? 0.133 : 0.163);
    const bounceFactor = 1 - cloudCover * 0.194;
    for (let i = 0; i < 3; i += 1) {
      this.data[VIEW_OFFSETS.key + i] *= keyFactor;
      this.data[VIEW_OFFSETS.sky + i] *= skyFactor;
      this.data[VIEW_OFFSETS.bounce + i] *= bounceFactor;
      const hazeIdx = VIEW_OFFSETS.haze + i;
      this.data[hazeIdx] += (clouded[i] - this.data[hazeIdx]) * cloudCover;
    }
    this.data[VIEW_OFFSETS.haze + 3] *= 1 + cloudCover * 1.445;
    return this;
  }
}
