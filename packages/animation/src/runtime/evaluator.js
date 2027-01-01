// Data-driven runtime animation evaluators for Agent-Native authoring (zero solver edits).
// Supports pure JSON clips, 1D/2D BlendTrees, and StateMachines with rootMotion,
// events, cancelWindows, and InertialPose transitions.

import { clamp, lerp, smooth } from '@arcforge2/core';
import { curves, solve, wrap as wrapDeg } from '../core/motion.js';
import { resolveRigProfile } from '../rig/profile.js';

export const CIRCULAR_CHANNELS = Object.freeze([1, 2, 3, 4, 10, 12, 16, 18, 22, 23]);
const CIRCULAR_SET = new Set(CIRCULAR_CHANNELS);

export const DEFAULT_POSE_CHANNELS = Object.freeze([
  99, 0, -5, 1, 0, 4, 0,          // pelvis/chest/head (0..6)
  -19, 2, 0, -13, 0, -13,         // right foot (7..12)
  19, -2, 0, 14, 0, 14,           // left foot (13..18)
  -33, -45, 17, 101, -6, 0,       // right hand/stroke (19..24)
  26, -52, 6, 0,                  // left hand (25..28)
]);

/**
 * Convert a named semantic pose JSON object OR a raw 29-channel numeric array
 * into a flat 29-element numeric array (cm, degrees).
 */
export function encodeSemanticPose(input, fallback = DEFAULT_POSE_CHANNELS) {
  if (Array.isArray(input) || ArrayBuffer.isView(input)) {
    const out = new Array(29);
    for (let i = 0; i < 29; i++) {
      const v = input[i];
      out[i] = Number.isFinite(v) ? v : (fallback[i] ?? 0);
    }
    return out;
  }
  const p = input && typeof input === 'object' ? input : {};
  const out = Array.from(fallback);
  if (p.pelvis) {
    if (Number.isFinite(p.pelvis.height)) out[0] = p.pelvis.height;
    if (Number.isFinite(p.pelvis.yaw)) out[1] = p.pelvis.yaw;
  }
  if (p.chest) {
    if (Number.isFinite(p.chest.yaw)) out[2] = p.chest.yaw;
    if (Number.isFinite(p.chest.pitch)) out[3] = p.chest.pitch;
    if (Number.isFinite(p.chest.roll)) out[4] = p.chest.roll;
  }
  if (p.head) {
    if (Number.isFinite(p.head.gaze)) out[5] = p.head.gaze;
    if (Number.isFinite(p.head.nod)) out[6] = p.head.nod;
  }
  for (const [key, base] of [['footR', 7], ['footL', 13]]) {
    const f = p[key];
    if (!f) continue;
    if (Array.isArray(f.pos)) {
      if (Number.isFinite(f.pos[0])) out[base] = f.pos[0];
      if (Number.isFinite(f.pos[1])) out[base + 1] = f.pos[1];
      if (Number.isFinite(f.pos[2])) out[base + 2] = Math.max(0, f.pos[2]);
    }
    if (Number.isFinite(f.toeYaw)) out[base + 3] = f.toeYaw;
    if (Number.isFinite(f.toePitch)) out[base + 4] = f.toePitch;
    if (Number.isFinite(f.kneeYaw)) out[base + 5] = f.kneeYaw;
  }
  if (p.handR) {
    if (Array.isArray(p.handR.pos)) {
      if (Number.isFinite(p.handR.pos[0])) out[19] = p.handR.pos[0];
      if (Number.isFinite(p.handR.pos[1])) out[20] = p.handR.pos[1];
      if (Number.isFinite(p.handR.pos[2])) out[21] = p.handR.pos[2];
    }
    if (Number.isFinite(p.handR.strokeAz)) out[22] = p.handR.strokeAz;
    if (Number.isFinite(p.handR.strokeEl)) out[23] = p.handR.strokeEl;
    if (Number.isFinite(p.handR.elbowPole)) out[24] = p.handR.elbowPole;
  }
  if (p.handL) {
    if (Array.isArray(p.handL.pos)) {
      if (Number.isFinite(p.handL.pos[0])) out[25] = p.handL.pos[0];
      if (Number.isFinite(p.handL.pos[1])) out[26] = p.handL.pos[1];
      if (Number.isFinite(p.handL.pos[2])) out[27] = p.handL.pos[2];
    }
    if (Number.isFinite(p.handL.elbowPole)) out[28] = p.handL.elbowPole;
  }
  return out;
}

