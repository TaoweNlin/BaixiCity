/**
 * Decoupled FrameState for ArcForge 2.0.
 * Extracted from lab17-i18n/renderer/native/frame.js with zero dependencies on
 * pipeline/sky-state.js, pipeline/finish.js, or cam.userData.bx* slots.
 * Uses explicit WeatherState, LensState, and GradeState structs while preserving
 * exact Reverse-Z, Halton(2,3) TAA jitter, CSM cascade texel-snapping, previous-frame
 * motion matrix, capsule trailing pressure, and 256-float FrameUniformWriter packing.
 */

import { FrameUniformWriter, frameFloats, upload } from '@arcforge2/gpu';

export const DEFAULT_GRADES = Object.freeze({
  day: Object.freeze({
    index: 1,
    sun: Object.freeze([-0.365, 0.807, 1]),
    fog: 0x98caeb,
    density: 0.00456,
    key: Object.freeze([0xfff0d2, 4.87]),
    sky: Object.freeze([0.42, 0.65, 1.06]),
    bounce: Object.freeze([0.277, 0.23, 0.203]),
    defaultWet: 0.114,
  }),
  gold: Object.freeze({
    index: 0,
    sun: Object.freeze([1, 0.201, 0.102]),
    fog: 0xe2b4a8,
    density: 0.00521,
    key: Object.freeze([0xffbb7d, 5.36]),
    sky: Object.freeze([0.4, 0.465, 0.86]),
    bounce: Object.freeze([0.387, 0.208, 0.151]),
    defaultWet: 0.194,
  }),
  night: Object.freeze({
    index: 2,
    sun: Object.freeze([-0.5, 0.585, -0.72]),
    fog: 0x374979,
    density: 0.00564,
    key: Object.freeze([0x8aaeff, 0.974]),
    sky: Object.freeze([0.122, 0.312, 0.413]),
    bounce: Object.freeze([0.068, 0.098, 0.154]),
    defaultWet: 0.64,
  }),
});

export function gradeNameOf(mode) {
  if (mode === 2 || mode === 'gold') return 'gold';
  if (mode === true || mode === 1 || mode === 'night') return 'night';
  return 'day';
}

export function createWeatherState(overrides = {}) {
  return {
    cloudCover: overrides.cloudCover ?? 0,
    rainIntensity: overrides.rainIntensity ?? 0,
    wetness: overrides.wetness ?? 0,
    windSpeed: overrides.windSpeed ?? 0,
    windDirXZ: overrides.windDirXZ ? [overrides.windDirXZ[0], overrides.windDirXZ[1]] : [1, 0],
    umbrellaActive: overrides.umbrellaActive ?? 0,
    covered: Boolean(overrides.covered),
    shelterTileOrigin: overrides.shelterTileOrigin
      ? [overrides.shelterTileOrigin[0], overrides.shelterTileOrigin[1]]
      : [0, 0],
    shelterHeight: overrides.shelterHeight ?? 0,
    shelterTexture: overrides.shelterTexture ?? null,
  };
}

export function createLensState(overrides = {}) {
  return {
    scopeActive: Boolean(overrides.scopeActive),
    params: overrides.params ? Float32Array.from(overrides.params) : new Float32Array(4),
    posts: overrides.posts ? Float32Array.from(overrides.posts) : null,
    sight: overrides.sight ? Float32Array.from(overrides.sight) : null,
    blur: overrides.blur ?? 0,
    run: overrides.run ?? 0,
    boost: overrides.boost ?? 0,
    distortion: Boolean(overrides.distortion),
    pressure: overrides.pressure ?? 0,
    burst: overrides.burst ?? 0,
    airX: overrides.airX ?? 0,
    airY: overrides.airY ?? 0,
  };
}

// Column-major 4x4 matrix math (matches Three.js Matrix4 and WGSL mat4x4f layout).
const REVERSE_Z = new Float32Array([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, -0.5, 0,
  0, 0, 0.5, 1,
]);

