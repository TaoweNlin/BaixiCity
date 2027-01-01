/**
 * Data-driven runtime VFX descriptor API ready for authoring/sdk-vfx (Wave 2C-2).
 * Pure ESM, deterministic, zero DOM or WebGL dependencies.
 */

import { clamp, lerp } from '@arcforge2/core';

export const FORCE_FIELD_KINDS = Object.freeze([
  'directional',
  'radial',
  'vortex',
  'curl',
  'drag',
]);

export const VFX_TRACK_KINDS = Object.freeze([
  'emitter',
  'trail',
  'forceField',
  'paramCurve',
  'event',
]);

/**
 * Evaluate a piecewise-linear or smoothstepped scalar keyframe curve.
 * Keyframes are `{ t: number, v: number, interp?: 'linear' | 'smooth' | 'step' }[]`.
 * @param {ReadonlyArray<{ t: number, v: number, interp?: string }>} keyframes
 * @param {number} t
 * @param {number} [fallback=0]
 * @returns {number}
 */
export function evaluateCurve(keyframes, t, fallback = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return fallback;
  if (keyframes.length === 1 || t <= keyframes[0].t) return keyframes[0].v;
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      if (a.interp === 'step' || b.t <= a.t) return a.v;
      const u = clamp((t - a.t) / (b.t - a.t), 0, 1);
      const k = a.interp === 'smooth' ? u * u * (3 - 2 * u) : u;
      return lerp(a.v, b.v, k);
    }
  }
  return last.v;
}

/**
 * Normalize an EmitterConfig descriptor with safe defaults.
 * @param {Partial<import('./index.d.ts').EmitterConfig>} raw
 * @returns {import('./index.d.ts').EmitterConfig}
 */
export function normalizeEmitterConfig(raw = {}) {
  return {
    id: String(raw.id ?? 'emitter'),
    kind: Number.isFinite(raw.kind) ? Math.max(0, Math.min(9, raw.kind | 0)) : 0,
    rate: Number.isFinite(raw.rate) ? Math.max(0, raw.rate) : 0,
    burst: Number.isFinite(raw.burst) ? Math.max(0, raw.burst | 0) : 0,
    life: Array.isArray(raw.life) ? [Number(raw.life[0]) || 0.2, Number(raw.life[1]) || 0.5] : [0.25, 0.5],
    size: Array.isArray(raw.size) ? [Number(raw.size[0]) || 0.05, Number(raw.size[1]) || 0.1] : [0.06, 0.12],
    aspect: Number.isFinite(raw.aspect) ? Math.max(0.01, raw.aspect) : 1,
    speed: Array.isArray(raw.speed) ? [Number(raw.speed[0]) || 1, Number(raw.speed[1]) || 3] : [1.5, 4.0],
    spreadRad: Number.isFinite(raw.spreadRad) ? Math.max(0, raw.spreadRad) : Math.PI,
    direction: Array.isArray(raw.direction) && raw.direction.length === 3
      ? [Number(raw.direction[0]) || 0, Number(raw.direction[1]) || 0, Number(raw.direction[2]) || 0]
      : [0, 1, 0],
    color: Array.isArray(raw.color) && raw.color.length === 3
      ? [Number(raw.color[0]) || 1, Number(raw.color[1]) || 1, Number(raw.color[2]) || 1]
      : [1, 1, 1],
    alpha: Number.isFinite(raw.alpha) ? clamp(raw.alpha, 0, 1) : 1,
    gravity: Number.isFinite(raw.gravity) ? raw.gravity : 9.81,
    drag: Number.isFinite(raw.drag) ? Math.max(0, raw.drag) : 1.95,
    heat: Number.isFinite(raw.heat) ? Math.max(0, raw.heat) : 0,
    swirl: Number.isFinite(raw.swirl) ? Math.max(0, raw.swirl) : 0,
    socket: raw.socket ? {
      bone: String(raw.socket.bone ?? 'root'),
      offset: Array.isArray(raw.socket.offset) && raw.socket.offset.length === 3
        ? [Number(raw.socket.offset[0]) || 0, Number(raw.socket.offset[1]) || 0, Number(raw.socket.offset[2]) || 0]
        : [0, 0, 0],
      followRotation: Boolean(raw.socket.followRotation),
    } : undefined,
    sizeCurve: Array.isArray(raw.sizeCurve) ? raw.sizeCurve.map((k) => ({ ...k })) : undefined,
    alphaCurve: Array.isArray(raw.alphaCurve) ? raw.alphaCurve.map((k) => ({ ...k })) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : undefined,
  };
}

