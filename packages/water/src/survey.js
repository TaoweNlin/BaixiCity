/**
 * Sparse shoreline and bathymetry survey builder.
 * Intersects transformed render triangles against water elevation datums to
 * populate paged bathymetry/contact atlases (signed water depth, signed
 * high-water contour distance, rock fraction, and structural pier mask).
 */

import * as T from 'three';
import { surveyLayout as defaultSurveyLayout } from './bathymetry.js';

const { min, max, abs, ceil, floor, round, sqrt } = Math;
const clamp = (u, l, h) => min(h, max(l, u));
const PIER_KIND = 256;
const INSIDE_PIER_KIND = 257;

function contour(grid, d, layout, water, river, kind, ax, az, bx, bz, nx, nz) {
  const { cells, side } = layout;
  const span = side * side;
  const A = (ax - d.x) / d.pitch;
  const C = (az - d.z) / d.pitch;
  const B = (bx - d.x) / d.pitch;
  const D = (bz - d.z) / d.pitch;
  const u = B - A;
  const v = D - C;
  const r = d.pitch > 1 ? 4.6 : 2.35 / d.pitch + 1;
  const rr = r * r;
  const inv = 1 / max(1e-12, u * u + v * v);
  const x0 = ceil(min(A, B) - r);
  const x1 = floor(max(A, B) + r);
  const z0 = ceil(min(C, D) - r);
  const z1 = floor(max(C, D) + r);
  const left = max(0, ceil(x0 / cells) - 1);
  const right = min(d.w - 1, floor(x1 / cells));
  const top = max(0, ceil(z0 / cells) - 1);
  const last = min(d.h - 1, floor(z1 / cells));
  for (let j = top; j <= last; j++) {
    for (let i = left; i <= right; i++) {
      const ox = i * cells;
      const oz = j * cells;
      const lo = max(z0, oz);
      const hi = min(z1, oz + cells);
      const a = max(x0, ox);
      const b = min(x1, ox + cells);
      const index = d.start + j * d.w + i;
      let page = grid[index];
      for (let z = lo; z <= hi; z++) {
        const h = z - C;
        const q = h * v;
        for (let x = a, k = (z - oz) * side + a - ox; x <= b; x++, k++) {
          const w = x - A;
          const t = min(1, max(0, (w * u + q) * inv));
          const dx = w - u * t;
          const dz = h - v * t;
          const dd = dx * dx + dz * dz;
          if (dd > rr) continue;
          if (!page) {
            page = grid[index] = {
              water,
              river,
              d,
              dist: new Float32Array(span).fill(Infinity),
              elevation: new Float32Array(span).fill(-Infinity),
              material: new Uint16Array(span),
            };
          }
          if (dd >= page.dist[k]) continue;
          page.dist[k] = dd;
          page.material[k] = kind === PIER_KIND && dx * nx + dz * nz < 0 ? INSIDE_PIER_KIND : kind;
        }
      }
    }
  }
}

function altitude(grid, d, layout, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const { cells, side } = layout;
  ax = (ax - d.x) / d.pitch;
  az = (az - d.z) / d.pitch;
  bx = (bx - d.x) / d.pitch;
  bz = (bz - d.z) / d.pitch;
  cx = (cx - d.x) / d.pitch;
  cz = (cz - d.z) / d.pitch;
  const xb = bx - ax;
  const zb = bz - az;
  const xc = cx - ax;
  const zc = cz - az;
  const det = xb * zc - zb * xc;
  if (abs(det) < 1e-9) return;
  const inv = 1 / det;
  const x0 = ceil(min(ax, bx, cx));
  const x1 = floor(max(ax, bx, cx));
  const z0 = ceil(min(az, bz, cz));
  const z1 = floor(max(az, bz, cz));
  if (x0 > x1 || z0 > z1) return;
  const left = max(0, ceil(x0 / cells) - 1);
  const right = min(d.w - 1, floor(x1 / cells));
  const top = max(0, ceil(z0 / cells) - 1);
  const last = min(d.h - 1, floor(z1 / cells));
  for (let j = top; j <= last; j++) {
    for (let i = left; i <= right; i++) {
      const tile = grid[d.start + j * d.w + i];
      if (!tile) continue;
      const elevation = tile.elevation;
      const ox = i * cells;
      const oz = j * cells;
      const lo = max(z0, oz);
      const hi = min(z1, oz + cells);
      const a = max(x0, ox);
      const b = min(x1, ox + cells);
      for (let z = lo; z <= hi; z++) {
        const dz = z - az;
        for (let x = a, k = (z - oz) * side + a - ox; x <= b; x++, k++) {
          const dx = x - ax;
          const u = (dx * zc - dz * xc) * inv;
          const v = (dz * xb - dx * zb) * inv;
          if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
          elevation[k] = max(elevation[k], ay + u * (by - ay) + v * (cy - ay));
        }
      }
    }
  }
}

