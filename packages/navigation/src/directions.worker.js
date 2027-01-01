/**
 * Worker-pool integration for off-thread route.wasm A* pathfinding.
 * Uses `@arcforge2/workers` (`createWorkerPool`) with deterministic main-thread
 * fallback when Blob Workers are unavailable (e.g. headless Node.js or restricted CSP).
 */
import { createWorkerPool } from '@arcforge2/workers';
import { createDirectionsRouter } from './directions.js';

/**
 * Create a self-contained classic worker script source compatible with Blob Workers.
 * The worker expects `{ type: 'init', wasmBytes, survey, options }` and `{ type: 'solve', from, to, mode }`.
 */
export function createDirectionsWorkerScript() {
  return `
let router = null;
function resolveCosts(mode, custom) {
  const defaults = {
    free: [0,16,23,24,10,11,27,10,25,11,11,13],
    ride: [0,28,12,10,23,18,37,28,11,56,16,11],
    drive: [0,72,13,10,61,86,87,79,12,136,35,11],
  };
  const src = (custom && custom[mode]) || defaults[mode] || defaults.free;
  const out = new Uint8Array(16);
  for (let i = 0; i < Math.min(16, src.length); i++) out[i] = src[i] & 255;
  return out;
}
async function initGrid(payload) {
  const { wasmBytes, survey, options } = payload;
  const opts = options || {};
  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const k = instance.exports;
  const unit = survey.unit, rect = survey.rect, boxes = survey.boxes;
  const x0 = rect[0], z0 = rect[1], x1 = rect[2], z1 = rect[3];
  const W = Math.ceil((x1 - x0) / unit) + 1, H = Math.ceil((z1 - z0) / unit) + 1, N = W * H;
  const need = k.required(N), gap = need - k.memory.buffer.byteLength;
  if (gap > 0) k.memory.grow(Math.ceil(gap / 65536));
  const data = new Uint8Array(k.memory.buffer, k.base(), N);
  data.fill(0);
  const X = x => Math.max(1, Math.min(W - 2, Math.round((x - x0) / unit)));
  const Z = z => Math.max(1, Math.min(H - 2, Math.round((z - z0) / unit)));
  const point = id => ({ x: Math.round((x0 + unit * (id % W)) * 1000) * 0.001, z: Math.round((z0 + unit * ((id / W) | 0)) * 1000) * 0.001 });
  for (let i = 0; i < boxes.length; i += 6) {
    const x = boxes[i], z = boxes[i+1], w = boxes[i+2], d = boxes[i+3], yaw = boxes[i+4], cat = boxes[i+5];
    if (!(w > 0 && d > 0)) continue;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const u = 0.5 * (Math.abs(w * c) + Math.abs(d * s)), v = 0.5 * (Math.abs(w * s) + Math.abs(d * c));
    const xA = X(x - u), xB = X(x + u), zA = Z(z - v), zB = Z(z + v), w2 = w * 0.5, d2 = d * 0.5;
    for (let j = zA; j <= zB; j++) {
      const dz = z0 + j * unit - z;
      for (let q = xA; q <= xB; q++) {
        const dx = x0 + q * unit - x;
        if (Math.abs(c * dx - s * dz) <= w2 && Math.abs(s * dx + c * dz) <= d2) data[j * W + q] = cat;
      }
    }
  }
  for (let x = 0; x < W; x++) { data[x] = 0; data[(H - 1) * W + x] = 0; }
  for (let z = 0; z < H; z++) { data[z * W] = 0; data[z * W + (W - 1)] = 0; }
  const modeCosts = opts.modeCosts;
  function snap(x, z) {
    const l = X(x), t = Z(z);
    if (data[t * W + l]) return t * W + l;
    for (let r = 1; r < (opts.snapRadius || 261); r++) {
      let best = -1, dBest = Infinity;
      for (let i = -r; i <= r; i++) {
        const pts = i === -r || i === r ? [[l+i,t-r],[l+i,t+r]] : [[l+i,t-r],[l+i,t+r],[l-r,t+i],[l+r,t+i]];
        for (const [u, v] of pts) {
          if (u <= 0 || u >= W - 1 || v <= 0 || v >= H - 1 || !data[v * W + u]) continue;
          const dist = (u - l) * (u - l) + (v - t) * (v - t);
          if (dist < dBest) { best = v * W + u; dBest = dist; }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  return {
    stats: { w: W, h: H, bytes: need },
    solve(a, b, mode) {
      const src = snap(a.x, a.z), dst = snap(b.x, b.z);
      if (src < 0 || dst < 0) return null;
      const path = new Uint32Array(k.memory.buffer, k.result(N), 8192);
      const prices = new Uint8Array(k.memory.buffer, k.result(N) - 32, 16);
      prices.set(resolveCosts(mode || 'free', modeCosts));
      const count = k.solve(W, H, src, dst, mode === 'drive' ? 12 : 14);
      if (count <= 0) return null;
      const points = [];
      for (let i = count - 1; i >= 0; i--) points.push({ ...point(path[i]), surface: data[path[i]] });
      let length = 0;
      for (let i = points.length - 1; i >= 0; i--) {
        if (points[i + 1]) length += Math.hypot(points[i].x - points[i + 1].x, points[i].z - points[i + 1].z);
        points[i].remaining = Math.round(length * 1000) * 0.001;
      }
      return { length: Math.round(length * 1000) * 0.001, points, mode: mode || 'free', visits: k.expansions(), cells: count };
    },
  };
}
self.onmessage = async (event) => {
  const { id, payload } = event.data || {};
  try {
    if (payload && payload.type === 'init') {
      router = await initGrid(payload);
      self.postMessage({ id, result: { stats: router.stats } });
      return;
    }
    if (!router) throw new Error('Directions worker not initialized');
    const route = router.solve(payload.from, payload.to, payload.mode);
    self.postMessage({ id, result: route });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
`;
}

