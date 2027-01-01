const EPS = 1e-9;

function round3(n) {
  const v = Math.round(n * 1000) / 1000;
  return Object.is(v, -0) ? 0 : v;
}

/**
 * Compute signed area of a 2D polygon ring (`[x, z][]`).
 * Positive = CCW in right-handed (x, z) plane.
 * @param {ReadonlyArray<[number, number]>} ring
 * @returns {number}
 */
export function signedArea(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    sum += x1 * z2 - x2 * z1;
  }
  return sum * 0.5;
}

/**
 * Ensure a ring has the desired winding order (default CCW = positive signed area).
 * @param {ReadonlyArray<[number, number]>} ring
 * @param {boolean} [ccw=true]
 * @returns {Array<[number, number]>}
 */
export function ensureWinding(ring, ccw = true) {
  const copy = ring.map(([x, z]) => [x, z]);
  const area = signedArea(copy);
  if ((ccw && area < 0) || (!ccw && area > 0)) {
    copy.reverse();
  }
  return copy;
}

/**
 * Axis-aligned bounding box of a 2D ring.
 * @param {ReadonlyArray<[number, number]>} ring
 */
export function polygonBounds(ring) {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (z > maxZ) maxZ = z;
  }
  return {
    minX,
    minZ,
    maxX,
    maxZ,
    cx: (minX + maxX) * 0.5,
    cz: (minZ + maxZ) * 0.5,
    w: maxX - minX,
    d: maxZ - minZ,
  };
}

/**
 * Area-weighted centroid of a 2D polygon ring (falls back to vertex average if degenerate).
 * @param {ReadonlyArray<[number, number]>} ring
 * @returns {[number, number]}
 */
export function polygonCentroid(ring) {
  const area = signedArea(ring);
  if (Math.abs(area) < EPS) {
    let sx = 0;
    let sz = 0;
    for (const [x, z] of ring) {
      sx += x;
      sz += z;
    }
    const n = Math.max(1, ring.length);
    return [sx / n, sz / n];
  }
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    const cross = x1 * z2 - x2 * z1;
    cx += (x1 + x2) * cross;
    cz += (z1 + z2) * cross;
  }
  const f = 1 / (6 * area);
  return [cx * f, cz * f];
}

function pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    const intersects = ((zi > pz) !== (zj > pz))
      && (px < ((xj - xi) * (pz - zi)) / (zj - zi + 0) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Point-in-polygon check supporting optional interior hole rings.
 * @param {[number, number]} point
 * @param {ReadonlyArray<[number, number]>} ring
 * @param {ReadonlyArray<ReadonlyArray<[number, number]>>} [holes=[]]
 * @returns {boolean}
 */
export function pointInPolygon(point, ring, holes = []) {
  const [px, pz] = point;
  if (!pointInRing(px, pz, ring)) return false;
  for (const hole of holes) {
    if (pointInRing(px, pz, hole)) return false;
  }
  return true;
}

/**
 * Sutherland-Hodgman polygon clipper against a convex clip polygon.
 * @param {ReadonlyArray<[number, number]>} subjectRing
 * @param {ReadonlyArray<[number, number]>} clipRing
 * @returns {Array<[number, number]>}
 */
export function clipPolygon(subjectRing, clipRing) {
  const clip = ensureWinding(clipRing, true);
  let output = subjectRing.map(([x, z]) => [x, z]);
  if (output.length < 3 || clip.length < 3) return [];

  const inside = (p, a, b) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= -EPS;
  const intersect = (s, e, a, b) => {
    const dx1 = e[0] - s[0];
    const dz1 = e[1] - s[1];
    const dx2 = b[0] - a[0];
    const dz2 = b[1] - a[1];
    const denom = dx1 * dz2 - dz1 * dx2;
    if (Math.abs(denom) < EPS) return [e[0], e[1]];
    const t = ((a[0] - s[0]) * dz2 - (a[1] - s[1]) * dx2) / denom;
    return [s[0] + t * dx1, s[1] + t * dz1];
  };

  for (let i = 0; i < clip.length; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const input = output;
    output = [];
    if (input.length === 0) break;
    let s = input[input.length - 1];
    for (const e of input) {
      if (inside(e, a, b)) {
        if (!inside(s, a, b)) output.push(intersect(s, e, a, b));
        output.push(e);
      } else if (inside(s, a, b)) {
        output.push(intersect(s, e, a, b));
      }
      s = e;
    }
  }

  // Deduplicate near-identical consecutive vertices
  const clean = [];
  for (const pt of output) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 1e-6) {
      clean.push([round3(pt[0]), round3(pt[1])]);
    }
  }
  if (clean.length > 1) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-6) clean.pop();
  }
  return clean.length >= 3 && Math.abs(signedArea(clean)) > 1e-5 ? clean : [];
}

