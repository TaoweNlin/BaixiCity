import { kernel, upload, tex, set, dispatch, estimateTextureBytes } from '@arcforge2/gpu';
import { groundBake } from './ground-field.js';

const BUF_USAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  STORAGE: 0x0080,
};

// Fixed physical residency for the 4-LOD toroidal ground clipmap.
// Note: GroundPages is a 4-LOD toroidal clipmap (NOT arbitrary-texture SVT).
export const groundLayout = Object.freeze({
  size: 128,
  pad: 2,
  side: 7,
  levels: 4,
  span: 16,
  burst: 5,
  blockers: 128,
});

const { size, pad, side, levels, span, burst, blockers } = groundLayout;
const page = size + pad * 2;
const count = levels * side ** 2;
export const groundPageBytes = count * page * page * 8;

const mod = (k) => ((k % side) + side) % side;
export const pageAt = (x, z, lod) => mod(x) + side * (mod(z) + lod * side);
const clamp = (x, a, b) => Math.min(b, Math.max(x, a));

export function tileWorld(x, z, lod) {
  const w = span * (4 ** lod);
  return [x * w, z * w, w];
}

const compare = (a, b) => a.rank - b.rank || a.slot - b.slot;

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
 * Default local stackless BVH flattener replacing the reverse import from
 * `shops/research/irradiance/world.js`. Callers may inject a custom `flatten`
 * callback via `new GroundPages(device, { flatten })`.
 */
export function flattenBvh(picks, holes = [], fullRotation = false) {
  const n = picks.length;
  const nodes = new Float32Array(Math.max(1, n * 2 - 1) * 8);
  const surfaces = new Float32Array(Math.max(1, n + holes.length) * 16);
  const items = picks.slice();
  function store(b, j) {
    const k = j * 16;
    surfaces[k] = b.x; surfaces[k + 1] = b.y; surfaces[k + 2] = b.z; surfaces[k + 3] = b.c ?? 1;
    surfaces[k + 4] = b.hw; surfaces[k + 5] = b.hh; surfaces[k + 6] = b.hd; surfaces[k + 7] = b.s ?? 0;
    surfaces[k + 8] = b.rho?.[0] ?? 0.37; surfaces[k + 9] = b.rho?.[1] ?? 0.35; surfaces[k + 10] = b.rho?.[2] ?? 0.31; surfaces[k + 11] = b.night ?? 0;
    surfaces[k + 12] = b.lamp?.[0] ?? 0; surfaces[k + 13] = b.lamp?.[1] ?? 0; surfaces[k + 14] = b.lamp?.[2] ?? 0;
  }
  let used = 0;
  let tilted = 0;
  function emit(first, end) {
    const at = used++ * 8;
    let x = Infinity; let y = Infinity; let z = Infinity;
    let X = -Infinity; let Y = -Infinity; let Z = -Infinity;
    for (let j = first; j < end; j++) {
      const b = items[j];
      x = Math.min(x, b.lo[0]); y = Math.min(y, b.lo[1]); z = Math.min(z, b.lo[2]);
      X = Math.max(X, b.hi[0]); Y = Math.max(Y, b.hi[1]); Z = Math.max(Z, b.hi[2]);
    }
    if (end - first === 1) {
      store(items[first], first);
      nodes[at + 7] = first + 1;
    } else {
      const field = X - x > Z - z ? (X - x > Y - y ? 'x' : 'y') : (Z - z > Y - y ? 'z' : 'y');
      const mid = (first + end) >> 1;
      divide(items, first, end, mid, field);
      emit(first, mid);
      emit(mid, end);
    }
    nodes[at] = x - 0.003; nodes[at + 1] = y - 0.003; nodes[at + 2] = z - 0.003; nodes[at + 3] = used;
    nodes[at + 4] = X + 0.003; nodes[at + 5] = Y + 0.003; nodes[at + 6] = Z + 0.003;
  }
  if (n) emit(0, n);
  for (let j = 0; j < holes.length; j++) store(holes[j], n + j);
  if (fullRotation) {
    for (let j = 0; j < n; j++) {
      const r = items[j].tilt;
      if (!r) continue;
      const k = j * 16;
      surfaces[k + 3] = r.a; surfaces[k + 4] = r.w * 0.5; surfaces[k + 5] = r.h * 0.5; surfaces[k + 6] = r.d * 0.5; surfaces[k + 7] = r.b;
      surfaces[k + 15] = -items[j].hh;
      tilted++;
    }
  }
  return { nodes, surfaces, count: used, n, holes: holes.length, tilted };
}