/**
 * Normalize a TrailConfig descriptor for dual-layer analytical slash trails or ribbons.
 * @param {Partial<import('./index.d.ts').TrailConfig>} raw
 * @returns {import('./index.d.ts').TrailConfig}
 */
export function normalizeTrailConfig(raw = {}) {
  return {
    id: String(raw.id ?? 'trail'),
    azimuthDeg: Number.isFinite(raw.azimuthDeg) ? raw.azimuthDeg : 0,
    elevationDeg: Number.isFinite(raw.elevationDeg) ? raw.elevationDeg : 0,
    bankDeg: Number.isFinite(raw.bankDeg) ? raw.bankDeg : 0,
    fromDeg: Number.isFinite(raw.fromDeg) ? raw.fromDeg : -60,
    toDeg: Number.isFinite(raw.toDeg) ? raw.toDeg : 60,
    radius: Number.isFinite(raw.radius) && raw.radius > 0 ? raw.radius : 1.2,
    center: Array.isArray(raw.center) && raw.center.length === 3
      ? [Number(raw.center[0]) || 0, Number(raw.center[1]) || 0, Number(raw.center[2]) || 0]
      : [0, 1.0, 0],
    width: Number.isFinite(raw.width) && raw.width > 0 ? raw.width : 0.25,
    palette: Number.isFinite(raw.palette) ? Math.max(0, Math.min(3, raw.palette | 0)) : 0,
    duration: Number.isFinite(raw.duration) && raw.duration > 0 ? raw.duration : 0.22,
    tailLag: Number.isFinite(raw.tailLag) && raw.tailLag >= 0 ? raw.tailLag : 0.08,
    release: Number.isFinite(raw.release) && raw.release >= 0 ? raw.release : 0.14,
    lead: Number.isFinite(raw.lead) ? raw.lead : 0,
    motes: raw.motes !== false,
    moteDensity: Number.isFinite(raw.moteDensity) ? Math.max(0, raw.moteDensity) : 1,
    refraction: Number.isFinite(raw.refraction) ? Math.max(0, raw.refraction) : 0,
    socket: raw.socket ? {
      bone: String(raw.socket.bone ?? 'root'),
      offset: Array.isArray(raw.socket.offset) && raw.socket.offset.length === 3
        ? [Number(raw.socket.offset[0]) || 0, Number(raw.socket.offset[1]) || 0, Number(raw.socket.offset[2]) || 0]
        : [0, 0, 0],
      followRotation: Boolean(raw.socket.followRotation),
    } : undefined,
  };
}

/**
 * Normalize a ForceFieldConfig descriptor.
 * @param {Partial<import('./index.d.ts').ForceFieldConfig>} raw
 * @returns {import('./index.d.ts').ForceFieldConfig}
 */
export function normalizeForceFieldConfig(raw = {}) {
  const kind = FORCE_FIELD_KINDS.includes(raw.kind) ? raw.kind : 'directional';
  return {
    id: String(raw.id ?? 'force'),
    kind,
    origin: Array.isArray(raw.origin) && raw.origin.length === 3
      ? [Number(raw.origin[0]) || 0, Number(raw.origin[1]) || 0, Number(raw.origin[2]) || 0]
      : [0, 0, 0],
    axis: Array.isArray(raw.axis) && raw.axis.length === 3
      ? [Number(raw.axis[0]) || 0, Number(raw.axis[1]) || 0, Number(raw.axis[2]) || 0]
      : [0, 1, 0],
    strength: Number.isFinite(raw.strength) ? raw.strength : 1,
    radius: Number.isFinite(raw.radius) && raw.radius > 0 ? raw.radius : 10,
    falloff: Number.isFinite(raw.falloff) && raw.falloff >= 0 ? raw.falloff : 1,
    frequency: Number.isFinite(raw.frequency) && raw.frequency > 0 ? raw.frequency : 1,
    phase: Number.isFinite(raw.phase) ? raw.phase : 0,
    enabled: raw.enabled !== false,
  };
}

/**
 * Evaluate a ForceFieldConfig at a world-space point and simulation time.
 * Writes acceleration vector [ax, ay, az] into `out` and returns it.
 * @param {import('./index.d.ts').ForceFieldConfig} field
 * @param {ArrayLike<number>} pos
 * @param {number} time
 * @param {Float32Array | number[]} [out=[0,0,0]]
 * @param {ArrayLike<number>} [velocity]
 * @returns {Float32Array | number[]}
 */
