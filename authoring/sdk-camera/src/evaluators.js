import { Spring, clamp, lerp, smooth, wrap } from '@arcforge2/core';
import { ShoulderCamera, normalizeCollisionProbe } from '@arcforge2/controller';
import { createDefaultLensState, validateLensState } from '@arcforge2/types';

export const DEFAULT_SENSOR_HEIGHT_MM = 24;

export const CAMERA_EASE_MODES = Object.freeze([
  'linear',
  'smooth',
  'easeIn',
  'easeOut',
  'easeInOut',
  'cubic',
  'cut',
]);

/**
 * Convert physical focal length (mm) and vertical sensor height (mm) to vertical FOV (deg).
 */
export function focalLengthToFov(focalLengthMm, sensorHeightMm = DEFAULT_SENSOR_HEIGHT_MM) {
  const f = Math.max(0.5, Number(focalLengthMm) || 35);
  const h = Math.max(1, Number(sensorHeightMm) || DEFAULT_SENSOR_HEIGHT_MM);
  return (2 * Math.atan(h / (2 * f)) * 180) / Math.PI;
}

/**
 * Convert vertical FOV (deg) to physical focal length (mm) for a given vertical sensor height (mm).
 */
export function fovToFocalLength(fovDeg, sensorHeightMm = DEFAULT_SENSOR_HEIGHT_MM) {
  const fov = clamp(Number(fovDeg) || 50, 1, 179);
  const h = Math.max(1, Number(sensorHeightMm) || DEFAULT_SENSOR_HEIGHT_MM);
  return h / (2 * Math.tan(((fov * Math.PI) / 180) * 0.5));
}

/**
 * Compute physical Depth-of-Field near/far bounds and hyperfocal distance (meters).
 */
export function evaluateDofState({ focalLengthMm = 35, aperture = 4, focusDistance = 10, cocMm = 0.03 } = {}) {
  const f = Math.max(0.001, focalLengthMm / 1000);
  const N = Math.max(0.5, aperture);
  const c = Math.max(0.000001, cocMm / 1000);
  const s = Math.max(f + 0.001, focusDistance);
  const hyperfocal = (f * f) / (N * c) + f;
  const near = (hyperfocal * s) / (hyperfocal + (s - f));
  const far = s >= hyperfocal ? null : (hyperfocal * s) / Math.max(1e-6, hyperfocal - (s - f));
  return {
    hyperfocalDistance: hyperfocal,
    nearFocus: near,
    farFocus: far,
    cocMm,
    aperture: N,
    focusDistance: s,
  };
}

/**
 * Evaluate a named easing function for normalized progress `u` in [0, 1].
 */
export function evaluateEase(ease, u) {
  const t = clamp(u, 0, 1);
  switch (ease) {
    case 'cut':
      return t >= 1 ? 1 : 0;
    case 'linear':
      return t;
    case 'smooth':
      return smooth(t);
    case 'easeIn':
      return t * t;
    case 'easeOut':
      return 1 - (1 - t) * (1 - t);
    case 'easeInOut':
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
    case 'cubic':
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) * 0.5;
    default:
      return smooth(t);
  }
}

function catmullRomScalar(p0, p1, p2, p3, t, tension = 0.5) {
  const s = tension;
  const t2 = t * t;
  const t3 = t2 * t;
  const m1 = s * (p2 - p0);
  const m2 = s * (p3 - p1);
  return (
    (2 * t3 - 3 * t2 + 1) * p1 +
    (t3 - 2 * t2 + t) * m1 +
    (-2 * t3 + 3 * t2) * p2 +
    (t3 - t2) * m2
  );
}

function hermiteScalar(p1, m1, p2, m2, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * p1 +
    (t3 - 2 * t2 + t) * m1 +
    (-2 * t3 + 3 * t2) * p2 +
    (t3 - t2) * m2
  );
}

function vecAt(keys, i, field) {
  const n = keys.length;
  const idx = clamp(i, 0, n - 1);
  return keys[idx][field] ?? [0, 0, 0];
}

function findSegment(keys, time) {
  if (time <= keys[0].t) return { i: 0, u: 0 };
  const last = keys.length - 1;
  if (time >= keys[last].t) return { i: Math.max(0, last - 1), u: 1 };
  for (let i = 0; i < last; i++) {
    const a = keys[i].t;
    const b = keys[i + 1].t;
    if (time >= a && time <= b) {
      const span = b - a;
      return { i, u: span > 1e-6 ? clamp((time - a) / span, 0, 1) : 1 };
    }
  }
  return { i: Math.max(0, last - 1), u: 1 };
}