/**
 * Miter-clamped polygon inset (positive distance shrinks inward; negative expands outward).
 * @param {ReadonlyArray<[number, number]>} ring
 * @param {number} distance
 * @param {number} [miterLimit=2.0]
 * @returns {Array<[number, number]>}
 */
export function insetPolygon(ring, distance, miterLimit = 2.0) {
  const poly = ensureWinding(ring, true);
  const n = poly.length;
  if (n < 3) return [];
  if (Math.abs(distance) < EPS) return poly;

  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    // Left-hand inward normal for CCW ring: (-dz/len, dx/len)
    edges.push({ a, b, tx: dx / len, tz: dz / len, nx: -dz / len, nz: dx / len });
  }

  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const curr = edges[i];
    const p1x = prev.a[0] + prev.nx * distance;
    const p1z = prev.a[1] + prev.nz * distance;
    const p2x = curr.a[0] + curr.nx * distance;
    const p2z = curr.a[1] + curr.nz * distance;

    const denom = prev.tx * curr.tz - prev.tz * curr.tx;
    if (Math.abs(denom) < 1e-6) {
      out.push([round3(p2x), round3(p2z)]);
      continue;
    }
    const t = ((p2x - p1x) * curr.tz - (p2z - p1z) * curr.tx) / denom;
    let ix = p1x + prev.tx * t;
    let iz = p1z + prev.tz * t;
    const vx = ix - curr.a[0];
    const vz = iz - curr.a[1];
    const miterLen = Math.hypot(vx, vz);
    const maxLen = Math.abs(distance) * miterLimit;
    if (miterLen > maxLen && miterLen > EPS) {
      const s = maxLen / miterLen;
      ix = curr.a[0] + vx * s;
      iz = curr.a[1] + vz * s;
    }
    out.push([round3(ix), round3(iz)]);
  }

  if (distance > 0 && signedArea(out) <= 1e-4) {
    return [];
  }
  return out;
}

/**
 * Check 2D AABB overlap (optionally with clearance margin).
 * @param {{ minX: number; minZ: number; maxX: number; maxZ: number }} a
 * @param {{ minX: number; minZ: number; maxX: number; maxZ: number }} b
 * @param {number} [margin=0]
 */
export function aabbOverlap(a, b, margin = 0) {
  return (
    a.minX < b.maxX + margin
    && a.maxX > b.minX - margin
    && a.minZ < b.maxZ + margin
    && a.maxZ > b.minZ - margin
  );
}

/**
 * Compute the 4 corners of a 2D oriented bounding box `{ x, z, w, d, yaw }`.
 * Matches the rotation convention of `packages/navigation/src/directions.js`:
 * local X axis = (cos(yaw), -sin(yaw)), local Z axis = (sin(yaw), cos(yaw)).
 * @param {{ x: number; z: number; w: number; d: number; yaw?: number }} obb
 * @returns {Array<[number, number]>}
 */
