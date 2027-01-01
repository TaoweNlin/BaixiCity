// Parameterized 17-node XPBD Active Ragdoll.
// 0-4: pelvis, waist, ribcage, neck, head.
// 5-10: right/left shoulder, elbow, wrist.
// 11-16: right/left hip, knee, ankle.
import { Quaternion, Matrix4 } from 'three';
import { clamp, smooth, lerp, wrap } from '@arcforge2/core';
import { V, solveTwoBoneJoint, orientRigFrames } from './rig-math.js';

const Y = V(0, 1, 0);
const Q = () => new Quaternion();

export const ACTIVE_BODY_NODE_NAMES = Object.freeze([
  'pelvis',
  'waist',
  'chest',
  'neck',
  'head',
  'shoulderR',
  'elbowR',
  'handR',
  'shoulderL',
  'elbowL',
  'handL',
  'hipR',
  'kneeR',
  'ankleR',
  'hipL',
  'kneeL',
  'ankleL',
]);

/**
 * Default neutral humanoid ragdoll profile (SI units: metres, kg, rad/s).
 * Override any subset via `createActiveBodyProfile(spec)` — no hardcoded hero constants.
 */
export const DEFAULT_ACTIVE_BODY_PROFILE = Object.freeze({
  id: 'humanoid-default',
  stepHz: 120,
  iterations: 7,
  activeGravity: 5.7,
  braceGravity: 2.7,
  freeGravity: 27,
  groundFloor: 0,
  boundaryRadius: Infinity,
  bones: Object.freeze({
    waist: Object.freeze([0, 0.147, 0]),
    chest: Object.freeze([0, 0.266, 0]),
    neck: Object.freeze([0, 0.091, 0.012]),
    head: Object.freeze([0, 0.155, 0.014]),
    shoulder: Object.freeze([0.203, -0.009, 0.003]),
    hip: Object.freeze([0.102, -0.015, 0]),
    thigh: 0.46,
    shin: 0.445,
    upperArm: 0.307,
    foreArm: 0.301,
    toolTip: 0.924,
    toolEnd: -0.145,
  }),
  // [mass (kg), contactRadius (m), motorFrequency (rad/s)] for nodes 0..16
  parts: Object.freeze([
    Object.freeze([7.5, 0.129, 35]),
    Object.freeze([3.0, 0.129, 29]),
    Object.freeze([6.7, 0.146, 22]),
    Object.freeze([1.2, 0.095, 19]),
    Object.freeze([3.5, 0.154, 17]),
    Object.freeze([1.5, 0.104, 20]),
    Object.freeze([1.15, 0.067, 16]),
    Object.freeze([0.89, 0.075, 13]),
    Object.freeze([1.5, 0.104, 20]),
    Object.freeze([1.15, 0.067, 16]),
    Object.freeze([0.89, 0.075, 13]),
    Object.freeze([2.4, 0.093, 32]),
    Object.freeze([2.2, 0.097, 26]),
    Object.freeze([1.4, 0.083, 35]),
    Object.freeze([2.4, 0.093, 32]),
    Object.freeze([2.2, 0.097, 26]),
    Object.freeze([1.4, 0.083, 35]),
  ]),
  damping: Object.freeze({
    planted: 0.99,
    pelvis: 0.87,
    head: 0.52,
    arm: 0.59,
    leg: 0.77,
    spine: 0.77,
  }),
  sole: Object.freeze({
    y: 0.063,
    z: -0.051,
    absX: 0.0505,
    absY: 0.001,
    absZ: 0.1075,
    bias: 0.019,
    minHeight: 0.072,
    handClearance: 0.075,
    kneeClearance: 0.094,
    elbowClearance: 0.064,
    ankleClearance: 0.083,
    headClearance: 0.149,
    chestClearance: 0.136,
    pelvisClearance: 0.117,
  }),
});

function scaleVec3(v, s) {
  return [v[0] * s, v[1] * s, v[2] * s];
}

/**
 * Create a validated, immutable ActiveBodyProfile from a partial spec and optional uniform scale.
 */