/**
 * Evaluate a 3D spline curve (`catmullrom`, `cubic`, or `linear`) over track keyframes.
 */
export function evaluateSplineVec3(keys, field, time, mode = 'catmullrom', tension = 0.5, loop = false) {
  if (!keys.length) return [0, 0, 0];
  if (keys.length === 1) return [...(keys[0][field] ?? [0, 0, 0])];
  const n = keys.length;
  const { i, u } = findSegment(keys, time);
  const idx = (k) => (loop ? (k + n) % n : clamp(k, 0, n - 1));
  const p0 = keys[idx(i - 1)][field] ?? [0, 0, 0];
  const p1 = keys[idx(i)][field] ?? [0, 0, 0];
  const p2 = keys[idx(i + 1)][field] ?? [0, 0, 0];
  const p3 = keys[idx(i + 2)][field] ?? [0, 0, 0];

  if (mode === 'linear') {
    return [lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u), lerp(p1[2], p2[2], u)];
  }
  if (mode === 'cubic') {
    const outTan = keys[idx(i)].outTangent ?? [
      (p2[0] - p0[0]) * 0.5,
      (p2[1] - p0[1]) * 0.5,
      (p2[2] - p0[2]) * 0.5,
    ];
    const inTan = keys[idx(i + 1)].inTangent ?? [
      (p3[0] - p1[0]) * 0.5,
      (p3[1] - p1[1]) * 0.5,
      (p3[2] - p1[2]) * 0.5,
    ];
    return [
      hermiteScalar(p1[0], outTan[0], p2[0], inTan[0], u),
      hermiteScalar(p1[1], outTan[1], p2[1], inTan[1], u),
      hermiteScalar(p1[2], outTan[2], p2[2], inTan[2], u),
    ];
  }
  return [
    catmullRomScalar(p0[0], p1[0], p2[0], p3[0], u, tension),
    catmullRomScalar(p0[1], p1[1], p2[1], p3[1], u, tension),
    catmullRomScalar(p0[2], p1[2], p2[2], p3[2], u, tension),
  ];
}

/**
 * Evaluate a scalar curve across track keyframes with optional fallback default.
 */
export function evaluateSplineScalar(keys, field, time, fallback, mode = 'catmullrom', tension = 0.5, loop = false) {
  const present = keys.filter((k) => Number.isFinite(k[field]));
  if (present.length === 0) return fallback;
  if (present.length === 1) return present[0][field];
  const n = present.length;
  const { i, u } = findSegment(present, time);
  const idx = (k) => (loop ? (k + n) % n : clamp(k, 0, n - 1));
  const v0 = present[idx(i - 1)][field];
  const v1 = present[idx(i)][field];
  const v2 = present[idx(i + 1)][field];
  const v3 = present[idx(i + 2)][field];
  if (mode === 'linear') return lerp(v1, v2, u);
  return catmullRomScalar(v0, v1, v2, v3, u, tension);
}

/**
 * Evaluate a camera track at `time` (seconds), returning pose + validated `LensState`.
 */
