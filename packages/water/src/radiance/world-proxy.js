/**
 * Domain-free static world proxy builder and stackless BVH flattener for
 * local radiance probe tracing. Eliminates cross-package imports from
 * @arcforge2/lighting while preserving the exact tiltedBasis & BVH layout.
 */

import * as T from 'three';

const swatch = new T.Color();
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function rgb(v, otherwise) {
  if (Array.isArray(v) || ArrayBuffer.isView(v)) {
    return [Number(v[0]), Number(v[1]), Number(v[2])];
  }
  if (v?.isColor) return v.toArray();
  return typeof v === 'number' || typeof v === 'string'
    ? swatch.set(v).toArray()
    : otherwise;
}

const DEFAULT_WALL = [0.374, 0.352, 0.309];
const EMPTY = [0, 0, 0];

/**
 * WGSL helper decoding packed quaternion rotations from the two yaw words of a tilted box.
 */
export const tiltedBasis = /* wgsl */ `
fn bxTilt(v:vec3f,c:f32,s:f32)->vec3f{
  let d=vec2u(vec2f(c,abs(s)))-2u;
  let packed=vec4u(d.x&4095u,d.x>>12u,d.y&4095u,d.y>>12u);
  let q=normalize(vec4f(packed)-2047.);
  let u=select(q.xyz,-q.xyz,s>0.);
  return v+2.*cross(u,cross(u,v)+q.w*v);
}
`;

const packPair = (a, b) =>
  2 + (2047 + Math.round(a * 2047)) + 4096 * (2047 + Math.round(b * 2047));

function makeBox(p, rank = 1) {
  const yaw = p.yaw || 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const x = p.x;
  const z = p.z;
  const hw = Math.abs(p.w) * 0.5;
  const hd = Math.abs(p.d) * 0.5;
  const hh = Math.max(0.006, Math.abs(p.h || 0.02) * 0.5);
  const y = (p.y ?? 0) + hh;
  if (!(hw > 0.002 && hd > 0.002) || ![x, y, z, c, s, hw, hd, hh].every(Number.isFinite)) {
    return null;
  }
  const tilt = p.tilt?.inverse?.isQuaternion ? p.tilt : null;
  const pad = tilt ? 0.00053 * Math.hypot(p.w, p.h, p.d) : 0;
  const dx = Math.abs(c) * hw + Math.abs(s) * hd + pad;
  const dz = Math.abs(s) * hw + Math.abs(c) * hd + pad;
  const paint = rgb(p.albedo ?? p.color, DEFAULT_WALL);
  const lamp = rgb(p.emission, EMPTY);
  if (!paint.every(Number.isFinite) || !lamp.every(Number.isFinite)) return null;
  return {
    x,
    y,
    z,
    c,
    s,
    hw,
    hh,
    hd,
    lo: [x - dx, y - hh - pad, z - dz],
    hi: [x + dx, y + hh + pad, z + dz],
    rho: paint.map((v) => clamp(v, 0, 0.97)),
    lamp: lamp.map((v) => clamp(v, 0, 9)),
    night: clamp(p.nightBoost ?? 0, 0, 1),
    rank,
    tilt,
  };
}

function defaultClassifyMaterial(m, col) {
  const name = m?.name || '';
  if (name === 'glass.curtain' || m?.userData?.radianceClass === 'glass') {
    return { albedo: [0.066, 0.116, 0.151], emission: [0.083, 0.064, 0.043], nightBoost: 0.91 };
  }
  const tint = col.clone();
  if (m?.color) tint.multiply(m.color);
  if (m?.isMeshBasicMaterial) {
    return { albedo: [0.047, 0.056, 0.06], emission: tint.multiplyScalar(0.31).toArray(), nightBoost: 0.687 };
  }
  const reflectance = 1 - clamp(m?.metalness || 0, 0, 0.91);
  return {
    albedo: tint.multiplyScalar(reflectance).toArray(),
    emission: m?.emissive?.clone().multiplyScalar(m.emissiveIntensity ?? 1).toArray(),
  };
}

