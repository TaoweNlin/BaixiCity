// Parameterized 17-node XPBD residual spring-damper character physics rig
// (from engine/physics/physical.js), decoupled from @arcforge2/animation.
import { Quaternion, Euler } from 'three';
import { clamp, smoothstep as ramp } from '@arcforge2/core';
import { V, solveTwoBoneJoint, orientRigFrames } from './rig-math.js';

const Q = () => new Quaternion();
const UP = V(0, 1, 0);
const delta = (a, b) => b.clone().sub(a);

function align(a, b, limit) {
  if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return Q();
  const q = Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  return Q().rotateTowards(q, limit);
}

// Default: [mass (kg), contactRadius (m), servoFrequency (rad/s), maxTravel (m)].
export const DEFAULT_ACTIVE_PILOT_PARTS = Object.freeze([
  Object.freeze([7.6, 0.123, 36, 0.072]),
  Object.freeze([3.3, 0.107, 31, 0.087]),
  Object.freeze([8.4, 0.119, 25, 0.112]),
  Object.freeze([1.4, 0.076, 26, 0.134]),
  Object.freeze([4.1, 0.113, 22, 0.148]),
  Object.freeze([1.9, 0.057, 25, 0.118]),
  Object.freeze([1.12, 0.053, 23, 0.141]),
  Object.freeze([0.61, 0.054, 18, 0.172]),
  Object.freeze([1.9, 0.057, 25, 0.118]),
  Object.freeze([1.12, 0.053, 23, 0.141]),
  Object.freeze([0.61, 0.054, 18, 0.172]),
  Object.freeze([3.61, 0.085, 35, 0.068]),
  Object.freeze([2.88, 0.075, 25, 0.097]),
  Object.freeze([1.32, 0.072, 21, 0.14]),
  Object.freeze([3.61, 0.085, 35, 0.068]),
  Object.freeze([2.88, 0.075, 25, 0.097]),
  Object.freeze([1.32, 0.072, 21, 0.14]),
]);

function targets(s, t) {
  return [
    s.base,
    s.waist,
    s.chest,
    s.neck,
    s.head,
    s.a.sh,
    s.a.elbow,
    t[0].point,
    s.o.sh,
    s.o.elbow,
    t[1].point,
    s.right.hip,
    s.right.knee,
    s.right.ankle,
    s.left.hip,
    s.left.knee,
    s.left.ankle,
  ];
}

function buildGraph() {
  const links = [];
  const add = (a, b, slack = 0, compliance = 0) => links.push({ a, b, slack, compliance, lambda: 0, len: 0 });
  for (const i of [0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15]) add(i, i + 1);
  for (const [a, b] of [
    [5, 8],
    [11, 14],
    [2, 5],
    [2, 8],
    [0, 11],
    [0, 14],
    [5, 3],
    [8, 3],
    [5, 1],
    [8, 1],
  ]) {
    add(a, b);
  }
  for (const i of [5, 8]) {
    add(i, i + 2, 0.05, 0.000016);
    add(i + 6, i + 8, 0.066, 0.000009);
    add(i, i + 6, 0.035, 0.000014);
    add(i, i === 5 ? 14 : 11, 0.05, 0.000011);
    add(2, i + 1, 0.066);
    add(4, i + 1, 0.082);
    add(0, i + 2, 0.128);
  }
  add(0, 2, 0.012);
  add(1, 3, 0.014);
  add(2, 4, 0.018);
  add(12, 15, 0.052);
  add(6, 9, 0.103);
  return links;
}

function project(link, bodies, h) {
  const a = bodies[link.a];
  const b = bodies[link.b];
  const x = b.p.x - a.p.x;
  const y = b.p.y - a.p.y;
  const z = b.p.z - a.p.z;
  const d = Math.sqrt(x * x + y * y + z * z);
  const e = d - clamp(d, link.len - link.slack, link.len + link.slack);
  if (!e || d < 1e-7) return;
  const alpha = link.compliance / (h * h);
  const dL = (-e - alpha * link.lambda) / (a.w + b.w + alpha);
  link.lambda += dL;
  const k = (a.w * dL) / d;
  const m = (b.w * dL) / d;
  a.p.x -= k * x;
  a.p.y -= k * y;
  a.p.z -= k * z;
  b.p.x += m * x;
  b.p.y += m * y;
  b.p.z += m * z;
}