function mat4Identity(out = new Float32Array(16)) {
  out.fill(0);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

function mat4Multiply(out, a, b) {
  const r = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    r[col * 4]     = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    r[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    r[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    r[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  out.set(r);
  return out;
}

function mat4Invert(out, m) {
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) {
    return mat4Identity(out);
  }
  det = 1 / det;

  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

function mat4OrthoWebGPU(left, right, bottom, top, near, far) {
  const out = new Float32Array(16);
  const w = 1 / (right - left);
  const h = 1 / (top - bottom);
  const p = 1 / (far - near);
  out[0] = 2 * w;
  out[5] = 2 * h;
  out[10] = -p;
  out[12] = -(right + left) * w;
  out[13] = -(top + bottom) * h;
  out[14] = -near * p;
  out[15] = 1;
  return out;
}

function mat4LookAtView(eye, target, up = [0, 1, 0]) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz);
  if (len < 1e-8) {
    zx = 0;
    zy = 0;
    zz = 1;
  } else {
    zx /= len;
    zy /= len;
    zz /= len;
  }

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz);
  if (len < 1e-8) {
    xx = 1;
    xy = 0;
    xz = 0;
  } else {
    xx /= len;
    xy /= len;
    xz /= len;
  }

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx;  out[4] = xy;  out[8]  = xz;  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[1] = yx;  out[5] = yy;  out[9]  = yz;  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[2] = zx;  out[6] = zy;  out[10] = zz;  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[3] = 0;   out[7] = 0;   out[11] = 0;   out[15] = 1;
  return out;
}

function readMat4(src, out = new Float32Array(16)) {
  if (!src) return mat4Identity(out);
  if (src.elements) {
    for (let i = 0; i < 16; i += 1) out[i] = src.elements[i];
    return out;
  }
  for (let i = 0; i < 16; i += 1) out[i] = src[i] ?? 0;
  return out;
}

function hexToLinearRgb(hex) {
  const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}

function normalizeVec3(v) {
  const len = Math.max(1e-8, Math.hypot(v[0], v[1], v[2]));
  return [v[0] / len, v[1] / len, v[2] / len];
}

function halton(index, base) {
  let result = 0;
  let f = 1 / base;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    result += (i % base) * f;
    f /= base;
  }
  return result;
}

/**
 * Compute a world-texel-snapped orthographic directional shadow cascade matrix (normal Z: 0..1).
 */
export function makeShadowMatrix(direction, focus, size, resolution) {
  const radius = size * 0.5;
  const dir = normalizeVec3(Array.isArray(direction) ? direction : [direction.x, direction.y, direction.z]);
  const tgt = Array.isArray(focus) ? focus : [focus.x, focus.y, focus.z];
  const eye = [tgt[0] + dir[0] * 249, tgt[1] + dir[1] * 249, tgt[2] + dir[2] * 249];

  const view = mat4LookAtView(eye, tgt, [0, 1, 0]);
  const texel = resolution / size;
  view[12] = Math.round(view[12] * texel) / texel;
  view[13] = Math.round(view[13] * texel) / texel;

  const proj = mat4OrthoWebGPU(-radius, radius, -radius, radius, 1, 521);
  return mat4Multiply(new Float32Array(16), proj, view);
}

/**
 * Extract 6 normalized frustum planes from a WebGPU clip matrix (Reverse-Z or normal Z).
 */
export function extractFrustumPlanes(vp) {
  const m = vp.elements ?? vp;
  const result = new Float32Array(24);
  for (let i = 0; i < 6; i += 1) {
    const j = i >> 1;
    const s = i % 2 === 0 ? 1 : -1;
    const x = 4 * i;
    const base = i === 4 ? 0 : 1;
    for (let k = 0; k < 4; k += 1) {
      result[x + k] = m[4 * k + 3] * base + s * m[4 * k + j];
    }
    const invLen = 1 / Math.max(1e-11, Math.hypot(result[x], result[x + 1], result[x + 2]));
    for (let k = 0; k < 4; k += 1) result[x + k] *= invLen;
  }
  return result;
}