function signature(v, seed = 0) {
  let a = 0x811c9dc5 ^ (seed | 0);
  let b = 0x9832abe1 ^ Math.floor(seed / 1048576);
  for (let k = 0; k < v.length; k++) {
    const n = Math.round(v[k] * 4096);
    a = Math.imul(a ^ n, 0x01000193);
    b = Math.imul(b + n, 0x45d9f3b) ^ (a >>> 13);
  }
  return (a >>> 0) * 1048576 + (b & 1048575);
}

function divide(items, start, end, mid, field) {
  let left = start;
  let right = end - 1;
  while (left < right) {
    const pivot = items[(left + right) >> 1][field];
    let i = left;
    let j = right;
    while (i <= j) {
      while (items[i][field] < pivot) i++;
      while (items[j][field] > pivot) j--;
      if (i <= j) {
        const swap = items[i];
        items[i++] = items[j];
        items[j--] = swap;
      }
    }
    if (mid <= j) right = j;
    else if (mid >= i) left = i;
    else break;
  }
}

/**
 * Extract oriented static proxy boxes and water exclusion regions for local
 * radiance probe tracing.
 */
export function staticWorld(input = {}, options = {}) {
  if (Array.isArray(input)) input = { proxies: input };
  if (input?.isObject3D) input = { root: input };
  const classify = options.classifyMaterial ?? defaultClassifyMaterial;
  const list = [];
  const holes = [];
  const seen = new Set();
  const visited = new WeakSet();

  function put(p, rank) {
    const b = makeBox(p, rank);
    if (!b) return;
    const tag = signature(
      [b.x, b.y, b.z, b.hw, b.hh, b.hd, b.c, b.s],
      b.tilt ? signature([b.tilt.a / 4096, b.tilt.b / 4096]) : 0
    );
    if (seen.has(tag)) return;
    b.key = signature([b.rho[0], b.rho[1], b.rho[2], b.lamp[0], b.lamp[1], b.lamp[2], b.night], tag);
    seen.add(tag);
    list.push(b);
  }

  for (const p of input.proxies || []) {
    if (p.hole || p.id === 'water') holes.push(p);
    else if (p.min && p.max) {
      put(
        {
          x: (p.min[0] + p.max[0]) * 0.5,
          y: p.min[1],
          z: (p.min[2] + p.max[2]) * 0.5,
          w: p.max[0] - p.min[0],
          h: p.max[1] - p.min[1],
          d: p.max[2] - p.min[2],
          albedo: p.albedo ?? p.color,
          emission: p.emission,
        },
        p.rank ?? 6
      );
    } else {
      put(p, p.rank ?? 6);
    }
  }

  const roots = input.roots || (input.root ? [input.root] : []);
  const local = new T.Matrix4();
  const world = new T.Matrix4();
  const color = new T.Color();
  for (const root of roots) {
    if (!root?.traverse) continue;
    root.updateWorldMatrix?.(true, true);
    root.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.userData?.gi === false || visited.has(o)) return;
      visited.add(o);
      const m = o.material;
      const g = o.geometry;
      if (!m || Array.isArray(m) || !g) return;
      const plane = g.type === 'PlaneGeometry';
      const solid = g.type === 'BoxGeometry';
      const post = g.type === 'CylinderGeometry';
      const pond = m.name === 'water/river' || m.name === 'water/coast';
      if (m.transparent && !pond) return;
      if (!plane && !solid && !post) return;
      const params = g.parameters || {};
      const sizeX = params.width ?? 1;
      const sizeY = params.height ?? 1;
      const sizeZ = params.depth ?? 1;
      const count = o.isInstancedMesh ? o.count : 1;
      for (let j = 0; j < count; j++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(j, local);
          world.multiplyMatrices(o.matrixWorld, local);
        } else {
          world.copy(o.matrixWorld);
        }
        const a = world.elements;
        const axisX = Math.hypot(a[0], a[2]);
        const axisY = Math.abs(a[5]);
        const axisZ = Math.hypot(a[8], a[10]);
        const slanted = Math.abs(a[1]) > 0.024 * axisX || Math.hypot(a[4], a[6]) > 0.024 * axisY;
        if (o.instanceColor) o.getColorAt(j, color);
        else color.setScalar(1);
        if (post || (solid && slanted)) {
          if (m.isMeshBasicMaterial || m.alphaTest > 0) continue;
          const side = post ? Math.min(params.radiusTop, params.radiusBottom) * Math.sqrt(Math.PI) : 1;
          const w = Math.hypot(a[0], a[1], a[2]) * (post ? side : sizeX);
          const h = Math.hypot(a[4], a[5], a[6]) * sizeY;
          const d = Math.hypot(a[8], a[9], a[10]) * (post ? side : sizeZ);
          if (Math.min(w, h, d) < 0.116 || Math.max(w, h, d) < 1.27) continue;
          const pt = { x: a[12], z: a[14], ...classify(m, color) };
          if (!slanted) {
            put({ ...pt, y: a[13] - h * 0.5, w, h, d, yaw: Math.atan2(-a[2], a[0]) }, 4);
            continue;
          }
          const rot = new T.Quaternion();
          const pos = new T.Vector3();
          const scl = new T.Vector3();
          world.decompose(pos, rot, scl);
          rot.normalize();
          const ext = (k) =>
            Math.abs(a[k]) * (post ? side : sizeX) +
            Math.abs(a[k + 4]) * sizeY +
            Math.abs(a[k + 8]) * (post ? side : sizeZ);
          const height = ext(1);
          const tilt = {
            w,
            h,
            d,
            a: packPair(rot.x, rot.y),
            b: packPair(rot.z, rot.w),
            inverse: rot.conjugate(),
          };
          put({ ...pt, y: a[13] - height * 0.5, w: ext(0), d: ext(2), h: height, tilt }, 3);
          continue;
        }
        if (axisX < 0.001 || Math.abs(a[1]) > 0.024 * axisX) continue;
        const floor = plane && Math.abs(a[5]) < 0.018;
        if (!floor && (axisY < 0.001 || Math.hypot(a[4], a[6]) > 0.024 * axisY)) continue;
        const h = floor ? 0.032 : sizeY * axisY;
        const w = sizeX * axisX;
        const d = floor ? sizeY * Math.hypot(a[4], a[6]) : plane ? 0.052 : sizeZ * axisZ;
        if (pond) {
          holes.push({ x: a[12], z: a[14], w, d, yaw: Math.atan2(-a[2], a[0]) });
          continue;
        }
        const area = Math.max(w * h, w * d, h * d);
        if (area < 3.41 || w * h * d < 0.037) continue;
        put(
          {
            x: a[12],
            y: a[13] - h * (floor ? 1 : 0.5),
            z: a[14],
            w,
            d,
            h,
            yaw: Math.atan2(-a[2], a[0]),
            ...classify(m, color),
          },
          area > 11 ? 3 : 1
        );
      }
    });
  }

  for (const p of input.contacts || input.colliders || []) {
    if (p.id === 'water' || p.hole) {
      holes.push(p);
      continue;
    }
    if (p.mask === 2 || p.dynamic) continue;
    if (Math.max(p.w * p.h, p.d * p.h, p.w * p.d) < 2) continue;
    put(p, 2);
  }

  const regions = holes.map((p) => makeBox({ ...p, y: 0, h: 0.08 }, 0)).filter(Boolean);
  for (const h of regions) h.key = 'w/' + [h.x, h.z, h.hw, h.hd, h.c, h.s].join('/');
  const grid = new Map();
  const large = [];
  const scale = 32;
  const visitCells = (x0, x1, z0, z1, cb) => {
    for (let x = Math.floor(x0 / scale); x <= Math.floor(x1 / scale); x++) {
      for (let z = Math.floor(z0 / scale); z <= Math.floor(z1 / scale); z++) {
        cb(x * 65536 + z);
      }
    }
  };
  for (const b of list) {
    if (
      (b.hi[0] - b.lo[0]) * (b.hi[2] - b.lo[2]) > scale * scale * 60 ||
      b.hi[0] - b.lo[0] > 1024 ||
      b.hi[2] - b.lo[2] > 1024
    ) {
      large.push(b);
      continue;
    }
    visitCells(b.lo[0], b.hi[0], b.lo[2], b.hi[2], (k) => {
      let bucket = grid.get(k);
      if (!bucket) {
        bucket = [];
        grid.set(k, bucket);
      }
      bucket.push(b);
    });
  }

  return {
    list,
    regions,
    anchors: input.anchors || [],
    local(x, y, z, range, limit) {
      const found = new Set(large);
      visitCells(x - range, x + range, z - range, z + range, (k) => {
        const bucket = grid.get(k);
        if (bucket) for (const b of bucket) found.add(b);
      });
      const dist = (b) =>
        Math.max(0, b.lo[0] - x, x - b.hi[0], b.lo[1] - y, y - b.hi[1], b.lo[2] - z, z - b.hi[2]);
      const picks = Array.from(found).filter((p) => dist(p) <= range);
      const total = picks.length;
      if (total > limit) {
        for (const b of picks) b.score = dist(b) - b.rank * 4;
        divide(picks, 0, total, limit, 'score');
        picks.length = limit;
      }
      const pickedHoles = regions
        .filter((b) => dist(b) <= range)
        .sort((a, b) => dist(a) - dist(b))
        .slice(0, 48);
      return { picks, holes: pickedHoles, rejected: total - picks.length };
    },
  };
}