function collectWalls(input) {
  const list = [];
  const sn = Math.sin(input.yaw);
  const cs = Math.cos(input.yaw);
  for (const b of input.near || []) {
    if (!(b.mask & 1) || b.y + b.h < input.y + 0.08 || b.y > input.y + 2.42) continue;
    if (b.section) {
      if (b.section.disc(input.x, input.z, 1.11, input.y + 1.3)) {
        list.push({ shape: b.section, x: input.x, y: input.y, z: input.z, c: cs, s: sn });
      }
      continue;
    }
    const x = input.x - b.x;
    const z = input.z - b.z;
    const u = x * b.c - z * b.s;
    const v = x * b.s + z * b.c;
    if (Math.abs(u) > b.w * 0.5 + 1.23 || Math.abs(v) > b.d * 0.5 + 1.23) continue;
    list.push({
      u,
      v,
      c: cs * b.c + sn * b.s,
      s: sn * b.c - cs * b.s,
      w: b.w * 0.5,
      d: b.d * 0.5,
      y: b.y - input.y,
      h: b.h,
    });
  }
  return list;
}

function resolve(b, obstacles, floor) {
  const { p, r } = b;
  if (b.plant >= 0.999) return 0;
  let n = 0;
  if (p.y < floor + r) {
    p.y = floor + r;
    n++;
  }
  for (const o of obstacles) {
    if (o.shape) {
      const h = o.y + p.y;
      if (h + r <= o.shape.down || h - r >= o.shape.up) continue;
      const contact = o.shape.disc(o.x + p.x * o.c + p.z * o.s, o.z + p.z * o.c - p.x * o.s, r, h);
      if (contact) {
        p.x += (contact.x * o.c - contact.z * o.s) * contact.depth;
        p.z += (contact.z * o.c + contact.x * o.s) * contact.depth;
        n++;
      }
      continue;
    }
    const x = o.u + p.x * o.c + p.z * o.s;
    const z = o.v + p.z * o.c - p.x * o.s;
    const y = p.y - o.y;
    if (y < -r || y > o.h + r || Math.abs(x) > o.w + r || Math.abs(z) > o.d + r) continue;
    const dx = o.w + r - Math.abs(x);
    const dz = o.d + r - Math.abs(z);
    const dy = Math.min(y + r, o.h + r - y);
    if (dy < Math.min(dx, dz)) p.y += dy * (y > o.h * 0.5 ? 1 : -1);
    else if (dx < dz) {
      const u = Math.sign(x) * dx;
      p.x += o.c * u;
      p.z += o.s * u;
    } else {
      const v = Math.sign(z) * dz;
      p.x -= o.s * v;
      p.z += o.c * v;
    }
    n++;
  }
  return n;
}

export function updateLegs(p, prior, dt) {
  const frames = orientRigFrames(p, prior, dt);
  for (const key of ['thighR', 'shinR', 'thighL', 'shinL']) p.frames[key] = frames[key];
  return frames;
}

export class ActivePilot {
  constructor(profile = { thigh: 0.46, shin: 0.445 }, options = {}) {
    this.profile = profile;
    const parts = options.parts ?? DEFAULT_ACTIVE_PILOT_PARTS;
    if (parts.length !== 17) {
      throw new Error(`ActivePilot requires exactly 17 parts, got ${parts.length}`);
    }
    this.iterations = options.iterations ?? 5;
    this.stepHz = options.stepHz ?? 120;
    this.bodies = parts.map(([mass, r, w0, cap]) => ({
      im: 1 / mass,
      w: 1 / mass,
      r,
      w0,
      cap,
      p: V(),
      v: V(),
      goal: V(),
      prev: V(),
      last: V(),
      kick: V(),
      offset: V(),
      plant: 0,
    }));
    this.links = buildGraph();
    this.velocity = V();
    this.acc = V();
    this.tmp = V();
    this.impulses = 0;
    this.substeps = 0;
    this.disposed = false;
    this.reset();
  }