export class FrameState {
  /**
   * @param {GPUDevice | null} device
   * @param {object} cam - Three.js PerspectiveCamera or duck-typed camera object
   * @param {object} [settings={}]
   * @param {string} [quality='high']
   * @param {{ grades?: Record<string, object>, resources?: import('@arcforge2/gpu').ResourceTracker | null }} [opts={}]
   */
  constructor(device, cam, settings = {}, quality = 'high', opts = {}) {
    this.device = device;
    this.d = device;
    this.camera = cam;
    this.cam = cam;
    this.settings = settings;
    this.quality = quality;
    this.grades = opts.grades ?? DEFAULT_GRADES;
    this.resources = opts.resources ?? null;

    this.writer = new FrameUniformWriter();
    this.data = this.writer.data;
    this.uniform = device ? upload(device, 'frame/view-uniform', frameFloats * 4) : null;
    if (this.uniform && this.resources) {
      this.resources.track('buffer', this.uniform, frameFloats * 4, 'persistent', 'frame/view-uniform');
    }

    this.vp = mat4Identity();
    this.invVP = mat4Identity();
    this.prevVP = mat4Identity();
    this.view = mat4Identity();
    this.proj = mat4Identity();
    this.invProj = mat4Identity();
    this.cascades = [mat4Identity(), mat4Identity(), mat4Identity()];
    this.planes = [];

    this.eye = [0, 0, 0];
    this.axis = [0, 0, -1];
    this.sun = [0, 1, 0];
    this.key = [1, 1, 1];
    this.sky = [0.42, 0.65, 1.06];
    this.bounce = [0.277, 0.23, 0.203];
    this.fog = [0.5, 0.7, 0.9];
    this.density = 0.00456;
    this.defaultWet = 0.114;

    this.weather = createWeatherState();
    this.lens = createLensState();

    this.frameIndex = 0;
    this.time = 0;
    this.dt = 0;
    this.width = 1;
    this.height = 1;
    this.night = 0;
    this.evening = 0;
    this.grade = 'day';
    this.history = false;
    this.jitter = [0, 0];
    this.previousJitter = [0, 0];
    this.lastFov = undefined;
    this.lastFar = undefined;

    this.switchTime('day');
  }

  switchTime(mode) {
    const name = gradeNameOf(mode);
    const g = this.grades[name] ?? DEFAULT_GRADES.day;
    this.grade = name;
    this.sun = normalizeVec3(g.sun);
    const keyRgb = Array.isArray(g.key[0]) ? g.key[0] : hexToLinearRgb(g.key[0]);
    const keyIntensity = g.key[1] ?? 1;
    this.key = [keyRgb[0] * keyIntensity, keyRgb[1] * keyIntensity, keyRgb[2] * keyIntensity];
    this.sky = [...g.sky];
    this.bounce = [...g.bounce];
    this.fog = Array.isArray(g.fog) ? [...g.fog] : hexToLinearRgb(g.fog);
    this.density = g.density;
    this.defaultWet = g.defaultWet ?? 0.114;
    this.night = name === 'night' ? 1 : 0;
    this.evening = name === 'gold' ? 1 : 0;
    this.history = false;
    return name;
  }

  setWeather(weatherState) {
    this.weather = createWeatherState({ ...this.weather, ...weatherState });
    return this;
  }

  setLens(lensState) {
    this.lens = createLensState({ ...this.lens, ...lensState });
    return this;
  }

  reset() {
    this.history = false;
  }

  _readCameraState() {
    const cam = this.cam;
    cam?.updateMatrixWorld?.(true);

    const worldMat = readMat4(cam?.matrixWorld);
    const eye = [worldMat[12], worldMat[13], worldMat[14]];

    // Forward axis is -Z in camera local space (column 2 negated).
    let dir;
    if (typeof cam?.getWorldDirection === 'function') {
      const tmp = { x: 0, y: 0, z: -1 };
      const out = cam.getWorldDirection(tmp);
      dir = out ? [out.x, out.y, out.z] : [-worldMat[8], -worldMat[9], -worldMat[10]];
    } else {
      dir = [-worldMat[8], -worldMat[9], -worldMat[10]];
    }
    dir = normalizeVec3(dir);

    const view = cam?.matrixWorldInverse
      ? readMat4(cam.matrixWorldInverse)
      : mat4Invert(new Float32Array(16), worldMat);
    const rawProj = readMat4(cam?.projectionMatrix);

    return {
      eye,
      dir,
      view,
      rawProj,
      near: cam?.near ?? 0.1,
      far: cam?.far ?? 10000,
      fov: cam?.fov ?? 54,
    };
  }