export function sampleForceField(field, pos, time = 0, out = [0, 0, 0], velocity = null) {
  out[0] = 0;
  out[1] = 0;
  out[2] = 0;
  if (!field || field.enabled === false) return out;
  const dx = pos[0] - field.origin[0];
  const dy = pos[1] - field.origin[1];
  const dz = pos[2] - field.origin[2];
  const distSq = dx * dx + dy * dy + dz * dz;
  const r = Math.max(0.0001, field.radius);
  if (field.kind !== 'directional' && field.kind !== 'drag' && distSq > r * r) return out;
  const dist = Math.sqrt(distSq);
  const atten = field.kind === 'directional' || field.kind === 'drag'
    ? 1
    : Math.pow(clamp(1 - dist / r, 0, 1), field.falloff ?? 1);
  const s = field.strength * atten;

  if (field.kind === 'directional') {
    const al = Math.hypot(field.axis[0], field.axis[1], field.axis[2]) || 1;
    out[0] = (field.axis[0] / al) * s;
    out[1] = (field.axis[1] / al) * s;
    out[2] = (field.axis[2] / al) * s;
  } else if (field.kind === 'radial') {
    const inv = dist > 1e-5 ? 1 / dist : 0;
    out[0] = dx * inv * s;
    out[1] = dy * inv * s;
    out[2] = dz * inv * s;
  } else if (field.kind === 'vortex') {
    const al = Math.hypot(field.axis[0], field.axis[1], field.axis[2]) || 1;
    const ax = field.axis[0] / al;
    const ay = field.axis[1] / al;
    const az = field.axis[2] / al;
    // axis x (pos - origin)
    const cx = ay * dz - az * dy;
    const cy = az * dx - ax * dz;
    const cz = ax * dy - ay * dx;
    const cl = Math.hypot(cx, cy, cz) || 1;
    out[0] = (cx / cl) * s;
    out[1] = (cy / cl) * s;
    out[2] = (cz / cl) * s;
  } else if (field.kind === 'curl') {
    const freq = field.frequency ?? 1;
    const phase = field.phase ?? 0;
    const x = pos[0] * freq + 0.71 * time + phase;
    const y = pos[1] * freq - 0.79 * time;
    const z = pos[2] * freq + 0.46 * time - phase;
    out[0] = (-Math.sin(x) * Math.sin(y) - Math.cos(x) * Math.cos(z)) * s;
    out[1] = (-Math.sin(y) * Math.sin(z) - Math.cos(y) * Math.cos(x)) * s;
    out[2] = (-Math.sin(z) * Math.sin(x) - Math.cos(z) * Math.cos(y)) * s;
  } else if (field.kind === 'drag' && velocity) {
    out[0] = -velocity[0] * s;
    out[1] = -velocity[1] * s;
    out[2] = -velocity[2] * s;
  }
  return out;
}

/**
 * Normalize a VfxTimelineTrack descriptor.
 * @param {Partial<import('./index.d.ts').VfxTimelineTrack>} raw
 * @returns {import('./index.d.ts').VfxTimelineTrack}
 */
export function normalizeVfxTimelineTrack(raw = {}) {
  const kind = VFX_TRACK_KINDS.includes(raw.kind) ? raw.kind : 'emitter';
  const clips = Array.isArray(raw.clips)
    ? raw.clips.map((c, idx) => ({
      id: String(c.id ?? `${kind}-${idx}`),
      start: Number.isFinite(c.start) ? c.start : 0,
      end: Number.isFinite(c.end) ? Math.max(c.start ?? 0, c.end) : (c.start ?? 0) + 0.5,
      weight: Number.isFinite(c.weight) ? c.weight : 1,
      payload: c.payload ?? null,
    }))
    : [];
  return {
    id: String(raw.id ?? 'track'),
    kind,
    targetId: raw.targetId ? String(raw.targetId) : undefined,
    clips,
    keyframes: Array.isArray(raw.keyframes) ? raw.keyframes.map((k) => ({ ...k })) : undefined,
    enabled: raw.enabled !== false,
  };
}

/**
 * Sample active clips and curve value on a VfxTimelineTrack at `time`.
 * @param {import('./index.d.ts').VfxTimelineTrack} track
 * @param {number} time
 * @returns {{ activeClips: Array<{ id: string, start: number, end: number, u: number, weight: number, payload: unknown }>, value: number }}
 */
