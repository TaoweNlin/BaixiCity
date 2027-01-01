/**
 * Grid A* pathfinder powered by `@arcforge2/wasm` (`route.wasm`).
 * Zero hardcoded world seeds, zero DOM dependencies, zero `node:*` imports.
 */
import { createWasmRuntime } from '@arcforge2/wasm';
import { DEFAULT_MODE_COSTS, resolveModeCosts } from './modes.js';

const sq = (x) => x * x;
const compact = (v) => Math.round(v * 1000) * 0.001;

/**
 * Create a rasterized A* grid router backed by `route.wasm`.
 *
 * Component pruning behavior:
 * - If `options.seed` (`{ x, z }`) is given (or `survey.seed`), flood-fill from that seed.
 * - If `options.seeds` (`Array<{ x, z }>`) is given, keep all components reached from those seeds.
 * - If `options.pruneComponents === false`, keep all walkable cells without pruning.
 * - Otherwise (default), automatically find and keep the largest 4-connected walkable component.
 *
 * @param {{
 *   wasmBytes: BufferSource;
 *   survey: { boxes: ArrayLike<number>; rect: [number, number, number, number]; unit: number; seed?: { x: number; z: number } };
 *   seed?: { x: number; z: number } | null;
 *   seeds?: Array<{ x: number; z: number }>;
 *   pruneComponents?: boolean;
 *   surfaceAccess?: Record<number,string[]>; // Optional allowlists by surface class
 *   modeCosts?: Record<string, ArrayLike<number>>;
 *   snapRadius?: number;
 *   expectedSha256?: string;
 *   runtime?: import('@arcforge2/types').WasmRuntime;
 * }} options
 */