/**
 * Decode a 29-channel numeric array back into a named semantic pose JSON object.
 */
export function decodeSemanticPose(channels) {
  return {
    pelvis: { height: channels[0], yaw: channels[1] },
    chest: { yaw: channels[2], pitch: channels[3], roll: channels[4] },
    head: { gaze: channels[5], nod: channels[6] },
    footR: { pos: [channels[7], channels[8], channels[9]], toeYaw: channels[10], toePitch: channels[11], kneeYaw: channels[12] },
    footL: { pos: [channels[13], channels[14], channels[15]], toeYaw: channels[16], toePitch: channels[17], kneeYaw: channels[18] },
    handR: { pos: [channels[19], channels[20], channels[21]], strokeAz: channels[22], strokeEl: channels[23], elbowPole: channels[24] },
    handL: { pos: [channels[25], channels[26], channels[27]], elbowPole: channels[28] },
  };
}

/**
 * Blend two 29-channel poses with shortest-arc angle wrapping on circular channels.
 */
export function blendChannels(a, b, w) {
  const t = clamp(w, 0, 1);
  const out = new Array(29);
  for (let i = 0; i < 29; i++) {
    out[i] = CIRCULAR_SET.has(i) ? a[i] + wrapDeg(b[i] - a[i]) * t : lerp(a[i], b[i], t);
  }
  return out;
}

const curveCache = new WeakMap();

function getClipSampler(clipDef) {
  if (curveCache.has(clipDef)) return curveCache.get(clipDef);
  const rawKeys = Array.isArray(clipDef.keys) ? clipDef.keys : [];
  if (rawKeys.length === 0) {
    const constant = encodeSemanticPose(clipDef.pose ?? DEFAULT_POSE_CHANNELS);
    const compiled = {
      duration: Math.max(0, Number(clipDef.duration) || 0),
      sample: () => constant.slice(),
    };
    curveCache.set(clipDef, compiled);
    return compiled;
  }
  const rows = rawKeys.map((k) => {
    const t = Number(k.t ?? k.time ?? 0);
    const ch = encodeSemanticPose(k.channels ?? k.pose ?? DEFAULT_POSE_CHANNELS);
    return [t, ...ch];
  });
  rows.sort((a, b) => a[0] - b[0]);
  // Ensure strictly increasing key times for curves()
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] <= rows[i - 1][0]) {
      rows[i][0] = rows[i - 1][0] + 1e-5;
    }
  }
  const lastTime = rows[rows.length - 1][0];
  const duration = Math.max(lastTime, Number(clipDef.duration) || lastTime);
  const fn = rows.length === 1 ? () => rows[0].slice(1) : curves(rows, [...CIRCULAR_CHANNELS]);
  const compiled = { duration, sample: fn };
  curveCache.set(clipDef, compiled);
  return compiled;
}

function sampleRootMotionAt(rootMotion, t) {
  if (!Array.isArray(rootMotion) || rootMotion.length === 0 || t <= 0) {
    return { x: 0, y: 0, z: 0, yaw: 0 };
  }
  let accX = 0;
  let accY = 0;
  let accZ = 0;
  let accYaw = 0;
  for (let i = 0; i < rootMotion.length; i++) {
    const k = rootMotion[i];
    const prevT = i === 0 ? 0 : rootMotion[i - 1].t;
    const span = k.t - prevT;
    if (t >= k.t) {
      accX += k.dx ?? 0;
      accY += k.dy ?? 0;
      accZ += k.dz ?? 0;
      accYaw += k.dyaw ?? 0;
    } else if (span > 1e-6) {
      const f = clamp((t - prevT) / span, 0, 1);
      accX += (k.dx ?? 0) * f;
      accY += (k.dy ?? 0) * f;
      accZ += (k.dz ?? 0) * f;
      accYaw += (k.dyaw ?? 0) * f;
      break;
    } else {
      break;
    }
  }
  return { x: accX, y: accY, z: accZ, yaw: accYaw };
}

