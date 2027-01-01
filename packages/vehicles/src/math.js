import { clamp, lerp } from '@arcforge2/core';

export const TAU = Math.PI * 2;
export const sat = (x) => clamp(x, 0, 1);
export { lerp };

export function soft(a, b, x) {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export const envelope = (t, a, b, c, d) => soft(a, b, t) * (1 - soft(c, d, t));

export function seededUnit(i) {
  const k = Math.sin(i * 253.473 + 7.586) * 6168.3223;
  return k - Math.floor(k);
}

export const stepTo = (current, target, maxDelta) => current + clamp(target - current, -maxDelta, maxDelta);

export const vec3 = (x = 0, y = 0, z = 0) => ({ x, y, z });

export function copy3(out, src) {
  out.x = src.x;
  out.y = src.y;
  out.z = src.z;
  return out;
}

export function set3(out, x, y, z) {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}

export function addScaled(out, base, dir, scale) {
  out.x = base.x + dir.x * scale;
  out.y = base.y + dir.y * scale;
  out.z = base.z + dir.z * scale;
  return out;
}

export function sub3(out, a, b) {
  out.x = a.x - b.x;
  out.y = a.y - b.y;
  out.z = a.z - b.z;
  return out;
}

export function lerp3(out, a, b, t) {
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.z = a.z + (b.z - a.z) * t;
  return out;
}

export function distSq3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export const dist3 = (a, b) => Math.sqrt(distSq3(a, b));

export function dot3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function normalize3(out, v = out) {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len > 1e-8) {
    out.x = v.x / len;
    out.y = v.y / len;
    out.z = v.z / len;
  }
  return out;
}

export function createVehicleFrame(origin = vec3()) {
  return {
    o: { ...origin },
    X: vec3(1, 0, 0),
    Y: vec3(0, 1, 0),
    Z: vec3(0, 0, 1),
    side: [1, -1].map((sign) => ({
      sign,
      jet: vec3(sign * 0.45, 0.42, -1.05),
      aft: vec3(0, 0, -1),
      tip: vec3(sign * 2.1, 0.65, -0.35),
      edge: vec3(sign * 1.95, 0.62, -0.6),
      fin: vec3(sign * 0.72, 0.56, -0.82),
      fan: vec3(sign * 0.96, 0.35, -0.15),
      pump: vec3(sign * 0.42, 0.08, -1.05),
      bow: vec3(sign * 0.85, 0.14, 0.95),
      hub: vec3(sign * 0.1, 0.31, 0.85),
      A: vec3(1, 0, 0),
      B: vec3(0, 1, 0),
      rim: vec3(0, 0, 1),
    })),
  };
}

/**
 * Compute world-space right (X), up (Y), forward (Z) orthonormal axes from
 * YXZ Euler angles (yaw around +Y, pitch around local +X, roll around local +Z).
 */
export function updateFrameFromPose(frame, pose) {
  const { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, water = 0, air = 0 } = pose;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);

  // YXZ rotation matrix columns
  const Xx = cy * cr + sy * sp * sr;
  const Xy = cp * sr;
  const Xz = -sy * cr + cy * sp * sr;

  const Yx = -cy * sr + sy * sp * cr;
  const Yy = cp * cr;
  const Yz = sy * sr + cy * sp * cr;

  const Zx = sy * cp;
  const Zy = -sp;
  const Zz = cy * cp;

  set3(frame.o, x, y, z);
  set3(frame.X, Xx, Xy, Xz);
  set3(frame.Y, Yx, Yy, Yz);
  set3(frame.Z, Zx, Zy, Zz);

  const localToWorld = (out, lx, ly, lz) =>
    set3(
      out,
      x + Xx * lx + Yx * ly + Zx * lz,
      y + Xy * lx + Yy * ly + Zy * lz,
      z + Xz * lx + Yz * ly + Zz * lz,
    );

  const wingSpan = 0.85 + 1.45 * air;
  const hullSpan = 0.35 + 0.55 * water;

  for (let i = 0; i < 2; i++) {
    const d = frame.side[i];
    const sg = d.sign;
    const isFront = i === 0;
    localToWorld(d.jet, sg * (0.28 + 0.14 * air), 0.42 + 0.08 * air, -1.05);
    set3(d.aft, -Zx, -Zy, -Zz);
    localToWorld(d.tip, sg * wingSpan, 0.56 + 0.14 * air, -0.25 - 0.18 * air);
    localToWorld(d.edge, sg * (wingSpan - 0.14), 0.54 + 0.1 * air, -0.52);
    localToWorld(d.fin, sg * (0.58 + 0.2 * air), 0.55, -0.82);
    localToWorld(d.fan, sg * (0.65 + 0.5 * air), 0.34, -0.15);
    localToWorld(d.pump, sg * (0.34 + 0.18 * water), 0.06, -1.02);
    localToWorld(d.bow, sg * hullSpan, 0.12, 0.96);
    localToWorld(d.hub, sg * 0.02 * (isFront ? 1 : -1), 0.31, isFront ? 0.92 : -0.92);
    set3(d.A, Xx, Xy, Xz);
    set3(d.B, Yx, Yy, Yz);
    set3(d.rim, Zx, Zy, Zz);
  }
  return frame;
}
