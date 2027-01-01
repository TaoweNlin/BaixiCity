import { Spring, clamp, lerp, damp, wrap, smooth } from '@arcforge2/core';
import { direction, distance3, raySphere, pointAt, normalizeCollisionProbe } from './geometry.js';

export function basis(yaw, pitch) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  const a = Math.cos(pitch);
  const b = Math.sin(pitch);
  return { forward: { x: s * a, y: -b, z: c * a }, right: { x: -c, y: 0, z: s } };
}

/**
 * Over-the-shoulder TPS camera with 5 closed-form spring impulse channels,
 * shoulder crossing, predictive travel-path clearance, and sub-tick interpolation.
 * Accepts any abstract CollisionProbe (`{ cast, ray?, hasUpcomingBoxes? }` or function).
 */
export class ShoulderCamera {
  constructor({
    yaw = Math.PI,
    pitch = 0.02,
    side = 1,
    distance = 3.16,
    offset = 0.77,
    eye = 1.48,
    fov = 56,
    aimFov = 39,
    aimDistance = 2.01,
    padding = 0.18,
  } = {}) {
    Object.assign(this, { yaw, pitch, side, distance, offset, eye, fov, aimFov, aimDistance, padding });
    this.shoulder = side;
    this.arm = Infinity;
    this.focus = 0;
    this.speed = 0;
    this.height = null;
    this.position = null;
    this.forward = basis(yaw, pitch).forward;
    this.previous = null;
    this.snapshot = null;
    this.crossing = side;
    this.upward = new Spring(5.1, 0.57);
    this.lateral = new Spring(5.7, 0.64);
    this.rollSpring = new Spring(4.6, 0.56);
    this.pull = new Spring(7.2, 0.63);
    this.vertical = new Spring(4.1, 0.74);
    this.roll = 0;
    this.impulses = 0;
    this.effects = true;
    this.viewYaw = yaw;
    this.viewPitch = pitch;
    this.lens = fov;
  }

  look(dx, dy, { invert = false, sensitivity = 1 } = {}) {
    const k = 0.00239 * sensitivity * (1 - this.focus * 0.46);
    this.yaw = wrap(this.yaw - dx * k);
    this.pitch = clamp(this.pitch + dy * k * (invert ? -1 : 1), -1.12, 1.19);
  }

  swap() {
    this.shoulder *= -1;
  }

  impulse(strength = 1) {
    const f = (1 - this.focus * 0.42) * strength;
    const a = ++this.impulses * 2.4;
    this.upward.kick(0.85 * f);
    this.lateral.kick(Math.sin(a) * 0.27 * f);
    this.rollSpring.kick((Math.cos(a) * 0.28 + 0.17 * this.side) * f);
    this.pull.kick(2.48 * f);
  }

  land(speed) {
    this.vertical.kick(-clamp(speed * 0.27, 0.64, 2.85));
  }

  sample(alpha = 1) {
    const p = this.previous;
    if (!p || alpha >= 1) return this;
    const blend = (key) => lerp(p[key], this[key], alpha);
    const position = {
      x: lerp(p.position.x, this.position.x, alpha),
      y: lerp(p.position.y, this.position.y, alpha),
      z: lerp(p.position.z, this.position.z, alpha),
    };
    const yaw = p.yaw + wrap(this.yaw - p.yaw) * alpha;
    const viewYaw = p.viewYaw + wrap(this.viewYaw - p.viewYaw) * alpha;
    const pitch = blend('pitch');
    const viewPitch = blend('viewPitch');
    return {
      position,
      forward: basis(viewYaw, viewPitch).forward,
      yaw,
      pitch,
      viewYaw,
      viewPitch,
      lens: blend('lens'),
      arm: blend('arm'),
      side: blend('side'),
      focus: blend('focus'),
      roll: blend('roll'),
    };
  }