  prepare(width, height, clock, shadowSize = 1024, actor = null) {
    const t = this.settings;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dt = Math.min(0.117, Math.max(0, clock - this.time));
    this.time = clock;

    const camState = this._readCameraState();
    const prevAxis = this.axis;
    this.axis = camState.dir;

    const dx = camState.eye[0] - this.eye[0];
    const dy = camState.eye[1] - this.eye[1];
    const dz = camState.eye[2] - this.eye[2];
    const distSq = dx * dx + dy * dy + dz * dz;
    const maxMove = Math.max(4.2, (actor?.status === 'air' ? 108 : 45) * this.dt);
    const dot = prevAxis[0] * camState.dir[0] + prevAxis[1] * camState.dir[1] + prevAxis[2] * camState.dir[2];

    const teleported =
      camState.far !== this.lastFar ||
      distSq > maxMove * maxMove ||
      dot < 0.841 ||
      Math.abs(camState.fov - (this.lastFov ?? camState.fov)) > 1.9;
    if (teleported) this.history = false;

    this.lastFov = camState.fov;
    this.lastFar = camState.far;

    this.prevVP.set(this.vp);
    this.previousJitter = [this.jitter[0], this.jitter[1]];
    this.eye = camState.eye;

    mat4Multiply(this.proj, REVERSE_Z, camState.rawProj);
    const sampleIndex = (this.frameIndex % 16) + 1;
    if (t.taa && (t.debug ?? 0) === 0) {
      this.jitter = [
        (halton(sampleIndex, 2) - 0.5) / this.width,
        (halton(sampleIndex, 3) - 0.5) / this.height,
      ];
    } else {
      this.jitter = [0, 0];
    }
    this.proj[8] -= 2 * this.jitter[0];
    this.proj[9] += 2 * this.jitter[1];

    this.view.set(camState.view);
    mat4Multiply(this.vp, this.proj, this.view);
    mat4Invert(this.invVP, this.vp);
    mat4Invert(this.invProj, this.proj);

    if (!this.history) {
      this.prevVP.set(this.vp);
      this.previousJitter = [this.jitter[0], this.jitter[1]];
    }

    const offsetAxis = [this.axis[0], this.axis[1] * 0.22, this.axis[2]];
    const widths = t.shadowWidths ?? [24, 84, 292];
    this.cascades = widths.slice(0, 3).map((cascadeWidth, idx) => {
      const shift = cascadeWidth * (idx === 0 ? 0.223 : 0.268);
      const focus = [
        this.eye[0] + offsetAxis[0] * shift,
        this.eye[1] + offsetAxis[1] * shift,
        this.eye[2] + offsetAxis[2] * shift,
      ];
      return makeShadowMatrix(this.sun, focus, cascadeWidth, shadowSize);
    });
    this.planes = [this.vp, ...this.cascades].map(extractFrustumPlanes);

    const wthr = this.weather;
    const lens = this.lens;
    const hazeDensity = this.density * (lens.scopeActive ? 0.608 : 1);

    this.writer
      .setViewMatrices({
        vp: this.vp,
        invVP: this.invVP,
        prevVP: this.prevVP,
        view: this.view,
        proj: this.proj,
        invProj: this.invProj,
      })
      .setShadowCascades(this.cascades)
      .setEye(this.eye, t.volume ? (t.airDensity ?? 1) : 0)
      .setSun(this.sun, t.bloomStrength ?? 0.24)
      .setKeyLight(this.key, t.adapt == null ? 1 : +Boolean(t.adapt))
      .setSkyAmbient(this.sky, t.color ?? 1)
      .setBounceAmbient(this.bounce, t.sharpen ?? 0.21)
      .setHaze(this.fog, hazeDensity)
      .setScreen(this.width, this.height)
      .setClock(clock, this.night, this.evening, this.frameIndex)
      .setJitter(this.jitter[0], this.jitter[1], this.previousJitter[0], this.previousJitter[1])
      .setClip(camState.near, camState.far, this.dt, this.history)
      .setFlags(t.wet ?? this.defaultWet, t.shadows, t.ao, t.gi)
      .setPost(t.exposure ?? 1, t.reflections, t.bloom, t.debug ?? 0)
      .setPosts(lens.posts)
      .setLens(lens.params)
      .setTravel(lens.blur, lens.run, lens.boost, lens.distortion)
      .setAirstream(lens.pressure, lens.burst, lens.airX, lens.airY)
      .setSight(lens.sight)
      .setOptics(
        t.forms !== false,
        t.transfer !== false,
        t.virtualGround !== false,
        t.worldGI !== false
      )
      .setSurfaceFX(t.parallax !== false, t.layers !== false, t.localShadows !== false && !!t.shadows);

    this._updatePressure(actor);

    if (wthr) {
      const heightOffset = actor?.pilot ? 1.713 : actor?.cabin ? 2.27 : wthr.shelterHeight;
      this.writer
        .setWeather(wthr.rainIntensity, wthr.wetness, wthr.cloudCover, wthr.umbrellaActive)
        .setRainTile(wthr.shelterTileOrigin[0], wthr.shelterTileOrigin[1], heightOffset, wthr.covered);
      if (wthr.wetness > 0) {
        const baseWet = this.writer.data[184];
        this.writer.setWetness(baseWet + (1 - baseWet) * (wthr.wetness * 0.93));
      }
      if (wthr.cloudCover > 0.001) {
        this.writer.applyCloudDimming(wthr.cloudCover, {
          night: Boolean(this.night),
          evening: Boolean(this.evening),
        });
      }
    } else {
      this.writer.clearWeather();
    }

    if (this.device && this.uniform) {
      this.device.queue.writeBuffer(this.uniform, 0, this.writer.data);
    }
  }

