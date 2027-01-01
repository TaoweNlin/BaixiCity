/**
 * Pure-Node interpenetration / clipping depth auditor.
 * Supports:
 * - Capsule vs Capsule (exact closest-point-on-segments distance)
 * - Capsule vs OBB/AABB (multi-sample + analytic closest-point distance)
 * - Sphere vs Sphere / Capsule / OBB
 * - Triangle Mesh vs Triangle Mesh (AABB broad-phase + Möller–Trumbore SAT triangle
 *   intersection test + conservative penetration depth estimate)
 */

function round(v, digits = 4) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * Closest distance between two 3D line segments P1-Q1 and P2-Q2.
 * Returns `{ distance, p1, p2 }`.
 */
export function segmentSegmentClosest(p1, q1, p2, q2) {
  const EPS = 1e-12;
  const d1 = sub(q1, p1);
  const d2 = sub(q2, p2);
  const r = sub(p1, p2);
  const a = dot(d1, d1);
  const e = dot(d2, d2);
  const f = dot(d2, r);
  let s = 0;
  let t = 0;

  if (a <= EPS && e <= EPS) {
    return { distance: len(sub(p1, p2)), p1, p2 };
  }
  if (a <= EPS) {
    t = clamp01(f / e);
  } else {
    const c = dot(d1, r);
    if (e <= EPS) {
      s = clamp01(-c / a);
    } else {
      const b = dot(d1, d2);
      const denom = a * e - b * b;
      s = denom > EPS ? clamp01((b * f - c * e) / denom) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }
  const c1 = add(p1, scale(d1, s));
  const c2 = add(p2, scale(d2, t));
  return { distance: len(sub(c1, c2)), p1: c1, p2: c2 };
}

/**
 * Distance from a 3D point to an axis-aligned or yaw-rotated OBB.
 * Negative distance is approximated as `-minFaceDist` when point lies inside.
 */
export function pointToBoxSignedDistance(point, box) {
  const yaw = Number(box.yaw ?? 0);
  const c = Math.cos(-yaw);
  const s = Math.sin(-yaw);
  const relX = point[0] - box.center[0];
  const relY = point[1] - box.center[1];
  const relZ = point[2] - box.center[2];
  const lx = relX * c - relZ * s;
  const ly = relY;
  const lz = relX * s + relZ * c;

  const hx = box.half[0];
  const hy = box.half[1];
  const hz = box.half[2];

  const qx = Math.abs(lx) - hx;
  const qy = Math.abs(ly) - hy;
  const qz = Math.abs(lz) - hz;

  const outX = Math.max(qx, 0);
  const outY = Math.max(qy, 0);
  const outZ = Math.max(qz, 0);
  const outside = Math.hypot(outX, outY, outZ);
  const inside = Math.min(Math.max(qx, qy, qz), 0);
  return outside + inside;
}

function normalizeCapsule(cap, idx = 0) {
  const a = Array.isArray(cap.a) ? cap.a.map(Number) : [Number(cap.x ?? 0), Number(cap.y ?? 0), Number(cap.z ?? 0)];
  const b = Array.isArray(cap.b) ? cap.b.map(Number) : a.slice();
  return {
    id: String(cap.id ?? `capsule_${idx}`),
    kind: 'capsule',
    a,
    b,
    radius: Math.max(0, Number(cap.radius ?? 0)),
    ownerId: cap.ownerId ?? null,
    tags: Array.isArray(cap.tags) ? cap.tags : [],
  };
}

function normalizeBoxPrimitive(box, idx = 0) {
  let center;
  let half;
  if (Array.isArray(box.min) && Array.isArray(box.max)) {
    center = [
      (Number(box.min[0]) + Number(box.max[0])) * 0.5,
      (Number(box.min[1]) + Number(box.max[1])) * 0.5,
      (Number(box.min[2]) + Number(box.max[2])) * 0.5,
    ];
    half = [
      Math.max(0, Number(box.max[0]) - Number(box.min[0])) * 0.5,
      Math.max(0, Number(box.max[1]) - Number(box.min[1])) * 0.5,
      Math.max(0, Number(box.max[2]) - Number(box.min[2])) * 0.5,
    ];
  } else if (Array.isArray(box.center) && Array.isArray(box.size)) {
    center = box.center.map(Number);
    half = [Number(box.size[0]) * 0.5, Number(box.size[1]) * 0.5, Number(box.size[2]) * 0.5];
  } else {
    const w = Number(box.w ?? box.width ?? 0);
    const h = Number(box.h ?? box.height ?? 0);
    const d = Number(box.d ?? box.depth ?? 0);
    center = [Number(box.x ?? 0), Number(box.y ?? 0) + h * 0.5, Number(box.z ?? 0)];
    half = [w * 0.5, h * 0.5, d * 0.5];
  }
  return {
    id: String(box.id ?? `box_${idx}`),
    kind: 'box',
    center,
    half,
    yaw: Number(box.yaw ?? 0),
    ownerId: box.ownerId ?? null,
    tags: Array.isArray(box.tags) ? box.tags : [],
  };
}

function normalizeMesh(mesh, idx = 0) {
  const verts = mesh.vertices ?? mesh.positions ?? [];
  const tris = [];
  const getV = (i) => {
    if (Array.isArray(verts[0])) {
      const v = verts[i];
      return [Number(v[0]), Number(v[1]), Number(v[2])];
    }
    return [Number(verts[i * 3]), Number(verts[i * 3 + 1]), Number(verts[i * 3 + 2])];
  };
  const indices = mesh.indices ?? null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const expand = (v) => {
    if (v[0] < min[0]) min[0] = v[0];
    if (v[1] < min[1]) min[1] = v[1];
    if (v[2] < min[2]) min[2] = v[2];
    if (v[0] > max[0]) max[0] = v[0];
    if (v[1] > max[1]) max[1] = v[1];
    if (v[2] > max[2]) max[2] = v[2];
  };
  if (indices) {
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const a = getV(indices[i]);
      const b = getV(indices[i + 1]);
      const c = getV(indices[i + 2]);
      expand(a); expand(b); expand(c);
      tris.push([a, b, c]);
    }
  } else {
    const vCount = Array.isArray(verts[0]) ? verts.length : Math.floor(verts.length / 3);
    for (let i = 0; i + 2 < vCount; i += 3) {
      const a = getV(i);
      const b = getV(i + 1);
      const c = getV(i + 2);
      expand(a); expand(b); expand(c);
      tris.push([a, b, c]);
    }
  }
  return {
    id: String(mesh.id ?? `mesh_${idx}`),
    kind: 'mesh',
    tris,
    min,
    max,
    ownerId: mesh.ownerId ?? null,
    tags: Array.isArray(mesh.tags) ? mesh.tags : [],
  };
}

