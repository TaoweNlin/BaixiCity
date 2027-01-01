// Self-contained pure-math IK and frame transport helpers for @arcforge2/physics.
// Avoids any sibling Level 3 import into @arcforge2/animation.
import { Vector3, Quaternion, Matrix4 } from 'three';
import { clamp } from '@arcforge2/core';

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);
const AXIS_Z = new Vector3(0, 0, 1);

/**
 * Analytic two-bone IK joint solver on the constraint circle around (base -> tip).
 * Preserves bend continuity around singularities and clamps the middle joint above `floor`.
 */
export function solveTwoBoneJoint(
  base,
  tip,
  pole,
  a,
  b,
  side = 0,
  prior = null,
  dt = 1 / 60,
  floor = 0.11,
) {
  const normal = tip.clone().sub(base);
  const d = clamp(normal.length(), Math.abs(a - b) + 0.0001, a + b - 0.0002);
  if (normal.lengthSq() < 1e-12) normal.set(0, -1, 0);
  normal.normalize();
  tip.copy(base).addScaledVector(normal, d);

  const bendPole = pole.clone().addScaledVector(normal, -pole.dot(normal));
  if (bendPole.lengthSq() < 0.0001) {
    bendPole.crossVectors(normal, Math.abs(normal.x) < 0.9 ? AXIS_X : AXIS_Z);
  }
  const h = (a * a - b * b + d * d) / (2 * d);
  const mid = base.clone().addScaledVector(normal, h);
  const radius = Math.sqrt(Math.max(0, a * a - h * h));
  bendPole.normalize();

  if (radius > 0.001) {
    const up = AXIS_Y.clone().addScaledVector(normal, -normal.y);
    if (up.lengthSq() < 1e-7) up.copy(AXIS_X).addScaledVector(normal, -normal.x);
    up.normalize();
    const right = new Vector3().crossVectors(up, normal).normalize();
    const maxA = side ? Math.acos(clamp((floor - mid.y) / Math.max(0.00001, radius * up.y), -1, 1)) : Math.PI;
    let value = Math.atan2(bendPole.dot(right), bendPole.dot(up));
    if (prior) {
      const q = prior.clone().sub(mid);
      const px = q.dot(right);
      const py = q.dot(up);
      if (px * px + py * py > 0.0000001) {
        let last = Math.atan2(px, py);
        if (Math.abs(value) > maxA && Math.abs(last) > 1.32 && Math.abs(value - last) > Math.PI) {
          value = Math.sign(last) * maxA;
        }
        value = clamp(value, -maxA, maxA);
        last = clamp(last, -maxA, maxA);
        let diff = value - last;
        if (maxA >= Math.PI - 0.00001) diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const limit = clamp(dt, 0, 0.065) * (side ? 31 : 42);
        value = last + clamp(diff, -limit, limit);
        if (maxA >= Math.PI - 0.00001) value = Math.atan2(Math.sin(value), Math.cos(value));
      }
    }
    value = clamp(value, -maxA, maxA);
    bendPole.copy(up).multiplyScalar(Math.cos(value)).addScaledVector(right, Math.sin(value));
  }
  return mid.addScaledVector(bendPole, radius);
}

export function orientSegment(a, b, guide, old, dt, rate) {
  const up = a.clone().sub(b);
  if (up.lengthSq() < 1e-12) return old ? old.clone() : new Quaternion();
  up.normalize();
  const target = guide.clone().addScaledVector(up, -guide.dot(up));
  const length = target.length();
  if (length < 1e-5) {
    target.copy(Math.abs(up.x) < 0.8 ? AXIS_X : AXIS_Z);
    target.addScaledVector(up, -target.dot(up));
  }
  target.normalize();
  if (old) {
    const priorAxis = AXIS_Y.clone().applyQuaternion(old);
    const transport = new Quaternion().setFromUnitVectors(priorAxis, up);
    const prior = AXIS_Z.clone().applyQuaternion(old).applyQuaternion(transport);
    const roll = Math.atan2(new Vector3().crossVectors(prior, target).dot(up), prior.dot(target));
    const cap = clamp(dt, 0, 0.052) * rate * clamp(length / 0.29, 0.028, 1);
    target.copy(prior).applyAxisAngle(up, clamp(roll, -cap, cap));
  }
  const right = new Vector3().crossVectors(up, target).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(right, up, new Vector3().crossVectors(right, up).normalize()),
  );
}

export function orientRigFrames(s, before, dt) {
  const frames = {};
  const forward = AXIS_Z.clone().applyQuaternion(s.bodyQ);
  const side = AXIS_X.clone().applyQuaternion(s.bodyQ);
  const add = (id, a, b, guide, rate) => {
    frames[id] = orientSegment(a, b, guide, before?.[id], dt, rate);
  };
  for (const [name, leg, arm, sign] of [
    ['R', s.right, s.a, -1],
    ['L', s.left, s.o, 1],
  ]) {
    const share = s.profile ? s.profile.thigh / (s.profile.thigh + s.profile.shin) : 0.509;
    const ray = leg.knee.clone().sub(leg.hip.clone().lerp(leg.ankle, share));
    const length = ray.length();
    const knee = ray
      .clone()
      .normalize()
      .lerp(AXIS_Z.clone().applyQuaternion(leg.q), 0.23 * clamp(1 - length / 0.14, 0, 1))
      .normalize();
    add('thigh' + name, leg.hip, leg.knee, knee, 30);
    add('shin' + name, leg.knee, leg.ankle, knee, 30);
    const ref = forward.clone().addScaledVector(side, sign * 0.45).normalize();
    add('arm' + name, arm.sh, arm.elbow, ref, 24);
    add('fore' + name, arm.elbow, arm.hand, ref, 29);
    if (sign < 0) {
      const f = frames.foreR;
      const across = AXIS_X.clone().applyQuaternion(f);
      const up = AXIS_Y.clone().applyQuaternion(f);
      const grip = s.dir.clone().addScaledVector(up, -up.dot(s.dir));
      if (across.dot(grip) < 0) grip.negate();
      const bias = across.lerp(grip, 0.68).normalize();
      const guide = new Vector3().crossVectors(bias, up).normalize();
      add('handR', arm.elbow, arm.hand, guide, 32);
    }
  }
  add('stroke', s.a.hand, s.end, s.a.hand.clone().sub(s.a.elbow).normalize(), 39);
  return frames;
}
