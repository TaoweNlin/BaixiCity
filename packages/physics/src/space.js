import { clamp } from '@arcforge2/core';

export const pointAt = (o, d, t) => ({
  x: o.x + d.x * t,
  y: o.y + d.y * t,
  z: o.z + d.z * t,
});

export const distance3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function direction(a, b) {
  const d = distance3(a, b) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d };
}

// Y is the bottom of the collider. Yaw is always in radians.
export function box({ x, z, w, h, d, y = 0, yaw = 0, id, mask = -1, section }) {
  if (![x, y, z, w, h, d, yaw].every(Number.isFinite) || Math.min(w, h, d) <= 0) {
    throw new Error('Invalid box ' + id);
  }
  return { x, y, z, w, h, d, yaw, c: Math.cos(yaw), s: Math.sin(yaw), id, mask, section };
}

function local(b, x, z) {
  return [b.c * (x - b.x) - b.s * (z - b.z), b.s * (x - b.x) + b.c * (z - b.z)];
}

export function rayBox(o, dir, b, max = Infinity, pad = 0) {
  const [x, z] = local(b, o.x, o.z);
  const dx = dir.x * b.c - dir.z * b.s;
  const dz = dir.x * b.s + dir.z * b.c;
  const p = [x, o.y - b.y - b.h * 0.5, z];
  const v = [dx, dir.y, dz];
  const half = [b.w * 0.5 + pad, b.h * 0.5 + pad, b.d * 0.5 + pad];
  let near = 0;
  let far = max;
  let axis = -1;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(v[k]) < 1e-10) {
      if (Math.abs(p[k]) > half[k]) return null;
      continue;
    }
    const a = (-half[k] - p[k]) / v[k];
    const u = (half[k] - p[k]) / v[k];
    const lo = Math.min(a, u);
    const hi = Math.max(a, u);
    if (lo > near) {
      near = lo;
      axis = k;
    }
    far = Math.min(far, hi);
    if (near > far) return null;
  }
  if (b.section) return b.section.trace(o, dir, max, pad);
  const sign = -Math.sign(v[axis] || 1);
  const normal =
    axis === 0
      ? { x: b.c * sign, y: 0, z: -b.s * sign }
      : axis === 2
        ? { x: b.s * sign, y: 0, z: b.c * sign }
        : axis === 1
          ? { x: 0, y: sign, z: 0 }
          : { x: 0, y: 0, z: 0 };
  return { body: b, t: near, point: pointAt(o, dir, near), normal };
}

export function raySphere(o, dir, b, max = Infinity, r = b.radius) {
  const x = b.x - o.x;
  const y = b.y - o.y;
  const z = b.z - o.z;
  const proj = x * dir.x + y * dir.y + z * dir.z;
  const disc = proj * proj - x * x - y * y - z * z + r * r;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  const t = Math.max(0, proj - root);
  if (proj + root < 0 || t > max) return null;
  const point = pointAt(o, dir, t);
  return { body: b, t, point, normal: direction(b, point) };
}

// Circle against an oriented rectangle. Resolve by the shortest exit vector,
// including the degenerate case where the centre itself lies inside.
export function penetration(x, z, r, b, y) {
  if (b.section) return b.section.disc(x, z, r, y);
  const [u, v] = local(b, x, z);
  const w = b.w / 2;
  const d = b.d / 2;
  const dx = u - clamp(u, -w, w);
  const dz = v - clamp(v, -d, d);
  const n = Math.hypot(dx, dz);
  if (n >= r) return null;
  let ax;
  let az;
  let depth;
  if (n > 1e-8) {
    ax = dx / n;
    az = dz / n;
    depth = r - n;
  } else if (w - Math.abs(u) < d - Math.abs(v)) {
    ax = Math.sign(u) || 1;
    az = 0;
    depth = r + w - Math.abs(u);
  } else {
    ax = 0;
    az = Math.sign(v) || 1;
    depth = r + d - Math.abs(v);
  }
  return { x: ax * b.c + az * b.s, z: az * b.c - ax * b.s, depth };
}

export class Space {
  constructor({ boxes = [], radius = Infinity, floor = 0, groundHeight = null } = {}) {
    this.boxes = boxes.map(box);
    this.radius = radius;
    this.floor = floor;
    this.groundHeight = typeof groundHeight === 'function' ? groundHeight : null;
  }