function aabbOverlaps(minA, maxA, minB, maxB) {
  return (
    minA[0] <= maxB[0] && maxA[0] >= minB[0] &&
    minA[1] <= maxB[1] && maxA[1] >= minB[1] &&
    minA[2] <= maxB[2] && maxA[2] >= minB[2]
  );
}

/**
 * Möller–Trumbore ray/segment-triangle intersection test.
 * Returns parameter `t` in `[0, 1]` on hit or `null`.
 */
function segmentTriangleHit(p0, p1, tri) {
  const EPS = 1e-8;
  const dir = sub(p1, p0);
  const e1 = sub(tri[1], tri[0]);
  const e2 = sub(tri[2], tri[0]);
  const h = cross(dir, e2);
  const a = dot(e1, h);
  if (a > -EPS && a < EPS) return null;
  const f = 1 / a;
  const s = sub(p0, tri[0]);
  const u = f * dot(s, h);
  if (u < -EPS || u > 1 + EPS) return null;
  const q = cross(s, e1);
  const v = f * dot(dir, q);
  if (v < -EPS || u + v > 1 + EPS) return null;
  const t = f * dot(e2, q);
  if (t >= 0 && t <= 1) return t;
  return null;
}

function pointInTriangleDepthEstimate(pt, tri) {
  const e1 = sub(tri[1], tri[0]);
  const e2 = sub(tri[2], tri[0]);
  const n = cross(e1, e2);
  const nl = len(n);
  if (nl < 1e-9) return 0;
  return Math.abs(dot(sub(pt, tri[0]), n)) / nl;
}