export function createActiveBodyProfile(spec = {}) {
  const base = DEFAULT_ACTIVE_BODY_PROFILE;
  const s = Number.isFinite(spec.scale) && spec.scale > 0 ? spec.scale : 1;
  const massScale = Number.isFinite(spec.massScale) && spec.massScale > 0 ? spec.massScale : s * s * s;
  const bonesIn = spec.bones ?? {};
  const bones = {
    waist: bonesIn.waist ?? scaleVec3(base.bones.waist, s),
    chest: bonesIn.chest ?? scaleVec3(base.bones.chest, s),
    neck: bonesIn.neck ?? scaleVec3(base.bones.neck, s),
    head: bonesIn.head ?? scaleVec3(base.bones.head, s),
    shoulder: bonesIn.shoulder ?? scaleVec3(base.bones.shoulder, s),
    hip: bonesIn.hip ?? scaleVec3(base.bones.hip, s),
    thigh: (bonesIn.thigh ?? base.bones.thigh * s),
    shin: (bonesIn.shin ?? base.bones.shin * s),
    upperArm: (bonesIn.upperArm ?? base.bones.upperArm * s),
    foreArm: (bonesIn.foreArm ?? base.bones.foreArm * s),
    toolTip: (bonesIn.toolTip ?? base.bones.toolTip * s),
    toolEnd: (bonesIn.toolEnd ?? base.bones.toolEnd * s),
  };
  const rawParts = spec.parts ?? base.parts;
  if (rawParts.length !== 17) {
    throw new Error(`ActiveBodyProfile requires exactly 17 parts, got ${rawParts.length}`);
  }
  const parts = rawParts.map((p, i) => {
    const mass = spec.parts ? p[0] : p[0] * massScale;
    const radius = spec.parts ? p[1] : p[1] * s;
    const freq = spec.parts ? p[2] : (spec.motorScale ? p[2] * spec.motorScale : p[2]);
    if (!(mass > 0) || !(radius > 0) || !(freq >= 0)) {
      throw new Error(`Invalid ActiveBody part ${i}`);
    }
    return Object.freeze([mass, radius, freq]);
  });
  const soleIn = spec.sole ?? {};
  const sole = Object.freeze({
    y: soleIn.y ?? base.sole.y * s,
    z: soleIn.z ?? base.sole.z * s,
    absX: soleIn.absX ?? base.sole.absX * s,
    absY: soleIn.absY ?? base.sole.absY * s,
    absZ: soleIn.absZ ?? base.sole.absZ * s,
    bias: soleIn.bias ?? base.sole.bias * s,
    minHeight: soleIn.minHeight ?? base.sole.minHeight * s,
    handClearance: soleIn.handClearance ?? base.sole.handClearance * s,
    kneeClearance: soleIn.kneeClearance ?? base.sole.kneeClearance * s,
    elbowClearance: soleIn.elbowClearance ?? base.sole.elbowClearance * s,
    ankleClearance: soleIn.ankleClearance ?? base.sole.ankleClearance * s,
    headClearance: soleIn.headClearance ?? base.sole.headClearance * s,
    chestClearance: soleIn.chestClearance ?? base.sole.chestClearance * s,
    pelvisClearance: soleIn.pelvisClearance ?? base.sole.pelvisClearance * s,
  });
  return Object.freeze({
    id: spec.id ?? base.id,
    stepHz: spec.stepHz ?? base.stepHz,
    iterations: spec.iterations ?? base.iterations,
    activeGravity: spec.activeGravity ?? base.activeGravity,
    braceGravity: spec.braceGravity ?? base.braceGravity,
    freeGravity: spec.freeGravity ?? base.freeGravity,
    groundFloor: spec.groundFloor ?? base.groundFloor,
    boundaryRadius: spec.boundaryRadius ?? base.boundaryRadius,
    bones: Object.freeze(bones),
    parts: Object.freeze(parts),
    damping: Object.freeze({ ...base.damping, ...(spec.damping ?? {}) }),
    sole,
  });
}

const vecLen = (v) => Math.hypot(v[0], v[1], v[2]);

function nodesFromPose(s) {
  return [
    s.base,
    s.waist,
    s.chest,
    s.neck,
    s.head,
    s.a.sh,
    s.a.elbow,
    s.a.hand,
    s.o.sh,
    s.o.elbow,
    s.o.hand,
    s.right.hip,
    s.right.knee,
    s.right.ankle,
    s.left.hip,
    s.left.knee,
    s.left.ankle,
  ];
}

// Equality links preserve exact bone lengths. Interval chord links bound flexion
// via the cosine law while permitting natural spinal twist.
export function buildActiveBodyLinks(profile, h) {
  const b = profile.bones;
  const links = [];
  const add = (i, j, min, max = min, c = 0, structural = false) => {
    links.push({ i, j, min, max, alpha: c / (h * h), lambda: 0, structural });
  };
  const d01 = vecLen(b.waist);
  const d12 = vecLen(b.chest);
  const d23 = vecLen(b.neck);
  const d34 = vecLen(b.head);
  const dSh = vecLen(b.shoulder);
  const dHip = vecLen(b.hip);
  const shoulderSpan = b.shoulder[0] * 2;
  const hipSpan = b.hip[0] * 2;
  const chestToShoulder = Math.hypot(b.shoulder[0], b.shoulder[1], b.shoulder[2]);
  const waistToShoulder = Math.hypot(b.shoulder[0], b.chest[1] + b.shoulder[1], b.shoulder[2]);
  const neckToShoulder = Math.hypot(b.shoulder[0], b.neck[1] - b.shoulder[1], b.neck[2] - b.shoulder[2]);
  const baseToHip = Math.hypot(b.hip[0], b.hip[1], b.hip[2]);

  const refScale = d12 / 0.266;
  const sc = (v) => v * refScale;

  add(0, 1, d01, d01, 0, true);
  add(1, 2, d12, d12, 0, true);
  add(2, 3, d23, d23, 0, true);
  add(3, 4, d34, d34, 0, true);
  add(5, 8, shoulderSpan, shoulderSpan, 0, true);
  add(11, 14, hipSpan, hipSpan, 0, true);

  add(0, 2, sc(0.358), d01 + d12);
  add(1, 3, sc(0.355), d12 + d23);
  add(2, 4, sc(0.21), d23 + d34);
  add(1, 4, sc(0.414), d12 + d23 + d34);
  add(0, 4, sc(0.53), d01 + d12 + d23 + d34);

  for (const i of [5, 8]) {
    const j = i + 6;
    add(2, i, chestToShoulder, chestToShoulder, 0, true);
    add(1, i, waistToShoulder, waistToShoulder, 0, true);
    add(3, i, neckToShoulder, neckToShoulder, 0, true);
    add(0, j, baseToHip, baseToHip, 0, true);
    add(1, j, sc(0.172), d01 + baseToHip);
    add(i, j, sc(0.387), sc(0.481), 0.000016);
    add(i, j === 11 ? 14 : 11, sc(0.426), sc(0.548), 0.000014);
    add(i, i + 1, b.upperArm, b.upperArm, 0, true);
    add(i + 1, i + 2, b.foreArm, b.foreArm, 0, true);
    add(i, i + 2, Math.abs(b.upperArm - b.foreArm) + sc(0.139), b.upperArm + b.foreArm);
    add(j, j + 1, b.thigh, b.thigh, 0, true);
    add(j + 1, j + 2, b.shin, b.shin, 0, true);
    add(j, j + 2, Math.abs(b.thigh - b.shin) + sc(0.204), b.thigh + b.shin);
    add(2, i + 1, sc(0.208), chestToShoulder + b.upperArm);
    add(2, i + 2, sc(0.207), chestToShoulder + b.upperArm + b.foreArm);
    add(4, i + 1, sc(0.234), sc(0.646));
    add(4, i + 2, sc(0.218), sc(1.03));
    add(1, j + 1, sc(0.29), sc(0.682));
    add(1, j + 2, sc(0.368), sc(1.13));
    add(4, j + 1, sc(0.297), sc(1.25));
    add(0, i + 2, sc(0.189), sc(1.13));
  }
  add(12, 15, sc(0.18), sc(1.056));
  add(13, 16, sc(0.16), sc(1.68));
  add(6, 9, sc(0.153), sc(1.02));
  add(7, 10, sc(0.131), sc(1.62));
  void dSh;
  void dHip;
  return links;
}