function totalRootMotion(rootMotion) {
  if (!Array.isArray(rootMotion) || rootMotion.length === 0) {
    return { x: 0, y: 0, z: 0, yaw: 0 };
  }
  let x = 0;
  let y = 0;
  let z = 0;
  let yaw = 0;
  for (const k of rootMotion) {
    x += k.dx ?? 0;
    y += k.dy ?? 0;
    z += k.dz ?? 0;
    yaw += k.dyaw ?? 0;
  }
  return { x, y, z, yaw };
}

function collectEventsInWindow(events, prevTime, currTime, duration, loop) {
  if (!Array.isArray(events) || events.length === 0 || prevTime === null || prevTime === undefined) {
    return [];
  }
  const fired = [];
  if (!loop || duration <= 0) {
    for (const ev of events) {
      const et = Number(ev.t ?? ev.time ?? 0);
      if (et > prevTime && et <= currTime) fired.push(ev);
    }
    return fired;
  }
  const p = ((prevTime % duration) + duration) % duration;
  const c = ((currTime % duration) + duration) % duration;
  const wraps = Math.floor(currTime / duration) - Math.floor(prevTime / duration);
  if (wraps <= 0) {
    for (const ev of events) {
      const et = Number(ev.t ?? ev.time ?? 0);
      if (et > p && et <= c) fired.push(ev);
    }
  } else {
    for (const ev of events) {
      const et = Number(ev.t ?? ev.time ?? 0);
      if (et > p || et <= c) fired.push(ev);
    }
  }
  return fired;
}

function collectCancelWindows(windows, t) {
  if (!Array.isArray(windows) || windows.length === 0) return [];
  const active = [];
  for (const w of windows) {
    const start = Number(w.start ?? 0);
    const end = Number(w.end ?? start);
    if (t >= start && t <= end) {
      const span = Math.max(1e-6, end - start);
      active.push({
        id: w.id,
        start,
        end,
        tags: Array.isArray(w.tags) ? w.tags.slice() : [],
        progress: clamp((t - start) / span, 0, 1),
      });
    }
  }
  return active;
}

/**
 * Evaluate a pure JSON clip definition at `time` (seconds).
 *
 * Returns `{ channels, rootMotion, events, cancelWindows, time, normalizedTime, duration, finished, canCancel, solved? }`.
 */
export function evaluateClip(clipDef, time, options = {}) {
  if (!clipDef || typeof clipDef !== 'object') {
    throw new TypeError('evaluateClip requires a clip definition object');
  }
  const compiled = getClipSampler(clipDef);
  const duration = compiled.duration;
  const loop = options.loop ?? Boolean(clipDef.loop);
  const rawT = Number.isFinite(time) ? Math.max(0, time) : 0;
  const evalTime = duration > 0
    ? (loop ? rawT % duration : Math.min(rawT, duration))
    : 0;
  const normalizedTime = duration > 0 ? clamp(evalTime / duration, 0, 1) : 1;
  const finished = !loop && duration > 0 && rawT >= duration;

  const channels = compiled.sample(evalTime);

  // Root motion delta over (prevTime, time]
  let rootMotion = { dx: 0, dy: 0, dz: 0, dyaw: 0 };
  if (Array.isArray(clipDef.rootMotion) && clipDef.rootMotion.length > 0) {
    if (options.prevTime !== undefined && options.prevTime !== null) {
      const prevRaw = Math.max(0, options.prevTime);
      if (loop && duration > 0) {
        const prevLoops = Math.floor(prevRaw / duration);
        const currLoops = Math.floor(rawT / duration);
        const a = sampleRootMotionAt(clipDef.rootMotion, prevRaw % duration);
        const b = sampleRootMotionAt(clipDef.rootMotion, rawT % duration);
        const full = totalRootMotion(clipDef.rootMotion);
        const loopDiff = currLoops - prevLoops;
        rootMotion = {
          dx: b.x - a.x + loopDiff * full.x,
          dy: b.y - a.y + loopDiff * full.y,
          dz: b.z - a.z + loopDiff * full.z,
          dyaw: b.yaw - a.yaw + loopDiff * full.yaw,
        };
      } else {
        const a = sampleRootMotionAt(clipDef.rootMotion, Math.min(prevRaw, duration));
        const b = sampleRootMotionAt(clipDef.rootMotion, evalTime);
        rootMotion = {
          dx: b.x - a.x,
          dy: b.y - a.y,
          dz: b.z - a.z,
          dyaw: b.yaw - a.yaw,
        };
      }
    } else {
      const b = sampleRootMotionAt(clipDef.rootMotion, evalTime);
      rootMotion = { dx: b.x, dy: b.y, dz: b.z, dyaw: b.yaw };
    }
  }

  const events = collectEventsInWindow(
    clipDef.events,
    options.prevTime,
    rawT,
    duration,
    loop,
  );
  const windows = clipDef.cancelWindows ?? clipDef.windows ?? [];
  const cancelWindows = collectCancelWindows(windows, evalTime);

  const canCancel = (tag) => {
    if (!tag) return cancelWindows.length > 0;
    return cancelWindows.some((w) => w.id === tag || w.tags.includes(tag));
  };

  let solved;
  if (options.solve) {
    const profile = resolveRigProfile(options.profile);
    const full = channels.length >= 32 ? channels : [...channels, 0, 0, 0];
    solved = solve(full, options.prevSolved ?? null, options.dt ?? 1 / 60, true, profile);
  }

  return {
    id: clipDef.id ?? 'clip',
    channels,
    rootMotion,
    events,
    cancelWindows,
    time: evalTime,
    normalizedTime,
    duration,
    finished,
    canCancel,
    ...(solved ? { solved } : {}),
  };
}