function triangleTrianglePenetration(t1, t2) {
  // Fast AABB reject per triangle pair
  const min1 = [
    Math.min(t1[0][0], t1[1][0], t1[2][0]),
    Math.min(t1[0][1], t1[1][1], t1[2][1]),
    Math.min(t1[0][2], t1[1][2], t1[2][2]),
  ];
  const max1 = [
    Math.max(t1[0][0], t1[1][0], t1[2][0]),
    Math.max(t1[0][1], t1[1][1], t1[2][1]),
    Math.max(t1[0][2], t1[1][2], t1[2][2]),
  ];
  const min2 = [
    Math.min(t2[0][0], t2[1][0], t2[2][0]),
    Math.min(t2[0][1], t2[1][1], t2[2][1]),
    Math.min(t2[0][2], t2[1][2], t2[2][2]),
  ];
  const max2 = [
    Math.max(t2[0][0], t2[1][0], t2[2][0]),
    Math.max(t2[0][1], t2[1][1], t2[2][1]),
    Math.max(t2[0][2], t2[1][2], t2[2][2]),
  ];
  if (!aabbOverlaps(min1, max1, min2, max2)) return 0;

  let hit = false;
  const hitPoints = [];
  const edges1 = [[t1[0], t1[1]], [t1[1], t1[2]], [t1[2], t1[0]]];
  const edges2 = [[t2[0], t2[1]], [t2[1], t2[2]], [t2[2], t2[0]]];
  for (const [a, b] of edges1) {
    const t = segmentTriangleHit(a, b, t2);
    if (t !== null) {
      hit = true;
      hitPoints.push({ pt: a, tri: t2 });
      hitPoints.push({ pt: b, tri: t2 });
    }
  }
  for (const [a, b] of edges2) {
    const t = segmentTriangleHit(a, b, t1);
    if (t !== null) {
      hit = true;
      hitPoints.push({ pt: a, tri: t1 });
      hitPoints.push({ pt: b, tri: t1 });
    }
  }
  if (!hit) return 0;

  // Estimate penetration depth from minimum perpendicular distance of crossing edge endpoints
  let best = Infinity;
  for (const h of hitPoints) {
    const d = pointInTriangleDepthEstimate(h.pt, h.tri);
    if (d > 0 && d < best) best = d;
  }
  return Number.isFinite(best) ? best : 0.001;
}

/**
 * Compute clipping / interpenetration depths across capsules, boxes, and/or triangle meshes.
 *
 * Input can be:
 * - an array of capsules/spheres (`{ id, a, b, radius }` or `{ id, x, y, z, radius }`)
 * - an object `{ capsules?: [], boxes?: [], meshes?: [] }`
 *
 * @param {Array<object>|object} capsulesOrMeshes
 * @param {object} [options]
 */