function unwrapDevice(deviceOrEngine) {
  if (deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device) {
    return {
      device: deviceOrEngine.device,
      tracker: deviceOrEngine.resources ?? null,
    };
  }
  return { device: deviceOrEngine, tracker: null };
}

function normalizeProxyBox(entry) {
  if (!entry) return null;
  if (Array.isArray(entry.lo) && Array.isArray(entry.hi)) return entry;
  if (Array.isArray(entry.min) && Array.isArray(entry.max)) {
    const lo = entry.min;
    const hi = entry.max;
    const hw = Math.max(0, (hi[0] - lo[0]) * 0.5);
    const hh = Math.max(0, (hi[1] - lo[1]) * 0.5);
    const hd = Math.max(0, (hi[2] - lo[2]) * 0.5);
    return {
      x: (lo[0] + hi[0]) * 0.5,
      y: (lo[1] + hi[1]) * 0.5,
      z: (lo[2] + hi[2]) * 0.5,
      c: 1,
      s: 0,
      hw,
      hh,
      hd,
      lo,
      hi,
    };
  }
  return null;
}

/**
 * Toroidal ring address and predictive queue planner for the 4-LOD ground clipmap.
 */
export class PageRing {
  constructor() {
    this.slots = new Array(count);
    this.launches = 0;
    this.active = 0;
    this.recycles = 0;
    this.resets = 0;
    this.queue = [];
    this.frame = 0;
    this.date = 0;
    this.plan = '';
    this.table = new Float32Array((count + 1) * 4);
    this.debt = 0;
    this.lastMove = 0;
    this.vx = 0;
    this.vz = 0;
    this.x = 0;
    this.z = 0;
    this.speed = 0;
  }

  reset() {
    this.plan = '';
    this.queue.length = 0;
    this.slots.fill(null);
    this.table.fill(0);
    this.active = 0;
    this.lastMove = 0;
    this.resets++;
  }

  predict(x, y, z, t, dx, dz) {
    this.frame++;
    this.date += clamp(t || 1 / 60, 1 / 120, 0.066);
    const moved = this.lastMove && t > 0.001;
    const vx = moved ? (x - this.x) / t : 0;
    const vz = moved ? (z - this.z) / t : 0;
    const speed = Math.hypot(vx, vz);
    const jump = speed > 198 || !moved;
    const a = jump ? 0 : 1 - Math.exp(-t * 13);
    this.vx = jump ? 0 : this.vx + (vx - this.vx) * a;
    this.vz = jump ? 0 : this.vz + (vz - this.vz) * a;
    this.lastMove = 1;
    this.x = x;
    this.z = z;
    this.speed = Math.hypot(this.vx, this.vz);
    const lo = y >= 560 ? 2 : y >= 152 ? 1 : 0;
    const forward = this.speed > 6;
    const hx = forward ? this.vx / this.speed : dx;
    const hz = forward ? this.vz / this.speed : dz;
    const id = `${lo}|${Math.floor(x / 12)}|${Math.floor(z / 12)}|${Math.round(hx * 2)}|${Math.round(hz * 2)}|${Number(forward)}`;
    if (id === this.plan) return;
    this.plan = id;
    const desired = this.queue;
    desired.length = 0;
    for (let lod = levels - 1; lod >= lo; lod--) {
      const w = span * 4 ** lod;
      const cx = Math.floor(x / w);
      const cz = Math.floor(z / w);
      const ahead = Math.min(1.89, (forward ? this.speed * 0.4 : 6.0) / w + 0.353);
      const leadX = x / w + hx * ahead;
      const leadZ = z / w + hz * ahead;
      for (let j = -3; j <= 3; j++) {
        for (let i = -3; i <= 3; i++) {
          const u = cx + i;
          const v = cz + j;
          const slot = pageAt(u, v, lod);
          const active = this.slots[slot];
          if (active && active.x === u && active.z === v) continue;
          const dist = Math.hypot(u + 0.5 - x / w, v + 0.5 - z / w);
          const lead = Math.hypot(u + 0.5 - leadX, v + 0.5 - leadZ);
          if (dist > 3.79 && lead > 2.31) continue;
          const rank = dist < 1.19 ? (levels - lod) * 0.205 : 1.0 + 0.36 * dist + 0.64 * lead + lod * 0.029;
          desired.push({ x: u, z: v, lod, slot, rank });
        }
      }
    }
    desired.sort(compare);
  }