export function evaluateTrack(track, time = 0) {
  const keys = [...(track.keys ?? [])].sort((a, b) => a.t - b.t);
  if (keys.length === 0) {
    throw new Error(`Camera track "${track.id}" has no keyframes.`);
  }
  const sensorHeightMm = track.sensorHeightMm ?? DEFAULT_SENSOR_HEIGHT_MM;
  const t0 = keys[0].t;
  const t1 = keys[keys.length - 1].t;
  const span = Math.max(0, t1 - t0);
  const sampleTime = track.loop && span > 0 ? t0 + ((((time - t0) % span) + span) % span) : clamp(time, t0, t1);
  const mode = track.spline ?? 'catmullrom';
  const tension = track.tension ?? 0.5;
  const loop = Boolean(track.loop);

  const position = evaluateSplineVec3(keys, 'position', sampleTime, mode, tension, loop);
  const target = evaluateSplineVec3(keys, 'target', sampleTime, mode, tension, loop);
  const hasUp = keys.some((k) => Array.isArray(k.up));
  const up = hasUp ? evaluateSplineVec3(keys, 'up', sampleTime, 'linear', tension, loop) : [0, 1, 0];
  const rollDeg = evaluateSplineScalar(keys, 'rollDeg', sampleTime, 0, mode, tension, loop);

  // Build focalLengthMm / fovDeg consistently
  const hasFocal = keys.some((k) => Number.isFinite(k.focalLengthMm));
  const hasFov = keys.some((k) => Number.isFinite(k.fovDeg));
  let focalLengthMm;
  let fovDeg;
  if (hasFocal) {
    focalLengthMm = Math.max(1, evaluateSplineScalar(keys, 'focalLengthMm', sampleTime, 35, mode, tension, loop));
    fovDeg = hasFov
      ? clamp(evaluateSplineScalar(keys, 'fovDeg', sampleTime, focalLengthToFov(focalLengthMm, sensorHeightMm), mode, tension, loop), 2, 170)
      : clamp(focalLengthToFov(focalLengthMm, sensorHeightMm), 2, 170);
  } else {
    fovDeg = clamp(evaluateSplineScalar(keys, 'fovDeg', sampleTime, 50, mode, tension, loop), 2, 170);
    focalLengthMm = fovToFocalLength(fovDeg, sensorHeightMm);
  }

  const distToTarget = Math.max(
    0.05,
    Math.hypot(target[0] - position[0], target[1] - position[1], target[2] - position[2]),
  );

  const { i } = findSegment(keys, sampleTime);
  const activeKey = keys[i] ?? keys[0];

  const lens = createDefaultLensState({
    fovDeg,
    focalLengthMm,
    aperture: Math.max(0.5, evaluateSplineScalar(keys, 'aperture', sampleTime, 4.0, mode, tension, loop)),
    focusDistance: Math.max(0.05, evaluateSplineScalar(keys, 'focusDistance', sampleTime, distToTarget, mode, tension, loop)),
    shutterAngleDeg: clamp(evaluateSplineScalar(keys, 'shutterAngleDeg', sampleTime, 180, mode, tension, loop), 0, 360),
    exposureBias: evaluateSplineScalar(keys, 'exposureBias', sampleTime, 0, mode, tension, loop),
    dofEnabled: Boolean(activeKey.dofEnabled ?? keys.some((k) => k.dofEnabled === true)),
    motionBlurEnabled: activeKey.motionBlurEnabled !== false,
    rushAmount: clamp(evaluateSplineScalar(keys, 'rushAmount', sampleTime, 0, mode, tension, loop), 0, 1),
  });

  const lensValidation = validateLensState(lens);
  if (!lensValidation.valid) {
    throw new Error(`Invalid LensState evaluated on track "${track.id}": ${lensValidation.errors.join('; ')}`);
  }

  return {
    trackId: track.id,
    time: sampleTime,
    u: span > 0 ? clamp((sampleTime - t0) / span, 0, 1) : 1,
    position,
    target,
    up,
    rollDeg,
    lens,
    dof: evaluateDofState({
      focalLengthMm: lens.focalLengthMm,
      aperture: lens.aperture,
      focusDistance: lens.focusDistance,
    }),
  };
}

/**
 * Blend two camera states across a transition descriptor at local time `elapsed`.
 */
export function evaluateTransition(transition, fromState, toState, elapsed) {
  const dur = Math.max(0, Number(transition.duration) || 0);
  const rawU = dur > 0 ? clamp(elapsed / dur, 0, 1) : 1;
  const k = evaluateEase(transition.ease ?? 'smooth', rawU);

  const position = [
    lerp(fromState.position[0], toState.position[0], k),
    lerp(fromState.position[1], toState.position[1], k),
    lerp(fromState.position[2], toState.position[2], k),
  ];
  const target = transition.blendTarget === false
    ? [...toState.target]
    : [
      lerp(fromState.target[0], toState.target[0], k),
      lerp(fromState.target[1], toState.target[1], k),
      lerp(fromState.target[2], toState.target[2], k),
    ];
  const up = [
    lerp(fromState.up[0], toState.up[0], k),
    lerp(fromState.up[1], toState.up[1], k),
    lerp(fromState.up[2], toState.up[2], k),
  ];
  const rollDeg = fromState.rollDeg + (wrap(((toState.rollDeg - fromState.rollDeg) * Math.PI) / 180) * 180) / Math.PI * k;

  const lens = transition.blendLens === false
    ? { ...toState.lens }
    : createDefaultLensState({
      fovDeg: lerp(fromState.lens.fovDeg, toState.lens.fovDeg, k),
      focalLengthMm: lerp(fromState.lens.focalLengthMm, toState.lens.focalLengthMm, k),
      aperture: lerp(fromState.lens.aperture, toState.lens.aperture, k),
      focusDistance: lerp(fromState.lens.focusDistance, toState.lens.focusDistance, k),
      shutterAngleDeg: lerp(fromState.lens.shutterAngleDeg, toState.lens.shutterAngleDeg, k),
      exposureBias: lerp(fromState.lens.exposureBias, toState.lens.exposureBias, k),
      dofEnabled: k >= 0.5 ? toState.lens.dofEnabled : fromState.lens.dofEnabled,
      motionBlurEnabled: k >= 0.5 ? toState.lens.motionBlurEnabled : fromState.lens.motionBlurEnabled,
      rushAmount: lerp(fromState.lens.rushAmount, toState.lens.rushAmount, k),
    });

  return {
    trackId: `${fromState.trackId}->${toState.trackId}`,
    transitionId: transition.id,
    u: k,
    position,
    target,
    up,
    rollDeg,
    lens,
    dof: evaluateDofState({
      focalLengthMm: lens.focalLengthMm,
      aperture: lens.aperture,
      focusDistance: lens.focusDistance,
    }),
  };
}