/**
 * Create a data-driven 1D or 2D BlendTree evaluator from a JSON definition.
 *
 * 1D schema: `{ type: '1d', param: 'speed', nodes: [{ clip, threshold: 0 }, ...] }`
 * 2D schema: `{ type: '2d', params: ['vx', 'vz'], nodes: [{ clip, position: [0, 0] }, ...] }`
 */
export function createBlendTree(treeDef) {
  if (!treeDef || !Array.isArray(treeDef.nodes) || treeDef.nodes.length === 0) {
    throw new Error('createBlendTree requires a non-empty nodes[] array');
  }
  const type = treeDef.type === '2d' ? '2d' : '1d';
  const nodes = treeDef.nodes.slice();
  if (type === '1d') {
    nodes.sort((a, b) => (a.threshold ?? 0) - (b.threshold ?? 0));
  }

  function computeWeights(params = {}) {
    const n = nodes.length;
    const weights = new Array(n).fill(0);
    if (n === 1) {
      weights[0] = 1;
      return weights;
    }
    if (type === '1d') {
      const paramName = treeDef.param ?? treeDef.params?.[0] ?? 'speed';
      const val = Number(params[paramName] ?? 0);
      if (val <= (nodes[0].threshold ?? 0)) {
        weights[0] = 1;
        return weights;
      }
      if (val >= (nodes[n - 1].threshold ?? 0)) {
        weights[n - 1] = 1;
        return weights;
      }
      for (let i = 0; i < n - 1; i++) {
        const a = nodes[i].threshold ?? 0;
        const b = nodes[i + 1].threshold ?? 0;
        if (val >= a && val <= b) {
          const span = Math.max(1e-6, b - a);
          const f = clamp((val - a) / span, 0, 1);
          weights[i] = 1 - f;
          weights[i + 1] = f;
          return weights;
        }
      }
      weights[0] = 1;
      return weights;
    }

    // 2D inverse-distance weighting with smooth falloff (guarantees partition of unity & zero NaN)
    const pxName = treeDef.params?.[0] ?? 'x';
    const pyName = treeDef.params?.[1] ?? 'y';
    const x = Number(params[pxName] ?? 0);
    const y = Number(params[pyName] ?? 0);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const [nx = 0, ny = 0] = nodes[i].position ?? [0, 0];
      const d = Math.hypot(x - nx, y - ny);
      if (d < 1e-5) {
        weights.fill(0);
        weights[i] = 1;
        return weights;
      }
      const w = 1 / (d * d);
      weights[i] = w;
      sum += w;
    }
    for (let i = 0; i < n; i++) weights[i] /= sum;
    return weights;
  }

  function evaluate(time, params = {}, options = {}) {
    const weights = computeWeights(params);
    const blended = new Array(29).fill(0);
    const sinSum = new Map();
    const cosSum = new Map();
    for (const c of CIRCULAR_CHANNELS) {
      sinSum.set(c, 0);
      cosSum.set(c, 0);
    }

    const rootMotion = { dx: 0, dy: 0, dz: 0, dyaw: 0 };
    let dominantIdx = 0;
    let dominantWeight = -1;
    let duration = 0;
    const nodeEvaluations = [];

    for (let i = 0; i < nodes.length; i++) {
      const w = weights[i];
      if (w <= 1e-5) continue;
      if (w > dominantWeight) {
        dominantWeight = w;
        dominantIdx = i;
      }
      const node = nodes[i];
      const rate = Number(node.speed ?? 1);
      const ev = evaluateClip(node.clip, time * rate, {
        loop: options.loop ?? node.clip.loop ?? true,
        prevTime: options.prevTime !== undefined ? options.prevTime * rate : undefined,
      });
      nodeEvaluations.push({ id: node.id ?? node.clip.id ?? i, weight: w, eval: ev });
      duration = Math.max(duration, ev.duration / Math.max(0.05, rate));
      for (let j = 0; j < 29; j++) {
        if (CIRCULAR_SET.has(j)) {
          const rad = (ev.channels[j] * Math.PI) / 180;
          sinSum.set(j, sinSum.get(j) + Math.sin(rad) * w);
          cosSum.set(j, cosSum.get(j) + Math.cos(rad) * w);
        } else {
          blended[j] += ev.channels[j] * w;
        }
      }
      rootMotion.dx += ev.rootMotion.dx * w;
      rootMotion.dy += ev.rootMotion.dy * w;
      rootMotion.dz += ev.rootMotion.dz * w;
      rootMotion.dyaw += ev.rootMotion.dyaw * w;
    }

    for (const c of CIRCULAR_CHANNELS) {
      blended[c] = (Math.atan2(sinSum.get(c), cosSum.get(c)) * 180) / Math.PI;
    }

    const dominant = nodeEvaluations.find((ne) => ne.weight === dominantWeight)?.eval;
    const events = dominant ? dominant.events : [];
    const cancelWindows = dominant ? dominant.cancelWindows : [];

    let solved;
    if (options.solve) {
      const profile = resolveRigProfile(options.profile);
      solved = solve([...blended, 0, 0, 0], options.prevSolved ?? null, options.dt ?? 1 / 60, true, profile);
    }

    return {
      id: treeDef.id ?? 'blend-tree',
      type,
      weights,
      dominantIndex: dominantIdx,
      channels: blended,
      rootMotion,
      events,
      cancelWindows,
      duration,
      normalizedTime: duration > 0 ? clamp((time % duration) / duration, 0, 1) : 0,
      finished: false,
      canCancel: (tag) => (dominant ? dominant.canCancel(tag) : false),
      ...(solved ? { solved } : {}),
    };
  }

  return {
    id: treeDef.id ?? 'blend-tree',
    type,
    nodes,
    computeWeights,
    evaluate,
  };
}