  next(batchSize) {
    const jobs = this.queue.splice(0, Math.max(0, Math.min(burst, batchSize)));
    for (const j of jobs) {
      if (!this.slots[j.slot]) this.active++;
      else this.recycles++;
      this.slots[j.slot] = j;
      this.table.set([j.x, j.z, this.date, 1], 4 + j.slot * 4);
    }
    this.launches += jobs.length;
    return jobs;
  }
}

/**
 * 4-LOD toroidal ground clipmap with GPU compute baking of micro-relief
 * and directional contact occlusion.
 *
 * Accepts injected `flatten` and `queryLocal` callbacks to avoid any reverse
 * dependency on lighting/world packages.
 */
export class GroundPages {
  /**
   * @param {GPUDevice | { device: GPUDevice, resources?: any }} deviceOrEngine
   * @param {{
   *   tracker?: any;
   *   scope?: string;
   *   flatten?: (picks: any[]) => { nodes: Float32Array, surfaces: Float32Array, count: number, n: number };
   *   queryLocal?: (world: any, cx: number, cy: number, cz: number, radius: number, limit: number) => { picks: any[] };
   * }} [options]
   */
  constructor(deviceOrEngine, options = {}) {
    const { device, tracker } = unwrapDevice(deviceOrEngine);
    this.d = device;
    this.tracker = options.tracker ?? tracker ?? null;
    this.scope = options.scope ?? 'streaming:ground-pages';
    this.flattenFn = options.flatten ?? flattenBvh;
    this.queryLocalFn = options.queryLocal ?? null;
    this.ring = new PageRing();

    this.texture = tex(device, 'Ground clipmap (relief + contact AO)', 2 * page, page, 'rgba8unorm', {
      layers: count,
      store: true,
      render: false,
      copy: true,
    });
    if (this.tracker) {
      this.tracker.track(
        'texture',
        this.texture,
        estimateTextureBytes(2 * page, page, 'rgba8unorm', count, 1),
        this.scope,
        'Ground clipmap',
      );
    }
    this.view = this.texture.createView({ dimension: '2d-array' });

    const makeBuf = (label, data) => {
      const buf = upload(device, label, data.byteLength, BUF_USAGE.STORAGE);
      if (this.tracker) this.tracker.track('buffer', buf, buf.size, this.scope, label);
      return buf;
    };

    this.tags = makeBuf('Ground virtual page table', this.ring.table);
    this.meta = new Uint32Array(8 * burst);
    this.nodes = new Float32Array(16 * blockers * burst);
    this.boxes = new Float32Array(16 * blockers * burst);
    this.jobs = makeBuf('Ground page jobs', this.meta);
    this.tree = makeBuf('Ground page local BVH', this.nodes);
    this.panels = makeBuf('Ground page obstacles', this.boxes);
    this.pipeline = kernel(device, 'Ground relief and contact bake', groundBake);
    this.group = set(device, this.pipeline.getBindGroupLayout(0), [this.jobs, this.tree, this.panels, this.view], 'GroundPages');

    this.counters = {
      physical: count,
      edge: size,
      gutter: pad,
      levels,
      pageBytes: groundPageBytes,
      peakScratch: this.nodes.byteLength + this.boxes.byteLength + this.meta.byteLength,
      boxes: 0,
      clamps: 0,
      tilesWithGeometry: 0,
      uploads: 0,
      passes: 0,
      msMax: 0,
      budget: 0,
    };
    this.cache = new Map();
    this.world = null;
    this.root = null;
    this.disposed = false;
  }