function encode(grid, stats, layout, label) {
  const { head, side, atlasWidth } = layout;
  const cols = floor(atlasWidth / side);
  let count = 0;
  for (const page of grid) if (page) count++;
  if (count > cols * 256) throw new Error('Water survey page budget exceeded');
  const height = head + ceil(count / cols) * side;
  const bytes = new Uint8Array(atlasWidth * height * 4);
  let n = 0;
  for (let index = 0; index < grid.length; index++) {
    const page = grid[index];
    if (!page) continue;
    const { d, water, river, material, dist, elevation } = page;
    const i = n % cols;
    const j = floor(n / cols);
    const key = index * 4;
    bytes[key] = i;
    bytes[key + 1] = j;
    bytes[key + 2] = river ? 2 : 1;
    bytes[key + 3] = round(-water * 50);
    for (let z = 0; z < side; z++) {
      let p = ((j * side + z + head) * atlasWidth + i * side) * 4;
      for (let x = 0, k = z * side; x < side; x++, k++, p += 4) {
        const gap = sqrt(dist[k]) * d.pitch;
        if (!Number.isFinite(gap)) {
          bytes[p] = 255;
          bytes[p + 1] = 255;
          continue;
        }
        const type = material[k];
        const y = elevation[k];
        const depthH = Number.isFinite(y) ? -y : type >= PIER_KIND ? 4 : gap * 0.395;
        bytes[p] = clamp(round(32 + 64 * depthH), 0, 255);
        bytes[p + 1] = clamp(round(64 + (type === INSIDE_PIER_KIND || y > 0 ? -48 : 48) * gap / max(d.pitch, 1)), 0, 255);
        bytes[p + 2] = type >= PIER_KIND ? 0 : type;
        bytes[p + 3] = type >= PIER_KIND ? 255 : 0;
      }
    }
    n++;
    stats.pagesByStep[d.pitch] = (stats.pagesByStep[d.pitch] || 0) + 1;
  }
  const map = new T.DataTexture(bytes, atlasWidth, height);
  map.name = label;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  map.userData.sections = { ...stats, pages: count, bytes: bytes.length };
  return map;
}

/**
 * Create a sparse bathymetry/shoreline survey builder.
 * @param {{ layout?: ReturnType<typeof import('./bathymetry.js').createSurveyLayout>, label?: string }} [options]
 */