function evalCondition(cond, params, triggers, stateEval) {
  if (!cond) return true;
  if (typeof cond.trigger === 'string') {
    if (!triggers.has(cond.trigger)) return false;
  }
  if (typeof cond.cancelTag === 'string') {
    if (!stateEval?.canCancel(cond.cancelTag)) return false;
  }
  if (cond.exitTime !== undefined) {
    if ((stateEval?.normalizedTime ?? 0) < Number(cond.exitTime)) return false;
  }
  if (cond.param !== undefined) {
    const val = params[cond.param];
    const op = cond.op ?? '==';
    const target = cond.value;
    switch (op) {
      case '==': return val === target;
      case '!=': return val !== target;
      case '>': return Number(val) > Number(target);
      case '>=': return Number(val) >= Number(target);
      case '<': return Number(val) < Number(target);
      case '<=': return Number(val) <= Number(target);
      default: return false;
    }
  }
  return true;
}

function transitionMatches(tr, currentState, params, triggers, stateEval) {
  const from = tr.from;
  if (from !== '*' && from !== currentState) {
    if (!Array.isArray(from) || !from.includes(currentState)) return false;
  }
  if (tr.to === currentState && !tr.allowSelf) return false;
  if (tr.exitTime !== undefined && (stateEval?.normalizedTime ?? 0) < Number(tr.exitTime)) {
    return false;
  }
  if (typeof tr.trigger === 'string' && !triggers.has(tr.trigger)) return false;
  if (typeof tr.cancelTag === 'string' && !stateEval?.canCancel(tr.cancelTag)) return false;
  if (Array.isArray(tr.conditions)) {
    for (const c of tr.conditions) {
      if (!evalCondition(c, params, triggers, stateEval)) return false;
    }
  }
  return true;
}