export function sampleTimelineTrack(track, time) {
  if (!track || track.enabled === false) {
    return { activeClips: [], value: 0 };
  }
  const activeClips = [];
  for (const clip of track.clips || []) {
    if (time >= clip.start && time <= clip.end) {
      const span = clip.end - clip.start;
      const u = span > 1e-6 ? clamp((time - clip.start) / span, 0, 1) : 1;
      activeClips.push({
        id: clip.id,
        start: clip.start,
        end: clip.end,
        u,
        weight: clip.weight ?? 1,
        payload: clip.payload ?? null,
      });
    }
  }
  const value = track.keyframes ? evaluateCurve(track.keyframes, time, 0) : (activeClips.length ? 1 : 0);
  return { activeClips, value };
}

/**
 * Validate a VFX runtime descriptor (`emitter`, `trail`, `forceField`, `timeline`).
 * Returns structured diagnostics compatible with @arcforge2/sdk-core envelope conventions.
 * @param {'emitter'|'trail'|'forceField'|'timeline'} kind
 * @param {object} descriptor
 * @returns {{ ok: boolean, errors: Array<{ code: string, path: string, message: string }>, warnings: Array<{ code: string, path: string, message: string }> }}
 */
export function validateVfxDescriptor(kind, descriptor) {
  const errors = [];
  const warnings = [];
  const err = (code, path, message) => errors.push({ code, path, message });
  const warn = (code, path, message) => warnings.push({ code, path, message });

  if (!descriptor || typeof descriptor !== 'object') {
    err('INVALID_TYPE', '$', 'Descriptor must be a non-null object.');
    return { ok: false, errors, warnings };
  }
  if (!descriptor.id || typeof descriptor.id !== 'string') {
    err('MISSING_ID', '$.id', 'Descriptor must have a non-empty string id.');
  }

  if (kind === 'emitter') {
    if (descriptor.kind !== undefined && (!Number.isInteger(descriptor.kind) || descriptor.kind < 0 || descriptor.kind > 9)) {
      err('INVALID_PARTICLE_KIND', '$.kind', 'Emitter particle kind must be an integer in [0, 9].');
    }
    if (descriptor.rate !== undefined && descriptor.rate < 0) {
      err('NEGATIVE_RATE', '$.rate', 'Emitter rate must be >= 0.');
    }
    if (descriptor.burst !== undefined && descriptor.burst < 0) {
      err('NEGATIVE_BURST', '$.burst', 'Emitter burst count must be >= 0.');
    }
    if (Array.isArray(descriptor.life) && descriptor.life[0] > descriptor.life[1]) {
      warn('INVERTED_RANGE', '$.life', 'life[0] exceeds life[1].');
    }
  } else if (kind === 'trail') {
    if (descriptor.radius !== undefined && !(descriptor.radius > 0)) {
      err('INVALID_RADIUS', '$.radius', 'Trail radius must be > 0.');
    }
    if (descriptor.width !== undefined && !(descriptor.width > 0)) {
      err('INVALID_WIDTH', '$.width', 'Trail width must be > 0.');
    }
    if (descriptor.fromDeg !== undefined && descriptor.toDeg !== undefined && descriptor.fromDeg === descriptor.toDeg) {
      err('DEGENERATE_ARC', '$.fromDeg', 'fromDeg and toDeg must differ.');
    }
  } else if (kind === 'forceField') {
    if (descriptor.kind && !FORCE_FIELD_KINDS.includes(descriptor.kind)) {
      err('INVALID_FORCE_KIND', '$.kind', `Force field kind must be one of: ${FORCE_FIELD_KINDS.join(', ')}.`);
    }
    if (descriptor.radius !== undefined && !(descriptor.radius > 0)) {
      err('INVALID_RADIUS', '$.radius', 'Force field radius must be > 0.');
    }
  } else if (kind === 'timeline') {
    if (descriptor.kind && !VFX_TRACK_KINDS.includes(descriptor.kind)) {
      err('INVALID_TRACK_KIND', '$.kind', `Timeline track kind must be one of: ${VFX_TRACK_KINDS.join(', ')}.`);
    }
    if (Array.isArray(descriptor.clips)) {
      descriptor.clips.forEach((c, i) => {
        if (!Number.isFinite(c?.start) || !Number.isFinite(c?.end) || c.end < c.start) {
          err('INVALID_CLIP_SPAN', `$.clips[${i}]`, 'Clip start/end must be finite with end >= start.');
        }
      });
    }
  } else {
    err('UNKNOWN_DESCRIPTOR_KIND', '$', `Unknown VFX descriptor kind: ${kind}.`);
  }

  return { ok: errors.length === 0, errors, warnings };
}