/**
 * Depth-first stackless BVH flattener.
 * Each node stores 8 floats: (lo.xyz, skipIndex, hi.xyz, leafSlotPlus1).
 * Each surface stores 16 floats: center/cos, halfExtents/sin, albedo/night, emission/posterOrTilt.
 */
export function flatten(picks, holes = [], fullRotation = false) {
  const n = picks.length;
  const nodes = new Float32Array(Math.max(1, n * 2 - 1) * 8);
  const surfaces = new Float32Array(Math.max(1, n + holes.length) * 16);
  const items = picks.slice();

  function store(b, j) {
    const k = j * 16;
    surfaces[k] = b.x;
    surfaces[k + 1] = b.y;
    surfaces[k + 2] = b.z;
    surfaces[k + 3] = b.c;
    surfaces[k + 4] = b.hw;
    surfaces[k + 5] = b.hh;
    surfaces[k + 6] = b.hd;
    surfaces[k + 7] = b.s;
    surfaces[k + 8] = b.rho[0];
    surfaces[k + 9] = b.rho[1];
    surfaces[k + 10] = b.rho[2];
    surfaces[k + 11] = b.night;
    surfaces[k + 12] = b.lamp[0];
    surfaces[k + 13] = b.lamp[1];
    surfaces[k + 14] = b.lamp[2];
  }

  let used = 0;
  let tilted = 0;

  function emit(first, end) {
    const at = used++ * 8;
    let x = Infinity;
    let y = Infinity;
    let z = Infinity;
    let X = -Infinity;
    let Y = -Infinity;
    let Z = -Infinity;
    for (let j = first; j < end; j++) {
      const b = items[j];
      x = Math.min(x, b.lo[0]);
      y = Math.min(y, b.lo[1]);
      z = Math.min(z, b.lo[2]);
      X = Math.max(X, b.hi[0]);
      Y = Math.max(Y, b.hi[1]);
      Z = Math.max(Z, b.hi[2]);
    }
    if (end - first === 1) {
      store(items[first], first);
      nodes[at + 7] = first + 1;
    } else {
      const field = X - x > Z - z ? (X - x > Y - y ? 'x' : 'y') : Z - z > Y - y ? 'z' : 'y';
      const mid = (first + end) >> 1;
      divide(items, first, end, mid, field);
      emit(first, mid);
      emit(mid, end);
    }
    nodes[at] = x - 0.003;
    nodes[at + 1] = y - 0.003;
    nodes[at + 2] = z - 0.003;
    nodes[at + 3] = used;
    nodes[at + 4] = X + 0.003;
    nodes[at + 5] = Y + 0.003;
    nodes[at + 6] = Z + 0.003;
  }

  if (n) emit(0, n);
  for (let j = 0; j < holes.length; j++) store(holes[j], n + j);
  if (fullRotation) {
    for (let j = 0; j < n; j++) {
      const r = items[j].tilt;
      if (!r) continue;
      const k = j * 16;
      surfaces[k + 3] = r.a;
      surfaces[k + 4] = r.w * 0.5;
      surfaces[k + 5] = r.h * 0.5;
      surfaces[k + 6] = r.d * 0.5;
      surfaces[k + 7] = r.b;
      surfaces[k + 15] = -items[j].hh;
      tilted++;
    }
  }
  return { nodes, surfaces, count: used, n, holes: holes.length, tilted };
}