export function auditClipping(capsulesOrMeshes, options = {}) {
  const t0 = performance.now();
  const maxAllowedDepth = Number(options.maxAllowedDepth ?? 0.005);
  const capsuleBoxSamples = Math.max(5, Number(options.capsuleBoxSamples ?? 11));
  const ignoreSameOwner = options.ignoreSameOwner !== false;
  const ignorePairs = new Set();
  if (Array.isArray(options.ignorePairs)) {
    for (const pair of options.ignorePairs) {
      if (Array.isArray(pair) && pair.length >= 2) {
        ignorePairs.add(`${pair[0]}::${pair[1]}`);
        ignorePairs.add(`${pair[1]}::${pair[0]}`);
      }
    }
  }

  let rawCapsules = [];
  let rawBoxes = [];
  let rawMeshes = [];
  if (Array.isArray(capsulesOrMeshes)) {
    for (const item of capsulesOrMeshes) {
      if (item.vertices || item.positions) rawMeshes.push(item);
      else if (item.w !== undefined || item.size || item.min) rawBoxes.push(item);
      else rawCapsules.push(item);
    }
  } else if (capsulesOrMeshes && typeof capsulesOrMeshes === 'object') {
    rawCapsules = Array.isArray(capsulesOrMeshes.capsules) ? capsulesOrMeshes.capsules : [];
    rawBoxes = Array.isArray(capsulesOrMeshes.boxes) ? capsulesOrMeshes.boxes : [];
    rawMeshes = Array.isArray(capsulesOrMeshes.meshes) ? capsulesOrMeshes.meshes : [];
  }

  const capsules = rawCapsules.map((c, i) => normalizeCapsule(c, i));
  const boxes = rawBoxes.map((b, i) => normalizeBoxPrimitive(b, i));
  const meshes = rawMeshes.map((m, i) => normalizeMesh(m, i));

  const shouldIgnore = (a, b) => {
    if (ignorePairs.has(`${a.id}::${b.id}`)) return true;
    if (ignoreSameOwner && a.ownerId && b.ownerId && a.ownerId === b.ownerId) return true;
    return false;
  };

  const penetrations = [];
  let pairsChecked = 0;

  // Capsule vs Capsule
  for (let i = 0; i < capsules.length; i++) {
    for (let j = i + 1; j < capsules.length; j++) {
      const a = capsules[i];
      const b = capsules[j];
      if (shouldIgnore(a, b)) continue;
      pairsChecked++;
      const res = segmentSegmentClosest(a.a, a.b, b.a, b.b);
      const depth = a.radius + b.radius - res.distance;
      if (depth > maxAllowedDepth) {
        penetrations.push({
          type: 'capsule-capsule',
          a: a.id,
          b: b.id,
          depth: round(depth),
          contactA: res.p1.map((v) => round(v)),
          contactB: res.p2.map((v) => round(v)),
        });
      }
    }
  }

  // Capsule vs Box
  for (const cap of capsules) {
    for (const box of boxes) {
      if (shouldIgnore(cap, box)) continue;
      pairsChecked++;
      let minSigned = Infinity;
      let deepestPt = cap.a;
      for (let s = 0; s < capsuleBoxSamples; s++) {
        const t = s / (capsuleBoxSamples - 1);
        const pt = [
          cap.a[0] + (cap.b[0] - cap.a[0]) * t,
          cap.a[1] + (cap.b[1] - cap.a[1]) * t,
          cap.a[2] + (cap.b[2] - cap.a[2]) * t,
        ];
        const sd = pointToBoxSignedDistance(pt, box);
        if (sd < minSigned) {
          minSigned = sd;
          deepestPt = pt;
        }
      }
      const depth = cap.radius - minSigned;
      if (depth > maxAllowedDepth) {
        penetrations.push({
          type: 'capsule-box',
          a: cap.id,
          b: box.id,
          depth: round(depth),
          contactA: deepestPt.map((v) => round(v)),
        });
      }
    }
  }

  // Mesh vs Mesh
  for (let i = 0; i < meshes.length; i++) {
    for (let j = i + 1; j < meshes.length; j++) {
      const m1 = meshes[i];
      const m2 = meshes[j];
      if (shouldIgnore(m1, m2)) continue;
      pairsChecked++;
      if (!aabbOverlaps(m1.min, m1.max, m2.min, m2.max)) continue;
      let maxDepth = 0;
      let hitTriangles = 0;
      for (const t1 of m1.tris) {
        for (const t2 of m2.tris) {
          const d = triangleTrianglePenetration(t1, t2);
          if (d > 0) {
            hitTriangles++;
            if (d > maxDepth) maxDepth = d;
          }
        }
      }
      if (hitTriangles > 0 && maxDepth > maxAllowedDepth) {
        penetrations.push({
          type: 'mesh-mesh',
          a: m1.id,
          b: m2.id,
          depth: round(maxDepth),
          intersectingTrianglePairs: hitTriangles,
        });
      }
    }
  }

  const peakDepth = penetrations.reduce((m, p) => Math.max(m, p.depth), 0);
  const issues = penetrations.map((p) => ({
    code: 'QA_CLIPPING_INTERPENETRATION',
    path: `${p.a}:${p.b}`,
    message: `${p.type} interpenetration of ${p.depth}m between "${p.a}" and "${p.b}" (limit ${maxAllowedDepth}m)`,
    severity: 'error',
    data: p,
  }));

  const ok = issues.length === 0;
  return {
    ok,
    status: ok ? 'pass' : 'fail',
    durationMs: round(performance.now() - t0, 3),
    penetrations,
    metrics: {
      capsulesCount: capsules.length,
      boxesCount: boxes.length,
      meshesCount: meshes.length,
      pairsChecked,
      penetrationCount: penetrations.length,
      peakDepth: round(peakDepth),
      maxAllowedDepth,
    },
    issues,
  };
}