function constrain(a, b, link) {
  const dx = b.p.x - a.p.x;
  const dy = b.p.y - a.p.y;
  const dz = b.p.z - a.p.z;
  const l2 = dx * dx + dy * dy + dz * dz;
  if (l2 < 1e-14) return;
  const d = Math.sqrt(l2);
  const error = d - clamp(d, link.min, link.max);
  if (!error) return;
  const dl = (-error - link.alpha * link.lambda) / (a.im + b.im + link.alpha);
  link.lambda += dl;
  const x = (a.im * dl) / d;
  const y = (b.im * dl) / d;
  a.p.x -= dx * x;
  a.p.y -= dy * x;
  a.p.z -= dz * x;
  b.p.x += dx * y;
  b.p.y += dy * y;
  b.p.z += dz * y;
}

function targetFromPose(actor, pose, sink) {
  const c = Math.cos(actor.yaw ?? 0);
  const k = Math.sin(actor.yaw ?? 0);
  const z = actor.size ?? 1;
  const q = nodesFromPose(pose);
  for (let i = 0; i < q.length; i++) {
    const v = q[i];
    sink[i].set(
      c * v.x + k * v.z + (actor.x ?? 0) / z,
      v.y + (actor.y ?? 0) / z,
      c * v.z - k * v.x + (actor.z ?? 0) / z,
    );
  }
}

function alignment(from, to) {
  if (from.lengthSq() < 1e-8 || to.lengthSq() < 1e-8) return Q();
  return Q().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
}

function basisFrom(right, left, up, backup) {
  const x = left.clone().sub(right);
  if (x.lengthSq() < 1e-8) return backup.clone();
  x.normalize();
  const z = x.clone().cross(up);
  if (z.lengthSq() < 1e-8) return backup.clone();
  z.normalize();
  return Q().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
}

const directionVec = (a, b) => b.clone().sub(a);
const originAt = (x, y, z, q, start) => V(x, y, z).applyQuaternion(q).add(start);

function soleY(n, s) {
  return s.y * n.y + s.z * n.z + s.absX * Math.abs(n.x) + s.absY * Math.abs(n.y) + s.absZ * Math.abs(n.z) + s.bias;
}

function bootY(q, s) {
  const n = Y.clone().applyQuaternion(q.clone().invert());
  return Math.max(
    soleY(n, s),
    s.minHeight,
    s.absX * 1.28 * Math.abs(n.x) +
      s.minHeight * 1.04 * Math.max(n.y, 0) +
      s.minHeight * 0.6 * Math.max(-n.y, 0) +
      Math.max(s.absZ * 1.62 * -n.z, s.absZ * 0.69 * n.z) +
      0.008,
  );
}

function supportLeg(frames, side, sign, hip, ankle, knee, q, floor, profile, h) {
  const b = profile.bones;
  const support = floor + soleY(Y.clone().applyQuaternion(q.clone().invert()), profile.sole);
  if (ankle.y >= support) return;
  const oldThigh = directionVec(hip, knee);
  const oldShin = directionVec(knee, ankle);
  ankle.y = support;
  knee.copy(
    solveTwoBoneJoint(hip, ankle, oldThigh.clone(), b.thigh, b.shin, sign, null, h, floor + profile.sole.kneeClearance),
  );
  frames['thigh' + side].premultiply(alignment(oldThigh, directionVec(hip, knee)));
  frames['shin' + side].premultiply(alignment(oldShin, directionVec(knee, ankle)));
}

export function plantedPose(pose, floor, profile = DEFAULT_ACTIVE_BODY_PROFILE) {
  const h = 1 / profile.stepHz;
  let s = pose;
  for (const [side, key, sign] of [
    ['R', 'right', -1],
    ['L', 'left', 1],
  ]) {
    const leg = s[key];
    if (leg.ankle.y >= floor + soleY(Y.clone().applyQuaternion(leg.q.clone().invert()), profile.sole) - 1e-8) {
      continue;
    }
    if (pose === s) s = { ...pose, frames: { ...pose.frames } };
    for (const id of ['thigh' + side, 'shin' + side]) s.frames[id] = s.frames[id].clone();
    const ankle = leg.ankle.clone();
    const knee = leg.knee.clone();
    supportLeg(s.frames, side, sign, leg.hip, ankle, knee, leg.q, floor, profile, h);
    s[key] = { ...leg, ankle, knee };
  }
  return s;
}