  reset() {
    this.live = false;
    this.previous = null;
    this.lastTurn = 0;
    this.lastYaw = 0;
    this.contacts = 0;
    this.peak = 0;
    this.lean = 0;
    this.bend = 0;
    this.stagger = 0;
    this.hitSide = 0;
    this.touch = null;
    this.velocity.set(0, 0, 0);
    for (const b of this.bodies) {
      b.v.set(0, 0, 0);
      b.kick.set(0, 0, 0);
      b.offset.set(0, 0, 0);
    }
  }

  impulse(index, vector) {
    const b = this.bodies[index];
    b.kick.addScaledVector(vector, b.im).clampLength(0, 6);
    this.impulses++;
  }

  solve(p, t, dt, input) {
    if (this.disposed) return;
    if (!input || !input.enabled) {
      if (this.live) this.reset();
      return;
    }
    const b = this.bodies;
    const s = targets(p, t);
    const yaw = input.yaw ?? 0;
    const velocity = V(input.vx ?? 0, input.vy ?? 0, input.vz ?? 0);
    const air = input.air;
    const ground = input.ground;
    const spin = input.turn || 0;
    if (!this.live) {
      this.lastTurn = spin;
      this.lastYaw = yaw;
      this.velocity.copy(velocity);
      this.live = true;
      for (let i = 0; i < b.length; i++) {
        b[i].prev.copy(s[i]);
        b[i].p.copy(s[i]);
      }
    }
    const n = Math.max(1, Math.round(dt * this.stepHz));
    const h = dt / n;
    const acc = this.acc
      .subVectors(velocity, this.velocity)
      .multiplyScalar(1 / Math.max(1e-6, dt))
      .applyAxisAngle(UP, -yaw)
      .clampLength(0, 84);
    const rotation = this.lastYaw - yaw;
    const twist = clamp((spin - this.lastTurn) / Math.max(1e-6, dt), -76, 76);
    const obs = collectWalls(input);
    const floor = ground ? -0.006 : -Math.max(0, input.altitude ?? 1);
    const compression = ground ? clamp((input.impact || 0) * 0.052, 0, 0.88) : 0;
    if (compression) {
      this.impulse(0, V(0, -11 * compression, 2.8 * compression));
      this.impulse(2, V(0, -16 * compression, 12 * compression));
      this.impulse(4, V(0, -5 * compression, 4 * compression));
      this.bend = Math.max(this.bend, 0.215 * compression);
    }
    if (input.strike) {
      const hit = input.strike;
      const dir = V(hit.x, 0, hit.z).normalize().applyAxisAngle(UP, -yaw);
      const strength = clamp(hit.speed / (air ? 26 : 6.2), 0.16, 1);
      const left = dir.x < -0.136 || (Math.abs(dir.x) <= 0.136 && spin > 0);
      const shoulder = left ? 8 : 5;
      this.impulse(shoulder, dir.clone().multiplyScalar(5.84 * strength));
      this.impulse(2, dir.clone().multiplyScalar(12.6 * strength));
      this.impulse(shoulder + 1, dir.clone().multiplyScalar(1.81 * strength));
      this.impulse(4, V(dir.x * 0.8, -0.55, dir.z * 0.81).multiplyScalar(strength));
      this.touch = dir;
      this.hitSide = left ? 1 : -1;
      this.stagger = strength;
    }
    if (air?.jerk > 0) {
      const force = air.jerk * 1.36;
      this.impulse(air.hand ? 10 : 7, V(air.lineX, air.lineY, air.lineZ).multiplyScalar(force));
      this.impulse(air.hand ? 8 : 5, V(air.lineX, air.lineY, air.lineZ).multiplyScalar(force * 2.42));
    }
    this.velocity.copy(velocity);
    this.lastYaw = yaw;
    this.lastTurn = spin;
    this.contacts = 0;
    this.peak = 0;
    for (let i = 0; i < b.length; i++) {
      const q = b[i];
      q.offset.applyAxisAngle(UP, rotation);
      q.v.applyAxisAngle(UP, rotation).add(q.kick);
      q.kick.set(0, 0, 0);
      q.plant = ground && (i === 13 || i === 16) ? 1 - ramp(0.111, 0.245, s[i].y) : 0;
      q.w = q.im * (1 - 0.999 * q.plant);
    }
    for (let step = 0; step < n; step++) {
      this.substeps++;
      for (let i = 0; i < b.length; i++) {
        const q = b[i];
        const { offset, v } = q;
        q.goal.lerpVectors(q.prev, s[i], (step + 1) / n);
        q.last.copy(offset);
        const follow =
          (air?.mode === 'glide' && (i === 7 || i === 10)) ||
          (air?.attached && i === (air.hand ? 10 : 7));
        const f =
          q.w0 *
          (1 + 0.65 * q.plant + (follow ? 0.71 : 0)) *
          (1 - (i === 4 ? 0.21 : i > 4 && i < 11 ? 0.348 : 0.072) * this.stagger);
        const inertia =
          (ground ? (i < 2 ? 0.17 : i < 11 ? 0.51 : 0.146) : i < 2 ? 0.15 : i < 11 ? 0.365 : 0.41) *
          (1 - q.plant);
        const torque = twist * inertia * 0.65;
        v.x += h * (-inertia * acc.x - torque * q.goal.z);
        v.y += h * (-inertia * acc.y - (air ? 1.32 : 0.31) * (1 - q.plant));
        v.z += h * (-inertia * acc.z + torque * q.goal.x);
        const damping = i === 4 ? 0.59 : i > 4 && i < 11 ? 0.69 : 0.86;
        v.addScaledVector(offset, -h * f * f)
          .multiplyScalar(1 / (1 + 2 * damping * f * h))
          .clampLength(0, 6.5);
        q.p.copy(q.goal).add(offset).addScaledVector(v, h);
      }
      for (const l of this.links) {
        l.lambda = 0;
        l.len = b[l.a].goal.distanceTo(b[l.b].goal);
      }
      for (let it = 0; it < this.iterations; it++) {
        for (let j = 0; j < this.links.length; j++) {
          project(this.links[it % 2 ? this.links.length - 1 - j : j], b, h);
        }
        for (let i = 0; i < b.length; i++) {
          const q = b[i];
          if (q.plant) q.p.lerp(q.goal, q.plant);
          this.contacts += resolve(q, obs, floor);
          q.offset.subVectors(q.p, q.goal).clampLength(0, q.cap);
          q.p.copy(q.goal).add(q.offset);
        }
      }
      for (const q of b) {
        q.v.subVectors(q.offset, q.last).multiplyScalar(1 / h).clampLength(0, 5.8);
        this.peak = Math.max(this.peak, q.offset.length());
      }
    }
    for (let i = 0; i < b.length; i++) b[i].prev.copy(s[i]);
    this.bend *= Math.exp(-9.7 * dt);
    this.stagger *= Math.exp(-6.34 * dt);

    const d = (i, j, limit) => align(delta(s[i], s[j]), delta(b[i].p, b[j].p), limit);
    const hip = d(11, 14, 0.074);
    const low = d(0, 1, 0.131);
    const torso = d(1, 2, 0.172);
    const face = d(3, 4, 0.17);
    const bank = d(5, 8, 0.145);
    torso
      .premultiply(bank)
      .premultiply(
        Q().setFromEuler(
          new Euler(
            this.bend - 0.081 * this.stagger,
            this.stagger * this.hitSide * 0.183,
            this.stagger * this.hitSide * 0.075,
          ),
        ),
      );
    const base = b[0].offset.clone();
    if (ground) {
      base.y = Math.min(0, base.y) - this.bend * 0.252 - 0.035 * this.stagger;
      base.x *= 0.61;
      base.z *= 0.68;
      const reach = this.profile.thigh + this.profile.shin - 0.00031;
      for (const i of [11, 14]) {
        if (b[i + 2].plant < 0.86) continue;
        const v = delta(s[0], s[i]).applyQuaternion(hip).add(s[0]).sub(s[i + 2]);
        const radius = Math.sqrt(Math.max(0.06, reach * reach - (v.x + base.x) ** 2 - (v.z + base.z) ** 2));
        base.y = Math.min(base.y, radius - v.y);
      }
    }
    p.base = s[0].clone().add(base);
    p.hipsQ = hip.clone().multiply(p.hipsQ);
    p.spineQ = low.clone().multiply(p.spineQ);
    p.bodyQ = torso.clone().multiply(p.bodyQ);
    p.headQ = face.clone().multiply(p.headQ);
    if (p.neckQ) p.neckQ = Q().slerp(torso, 0.45).slerp(face, 0.5).multiply(p.neckQ);
    p.waist = delta(s[0], s[1]).applyQuaternion(low).add(p.base);
    p.chest = delta(s[1], s[2]).applyQuaternion(torso).add(p.waist);
    p.neck = delta(s[2], s[3]).applyQuaternion(torso).add(p.chest);
    p.head = delta(s[3], s[4]).applyQuaternion(face).add(p.neck);
    for (const [i, tag, side, key] of [
      [5, 'right', -1, 'a'],
      [8, 'left', 1, 'o'],
    ]) {
      const j = i + 6;
      const leg = p[tag];
      const arm = p[key];
      const contact = t[i === 5 ? 0 : 1];
      const socket = delta(s[0], s[j]).applyQuaternion(hip).add(p.base);
      const ankle = s[j + 2].clone().addScaledVector(b[j + 2].offset, 1 - b[j + 2].plant);
      if (ground) ankle.y = Math.max(ankle.y, Math.min(s[j + 2].y, 0.09));
      const dir = delta(s[j], s[j + 1]).addScaledVector(b[j + 1].offset, 0.54);
      const pole = dir.add(V(0.00034 * side, 0, 0.0013));
      const knee = solveTwoBoneJoint(
        socket,
        ankle,
        pole,
        this.profile.thigh,
        this.profile.shin,
        side,
        null,
        dt,
        floor + 0.075,
      );
      p[tag] = { ...leg, hip: socket, knee, ankle, q: d(j + 1, j + 2, 0.108 * (1 - b[j + 2].plant)).multiply(leg.q) };
      arm.sh = delta(s[2], s[i]).applyQuaternion(torso).add(p.chest);
      const correction = delta(s[i], arm.sh).sub(b[i].offset);
      contact.point = contact.point.clone().add(b[i + 2].offset).addScaledVector(correction, 0.83);
      contact.pole.addScaledVector(this.tmp.subVectors(b[i + 1].offset, b[i].offset), 2.33);
      if (this.stagger > 0.012 && this.touch && contact.away > 0.36 && side === this.hitSide) {
        const brace = V(side * 0.179, -0.024, 0.223).add(arm.sh);
        brace.addScaledVector(this.touch, -0.062);
        contact.point.lerp(brace, this.stagger * 0.65);
        contact.pole.lerp(V(side * 0.819, -0.78, -0.572), this.stagger * 0.69);
        contact.close *= 1 - this.stagger * 0.677;
      }
    }
    this.lean = torso.angleTo(Q());
    this.previous = updateLegs(p, this.previous, dt);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.live = false;
    this.previous = null;
    this.links.length = 0;
    this.bodies.length = 0;
  }
}
