/**
 * Pure 3D ray/point helpers and abstract CollisionProbe normalization.
 * Keeps @arcforge2/controller decoupled from world geometry and sibling packages.
 */

export const pointAt = (origin, dir, t) => ({
  x: origin.x + dir.x * t,
  y: origin.y + dir.y * t,
  z: origin.z + dir.z * t,
});

export const distance3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function direction(a, b) {
  const d = distance3(a, b) || 1;
  return {
    x: (b.x - a.x) / d,
    y: (b.y - a.y) / d,
    z: (b.z - a.z) / d,
  };
}

export function raySphere(origin, dir, sphere, max = Infinity, radius = sphere.radius) {
  const x = sphere.x - origin.x;
  const y = sphere.y - origin.y;
  const z = sphere.z - origin.z;
  const proj = x * dir.x + y * dir.y + z * dir.z;
  const disc = proj * proj - x * x - y * y - z * z + radius * radius;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  const t = Math.max(0, proj - root);
  if (proj + root < 0 || t > max) return null;
  const point = pointAt(origin, dir, t);
  return { body: sphere, t, point, normal: direction(sphere, point) };
}

/**
 * Create a no-op CollisionProbe representing open unobstructed space.
 */
export function createNullProbe({ floor = 0 } = {}) {
  return {
    cast: () => null,
    ray: () => null,
    sampleFloor: () => floor,
    sampleSlope: () => ({ pitch: 0, bank: 0 }),
    sampleDeck: () => null,
    hasUpcomingBoxes: false,
  };
}

/**
 * Normalize either a CollisionProbe object, a bare cast function `(from, to, opts) => hit`,
 * or a Space-like collider (`{ cast, ray, boxes?, floor? }`) into a unified probe interface.
 */
export function normalizeCollisionProbe(probe) {
  if (!probe) return createNullProbe();
  if (typeof probe === 'function') {
    return {
      cast: (from, to, opts) => probe(from, to, opts),
      ray: (origin, dir, max = Infinity, opts) => probe(origin, pointAt(origin, dir, max), opts),
      sampleFloor: () => 0,
      sampleSlope: () => ({ pitch: 0, bank: 0 }),
      sampleDeck: () => null,
      hasUpcomingBoxes: true,
    };
  }
  const castFn = typeof probe.cast === 'function' ? (a, b, opts) => probe.cast(a, b, opts) : () => null;
  const rayFn = typeof probe.ray === 'function'
    ? (o, d, max = Infinity, opts) => probe.ray(o, d, max, opts)
    : (o, d, max = Infinity, opts) => castFn(o, pointAt(o, d, max), opts);
  const defaultFloor = Number.isFinite(probe.floor) ? probe.floor : 0;
  return {
    cast: castFn,
    ray: rayFn,
    sampleFloor: typeof probe.sampleFloor === 'function'
      ? (x, z, refY) => probe.sampleFloor(x, z, refY)
      : () => defaultFloor,
    sampleSlope: typeof probe.sampleSlope === 'function'
      ? (x, z, yaw, refY) => probe.sampleSlope(x, z, yaw, refY)
      : () => ({ pitch: 0, bank: 0 }),
    sampleDeck: typeof probe.sampleDeck === 'function'
      ? (x, z, refY) => probe.sampleDeck(x, z, refY)
      : () => null,
    hasUpcomingBoxes: Boolean(
      probe.hasUpcomingBoxes ?? (Array.isArray(probe.boxes) ? probe.boxes.length > 0 : false),
    ),
  };
}