  geometry(world, j) {
    if (j.lod !== 0 || !world) return null;
    const [x, z, w] = tileWorld(j.x, j.z, j.lod);
    const key = `${j.x};${j.z}`;
    const prior = this.cache.get(key);
    if (prior) {
      this.cache.delete(key);
      this.cache.set(key, prior);
      return prior;
    }

    let found = null;
    if (this.queryLocalFn) {
      found = this.queryLocalFn(world, x + 0.5 * w, 1.5, z + 0.5 * w, 0.5 * w + 4.91, 8192);
    } else if (typeof world.local === 'function') {
      found = world.local(x + 0.5 * w, 1.5, z + 0.5 * w, 0.5 * w + 4.91, 8192);
    } else if (typeof world.getProxyAABBs === 'function') {
      const r = 0.5 * w + 4.91;
      const cx = x + 0.5 * w;
      const cz = z + 0.5 * w;
      const picks = [];
      for (const raw of world.getProxyAABBs()) {
        const p = normalizeProxyBox(raw);
        if (!p) continue;
        if (Math.abs(p.x - cx) <= r + p.hw && Math.abs(p.z - cz) <= r + p.hd) {
          picks.push(p);
        }
      }
      found = { picks };
    }
    if (!found?.picks?.length) return null;

    let items = found.picks.filter((p) => p.hi[1] > 0.112 && p.lo[1] < 5.4 && p.hh > 0.046 && p.hw + p.hd > 0.109);
    if (items.length > blockers) {
      const rate = (p) => {
        const reach = Math.max(0, p.lo[0] - x - w, x - p.hi[0], p.lo[2] - z - w, z - p.hi[2]);
        return (Math.min(6, p.hh) * Math.min(3, p.hw + p.hd) + 0.3) / (1.0 + reach);
      };
      items.sort((a, b) => rate(b) - rate(a));
      items.length = blockers;
      this.counters.clamps++;
    }
    const slab = this.flattenFn(items);
    this.cache.set(key, slab);
    if (this.cache.size > 110) this.cache.delete(this.cache.keys().next().value);
    return slab;
  }

  encode(encoder, f, timer, world, sky, busy) {
    if (this.disposed) return;
    const d = this.d;
    const r = this.ring;
    const m = this.counters;
    if (!this.world || this.world !== world) {
      if (this.world) this.cache.clear();
      this.world = world;
      if (this.root !== f.scene) {
        this.root = f.scene;
        r.reset();
      }
    }
    const enabled = f.settings?.virtualGround !== false;
    if (enabled) r.predict(f.eye.x, f.eye.y, f.eye.z, f.dt, f.axis.x, f.axis.z);
    const last = timer?.samples?.at?.(-1)?.pageBake;
    if (last > 0) this.perPage = (this.perPage || 0.12) * 0.66 + (0.34 * last) / Math.max(1, this.last || 1);
    const budget = enabled ? Math.min(busy ? 2 : burst, Math.max(1, Math.floor(0.91 / (this.perPage || 0.16)))) : 0;
    const jobs = r.next(budget);
    m.budget = budget;
    const table = r.table;
    table.set([r.date, enabled ? 1 : 0, sky?.blend ?? 0, 0], 0);
    d.queue.writeBuffer(this.tags, 0, table, 0, jobs.length || r.frame <= 1 ? table.length : 4);
    if (!jobs.length) return;
    this.last = jobs.length;
    let nn = 0;
    let np = 0;
    const before = performance.now();
    for (let b = 0; b < jobs.length; b++) {
      const j = jobs[b];
      const slab = this.geometry(world, j);
      this.meta.set([j.x, j.z, j.lod, j.slot, nn, slab?.count || 0, np, 0], 8 * b);
      if (!slab?.count) continue;
      this.nodes.set(slab.nodes, 8 * nn);
      this.boxes.set(slab.surfaces, 16 * np);
      nn += slab.count;
      np += slab.n;
      m.boxes += slab.n;
      m.tilesWithGeometry++;
    }
    m.msMax = Math.max(m.msMax, performance.now() - before);
    m.uploads += jobs.length * 32 + nn * 32 + np * 64;
    m.passes++;
    d.queue.writeBuffer(this.jobs, 0, this.meta, 0, 8 * jobs.length);
    if (nn) d.queue.writeBuffer(this.tree, 0, this.nodes, 0, 8 * nn);
    if (np) d.queue.writeBuffer(this.panels, 0, this.boxes, 0, 16 * np);
    const pass = encoder.beginComputePass({ label: 'Virtual ground', timestampWrites: timer?.stamp?.('pageBake') });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.group);
    dispatch(pass, page, page, 8, 8, jobs.length);
    pass.end();
  }

  stats() {
    const { active, launches, recycles, queue, frame, speed } = this.ring;
    return {
      ...this.counters,
      active,
      launches,
      recycles,
      pending: queue.length,
      frame,
      speed,
      entries: this.cache.size,
      disposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.cache.clear();
    this.world = null;
    this.root = null;
    for (const res of [this.texture, this.jobs, this.tree, this.panels, this.tags]) {
      if (!res) continue;
      if (this.tracker) this.tracker.release(res);
      else res.destroy();
    }
    this.texture = null;
    this.jobs = null;
    this.tree = null;
    this.panels = null;
    this.tags = null;
    this.view = null;
    this.group = null;
    this.pipeline = null;
  }
}