/**
 * Create a data-driven Animation StateMachine evaluator with InertialPose transitions,
 * rootMotion accumulation, events, and cancelWindow enforcement.
 *
 * Schema:
 * `{
 *   id: 'combat-fsm',
 *   initial: 'move',
 *   parameters: { speed: 0 },
 *   states: {
 *     move: { type: 'blendTree', tree: ... } | { clip: ... } | { pose: ... },
 *     attack: { clip: ..., loop: false },
 *   },
 *   transitions: [
 *     { from: 'move', to: 'attack', trigger: 'attack', duration: 0.12 },
 *     { from: 'attack', to: 'dodge', trigger: 'dodge', cancelTag: 'dodge', duration: 0.08 },
 *     { from: 'attack', to: 'move', exitTime: 1.0, duration: 0.15 },
 *   ]
 * }`
 */
export function createAnimStateMachine(smDef, options = {}) {
  if (!smDef || !smDef.states || typeof smDef.states !== 'object') {
    throw new Error('createAnimStateMachine requires a states object');
  }
  const stateIds = Object.keys(smDef.states);
  if (stateIds.length === 0) throw new Error('StateMachine must define at least one state');

  const initial = smDef.initial ?? stateIds[0];
  if (!smDef.states[initial]) throw new Error(`Initial state "${initial}" not found`);

  const profile = resolveRigProfile(options.profile ?? smDef.profile);

  // Compile BlendTree states upfront
  const compiledStates = new Map();
  for (const id of stateIds) {
    const s = smDef.states[id];
    if (s.type === 'blendTree' || s.blendTree) {
      compiledStates.set(id, { def: s, kind: 'blendTree', tree: createBlendTree(s.tree ?? s.blendTree) });
    } else if (s.clip) {
      compiledStates.set(id, { def: s, kind: 'clip', clip: s.clip });
    } else {
      compiledStates.set(id, {
        def: s,
        kind: 'clip',
        clip: { id, duration: s.duration ?? 0, loop: s.loop ?? true, keys: [{ t: 0, channels: encodeSemanticPose(s.pose ?? DEFAULT_POSE_CHANNELS) }] },
      });
    }
  }

  const transitions = (Array.isArray(smDef.transitions) ? smDef.transitions : [])
    .slice()
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  let params = { ...(smDef.parameters ?? {}) };
  let triggers = new Set();
  let current = initial;
  let stateTime = 0;
  let lastChannels = null;
  let lastVelocity = new Array(29).fill(0);
  let lastSolved = null;
  let inertial = null; // { age, duration, offset[29], velocity[29], fromState, toState }
  let transitionHistory = [];
  let disposed = false;

  function evaluateState(id, t, prevT, dt) {
    const entry = compiledStates.get(id);
    if (!entry) throw new Error(`Unknown state "${id}"`);
    const rate = Number(entry.def.speed ?? 1);
    if (entry.kind === 'blendTree') {
      return entry.tree.evaluate(t * rate, params, {
        loop: entry.def.loop ?? true,
        prevTime: prevT !== null ? prevT * rate : undefined,
        dt,
      });
    }
    return evaluateClip(entry.clip, t * rate, {
      loop: entry.def.loop ?? entry.clip.loop ?? false,
      prevTime: prevT !== null ? prevT * rate : undefined,
      dt,
    });
  }

  function startTransition(toState, durationSec = 0.14, reason = 'transition') {
    const dur = Math.max(0, Number(durationSec) || 0);
    const fromState = current;
    const prev = lastChannels ? lastChannels.slice() : evaluateState(fromState, stateTime, null, 0).channels;
    const nextEval = evaluateState(toState, 0, null, 0);
    if (dur > 1e-4) {
      const offset = new Array(29);
      for (let i = 0; i < 29; i++) {
        offset[i] = CIRCULAR_SET.has(i) ? wrapDeg(prev[i] - nextEval.channels[i]) : prev[i] - nextEval.channels[i];
      }
      inertial = {
        age: 0,
        duration: dur,
        offset,
        velocity: lastVelocity.slice(),
        fromState,
        toState,
      };
    } else {
      inertial = null;
    }
    transitionHistory.push({ from: fromState, to: toState, duration: dur, reason });
    current = toState;
    stateTime = 0;
  }

  function step(dt = 1 / 60, frameParams = null) {
    if (disposed) throw new Error('AnimStateMachine has been disposed');
    if (frameParams && typeof frameParams === 'object') {
      Object.assign(params, frameParams);
    }
    const safeDt = Number.isFinite(dt) && dt >= 0 ? dt : 0;
    const prevT = stateTime;
    stateTime += safeDt;

    let stateEval = evaluateState(current, stateTime, prevT, safeDt);

    // Check highest-priority matching transition
    for (const tr of transitions) {
      if (transitionMatches(tr, current, params, triggers, stateEval)) {
        if (typeof tr.trigger === 'string') triggers.delete(tr.trigger);
        if (Array.isArray(tr.conditions)) {
          for (const c of tr.conditions) {
            if (typeof c?.trigger === 'string') triggers.delete(c.trigger);
          }
        }
        startTransition(tr.to, tr.duration ?? 0.14, tr.id ?? tr.trigger ?? 'condition');
        stateEval = evaluateState(current, 0, 0, safeDt);
        break;
      }
    }

    // Apply inertialized residual + velocity decay across discrete switches
    const channels = stateEval.channels.slice();
    if (inertial) {
      inertial.age += safeDt;
      const u = clamp(inertial.age / inertial.duration, 0, 1);
      const fall = 1 - smooth(u);
      const inertiaDecay = (1 - u) ** 3;
      for (let i = 0; i < 29; i++) {
        const residual = inertial.offset[i] * fall;
        const vel = clamp(inertial.velocity[i], -330, 330) * inertial.age * inertiaDecay;
        const mix = i === 2 || i === 5 || i === 6 ? 0.58 : 1;
        channels[i] += (residual + vel) * mix;
      }
      // Lift feet gently during large cross-lane target jumps to avoid floor scrape
      for (const k of [7, 13]) {
        const lift = clamp((Math.hypot(inertial.offset[k], inertial.offset[k + 1]) - 16) * 0.13, 0, 4);
        channels[k + 2] = Math.max(0, channels[k + 2], lift * Math.sin(Math.PI * u));
      }
      if (u >= 1) inertial = null;
    }

    if (lastChannels && safeDt > 1e-6) {
      for (let i = 0; i < 29; i++) {
        const diff = CIRCULAR_SET.has(i) ? wrapDeg(channels[i] - lastChannels[i]) : channels[i] - lastChannels[i];
        lastVelocity[i] = diff / safeDt;
      }
    }
    lastChannels = channels.slice();

    const solvePose = options.solve !== false;
    const solved = solvePose
      ? solve([...channels, 0, 0, 0], lastSolved, safeDt || 1 / 60, true, profile)
      : null;
    if (solved) lastSolved = solved;

    // Clear unconsumed one-shot triggers if caller didn't disable
    if (options.clearTriggers !== false) triggers.clear();

    return {
      state: current,
      stateTime,
      normalizedTime: stateEval.normalizedTime,
      duration: stateEval.duration,
      finished: stateEval.finished,
      inTransition: inertial !== null,
      transitionProgress: inertial ? clamp(inertial.age / inertial.duration, 0, 1) : 1,
      channels,
      rootMotion: stateEval.rootMotion,
      events: stateEval.events,
      cancelWindows: stateEval.cancelWindows,
      canCancel: stateEval.canCancel,
      solved,
    };
  }

  return {
    id: smDef.id ?? 'fsm',
    profile,
    get state() { return current; },
    get stateTime() { return stateTime; },
    get inTransition() { return inertial !== null; },
    get transitionHistory() { return transitionHistory.slice(); },
    setParam(name, value) { params[name] = value; },
    getParam(name) { return params[name]; },
    trigger(name) { triggers.add(name); },
    forceState(id, duration = 0.12) {
      if (!compiledStates.has(id)) throw new Error(`Unknown state "${id}"`);
      startTransition(id, duration, 'force');
    },
    step,
    reset() {
      current = initial;
      stateTime = 0;
      lastChannels = null;
      lastVelocity = new Array(29).fill(0);
      lastSolved = null;
      inertial = null;
      triggers.clear();
      transitionHistory = [];
    },
    dispose() {
      disposed = true;
      compiledStates.clear();
      triggers.clear();
      lastChannels = null;
      lastSolved = null;
      inertial = null;
    },
  };
}