/**
 * Create a WorkerPool-backed navigation router with automatic main-thread fallback.
 *
 * @param {{
 *   wasmBytes: BufferSource;
 *   survey: { boxes: Float32Array | number[]; rect: [number, number, number, number]; unit: number; seed?: { x: number; z: number } };
 *   workerPool?: import('@arcforge2/types').WorkerPool;
 *   workerId?: string;
 *   seed?: { x: number; z: number } | null;
 *   seeds?: Array<{ x: number; z: number }>;
 *   pruneComponents?: boolean;
 *   modeCosts?: Record<string, ArrayLike<number>>;
 *   snapRadius?: number;
 * }} options
 */
export async function createWorkerRouter(options) {
  const { wasmBytes, survey, workerId = 'navigation.directions' } = options;
  const ownsPool = !options.workerPool;
  const pool = options.workerPool ?? createWorkerPool({ maxConcurrency: 1 });
  let fallbackRouter = null;
  let disposed = false;

  async function ensureFallback() {
    if (!fallbackRouter) {
      fallbackRouter = await createDirectionsRouter(options);
    }
    return fallbackRouter;
  }

  pool.register(workerId, createDirectionsWorkerScript(), async (payload) => {
    const r = await ensureFallback();
    if (payload?.type === 'init') return { stats: r.stats };
    return r.solve(payload.from, payload.to, payload.mode);
  });

  const initResult = await pool.run(workerId, {
    type: 'init',
    wasmBytes,
    survey,
    options: {
      seed: options.seed,
      seeds: options.seeds,
      pruneComponents: options.pruneComponents,
      modeCosts: options.modeCosts,
      snapRadius: options.snapRadius,
    },
  });

  async function solve(from, to, mode = 'free', taskOpts) {
    if (disposed) throw new Error('WorkerRouter has been disposed');
    return pool.run(workerId, { type: 'solve', from, to, mode }, taskOpts);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    fallbackRouter?.dispose();
    fallbackRouter = null;
    if (ownsPool) pool.dispose();
  }

  return { solve, stats: initResult?.stats ?? null, pool, dispose };
}