  _updatePressure(actor) {
    if (!actor || !Number.isFinite(actor.x) || !Number.isFinite(actor.z)) {
      this.writer.clearSweep();
      return;
    }
    const driving = actor.status === 'drive';
    const ride = actor.status === 'ride';
    const head = driving ? 1.383 : ride ? 0.489 : 0.064;
    const width = driving ? 1.215 : ride ? 0.708 : 0.52;
    const yaw = actor.yaw ?? 0;
    const sx = Math.sin(yaw) * head;
    const sz = Math.cos(yaw) * head;
    const x = actor.x + sx;
    const y = actor.y ?? 0;
    const z = actor.z + sz;

    const prevHead = this.writer.getSweepCapsule(0);
    const dx = x - prevHead[0];
    const dz = z - prevHead[2];
    const discontinuity =
      !this.history || prevHead[3] !== Math.fround(width) || dx * dx + dz * dz > 7.2;

    this.writer.rotateSweepHistory();
    this.writer.setSweepCapsule(0, x, y, z, width);

    const trailing = discontinuity ? 1 : 1 - Math.exp(-this.dt * (driving ? 8.16 : 10.32));
    const fade = discontinuity ? 1 : 1 - Math.exp(-this.dt * (driving ? 4.871 : 6.219));

    const prevMid = this.writer.getSweepCapsule(1);
    const midX = prevMid[0] + (actor.x - sx - prevMid[0]) * trailing;
    const midY = prevMid[1] + (y - prevMid[1]) * trailing;
    const midZ = prevMid[2] + (actor.z - sz - prevMid[2]) * trailing;
    this.writer.setSweepCapsule(1, midX, midY, midZ, width * 0.946);

    const prevTail = this.writer.getSweepCapsule(2);
    const tailX = prevTail[0] + (midX - prevTail[0]) * fade;
    const tailY = prevTail[1] + (midY - prevTail[1]) * fade;
    const tailZ = prevTail[2] + (midZ - prevTail[2]) * fade;
    this.writer.setSweepCapsule(2, tailX, tailY, tailZ, width * 0.731);

    if (discontinuity) {
      this.writer.snapSweepHistory();
    }
  }

  end() {
    this.frameIndex += 1;
    this.history = true;
  }

  dispose() {
    if (!this.uniform) return;
    if (this.resources) {
      this.resources.release(this.uniform);
    } else {
      this.uniform.destroy?.();
    }
    this.uniform = null;
  }
}