export function createBedSurvey(options = {}) {
  const layout = options.layout ?? defaultSurveyLayout;
  const label = options.label ?? 'water.survey.soundings';
  const { domains, records } = layout;
  const grid = new Array(records);
  const relief = [];
  const pagesByStep = {};
  for (const d of domains) pagesByStep[d.pitch] = 0;
  const stats = { segments: 0, rocks: 0, supports: 0, pagesByStep };
  const instance = new T.Matrix4();
  const model = new T.Matrix4();

  function mesh(g, M, mode, d, water, river, range) {
    const solid = mode === 'pier';
    if (!g.boundingBox) g.computeBoundingBox();
    const { min: lo, max: hi } = g.boundingBox;
    const m = M.elements;
    const low = m[13] - water + min(m[1] * lo.x, m[1] * hi.x) + min(m[5] * lo.y, m[5] * hi.y) + min(m[9] * lo.z, m[9] * hi.z);
    const high = m[13] - water + max(m[1] * lo.x, m[1] * hi.x) + max(m[5] * lo.y, m[5] * hi.y) + max(m[9] * lo.z, m[9] * hi.z);
    if (low > 0.01 || (high < -3.45 && !range?.at)) return;
    const attr = g.attributes.position;
    const f = g.attributes.finish;
    const idx = g.index?.array;
    const L = range?.end ?? idx?.length ?? attr.count;
    const at = range?.at;
    const P = attr.array;
    const upright = m[1] === 0 && m[9] === 0;
    const level = m[13] - water;
    const markers = mode === 'shore' && f;
    const tri = [];
    for (let i = range?.start ?? 0; i < L; i += 3) {
      const a = idx ? idx[i] * 3 : i * 3;
      const b = idx ? idx[i + 1] * 3 : a + 3;
      const c = idx ? idx[i + 2] * 3 : a + 6;
      const ay = P[a + 1] * m[5] + level + (upright ? 0 : P[a] * m[1] + P[a + 2] * m[9]) + (at ? water - at(P[a]) : 0);
      const by = P[b + 1] * m[5] + level + (upright ? 0 : P[b] * m[1] + P[b + 2] * m[9]) + (at ? water - at(P[b]) : 0);
      const cy = P[c + 1] * m[5] + level + (upright ? 0 : P[c] * m[1] + P[c + 2] * m[9]) + (at ? water - at(P[c]) : 0);
      const above = min(ay, by, cy);
      const below = max(ay, by, cy);
      if (above > (solid ? 0 : 0.46) || below < -3.45) continue;
      const channel = markers ? f.array[(a / 3) * 4 + 2] : 0;
      if (channel > 4.5) continue;
      const ax = P[a] * m[0] + P[a + 1] * m[4] + P[a + 2] * m[8] + m[12];
      const az = P[a] * m[2] + P[a + 1] * m[6] + P[a + 2] * m[10] + m[14];
      const bx = P[b] * m[0] + P[b + 1] * m[4] + P[b + 2] * m[8] + m[12];
      const bz = P[b] * m[2] + P[b + 1] * m[6] + P[b + 2] * m[10] + m[14];
      const cx = P[c] * m[0] + P[c + 1] * m[4] + P[c + 2] * m[8] + m[12];
      const cz = P[c] * m[2] + P[c + 1] * m[6] + P[c + 2] * m[10] + m[14];
      if (!solid || (below < -0.001 && (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0.0001)) {
        tri.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      }
      if (above >= 0 || below < 0 || channel > 3.5) continue;
      let x, z, u, v;
      if ((ay < 0) === (by < 0)) {
        const t = cy / (cy - ay);
        const w = cy / (cy - by);
        x = cx + t * (ax - cx);
        z = cz + t * (az - cz);
        u = cx + w * (bx - cx);
        v = cz + w * (bz - cz);
      } else if ((ay < 0) === (cy < 0)) {
        const t = by / (by - ay);
        const w = by / (by - cy);
        x = bx + t * (ax - bx);
        z = bz + t * (az - bz);
        u = bx + w * (cx - bx);
        v = bz + w * (cz - bz);
      } else {
        const t = ay / (ay - by);
        const w = ay / (ay - cy);
        x = ax + t * (bx - ax);
        z = az + t * (bz - az);
        u = ax + w * (cx - ax);
        v = az + w * (cz - az);
      }
      if ((x - u) ** 2 + (z - v) ** 2 < 1e-9) continue;
      let type = 0;
      let nx = 0;
      let nz = 0;
      if (solid) {
        type = PIER_KIND;
        stats.supports++;
        nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      } else if (channel > 0.5) {
        type = 255;
        stats.rocks++;
      } else {
        const steepness =
          (below - above) /
          max(
            0.1,
            sqrt(
              max(
                (bx - ax) ** 2 + (bz - az) ** 2,
                (cx - ax) ** 2 + (cz - az) ** 2,
                (cx - bx) ** 2 + (cz - bz) ** 2
              )
            )
          );
        type = round(clamp(37 + 229 * steepness, 38, 185));
      }
      const datum = at ? at((x + u) * 0.5) : water;
      contour(grid, d, layout, datum, river, type, x, z, u, v, nx, nz);
      // Mirror domain-1 intersections into domain-0 when inside domain-0 horizontal overlap.
      if (domains.length > 1 && d === domains[1]) {
        const d0 = domains[0];
        const d0MaxX = d0.x + d0.w * d0.span;
        if (max(x, u) > d0.x - 3 && min(x, u) < d0MaxX + 3) {
          contour(grid, d0, layout, datum, river, type, x, z, u, v, nx, nz);
        }
      }
      stats.segments++;
    }
    if (tri.length) relief.push({ d, tri });
  }

  function add(root, { mode = 'shore', step = 0, water = 0, river = false, filter, range } = {}) {
    if (!root?.traverse) return this;
    root.updateWorldMatrix?.(true, true);
    const domain = domains[step] ?? domains[0];
    root.traverse((o) => {
      if (!o.isMesh || (filter && !filter(o))) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, instance);
          model.multiplyMatrices(o.matrixWorld, instance);
          mesh(o.geometry, model, mode, domain, water, river);
        }
      } else {
        mesh(o.geometry, o.matrixWorld, mode, domain, water, river, range);
      }
    });
    return this;
  }

  function finish() {
    for (const { d, tri: q } of relief) {
      for (let i = 0; i < q.length; i += 9) {
        altitude(grid, d, layout, q[i], q[i + 1], q[i + 2], q[i + 3], q[i + 4], q[i + 5], q[i + 6], q[i + 7], q[i + 8]);
      }
    }
    relief.length = 0;
    const map = encode(grid, stats, layout, label);
    grid.length = 0;
    return map;
  }

  return { add, finish, stats, layout };
}