export function obbCorners(obb) {
  const c = Math.cos(obb.yaw ?? 0);
  const s = Math.sin(obb.yaw ?? 0);
  const hw = obb.w * 0.5;
  const hd = obb.d * 0.5;
  const ux = c * hw;
  const uz = -s * hw;
  const vx = s * hd;
  const vz = c * hd;
  return [
    [obb.x - ux - vx, obb.z - uz - vz],
    [obb.x + ux - vx, obb.z + uz - vz],
    [obb.x + ux + vx, obb.z + uz + vz],
    [obb.x - ux + vx, obb.z - uz + vz],
  ];
}

function projectCorners(corners, ax, az) {
  let min = Infinity;
  let max = -Infinity;
  for (const [x, z] of corners) {
    const p = x * ax + z * az;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

/**
 * Exact 2D OBB signed separation distance via Separating Axis Theorem (SAT).
 * Negative value = penetration depth; positive = clearance gap in meters.
 * @param {{ x: number; z: number; w: number; d: number; yaw?: number }} a
 * @param {{ x: number; z: number; w: number; d: number; yaw?: number }} b
 * @returns {number}
 */
export function obbClearance(a, b) {
  const ca = obbCorners(a);
  const cb = obbCorners(b);
  const yawA = a.yaw ?? 0;
  const yawB = b.yaw ?? 0;
  const axes = [
    [Math.cos(yawA), -Math.sin(yawA)],
    [Math.sin(yawA), Math.cos(yawA)],
    [Math.cos(yawB), -Math.sin(yawB)],
    [Math.sin(yawB), Math.cos(yawB)],
  ];
  let maxSeparation = -Infinity;
  for (const [ax, az] of axes) {
    const [minA, maxA] = projectCorners(ca, ax, az);
    const [minB, maxB] = projectCorners(cb, ax, az);
    const sep = Math.max(minA - maxB, minB - maxA);
    if (sep > maxSeparation) maxSeparation = sep;
  }
  return round3(maxSeparation);
}

/**
 * Check whether two 2D OBBs overlap (strictly penetrating beyond tolerance).
 * @param {{ x: number; z: number; w: number; d: number; yaw?: number }} a
 * @param {{ x: number; z: number; w: number; d: number; yaw?: number }} b
 * @param {number} [tolerance=0.005]
 */
export function obbOverlap(a, b, tolerance = 0.005) {
  return obbClearance(a, b) < -tolerance;
}

/**
 * Subdivide a parcel polygon into buildable sub-lots along its X axis after inset setback.
 * @param {ReadonlyArray<[number, number]>} parcelRing
 * @param {number} targetWidth
 * @param {{ setback?: number; gap?: number }} [opts]
 * @returns {Array<Array<[number, number]>>}
 */
export function subdivideParcel(parcelRing, targetWidth, opts = {}) {
  const setback = opts.setback ?? 0;
  const gap = opts.gap ?? 0;
  const workable = setback > 0 ? insetPolygon(parcelRing, setback) : ensureWinding(parcelRing, true);
  if (workable.length < 3) return [];
  const bounds = polygonBounds(workable);
  const count = Math.max(1, Math.floor(bounds.w / Math.max(1, targetWidth)));
  const slotW = bounds.w / count;
  const lots = [];
  for (let i = 0; i < count; i++) {
    const x0 = bounds.minX + i * slotW + gap * 0.5;
    const x1 = bounds.minX + (i + 1) * slotW - gap * 0.5;
    if (x1 <= x0) continue;
    const clipRect = [
      [x0, bounds.minZ - 1],
      [x1, bounds.minZ - 1],
      [x1, bounds.maxZ + 1],
      [x0, bounds.maxZ + 1],
    ];
    const clipped = clipPolygon(workable, clipRect);
    if (clipped.length >= 3 && Math.abs(signedArea(clipped)) >= 1.0) {
      lots.push(clipped);
    }
  }
  return lots;
}

/**
 * Build a road carriageway ribbon, left/right sidewalks, and curb polylines from centerline points.
 * @param {ReadonlyArray<[number, number]>} points
 * @param {number} width Carriageway total width (m)
 * @param {number} [sidewalkWidth=2.5] Sidewalk width per side (m)
 */
export function generateRoadRibbon(points, width, sidewalkWidth = 2.5) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new RangeError('generateRoadRibbon requires at least 2 centerline points');
  }
  const half = width * 0.5;
  const totalHalf = half + Math.max(0, sidewalkWidth);
  const leftRoad = [];
  const rightRoad = [];
  const leftWalk = [];
  const rightWalk = [];
  const segments = [];
  let length = 0;

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const curr = points[i];
    const next = points[Math.min(points.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tlen = Math.hypot(tx, tz) || 1;
    tx /= tlen;
    tz /= tlen;
    const nx = -tz;
    const nz = tx;

    leftRoad.push([round3(curr[0] + nx * half), round3(curr[1] + nz * half)]);
    rightRoad.push([round3(curr[0] - nx * half), round3(curr[1] - nz * half)]);
    leftWalk.push([round3(curr[0] + nx * totalHalf), round3(curr[1] + nz * totalHalf)]);
    rightWalk.push([round3(curr[0] - nx * totalHalf), round3(curr[1] - nz * totalHalf)]);

    if (i > 0) {
      const a = points[i - 1];
      const dx = curr[0] - a[0];
      const dz = curr[1] - a[1];
      const segLen = Math.hypot(dx, dz);
      length += segLen;
      segments.push({
        index: i - 1,
        x: round3((a[0] + curr[0]) * 0.5),
        z: round3((a[1] + curr[1]) * 0.5),
        length: round3(segLen),
        yaw: round3(Math.atan2(-dz, dx)),
        width: round3(width),
        sidewalkWidth: round3(sidewalkWidth),
      });
    }
  }

  return {
    length: round3(length),
    carriagewayRibbon: [...leftRoad, ...rightRoad.slice().reverse()],
    leftSidewalkRibbon: [...leftWalk, ...leftRoad.slice().reverse()],
    rightSidewalkRibbon: [...rightRoad, ...rightWalk.slice().reverse()],
    curbs: {
      left: leftRoad,
      right: rightRoad,
    },
    segments,
  };
}

/**
 * Generalized scanline orthogonal collision slicer (adapted from estuary/build.js)
 * plus doorway wall slicing for `walkIn: true` buildings so exterior walls and door
 * openings share the exact same parametric intervals.
 *
 * @param {{
 *   id: string;
 *   outline: ReadonlyArray<[number, number]>;
 *   holes?: ReadonlyArray<ReadonlyArray<[number, number]>>;
 *   floors: number;
 *   floorHeight: number;
 *   baseElevation?: number;
 *   walkIn?: boolean;
 *   wallThickness?: number;
 *   doors?: Array<{ id: string; edgeIndex: number; offset: number; width: number; height: number; kind?: string }>;
 * }} building
 * @param {(x: number, z: number) => number} [groundAt]
 */
export function sliceBuildingShell(building, groundAt = () => 0) {
  const outer = ensureWinding(building.outline, true);
  const holes = (building.holes ?? []).map((h) => ensureWinding(h, false));
  const loops = [outer, ...holes];
  const bounds = polygonBounds(outer);
  const baseY = building.baseElevation ?? Math.min(...outer.map(([x, z]) => groundAt(x, z)));
  const totalHeight = building.floors * building.floorHeight;
  const boxes = [];
  const wallSegments = [];
  const openings = [];

  if (building.walkIn) {
    const t = building.wallThickness ?? 0.25;
    const doors = Array.isArray(building.doors) ? building.doors : [];
    const doorsByEdge = new Map();
    for (const d of doors) {
      const idx = d.edgeIndex % outer.length;
      if (!doorsByEdge.has(idx)) doorsByEdge.set(idx, []);
      doorsByEdge.get(idx).push(d);
    }

    for (let i = 0; i < outer.length; i++) {
      const [ax, az] = outer[i];
      const [bx, bz] = outer[(i + 1) % outer.length];
      const dx = bx - ax;
      const dz = bz - az;
      const edgeLen = Math.hypot(dx, dz);
      if (edgeLen < 0.05) continue;
      const tx = dx / edgeLen;
      const tz = dz / edgeLen;
      // Outward normal for CCW outer ring: (tz, -tx)
      const nx = tz;
      const nz = -tx;
      const yaw = Math.atan2(-dz, dx);

      // Build sorted non-overlapping opening intervals [s0, s1] along the edge
      const edgeDoors = (doorsByEdge.get(i) ?? [])
        .map((d) => {
          const center = Math.max(d.width * 0.5, Math.min(edgeLen - d.width * 0.5, d.offset * edgeLen));
          const s0 = Math.max(0.05, center - d.width * 0.5);
          const s1 = Math.min(edgeLen - 0.05, center + d.width * 0.5);
          return { ...d, s0, s1, center };
        })
        .filter((d) => d.s1 > d.s0 + 0.1)
        .sort((p, q) => p.s0 - q.s0);

      let cursor = 0;
      const pushWallSpan = (s0, s1, y0, y1, tag) => {
        const w = s1 - s0;
        const h = y1 - y0;
        if (w < 0.04 || h < 0.04) return;
        const mid = (s0 + s1) * 0.5;
        // Inset wall centerline by half wall thickness so outer edge matches footprint
        const cx = ax + tx * mid - nx * (t * 0.5);
        const cz = az + tz * mid - nz * (t * 0.5);
        const box = {
          id: `${building.id}.${tag}`,
          buildingId: building.id,
          kind: 'wall',
          x: round3(cx),
          y: round3(y0),
          z: round3(cz),
          w: round3(w),
          d: round3(t),
          h: round3(h),
          yaw: round3(yaw),
          flags: 1, // solid
        };
        boxes.push(box);
        wallSegments.push(box);
      };

      for (const d of edgeDoors) {
        if (d.s0 > cursor) {
          pushWallSpan(cursor, d.s0, baseY, baseY + totalHeight, `w${i}_${cursor.toFixed(1)}`);
        }
        // Lintel above the doorway so upper floors/header remain enclosed
        const doorTop = Math.min(totalHeight, d.height);
        if (totalHeight - doorTop > 0.05) {
          pushWallSpan(d.s0, d.s1, baseY + doorTop, baseY + totalHeight, `lintel_${d.id}`);
        }
        const ox = ax + tx * d.center;
        const oz = az + tz * d.center;
        openings.push({
          id: d.id,
          buildingId: building.id,
          edgeIndex: i,
          x: round3(ox),
          y: round3(baseY),
          z: round3(oz),
          width: round3(d.s1 - d.s0),
          height: round3(doorTop),
          normal: [round3(nx), round3(nz)],
          yaw: round3(yaw),
        });
        cursor = d.s1;
      }
      if (edgeLen > cursor) {
        pushWallSpan(cursor, edgeLen, baseY, baseY + totalHeight, `w${i}_end`);
      }
    }

    // Add interior slab bounds (walkable floor descriptor, non-blocking flag=2)
    const interiorRing = insetPolygon(outer, t);
    return {
      buildingId: building.id,
      walkIn: true,
      baseElevation: round3(baseY),
      totalHeight: round3(totalHeight),
      boxes,
      wallSegments,
      openings,
      interiorFloor: interiorRing.length >= 3 ? interiorRing : outer,
    };
  }

  // Solid building: orthogonal scanline slicing over outer + hole rings
  const [hx, hz] = polygonCentroid(outer);
  const edge0 = [outer[1][0] - outer[0][0], outer[1][1] - outer[0][1]];
  const edge0Len = Math.hypot(edge0[0], edge0[1]) || 1;
  const sin = edge0[1] / edge0Len;
  const cos = edge0[0] / edge0Len;
  const yaw = Math.atan2(-sin, cos);

  const rings = loops.map((l) => l.map(([x, z]) => [(x - hx) * cos + (z - hz) * sin, -(x - hx) * sin + (z - hz) * cos]));
  const spans = rings.flatMap((k) => k.map((q) => q[1])).sort((a, b) => a - b);
  const breaks = [];
  for (const v of spans) {
    if (!breaks.length || v - breaks[breaks.length - 1] > 0.055) breaks.push(v);
  }

  for (let j = 1; j < breaks.length; j++) {
    const a = breaks[j - 1];
    const c = breaks[j];
    const vMid = (a + c) * 0.5;
    const cuts = [];
    for (const ring of rings) {
      let [x, z] = ring[ring.length - 1];
      for (const [X, Z] of ring) {
        if ((z > vMid) !== (Z > vMid)) {
          const slope = (X - x) / (Z - z);
          cuts.push([x + (vMid - z) * slope, slope]);
        }
        x = X;
        z = Z;
      }
    }
    cuts.sort((p, q) => p[0] - q[0]);
    for (let k = 0; k < cuts.length - 1; k += 2) {
      const [xL, fL] = cuts[k];
      const [xR, fR] = cuts[k + 1];
      const n = Math.max(1, Math.min(32, Math.ceil((Math.max(Math.abs(fL), Math.abs(fR)) * (c - a)) / 0.6)));
      const step = (c - a) / n;
      for (let i = 0; i < n; i++) {
        const v = a + (i + 0.5) * step;
        const s = v - vMid;
        const left = xL + fL * s + 0.4 * step * Math.abs(fL);
        const right = xR + fR * s - 0.4 * step * Math.abs(fR);
        const w = right - left;
        const d = step + 0.006;
        if (w < 0.04 || d < 0.04) continue;
        const u = (left + right) * 0.5;
        boxes.push({
          id: `${building.id}.s${j}_${k}_${i}`,
          buildingId: building.id,
          kind: 'solid',
          x: round3(hx + u * cos - v * sin),
          y: round3(baseY),
          z: round3(hz + u * sin + v * cos),
          w: round3(w),
          d: round3(d),
          h: round3(totalHeight),
          yaw: round3(yaw),
          flags: 1,
        });
      }
    }
  }

  return {
    buildingId: building.id,
    walkIn: false,
    baseElevation: round3(baseY),
    totalHeight: round3(totalHeight),
    boxes,
    wallSegments,
    openings,
    interiorFloor: null,
    bounds,
  };
}

/**
 * Default zero-dependency pure-JS GeometryKernel.
 */
export class JsGeometryKernel {
  constructor() {
    this.id = 'js-default';
  }
  signedArea(ring) { return signedArea(ring); }
  ensureWinding(ring, ccw = true) { return ensureWinding(ring, ccw); }
  polygonBounds(ring) { return polygonBounds(ring); }
  polygonCentroid(ring) { return polygonCentroid(ring); }
  pointInPolygon(point, ring, holes = []) { return pointInPolygon(point, ring, holes); }
  clipPolygon(subjectRing, clipRing) { return clipPolygon(subjectRing, clipRing); }
  insetPolygon(ring, distance, miterLimit = 2.0) { return insetPolygon(ring, distance, miterLimit); }
  aabbOverlap(a, b, margin = 0) { return aabbOverlap(a, b, margin); }
  obbCorners(obb) { return obbCorners(obb); }
  obbClearance(a, b) { return obbClearance(a, b); }
  obbOverlap(a, b, tolerance = 0.005) { return obbOverlap(a, b, tolerance); }
  subdivideParcel(parcelRing, targetWidth, opts) { return subdivideParcel(parcelRing, targetWidth, opts); }
  generateRoadRibbon(points, width, sidewalkWidth) { return generateRoadRibbon(points, width, sidewalkWidth); }
  sliceBuildingShell(building, groundAt) { return sliceBuildingShell(building, groundAt); }
}