function rebuildPose(actor, pose, v, prev, dt, weight, profile, groundAt) {
  const b = profile.bones;
  const s = profile.sole;
  const out = { ...pose, profile: { thigh: b.thigh, shin: b.shin } };
  const scale = actor.size ?? 1;
  const actorY = actor.y ?? 0;
  const sampleFloor = (lx, lz) => {
    const c = Math.cos(actor.yaw ?? 0);
    const k = Math.sin(actor.yaw ?? 0);
    const wx = (actor.x ?? 0) + (c * lx - k * lz) * scale;
    const wz = (actor.z ?? 0) + (k * lx + c * lz) * scale;
    return (groundAt(wx, wz) - actorY) / scale;
  };
  const floor = sampleFloor(v[0].x, v[0].z);

  const [base, waist, chest, neck, head] = v;
  out.base = base;
  const up = directionVec(waist, chest);
  out.bodyQ = basisFrom(v[5], v[8], up, pose.bodyQ);
  const hipUp = directionVec(base, waist);
  const hipRef = basisFrom(pose.right.hip, pose.left.hip, directionVec(pose.base, pose.waist), pose.hipsQ);
  out.hipsQ = basisFrom(v[11], v[14], hipUp, pose.hipsQ).multiply(hipRef.invert()).multiply(pose.hipsQ);
  out.spineQ = alignment(directionVec(pose.base, pose.waist), hipUp).multiply(pose.spineQ);
  out.waist = originAt(b.waist[0], b.waist[1], b.waist[2], out.spineQ, base);
  out.chest = originAt(b.chest[0], b.chest[1], b.chest[2], out.bodyQ, out.waist);
  out.neck = originAt(b.neck[0], b.neck[1], b.neck[2], out.bodyQ, out.chest);
  const torso = out.bodyQ.clone().multiply(pose.bodyQ.clone().invert());
  const face = torso.clone().multiply(pose.headQ);
  const nod = alignment(V(b.head[0], b.head[1], b.head[2]).applyQuaternion(face), directionVec(neck, head));
  const n = Q().angleTo(nod);
  if (n > 1.07) nod.slerp(Q(), 1 - 1.07 / n);
  out.headQ = nod.multiply(face);
  out.head = originAt(b.head[0], b.head[1], b.head[2], out.headQ, out.neck);

  const rise = Math.max(
    0,
    floor + s.headClearance - out.head.y,
    floor + s.chestClearance - out.chest.y,
    floor + s.pelvisClearance - base.y,
  );
  if (rise > 0) {
    for (const p of [base, out.waist, out.chest, out.neck, out.head]) p.y += rise;
  }

  const dead = (actor.hp ?? 1) <= 0;
  for (const sign of [-1, 1]) {
    const right = sign < 0;
    const key = right ? 'right' : 'left';
    const arm = right ? 'a' : 'o';
    const i = right ? 5 : 8;
    const j = i + 6;
    const hip = originAt(b.hip[0] * sign, b.hip[1], b.hip[2], out.hipsQ, base);
    const sh = originAt(b.shoulder[0] * sign, b.shoulder[1], b.shoulder[2], out.bodyQ, out.chest);
    const freeFall = dead && prev;
    const old = freeFall ? prev[key] : pose[key];
    const ankle = v[j + 2].clone();
    const hand = v[i + 2].clone();
    const tilt = alignment(directionVec(old.knee, old.ankle), directionVec(v[j + 1], ankle));
    const free = dead ? 1 : smooth((ankle.y - floor - 0.102) / 0.255) * 0.68;
    const q = Q().slerp(tilt, free).multiply(old.q);
    if (prev) q.copy(prev[key].q.clone().rotateTowards(q, dt * (freeFall ? 19 : 28)));
    const level =
      floor +
      Math.max(soleY(Y.clone().applyQuaternion(q.clone().invert()), s), lerp(s.ankleClearance, bootY(q, s), weight));
    ankle.y = Math.max(ankle.y, level);
    hand.y = Math.max(hand.y, floor + s.handClearance);
    const pole = directionVec(hip, v[j + 1]);
    const el = directionVec(sh, v[i + 1]);
    const knee = solveTwoBoneJoint(hip, ankle, pole, b.thigh, b.shin, sign, prev?.[key].knee, dt, floor + s.kneeClearance);
    const elbow = solveTwoBoneJoint(
      sh,
      hand,
      el,
      b.upperArm,
      b.foreArm,
      sign,
      prev?.[arm].elbow,
      dt,
      floor + s.elbowClearance,
    );
    out[key] = { hip, knee, ankle, q };
    out[arm] = { sh, elbow, hand };
  }

  const source = dead && prev ? prev : pose;
  const wrist = alignment(directionVec(source.a.elbow, source.a.hand), directionVec(out.a.elbow, out.a.hand));
  out.dir = source.dir.clone().applyQuaternion(wrist);
  const low = clamp((floor + 0.054 - out.a.hand.y) / b.toolTip, -1, 1);
  if (out.dir.y < low) {
    const yaw = Math.atan2(out.dir.x, out.dir.z);
    const f = Math.sqrt(1 - low * low);
    out.dir.set(Math.sin(yaw) * f, low, Math.cos(yaw) * f);
  }
  out.tip = out.a.hand.clone().addScaledVector(out.dir, b.toolTip);
  out.end = out.a.hand.clone().addScaledVector(out.dir, b.toolEnd);
  out.frames = orientRigFrames(out, prev?.frames, dt);
  if (weight < 1 && pose.frames) {
    for (const k in out.frames) {
      const f = out.frames[k];
      const ref = pose.frames[k];
      if (!ref) continue;
      const twist = alignment(Y.clone().applyQuaternion(ref), Y.clone().applyQuaternion(f)).multiply(ref);
      f.slerp(twist, (1 - weight) ** 3);
    }
  }
  return out;
}

/**
 * Create a neutral standing rest pose matching a given ActiveBodyProfile.
 * Useful for tests, sandboxes, and headless simulation without an animation runtime.
 */