/**
 * Sample linearly varying water elevation along a sloped channel mesh's UV seam.
 * @param {T.Mesh} mesh
 * @returns {(x: number) => number}
 */
export function createChannelLevelSampler(mesh) {
  const { position: p, uv } = mesh.geometry.attributes;
  const xs = [];
  const hs = [];
  for (let i = 0; i < p.count; i++) {
    if (uv.getY(i) === 0) {
      xs.push(p.getX(i));
      hs.push(p.getY(i));
    }
  }
  if (!xs.length) return () => mesh.position?.y ?? 0;
  return (u) => {
    let i = 0;
    let j = xs.length - 1;
    while (i + 1 < j) {
      const k = (i + j) >> 1;
      if (xs[k] > u) j = k;
      else i = k;
    }
    return hs[i] + (hs[j] - hs[i]) * clamp((u - xs[i]) / max(1e-6, xs[j] - xs[i]), 0, 1);
  };
}

/**
 * Build and bind a bathymetry sounding texture to a list of water meshes.
 * @param {Array<{ root: T.Object3D, mode?: string, step?: number, water?: number, river?: boolean, filter?: Function, range?: object }>} sources
 * @param {T.Mesh[]} waterMeshes
 * @param {{ layout?: ReturnType<typeof import('./bathymetry.js').createSurveyLayout>, label?: string }} [options]
 */
export function installBedSurvey(sources, waterMeshes = [], options = {}) {
  const scan = createBedSurvey(options);
  for (const src of sources || []) {
    if (!src?.root) continue;
    scan.add(src.root, src);
  }
  const map = scan.finish();
  for (const mesh of waterMeshes) {
    const u = mesh?.material?.uniforms;
    if (!u) continue;
    if (u.soundings) u.soundings.value = map;
    if (u.pierCount) u.pierCount.value = 0;
  }
  return { texture: map, sections: map.userData.sections };
}