export async function createDirectionsRouter(options) {
  const {
    wasmBytes,
    survey,
    pruneComponents = true,
    modeCosts = DEFAULT_MODE_COSTS,
    snapRadius = 261,
    expectedSha256,
  } = options;
  if (!wasmBytes) throw new TypeError('createDirectionsRouter requires wasmBytes (route.wasm)');
  if (!survey || !survey.rect || !survey.boxes) throw new TypeError('createDirectionsRouter requires survey');

  const ownsRuntime = !options.runtime;
  const runtime = options.runtime ?? createWasmRuntime({ verifySha256: Boolean(expectedSha256) });
  const handle = await runtime.load({ id: 'route', bytes: wasmBytes, expectedSha256 });
  const k = handle.exports;

  const { boxes, unit, rect: [x0, z0, x1, z1] } = survey;
  const tStart = performance.now();
  const W = Math.ceil((x1 - x0) / unit) + 1;
  const H = Math.ceil((z1 - z0) / unit) + 1;
  const N = W * H;

  const neededBytes = k.required(N);
  handle.ensureCapacity(neededBytes);

  const basePtr = k.base();
  const resultPtr = k.result(N);
  const queuePtr = basePtr + ((N + 31) & ~31);

  const getData = () => new Uint8Array(handle.views().buffer, basePtr, N);
  const getPath = () => new Uint32Array(handle.views().buffer, resultPtr, 8192);
  const getPrices = () => new Uint8Array(handle.views().buffer, resultPtr - 32, 16);

  const data = getData();
  data.fill(0);

  const X = (x) => Math.max(1, Math.min(W - 2, Math.round((x - x0) / unit)));
  const Z = (z) => Math.max(1, Math.min(H - 2, Math.round((z - z0) / unit)));
  const point = (id) => ({ x: compact(x0 + unit * (id % W)), z: compact(z0 + unit * ((id / W) | 0)) });
  const atIndex = (x, z) => Z(z) * W + X(x);

  function drawBox(x, z, w, d, yaw, category) {
    if (!(w > 0 && d > 0)) return;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const u = 0.5 * (Math.abs(w * c) + Math.abs(d * s));
    const v = 0.5 * (Math.abs(w * s) + Math.abs(d * c));
    const xA = X(x - u);
    const xB = X(x + u);
    const zA = Z(z - v);
    const zB = Z(z + v);
    const w2 = w * 0.5;
    const d2 = d * 0.5;
    if (Math.abs(s) < 0.00001) {
      const left = Math.max(1, Math.ceil((x - u - x0) / unit));
      const right = Math.min(W - 2, Math.floor((x + u - x0) / unit));
      if (right < left) return;
      for (let j = zA; j <= zB; j++) {
        if (Math.abs(z0 + j * unit - z) <= v) data.fill(category, j * W + left, j * W + right + 1);
      }
    } else {
      for (let j = zA; j <= zB; j++) {
        const dz = z0 + j * unit - z;
        for (let i = xA; i <= xB; i++) {
          const dx = x0 + i * unit - x;
          if (Math.abs(c * dx - s * dz) <= w2 && Math.abs(s * dx + c * dz) <= d2) {
            data[j * W + i] = category;
          }
        }
      }
    }
  }

  for (let i = 0; i < boxes.length; i += 6) {
    drawBox(boxes[i], boxes[i + 1], boxes[i + 2], boxes[i + 3], boxes[i + 4], boxes[i + 5]);
  }

  // Enforce zero border ring required by route.cpp.
  for (let x = 0; x < W; x++) {
    data[x] = 0;
    data[(H - 1) * W + x] = 0;
  }
  for (let z = 0; z < H; z++) {
    data[z * W] = 0;
    data[z * W + (W - 1)] = 0;
  }

  // Connected-component pruning (reuses C++ state scratch memory safely).
  let nOpen = 0;
  let componentSeed = null;
  if (pruneComponents) {
    const queue = new Uint32Array(handle.views().buffer, queuePtr, N);
    const step = [1, -1, -W, W];
    const explicitSeed = options.seed ?? survey.seed ?? null;
    const explicitSeeds = options.seeds ?? (explicitSeed ? [explicitSeed] : null);

    if (explicitSeeds && explicitSeeds.length > 0) {
      for (const s of explicitSeeds) {
        const idx = atIndex(s.x, s.z);
        if (!data[idx]) continue;
        if (data[idx] < 128) {
          queue[nOpen++] = idx;
          data[idx] |= 128;
        }
      }
      if (!nOpen) {
        throw new Error('Road connection missing at provided seed(s)');
      }
      componentSeed = explicitSeeds[0];
      for (let j = 0; j < nOpen; j++) {
        const ix = queue[j];
        for (let dir = 0; dir < 4; dir++) {
          const p = ix + step[dir];
          const v = data[p];
          if (v && v < 128) {
            queue[nOpen++] = p;
            data[p] = v | 128;
          }
        }
      }
      for (let i = 0; i < N; i++) data[i] = data[i] > 128 ? data[i] & 127 : 0;
    } else {
      // Auto-select the largest connected component — zero hardcoded coordinates!
      let bestStart = -1;
      let bestSize = 0;
      for (let i = W + 1; i < N - W - 1; i++) {
        const v = data[i];
        if (!v || v >= 128) continue;
        let head = 0;
        let tail = 0;
        queue[tail++] = i;
        data[i] = v | 128;
        while (head < tail) {
          const ix = queue[head++];
          for (let dir = 0; dir < 4; dir++) {
            const p = ix + step[dir];
            const pv = data[p];
            if (pv && pv < 128) {
              queue[tail++] = p;
              data[p] = pv | 128;
            }
          }
        }
        if (tail > bestSize) {
          bestSize = tail;
          bestStart = i;
        }
      }
      // Clear visited marks first
      for (let i = 0; i < N; i++) data[i] &= 127;
      if (bestStart >= 0) {
        componentSeed = point(bestStart);
        queue[nOpen++] = bestStart;
        data[bestStart] |= 128;
        for (let j = 0; j < nOpen; j++) {
          const ix = queue[j];
          for (let dir = 0; dir < 4; dir++) {
            const p = ix + step[dir];
            const v = data[p];
            if (v && v < 128) {
              queue[nOpen++] = p;
              data[p] = v | 128;
            }
          }
        }
        for (let i = 0; i < N; i++) data[i] = data[i] > 128 ? data[i] & 127 : 0;
      }
    }
  } else {
    for (let i = 0; i < N; i++) if (data[i]) nOpen++;
  }

  // Retain only cells with restricted access. Rebuild neither the grid nor
  // the connected-component labels when changing traversal mode.
  const restrictions = [];
  for (const [key, modes] of Object.entries(options.surfaceAccess ?? {})) {
    const id = Number(key);
    if (!Array.isArray(modes) || !Number.isInteger(id) || id < 1 || id > 15)
      throw new RangeError('Invalid routing surface policy');
    const cells = [];
    for (let i = 0; i < N; i++) if (data[i] === id) cells.push(i);
    if (cells.length) restrictions.push({ id, cells: Uint32Array.from(cells), modes, enabled: true });
  }

  const stats = {
    ms: Math.round(performance.now() - tStart),
    w: W,
    h: H,
    nOpen,
    bytes: neededBytes,
    walls: boxes.length / 6,
    seed: componentSeed,
  };

  let disposed = false;

  function snap(x, z) {
    const grid = getData();
    const l = X(x);
    const t = Z(z);
    if (grid[t * W + l]) return t * W + l;
    for (let r = 1; r < snapRadius; r++) {
      let closest = -1;
      let dBest = Infinity;
      const visit = (u, v) => {
        if (u <= 0 || u >= W - 1 || v <= 0 || v >= H - 1 || !grid[v * W + u]) return;
        const d = sq(u - l) + sq(v - t);
        if (d < dBest) {
          closest = v * W + u;
          dBest = d;
        }
      };
      for (let i = -r; i <= r; i++) {
        visit(l + i, t - r);
        visit(l + i, t + r);
        if (i !== -r && i !== r) {
          visit(l - r, t + i);
          visit(l + r, t + i);
        }
      }
      if (closest >= 0) return closest;
    }
    return -1;
  }

  function segment(a, b, limit, grid, prices) {
    const x = a % W;
    const y = (a / W) | 0;
    const u = (b % W) - x;
    const v = ((b / W) | 0) - y;
    const steps = Math.max(1, Math.max(Math.abs(u), Math.abs(v)) * 2);
    let prevX = x;
    let prevY = y;
    for (let j = 1; j <= steps; j++) {
      const nx = Math.round(x + (j * u) / steps);
      const ny = Math.round(y + (j * v) / steps);
      const code = grid[ny * W + nx];
      if (!code || prices[code] > limit) return false;
      if (nx !== prevX && ny !== prevY && (!grid[ny * W + prevX] || !grid[prevY * W + nx])) return false;
      prevX = nx;
      prevY = ny;
    }
    return true;
  }

  function solve(a, b, mode = 'free') {
    if (disposed) throw new Error('Directions router has been disposed');
    const start = performance.now();
    for (const item of restrictions) {
      const allow = item.modes.includes(mode);
      if (allow === item.enabled) continue;
      item.enabled = allow;
      const grid = getData();
      const cost = allow ? item.id : 0;
      for (let i = 0; i < item.cells.length; i++) grid[item.cells[i]] = cost;
    }
    const src = snap(a.x, a.z);
    const dest = snap(b.x, b.z);
    if (src < 0 || dest < 0) return null;
    if (src === dest) {
      const p = { ...point(src), surface: getData()[src], remaining: 0 };
      return {
        length: 0,
        points: [p],
        mode,
        startGap: compact(Math.hypot(a.x - p.x, a.z - p.z)),
        endGap: compact(Math.hypot(b.x - p.x, b.z - p.z)),
        duration: compact(performance.now() - start),
        visits: 0,
        cells: 1,
      };
    }
    const grid = getData();
    const path = getPath();
    const prices = getPrices();
    const costs = resolveModeCosts(mode, modeCosts);
    prices.set(costs);
    const weight = mode === 'drive' ? 12 : 14;
    const count = k.solve(W, H, src, dest, weight);
    if (count < 0) throw new Error('Route range ' + count);
    if (!count) return null;

    const points = [];
    for (let i = count - 1; i > 0; ) {
      const id = path[i];
      const x = id % W;
      const z = (id / W) | 0;
      let best = i - 1;
      let cost = 0;
      for (let j = i - 1; j >= 0 && j >= i - 36; j--) {
        const code = grid[path[j]];
        if (j < i - 1 && Math.abs(prices[code] - prices[grid[path[j + 1]]]) > 8) break;
        cost = Math.max(cost, prices[code]);
        const dx = (path[j] % W) - x;
        const dz = ((path[j] / W) | 0) - z;
        let straight = true;
        for (let r = j + 1; r < i; r++) {
          const mis = dx * (((path[r] / W) | 0) - z) - dz * ((path[r] % W) - x);
          if (mis * mis > 0.98 * (dx * dx + dz * dz)) {
            straight = false;
            break;
          }
        }
        if (!straight || !segment(id, path[j], cost + 2, grid, prices)) break;
        best = j;
      }
      points.push({ ...point(id), surface: grid[id] });
      i = best;
    }
    points.push({ ...point(dest), surface: grid[dest] });

    let length = 0;
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      const q = points[i + 1];
      if (q) length += Math.hypot(p.x - q.x, p.z - q.z);
      p.remaining = compact(length);
    }
    const last = points.at(-1);
    const first = points[0];
    return {
      length: compact(length),
      points,
      mode,
      startGap: compact(Math.hypot(a.x - first.x, a.z - first.z)),
      endGap: compact(Math.hypot(b.x - last.x, b.z - last.z)),
      duration: compact(performance.now() - start),
      visits: k.expansions(),
      cells: count,
    };
  }

  function at(x, z) {
    if (disposed) return 0;
    return getData()[atIndex(x, z)];
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (ownsRuntime) runtime.dispose();
  }

  return { solve, snap, at, stats, dispose };
}

/**
 * Compatibility helper mirroring `directions(bytes, survey, opts)`.
 */
export function directions(bytes, survey, options = {}) {
  return createDirectionsRouter({ wasmBytes: bytes, survey, ...options });
}