export function createRestPose(profile = DEFAULT_ACTIVE_BODY_PROFILE) {
  const b = profile.bones;
  const footY = profile.sole.ankleClearance;
  const legLen = b.thigh + b.shin;
  const hipDrop = -b.hip[1];
  const baseY = footY + legLen * 0.96 - hipDrop;
  const base = V(0, baseY, 0);
  const waist = V(b.waist[0], baseY + b.waist[1], b.waist[2]);
  const chest = V(b.chest[0], waist.y + b.chest[1], b.chest[2]);
  const neck = V(b.neck[0], chest.y + b.neck[1], b.neck[2]);
  const head = V(b.head[0], neck.y + b.head[1], b.head[2]);
  const makeLeg = (sign) => {
    const hip = V(b.hip[0] * sign, baseY + b.hip[1], b.hip[2]);
    const ankle = V(b.hip[0] * sign, footY, 0);
    const knee = solveTwoBoneJoint(hip, ankle, V(0, 0, 1), b.thigh, b.shin, sign, null, 1 / 60, profile.sole.kneeClearance);
    return { hip, knee, ankle, q: Q() };
  };
  const makeArm = (sign) => {
    const sh = V(b.shoulder[0] * sign, chest.y + b.shoulder[1], b.shoulder[2]);
    const hand = V(b.shoulder[0] * sign, sh.y - (b.upperArm + b.foreArm) * 0.92, 0.08);
    const elbow = solveTwoBoneJoint(
      sh,
      hand,
      V(sign * 0.3, 0, -1),
      b.upperArm,
      b.foreArm,
      sign,
      null,
      1 / 60,
      profile.sole.elbowClearance,
    );
    return { sh, elbow, hand };
  };
  const dir = V(0, 0, 1);
  const a = makeArm(-1);
  const pose = {
    base,
    waist,
    chest,
    neck,
    head,
    hipsQ: Q(),
    spineQ: Q(),
    bodyQ: Q(),
    headQ: Q(),
    right: makeLeg(-1),
    left: makeLeg(1),
    a,
    o: makeArm(1),
    dir,
    tip: a.hand.clone().addScaledVector(dir, b.toolTip),
    end: a.hand.clone().addScaledVector(dir, b.toolEnd),
    profile: { thigh: b.thigh, shin: b.shin },
  };
  pose.frames = orientRigFrames(pose, null, 1 / 60);
  return pose;
}

/**
 * 17-node XPBD Active Ragdoll.
 * The animation (or rest pose) supplies motor targets. Impacts inject momentum
 * directly at nodes; `release()` disables motors for free-fall knockdown;
 * `recover()` re-engages motors for smooth upright recovery.
 */
export class ActiveBody {
  constructor(options = {}) {
    const opts = typeof options === 'number' ? { boundaryRadius: options } : options;
    this.profile = opts.profile ? createActiveBodyProfile(opts.profile) : DEFAULT_ACTIVE_BODY_PROFILE;
    this.edge = opts.boundaryRadius ?? opts.edge ?? this.profile.boundaryRadius;
    this.groundHeight =
      typeof opts.groundHeight === 'function' ? opts.groundHeight : () => this.profile.groundFloor;
    this.h = 1 / this.profile.stepHz;
    this.b = this.profile.parts.map(([mass, r, f]) => ({
      im: 1 / mass,
      r,
      f,
      p: V(),
      v: V(),
      last: V(),
      goal: V(),
      prior: V(),
      step: V(),
      kick: V(),
      planted: false,
    }));
    this.links = buildActiveBodyLinks(this.profile, this.h);
    this.prev = this.profile.parts.map(() => V());
    this.sample = this.profile.parts.map(() => V());
    this.recoveryBlend = 1;
    this.disposed = false;
    this.reset();
  }

  reset() {
    this.live = false;
    this.free = false;
    this.initial = false;
    this.acc = 0;
    this.lastSeq = 0;
    this.applied = 0;
    this.landed = -1;
    this.pose = null;
    this.lastLife = -1;
    this.lastID = '';
    this.substeps = 0;
    this.lastImpact = -100;
    this.contacts = [];
    this.firstGround = null;
    this.recoveryBlend = 1;
  }