  sampleFloor(x, z) {
    return this.groundHeight ? this.groundHeight(x, z) : this.floor;
  }

  addBox(spec) {
    const b = box(spec);
    this.boxes.push(b);
    return b;
  }

  removeBox(id) {
    const prev = this.boxes.length;
    this.boxes = this.boxes.filter((b) => b.id !== id);
    return this.boxes.length !== prev;
  }

  ray(o, dir, max = Infinity, { pad = 0, mask = -1, floor = true } = {}) {
    let closest = null;
    for (const b of this.boxes) {
      if (!(mask & b.mask)) continue;
      const hit = rayBox(o, dir, b, max, pad);
      if (hit) {
        closest = hit;
        max = hit.t;
      }
    }
    if (floor && dir.y < -1e-8) {
      const t = (this.floor + pad - o.y) / dir.y;
      if (t >= 0 && t < max) {
        closest = { t, point: pointAt(o, dir, t), normal: { x: 0, y: 1, z: 0 }, body: null };
      }
    }
    return closest;
  }

  cast(a, b, opts) {
    const d = distance3(a, b);
    return d < 1e-8 ? null : this.ray(a, direction(a, b), d, opts);
  }

  queryCapsule(x, y, z, { radius = 0.34, height = 1.78, mask = -1 } = {}) {
    const hits = [];
    for (const b of this.boxes) {
      if (!(mask & b.mask) || y >= b.y + b.h - 1e-6 || y + height <= b.y + 1e-6) continue;
      const m = penetration(x, z, radius, b, y + height * 0.5);
      if (m && m.depth > 1e-7) {
        hits.push({ body: b, normal: { x: m.x, y: 0, z: m.z }, depth: m.depth });
      }
    }
    return hits;
  }

  // Swept horizontal motion, with substeps tied to collider radius, followed
  // by vertical floor/ceiling resolution. Mutates only the passed actor.
  move(a, delta, { height = 1.78, radius = a.radius ?? 0.34, mask = -1 } = {}) {
    const { x: dx = 0, y: dy = 0, z: dz = 0 } = delta;
    if (!(radius > 0) || ![dx, dy, dz, radius, height].every(Number.isFinite)) {
      throw new Error('Invalid motion');
    }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (radius * 0.48)));
    if (n > 4096) throw new RangeError('Use teleport instead of sweeping across the world');
    let blocked = false;
    let ceiling = false;
    let grounded = false;
    const limit = this.radius - radius;
    const colliders = this.boxes;
    for (let k = 0; k < n; k++) {
      a.x += dx / n;
      a.z += dz / n;
      for (let pass = 0; pass < 5; pass++) {
        let clean = true;
        for (const b of colliders) {
          if (!(mask & b.mask) || a.y >= b.y + b.h - 1e-6 || a.y + height <= b.y + 1e-6) continue;
          const m = penetration(a.x, a.z, radius, b, a.y + height * 0.5);
          if (!m || m.depth < 1e-7) continue;
          a.x += m.x * m.depth;
          a.z += m.z * m.depth;
          clean = false;
          blocked = true;
        }
        const d = Math.hypot(a.x, a.z);
        if (d > limit) {
          a.x *= limit / d;
          a.z *= limit / d;
          clean = false;
          blocked = true;
        }
        if (clean) break;
      }
      let next = a.y + dy / n;
      for (const b of colliders) {
        if (!(mask & b.mask) || !penetration(a.x, a.z, radius - 1e-5, b, a.y)) continue;
        const top = b.y + b.h;
        if (a.y >= top - 1e-6 && next < top) next = top;
        if (a.y + height <= b.y + 1e-6 && next + height > b.y) {
          next = b.y - height;
          ceiling = true;
        }
      }
      const floorY = this.sampleFloor(a.x, a.z);
      a.y = Math.max(floorY, next);
    }
    const floorY = this.sampleFloor(a.x, a.z);
    grounded =
      a.y <= floorY + 1e-6 ||
      colliders.some(
        (b) =>
          (b.mask & mask) &&
          Math.abs(a.y - b.y - b.h) < 1e-5 &&
          penetration(a.x, a.z, radius - 1e-5, b, a.y),
      );
    return { blocked, grounded, ceiling };
  }

  dispose() {
    this.boxes.length = 0;
    this.groundHeight = null;
  }
}