  update(probeOrSpace, player, dt, { focus = false, sprint = false, aspect = 1.7778, eyeOffset = 0 } = {}) {
    const probe = normalizeCollisionProbe(probeOrSpace);
    this.previous = this.snapshot;
    this.focus = lerp(this.focus, +focus, damp(21, dt));
    this.crossing += clamp(this.shoulder - this.crossing, -dt * 5.7, dt * 5.7);
    this.side = smooth(this.crossing * 0.5 + 0.5) * 2 - 1;
    const gain = this.effects ? 1 : 0;
    const recoil = this.upward.advance(dt) * gain;
    const shake = this.lateral.advance(dt) * gain;
    const push = this.pull.advance(dt) * gain;
    this.roll = this.rollSpring.advance(dt) * gain;
    const ground = this.vertical.advance(dt) * gain;
    this.speed = lerp(this.speed, +sprint, damp(10, dt));
    const high = (player.y ?? 0) + this.eye + eyeOffset + this.focus * 0.05 + ground;
    this.height = this.height === null ? high : lerp(this.height, high, damp(28, dt));
    const pivot = { x: player.x ?? 0, y: this.height, z: player.z ?? 0 };
    this.viewYaw = this.yaw + shake;
    this.viewPitch = this.pitch - recoil;
    const { forward, right } = basis(this.viewYaw, this.viewPitch);
    const portrait = clamp((1.3 - aspect) * 1.35, 0, 1);
    const length = push + lerp(this.distance + this.speed * 0.38, this.aimDistance, this.focus) * (1 + portrait * 0.29);
    const shift = this.side * lerp(this.offset, this.offset * 0.81, this.focus) * clamp(aspect / 0.95, 0.62, 1);
    const socket = pointAt(pivot, right, shift);
    const boom = pointAt(socket, forward, -length);
    const route = direction(pivot, boom);
    const hit = probe.cast(pivot, boom, { pad: this.padding });
    let limit = hit ? Math.max(0, hit.t - 0.045) : distance3(pivot, boom);

    // Predictive travel-path clearance so edge crossings pull the boom in early.
    if (probe.hasUpcomingBoxes && Math.hypot(player.vx || 0, player.vz || 0) > 0.2) {
      const velocity = { x: player.vx || 0, y: 0, z: player.vz || 0 };
      for (let i = 1; i <= 10; i++) {
        const t = i * 0.022;
        const budget = 5.45 * t + 16 * t * t;
        if (budget >= limit) break;
        const then = pointAt(pivot, velocity, t);
        const future = probe.cast(then, pointAt(boom, velocity, t), { pad: this.padding, floor: false });
        if (future && future.t > 0.08) limit = Math.min(limit, future.t - 0.045 + budget);
      }
    }

    // Contract immediately, return smoothly.
    this.arm = this.arm > limit ? limit : lerp(this.arm, limit, damp(this.arm < length - 0.14 ? 6 : 13, dt));
    const pos = pointAt(pivot, route, this.arm);
    this.position = pos;
    this.forward = forward;
    this.lens = push * 18 + lerp(this.fov + this.speed * 4, this.aimFov, this.focus) + portrait * 6;
    this.snapshot = {
      position: pos,
      yaw: this.yaw,
      pitch: this.pitch,
      viewYaw: this.viewYaw,
      viewPitch: this.viewPitch,
      lens: this.lens,
      arm: this.arm,
      side: this.side,
      focus: this.focus,
      roll: this.roll,
    };
    return this;
  }

  dispose() {
    this.previous = null;
    this.snapshot = null;
    this.position = null;
    this.upward.reset(0);
    this.lateral.reset(0);
    this.rollSpring.reset(0);
    this.pull.reset(0);
    this.vertical.reset(0);
  }
}

/**
 * Verify that the target selected by the centre reticle is also reachable from
 * the actor origin, catching over-the-shoulder parallax obstructions at corners.
 */
export function traceAim(probeOrSpace, cam, origin, targets, { range = 42, pad = 0, mask = -1, filter = (t) => t.active !== false } = {}) {
  const probe = normalizeCollisionProbe(probeOrSpace);
  const eye = cam.position;
  const dir = cam.forward;
  const wall = probe.ray(eye, dir, range, { mask });
  let far = wall?.t ?? range;
  let at = wall?.point ?? pointAt(eye, dir, range);
  let target = null;
  for (const t of targets) {
    if (!filter(t)) continue;
    const hit = raySphere(eye, dir, t, far, t.radius + pad);
    if (hit && hit.t < far) {
      far = hit.t;
      target = t;
      at = hit.point;
    }
  }
  const obstruction = probe.cast(origin, at, { mask });
  const hidden = obstruction && obstruction.t < distance3(origin, at) - 0.025;
  const behind = (at.x - origin.x) * dir.x + (at.y - origin.y) * dir.y + (at.z - origin.z) * dir.z < 0;
  const blocked = !!hidden || behind;
  return {
    origin,
    point: hidden ? obstruction.point : at,
    reticle: at,
    target: blocked ? null : target,
    selected: target,
    blocked,
    cover: hidden ? obstruction.body : wall?.body ?? null,
    distance: far,
  };
}