  start() {
    for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i];
      b.p.copy(this.prev[i]);
      b.prior.copy(b.p);
      b.last.copy(b.p);
      b.goal.copy(b.p);
      b.v.set(0, 0, 0);
      b.kick.set(0, 0, 0);
    }
    this.live = true;
    this.acc = 0;
  }

  /**
   * Re-engage motors after a knockdown (`release()`).
   * Motors ramp smoothly over `duration` seconds instead of snapping in a single frame.
   */
  recover(duration = 0.45) {
    this.free = false;
    this.recoveryRate = duration > 0 ? 1 / duration : 10;
    this.recoveryBlend = 0.1;
  }

  impact(actor, hit) {
    const size = (hit.amplitude ?? 1) * (hit.broken ? 1.23 : 1) * (actor.kind === 'dummy' ? 0.83 : 1);
    const impulse = size * (hit.rising ? 5.7 : hit.heavy ? 6.6 : 5.3);
    const dx = Math.sin(hit.angle ?? 0);
    const dz = Math.cos(hit.angle ?? 0);
    const raise = hit.rising ? 0.83 : hit.heavy ? -0.41 : 0.085;
    const slash = hit.slash ?? 1;
    const side = slash > 0 ? 5 : 8;
    const far = 13 - side;
    const main = hit.rising ? 1 : 2;
    for (const [i, f, twist] of [
      [main, 1, 0.03],
      [main === 1 ? 2 : 1, 0.55, 0],
      [side, 1.19, 0.27],
      [far, 0.25, -0.21],
      [side + 1, 0.37, 0.18],
      [0, 0.22, 0],
      [3, 0.38, 0],
      [4, 0.17, 0],
    ]) {
      const k = impulse * f;
      const torque = impulse * twist * slash;
      const add = this.b[i].kick;
      add.x += k * dx + torque * dz;
      add.z += k * dz - torque * dx;
      add.y += k * raise;
      add.clampLength(0, 11);
    }
    this.lastSeq = hit.seq ?? this.lastSeq + 1;
    this.applied++;
  }

  release(actor = {}) {
    const last = actor.blows?.at(-1);
    const dir = last?.source ?? (actor.yaw ?? 0) + Math.PI;
    const sn = Math.sin(dir);
    const cs = Math.cos(dir);
    const f = last?.heavy ? 0.78 : 0.56;
    const scale = actor.size ?? 1;
    const rise = Math.max(0, actor.vy ?? 0) / scale;
    const side = last?.slash ?? 1;
    this.free = true;
    this.recoveryBlend = 0;
    for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i];
      const legs = i > 10;
      const feet = i === 13 || i === 16;
      const drag = feet ? -0.26 : i === 12 || i === 15 ? -1.25 : legs ? 0.14 : f;
      const twist = (i === 5 || i === 6 ? 0.32 : i === 8 || i === 9 ? -0.32 : 0) * side;
      b.kick.multiplyScalar(0.63);
      b.v.multiplyScalar(0.76).clampLength(0, 5.5);
      b.v.x += sn * drag + cs * twist + ((actor.kx ?? 0) * 0.17) / scale;
      b.v.z += cs * drag - sn * twist + ((actor.kz ?? 0) * 0.17) / scale;
      b.v.y = Math.min(b.v.y, 0) + rise - (legs ? 0.16 : 0.61);
    }
  }

  integrate(actor, f) {
    const H = this.h;
    const prof = this.profile;
    const dmp = prof.damping;
    const scale = actor.size ?? 1;
    const scaled = 1 / scale;
    const floorWorld = this.groundHeight(actor.x ?? 0, actor.z ?? 0);
    const close = (actor.y ?? 0) - floorWorld < 0.018;
    const brace = (actor.kind === 'core' || actor.kind === 'titan' || actor.kind === 'bastion') && !actor.broken;
    const solid = actor.kind === 'dummy' || brace;
    const grounded = 1 - smooth(((actor.y ?? 0) - floorWorld) / 0.35);
    const attack = !!(actor.act !== 'hurt' && actor.act !== 'idle' && (actor.hp ?? 1) > 0);
    const gravity = this.free
      ? prof.freeGravity * scaled
      : (solid ? prof.braceGravity : prof.activeGravity) * grounded;

    if (!this.free && this.recoveryBlend < 1) {
      this.recoveryBlend = Math.min(1, this.recoveryBlend + (this.recoveryRate ?? 2.2) * H);
    }

    for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i];
      b.last.copy(b.p);
      b.goal.lerpVectors(this.prev[i], this.sample[i], f);
      b.v.add(b.kick);
      b.kick.set(0, 0, 0);
      const localGround = this.groundHeight(b.goal.x * scale, b.goal.z * scale) * scaled;
      b.planted = !this.free && this.recoveryBlend > 0.5 && (i === 13 || i === 16) && close && b.goal.y < localGround + 0.113;
      if (!this.free) {
        const stiffness =
          (solid ? 1.19 : 1) * (attack ? 1.52 : 1) * lerp(0.64, 1, grounded) * (actor.broken > 0 ? 0.82 : 1) * this.recoveryBlend;
        const w = b.planted ? 68 : b.f * stiffness;
        const zeta = b.planted ? dmp.planted : i === 0 ? dmp.pelvis : i === 4 ? dmp.head : i < 11 ? dmp.arm : dmp.leg;
        const kp = w * w * H;
        const kd = 2 * zeta * w * H;
        b.step.subVectors(b.goal, b.prior).multiplyScalar(1 / H).clampLength(0, 12);
        b.v
          .multiplyScalar(1 - kd)
          .addScaledVector(b.step, kd)
          .addScaledVector(b.prior, kp)
          .addScaledVector(b.p, -kp);
      }
      b.prior.copy(b.goal);
      b.v.y -= gravity * H;
      b.p.addScaledVector(b.v.clampLength(0, 15), H);
    }

    for (const link of this.links) link.lambda = 0;
    const wall = Number.isFinite(this.edge) ? (this.edge + 0.33) * scaled : Infinity;
    const iters = prof.iterations;
    for (let iter = 0; iter < iters; iter++) {
      for (let k = 0; k < this.links.length; k++) {
        const link = this.links[iter % 2 ? this.links.length - 1 - k : k];
        constrain(this.b[link.i], this.b[link.j], link);
      }
      for (let i = 0; i < this.b.length; i++) {
        const b = this.b[i];
        if (b.planted) b.p.lerp(b.goal, 0.61);
        if (!this.free) {
          const limit = (i === 0 ? 0.21 : i === 4 ? 0.44 : i < 5 ? 0.32 : i > 10 ? 0.31 : 0.57) / Math.max(0.25, this.recoveryBlend);
          const gap = b.step.subVectors(b.p, b.goal).length();
          if (gap > limit) b.p.addScaledVector(b.step, (limit / gap - 1) * 0.73);
        }
        const localFloor = this.groundHeight(b.p.x * scale, b.p.z * scale) * scaled;
        b.p.y = Math.max(localFloor + b.r, b.p.y);
        if (Number.isFinite(wall)) {
          const l2 = b.p.x * b.p.x + b.p.z * b.p.z;
          const L = wall - b.r;
          if (l2 > L * L) {
            const s = L / Math.sqrt(l2);
            b.p.x *= s;
            b.p.z *= s;
          }
        }
      }
    }

    let strike = null;
    for (let i = 0; i < this.b.length; i++) {
      const b = this.b[i];
      const v = b.v;
      const fall = v.y;
      const localFloor = this.groundHeight(b.p.x * scale, b.p.z * scale) * scaled;
      v.subVectors(b.p, b.last).multiplyScalar(1 / H);
      if (b.p.y < localFloor + b.r + 0.0005) {
        if (this.free && i !== 13 && i !== 16 && fall < -1.45 && b.last.y > localFloor + b.r + 0.0006) {
          const power = Math.min(1.18, -fall * Math.sqrt(1 / b.im) * scale * 0.115);
          if (power > 0.14 && (!strike || power > strike.force)) {
            strike = {
              k: 'bodyContact',
              id: actor.id,
              x: b.p.x * scale,
              z: b.p.z * scale,
              y: localFloor * scale + 0.043,
              yaw: Math.atan2(v.x, v.z),
              force: power,
              speed: Math.hypot(v.x, v.z) * scale,
              joint: i,
              n: this.substeps + 1 + (actor.slot ?? 0) * 11,
              at: actor.downTime ?? 0,
            };
          }
        }
        const friction = clamp(
          (this.free ? 0.056 : 0.021) + (0.42 * Math.max(0, -fall)) / Math.max(0.18, Math.hypot(v.x, v.z)),
          0,
          0.9,
        );
        v.x *= 1 - friction;
        v.z *= 1 - friction;
        if (this.free && fall < -1.65) v.y = Math.max(v.y, -0.13 * fall);
      }
      v.multiplyScalar(this.free ? 0.988 : 0.998).clampLength(0, 15);
    }

    if (strike && this.substeps - this.lastImpact >= 5) {
      this.lastImpact = this.substeps;
      if (this.firstGround === null) this.firstGround = actor.downTime ?? 0;
      if (this.contacts.length < 4) this.contacts.push(strike);
    }
    this.substeps++;
  }

  /**
   * Measure maximum bone-length error across all structural equality links (in metres).
   */
  maxBoneError() {
    let maxErr = 0;
    for (const link of this.links) {
      if (!link.structural) continue;
      const d = this.b[link.i].p.distanceTo(this.b[link.j].p);
      const err = Math.abs(d - link.min);
      if (err > maxErr) maxErr = err;
    }
    return maxErr;
  }

  /**
   * Measure maximum bone-length error on a reconstructed FK/IK pose.
   */
  maxPoseBoneError(pose) {
    if (!pose) return 0;
    const b = this.profile.bones;
    const pairs = [
      [pose.base, pose.waist, vecLen(b.waist)],
      [pose.waist, pose.chest, vecLen(b.chest)],
      [pose.chest, pose.neck, vecLen(b.neck)],
      [pose.neck, pose.head, vecLen(b.head)],
      [pose.right.hip, pose.right.knee, b.thigh],
      [pose.right.knee, pose.right.ankle, b.shin],
      [pose.left.hip, pose.left.knee, b.thigh],
      [pose.left.knee, pose.left.ankle, b.shin],
      [pose.a.sh, pose.a.elbow, b.upperArm],
      [pose.a.elbow, pose.a.hand, b.foreArm],
      [pose.o.sh, pose.o.elbow, b.upperArm],
      [pose.o.elbow, pose.o.hand, b.foreArm],
    ];
    let maxErr = 0;
    for (const [p0, p1, expected] of pairs) {
      const err = Math.abs(p0.distanceTo(p1) - expected);
      if (err > maxErr) maxErr = err;
    }
    return maxErr;
  }

  step(actor, pose, dt) {
    if (this.disposed || actor.player) return pose;
    const life = actor.life ?? 0;
    const hp = actor.hp ?? 1;
    if (
      (this.lastID && this.lastID !== actor.id) ||
      this.lastLife > life ||
      (this.initial && Math.hypot((actor.x ?? 0) - this.x, (actor.z ?? 0) - this.z) > 2.35)
    ) {
      this.reset();
    }
    this.lastID = actor.id ?? '';
    this.lastLife = life;
    this.x = actor.x ?? 0;
    this.z = actor.z ?? 0;

    const dead = hp <= 0 || actor.act === 'ko';
    const blow = actor.blows?.at(-1);
    const age = blow ? life - (blow.at ?? 0) : 1e3;
    const land = actor.landing ? life - (actor.landing.at ?? 0) : 1e3;
    const floorWorld = this.groundHeight(this.x, this.z);
    const weight = dead
      ? 1
      : Math.max(
          this.recoveryBlend < 1 ? 1 : 0,
          smooth((actor.broken || 0) / 12),
          1 - smooth((age - 26) / 19),
          1 - smooth((land - 11) / 12),
          smooth(((actor.y ?? 0) - floorWorld) / 0.1),
        );

    if (weight <= 0.0001) {
      this.live = false;
      this.pose = pose;
      this.initial = true;
      targetFromPose(actor, pose, this.prev);
      return pose;
    }

    targetFromPose(actor, pose, this.sample);
    if (!this.initial) {
      for (let i = 0; i < this.prev.length; i++) this.prev[i].copy(this.sample[i]);
      this.initial = true;
    }
    if (!this.live) this.start();

    if (blow) {
      for (const h of actor.blows) {
        if ((h.seq ?? 0) > this.lastSeq && life - (h.at ?? 0) < 6) this.impact(actor, h);
      }
    }
    if (actor.landing && actor.landing.at !== this.landed) {
      this.landed = actor.landing.at;
      for (const i of [0, 1, 2, 3, 4, 6, 7, 9, 10]) {
        this.b[i].kick.y -= actor.landing.force * (i < 3 ? 2.5 : 1.6);
      }
    }
    if (dead && !this.free) this.release(actor);
    if (actor.freeze || dt <= 0) return this.pose ?? pose;

    this.acc += Math.min(dt, 0.08334);
    const count = Math.min(10, Math.floor((this.acc + 1e-8) / this.h));
    if (!count) return this.pose ?? pose;
    this.acc -= count * this.h;
    for (let i = 1; i <= count; i++) this.integrate(actor, i / count);

    const c = Math.cos(actor.yaw ?? 0);
    const k = Math.sin(actor.yaw ?? 0);
    const scaled = 1 / (actor.size ?? 1);
    const v = nodesFromPose(pose).map((p, i) => {
      const b = this.b[i];
      const x = b.p.x - (actor.x ?? 0) * scaled;
      const z = b.p.z - (actor.z ?? 0) * scaled;
      this.prev[i].copy(this.sample[i]);
      return V(c * x - k * z, b.p.y - (actor.y ?? 0) * scaled, k * x + c * z).lerp(p, 1 - weight);
    });
    this.pose = rebuildPose(actor, pose, v, this.pose, count * this.h, weight, this.profile, this.groundHeight);
    return this.pose;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.live = false;
    this.pose = null;
    this.contacts.length = 0;
    this.links.length = 0;
    this.b.length = 0;
    this.groundHeight = () => 0;
  }
}