/**
 * Evaluate a multi-axis damped-spring camera shake preset at local time `elapsed`
 * using @arcforge2/core closed-form `Spring` integrators.
 */
export function evaluateShake(preset, elapsed, { intensity = 1 } = {}) {
  const out = { upward: 0, lateral: 0, roll: 0, pull: 0, vertical: 0 };
  if (!preset || elapsed < 0 || elapsed > preset.duration) {
    return { active: false, elapsed, offset: out, magnitude: 0 };
  }
  const decay = preset.decay ?? 0;
  const env = decay > 0 ? Math.exp(-decay * elapsed) : 1 - clamp(elapsed / preset.duration, 0, 1) * 0.25;
  const scale = intensity * env;

  for (const axisName of Object.keys(out)) {
    const cfg = preset.axes?.[axisName];
    if (!cfg) continue;
    const spring = new Spring(cfg.frequency, cfg.damping, 0);
    spring.kick(cfg.impulse);
    out[axisName] = spring.advance(elapsed, 0) * scale;
  }
  const magnitude = Math.hypot(out.upward, out.lateral, out.roll, out.pull, out.vertical);
  return { active: true, elapsed, offset: out, magnitude };
}

/**
 * Evaluate a complete camera choreography sequence at `time` (seconds).
 */
export function evaluateSequence(sequence, time = 0) {
  const t = clamp(Number(time) || 0, 0, Math.max(0, sequence.duration ?? 0));
  const trackMap = new Map((sequence.tracks ?? []).map((tr) => [tr.id, tr]));
  const shakeMap = new Map((sequence.shakes ?? []).map((sh) => [sh.id, sh]));
  const shots = [...(sequence.shots ?? [])].sort((a, b) => a.start - b.start);

  if (shots.length === 0) {
    throw new Error(`Camera sequence "${sequence.id}" has no shots.`);
  }

  let activeShot = shots.find((s) => t >= s.start && t <= s.end) ?? (t < shots[0].start ? shots[0] : shots[shots.length - 1]);
  const baseTrack = trackMap.get(activeShot.trackId);
  if (!baseTrack) {
    throw new Error(`Shot "${activeShot.id}" references missing track "${activeShot.trackId}".`);
  }
  let state = evaluateTrack(baseTrack, Math.max(0, t - activeShot.start));

  // Apply transition blending if `t` falls inside a declared transition window
  let activeTransition = null;
  for (const tr of sequence.transitions ?? []) {
    const fromShot = shots.find((s) => s.id === tr.from || s.trackId === tr.from);
    const toShot = shots.find((s) => s.id === tr.to || s.trackId === tr.to);
    if (!fromShot || !toShot) continue;
    const start = tr.startTime ?? toShot.start;
    const end = start + (tr.duration ?? 0);
    if (t >= start && t <= end) {
      const fromTrack = trackMap.get(fromShot.trackId);
      const toTrack = trackMap.get(toShot.trackId);
      if (fromTrack && toTrack) {
        const fromState = evaluateTrack(fromTrack, Math.max(0, t - fromShot.start));
        const toState = evaluateTrack(toTrack, Math.max(0, t - toShot.start));
        state = evaluateTransition(tr, fromState, toState, t - start);
        activeTransition = tr.id;
        break;
      }
    }
  }

  // Layer spring shakes from the active shot
  const shakeOffset = { upward: 0, lateral: 0, roll: 0, pull: 0, vertical: 0 };
  const activeShakes = [];
  for (const ev of activeShot.shakeEvents ?? []) {
    const preset = shakeMap.get(ev.shakeId);
    if (!preset) continue;
    const localT = t - ev.time;
    const res = evaluateShake(preset, localT, { intensity: ev.intensity ?? 1 });
    if (res.active) {
      activeShakes.push(preset.id);
      shakeOffset.upward += res.offset.upward;
      shakeOffset.lateral += res.offset.lateral;
      shakeOffset.roll += res.offset.roll;
      shakeOffset.pull += res.offset.pull;
      shakeOffset.vertical += res.offset.vertical;
    }
  }

  const finalPos = [
    state.position[0] + shakeOffset.lateral,
    state.position[1] + shakeOffset.upward + shakeOffset.vertical,
    state.position[2] + shakeOffset.pull,
  ];
  const finalRoll = state.rollDeg + (shakeOffset.roll * 180) / Math.PI;

  const firedEvents = (sequence.events ?? []).filter((e) => Math.abs(e.time - t) <= 0.05 || e.time <= t);

  return {
    sequenceId: sequence.id,
    time: t,
    activeShotId: activeShot.id,
    activeTrackId: activeShot.trackId,
    activeTransition,
    activeShakes,
    position: finalPos,
    target: state.target,
    up: state.up,
    rollDeg: finalRoll,
    shakeOffset,
    lens: state.lens,
    dof: state.dof,
    firedEvents,
  };
}