export function interpolateActivePose(a, b, t, floor, profile = DEFAULT_ACTIVE_BODY_PROFILE) {
  const bones = profile.bones;
  const h = 1 / profile.stepHz;
  const pose = { ...b, frames: {}, base: a.base.clone().lerp(b.base, t) };
  for (const k of ['hipsQ', 'spineQ', 'bodyQ', 'headQ']) pose[k] = a[k].clone().slerp(b[k], t);
  for (const k in b.frames) pose.frames[k] = a.frames[k].clone().slerp(b.frames[k], t);
  pose.waist = originAt(bones.waist[0], bones.waist[1], bones.waist[2], pose.spineQ, pose.base);
  pose.chest = originAt(bones.chest[0], bones.chest[1], bones.chest[2], pose.bodyQ, pose.waist);
  pose.neck = originAt(bones.neck[0], bones.neck[1], bones.neck[2], pose.bodyQ, pose.chest);
  pose.head = originAt(bones.head[0], bones.head[1], bones.head[2], pose.headQ, pose.neck);
  for (const [side, leg, arm, sign] of [
    ['R', 'right', 'a', -1],
    ['L', 'left', 'o', 1],
  ]) {
    const hip = originAt(bones.hip[0] * sign, bones.hip[1], bones.hip[2], pose.hipsQ, pose.base);
    const knee = originAt(0, -bones.thigh, 0, pose.frames['thigh' + side], hip);
    const ankle = originAt(0, -bones.shin, 0, pose.frames['shin' + side], knee);
    const q = a[leg].q.clone().slerp(b[leg].q, t);
    supportLeg(pose.frames, side, sign, hip, ankle, knee, q, floor, profile, h);
    const sh = originAt(bones.shoulder[0] * sign, bones.shoulder[1], bones.shoulder[2], pose.bodyQ, pose.chest);
    const elbow = originAt(0, -bones.upperArm, 0, pose.frames['arm' + side], sh);
    const hand = originAt(0, -bones.foreArm, 0, pose.frames['fore' + side], elbow);
    pose[leg] = { hip, knee, ankle, q };
    pose[arm] = { sh, elbow, hand };
  }
  pose.dir = Y.clone().applyQuaternion(pose.frames.stroke);
  pose.tip = pose.a.hand.clone().addScaledVector(pose.dir, bones.toolTip);
  pose.end = pose.a.hand.clone().addScaledVector(pose.dir, bones.toolEnd);
  return pose;
}