/**
 * Headlessly simulate a follow/obstacle-avoidance rig using @arcforge2/controller `ShoulderCamera`.
 */
export function simulateFollowRig(rigConfig, probeOrSpace, targetStates, { dt = 1 / 60, aspect = 16 / 9 } = {}) {
  const probe = normalizeCollisionProbe(probeOrSpace);
  const cam = new ShoulderCamera({
    side: rigConfig.side ?? 1,
    distance: rigConfig.distance ?? 3.16,
    offset: rigConfig.offset ?? 0.77,
    eye: rigConfig.eye ?? 1.48,
    fov: rigConfig.fov ?? rigConfig.lens?.fovDeg ?? 56,
    aimFov: rigConfig.aimFov ?? 39,
    aimDistance: rigConfig.aimDistance ?? 2.01,
    padding: rigConfig.avoidance?.probePadding ?? rigConfig.padding ?? 0.18,
  });
  const frames = [];
  for (const player of targetStates) {
    cam.update(probe, player, dt, {
      focus: Boolean(player.focus),
      sprint: Boolean(player.sprint),
      aspect,
    });
    frames.push({
      position: [cam.position.x, cam.position.y, cam.position.z],
      forward: [cam.forward.x, cam.forward.y, cam.forward.z],
      arm: cam.arm,
      fovDeg: cam.lens,
      focalLengthMm: fovToFocalLength(cam.lens),
      avoidedObstacle: cam.arm < (rigConfig.distance ?? 3.16) - 0.05,
    });
  }
  cam.dispose();
  return frames;
}

/**
 * Validate cross-references inside a camera sequence.
 */
export function validateSequenceSemantics(sequence) {
  const errors = [];
  const warnings = [];
  const err = (code, path, message) => errors.push({ code, path, message, severity: 'error' });
  const warn = (code, path, message) => warnings.push({ code, path, message, severity: 'warning' });

  const trackIds = new Set((sequence.tracks ?? []).map((t) => t.id));
  const shakeIds = new Set((sequence.shakes ?? []).map((s) => s.id));
  const shotIds = new Set((sequence.shots ?? []).map((s) => s.id));

  (sequence.shots ?? []).forEach((s, i) => {
    if (!trackIds.has(s.trackId)) {
      err('DANGLING_TRACK', `$.shots[${i}].trackId`, `Shot "${s.id}" references missing track "${s.trackId}".`);
    }
    if (s.end < s.start) {
      err('INVALID_SHOT_SPAN', `$.shots[${i}]`, `Shot "${s.id}" has end (${s.end}) < start (${s.start}).`);
    }
    (s.shakeEvents ?? []).forEach((se, j) => {
      if (!shakeIds.has(se.shakeId)) {
        err('DANGLING_SHAKE', `$.shots[${i}].shakeEvents[${j}].shakeId`, `Missing shake preset "${se.shakeId}".`);
      }
    });
  });

  (sequence.transitions ?? []).forEach((tr, i) => {
    if (!shotIds.has(tr.from) && !trackIds.has(tr.from)) {
      err('DANGLING_TRANSITION_FROM', `$.transitions[${i}].from`, `Transition "${tr.id}" source "${tr.from}" not found.`);
    }
    if (!shotIds.has(tr.to) && !trackIds.has(tr.to)) {
      err('DANGLING_TRANSITION_TO', `$.transitions[${i}].to`, `Transition "${tr.id}" target "${tr.to}" not found.`);
    }
  });

  (sequence.tracks ?? []).forEach((tr, i) => {
    if (tr.keys.length < 2) {
      warn('SHORT_TRACK', `$.tracks[${i}].keys`, `Track "${tr.id}" should have at least 2 keyframes.`);
    }
  });

  return { ok: errors.length === 0, errors, warnings };
}