export class ActiveBodyDriver {
  constructor(motion, options = {}) {
    this.motion = motion;
    this.body = new ActiveBody(options);
    this.tick = -1;
    this.from = null;
    this.to = null;
  }

  advance(actor, tick, clock) {
    if (tick === this.tick) return;
    const dt = actor.freeze ? 0 : 1 / 60;
    if (this.tick > tick) this.body.reset();
    const target = this.motion.sample(actor, actor.t, clock, dt);
    const floor = (this.body.groundHeight(actor.x ?? 0, actor.z ?? 0) - (actor.y ?? 0)) / (actor.size ?? 1);
    const pose = plantedPose(this.body.step(actor, target, dt), floor, this.body.profile);
    this.from = tick === this.tick + 1 ? this.to : null;
    this.to = {
      pose,
      x: actor.x,
      y: actor.y,
      z: actor.z,
      yaw: actor.yaw,
      seq: actor.seq,
      t: actor.t,
      freeze: actor.freeze,
    };
    this.tick = tick;
  }

  display(actor, alpha) {
    const b = this.to;
    const v = this.from;
    if (!v || alpha >= 1 || actor.freeze || v.seq !== b.seq || v.pose === b.pose) {
      return { pose: b?.pose ?? null, unit: actor };
    }
    const scale = actor.size ?? 1;
    const wx = lerp(v.x, b.x, alpha);
    const wz = lerp(v.z, b.z, alpha);
    const floor = (this.body.groundHeight(wx, wz) - lerp(v.y, b.y, alpha)) / scale;
    return {
      pose: interpolateActivePose(v.pose, b.pose, alpha, floor, this.body.profile),
      unit: {
        ...actor,
        x: wx,
        y: lerp(v.y, b.y, alpha),
        z: wz,
        yaw: v.yaw + wrap(b.yaw - v.yaw) * alpha,
        t: lerp(v.t, b.t, alpha),
      },
    };
  }

  dispose() {
    this.body.dispose();
    this.from = null;
    this.to = null;
  }
}
