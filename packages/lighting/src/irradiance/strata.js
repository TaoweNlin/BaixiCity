import { stride } from './lattice.js';

const profiles = {
  high: [[32, 9, 216, 704], [40, 10, 256, 896], [96, 10, 448, 2304]],
  medium: [[28, 8, 148, 448], [32, 9, 170, 610], [80, 9, 288, 1440]],
  low: [[24, 7, 96, 288], [24, 8, 112, 384], [64, 8, 172, 896]],
};

export const worldStride = 48;
export const worldHeader = 16 + 3 * 48;

export const DEFAULT_WORLD_LATTICE_BOUNDS = Object.freeze({
  originXZ: [-4096, -4096],
  spanXZ: [8192, 8192],
});

const wrap = (x, n) => ((x % n) + n) % n;

class Grid {
  constructor(config, originXZ) {
    this.c = config;
    this.originX = originXZ[0];
    this.originZ = originXZ[1];
    if (!config.fixed) {
      this.queue = new Uint16Array(config.count);
      this.dirty = new Uint8Array(config.count);
    }
    this.stride = stride(config.count);
    this.origin = [0, 0, 0];
    this.epoch = this.remaining = this.cursor = 0;
    this.head = 0;
    this.ready = false;
  }

  scroll(eye, reset) {
    const {
      size: [w, h, d],
      pitch: [sx, sy, sz],
      count,
      fixed,
    } = this.c;
    const [a, b, c] = this.origin;
    const x = fixed ? 0 : Math.floor((eye.x - this.originX) / sx) - (w >> 1);
    const y = fixed ? 0 : Math.max(0, Math.floor((eye.y - 1) / sy) - (h >> 1));
    const z = fixed ? 0 : Math.floor((eye.z - this.originZ) / sz) - (d >> 1);
    if (!this.ready || reset || Math.abs(a - x) >= w || Math.abs(b - y) >= h || Math.abs(c - z) >= d) {
      this.ready = true;
      this.cursor = this.head = 0;
      this.epoch++;
      if (!fixed) {
        this.dirty.fill(1);
        for (let i = 0, k = 0; i < count; i++, k = (k + this.stride) % count) this.queue[i] = k;
      }
      this.origin = [x, y, z];
      return (this.remaining = count);
    }
    if (a === x && b === y && c === z) return 0;
    this.origin = [x, y, z];
    const before = this.remaining;
    if (x !== a) this.slab(x < a ? x : a + w, x < a ? a : x + w, y, y + h, z, z + d);
    if (y !== b) this.slab(x, x + w, y < b ? y : b + h, y < b ? b : y + h, z, z + d);
    if (z !== c) this.slab(x, x + w, y, y + h, z < c ? z : c + d, z < c ? c : z + d);
    return this.remaining - before;
  }

  slab(x0, x1, y0, y1, z0, z1) {
    const {
      size: [w, h, d],
      count,
    } = this.c;
    for (let k = z0; k < z1; k++) {
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const index = wrap(i, w) + w * (wrap(j, h) + h * wrap(k, d));
          if (this.dirty[index]) continue;
          this.dirty[index] = 1;
          this.queue[(this.head + this.remaining++) % count] = index;
        }
      }
    }
  }

  relight({ x, y, z, reach }) {
    const {
      size: [w, h, d],
      pitch: [sx, sy, sz],
    } = this.c;
    const [a, b, c] = this.origin;
    const r = reach + Math.max(sx, sy, sz);
    this.slab(
      Math.max(a, Math.floor((x - this.originX - r) / sx)),
      Math.min(a + w, Math.ceil((x - this.originX + r) / sx)),
      Math.max(b, Math.floor((y - 1 - r) / sy)),
      Math.min(b + h, Math.ceil((y - 1 + r) / sy)),
      Math.max(c, Math.floor((z - this.originZ - r) / sz)),
      Math.min(c + d, Math.ceil((z - this.originZ + r) / sz))
    );
  }

  batch(jobs, start, level) {
    const {
      size: [w, h, d],
      count,
      refresh,
      warm,
      fixed,
    } = this.c;
    const [a, b, c] = this.origin;
    const n = this.remaining ? Math.min(warm, this.remaining) : refresh;
    for (let i = start; i < start + 4 * n; i += 4) {
      let k = this.cursor;
      if (!fixed && this.remaining) {
        k = this.queue[this.head];
        this.head = (this.head + 1) % count;
        this.dirty[k] = 0;
      } else {
        this.cursor = (k + this.stride) % count;
      }
      jobs[i] = a + wrap(k - a, w);
      jobs[i + 1] = b + wrap(Math.floor(k / w) - b, h);
      jobs[i + 2] = c + wrap(Math.floor(k / (w * h)) - c, d);
      jobs[i + 3] = level;
    }
    this.remaining = Math.max(0, this.remaining - n);
    return n;
  }
}

export class WorldLattice {
  /**
   * @param {'high'|'medium'|'low'} [quality='medium']
   * @param {{ originXZ?: [number, number], spanXZ?: [number, number] }} [bounds]
   */
  constructor(quality = 'medium', bounds = DEFAULT_WORLD_LATTICE_BOUNDS) {
    const originXZ = bounds?.originXZ ?? DEFAULT_WORLD_LATTICE_BOUNDS.originXZ;
    const spanXZ = bounds?.spanXZ ?? DEFAULT_WORLD_LATTICE_BOUNDS.spanXZ;
    this.bounds = { originXZ: [...originXZ], spanXZ: [...spanXZ] };
    this.params = new Float32Array(worldHeader / 4);
    this.control = new Int32Array(this.params.buffer);
    this.count = this.capacity = this.tick = 0;
    this.active = false;
    this.layers = (profiles[quality] || profiles.medium).map(([w, h, refresh, warm], i) => {
      const aspect = Math.max(0.25, spanXZ[1] / Math.max(1, spanXZ[0]));
      const d = i === 2 ? Math.max(4, Math.round(w * aspect)) : w;
      const spacingX = [192, 1152, spanXZ[0]][i] / w;
      const spacingZ = [192, 1152, spanXZ[1]][i] / d;
      const sy = [45 / h, 240 / h, Math.log2(91) / (h - 1)][i];
      const pitch = [spacingX, sy, spacingZ];
      const size = [w, h, d];
      const count = w * h * d;
      const grid = new Grid({ size, pitch, count, refresh, warm, fixed: i === 2 }, originXZ);
      const base = this.count;
      const offset = 4 + i * 12;
      this.control.set([...size, base], offset + 4);
      this.params.set([...pitch, 1], offset + 8);
      this.count += count;
      this.capacity += warm;
      return {
        grid,
        offset,
        name: ['street', 'district', 'world'][i],
        base,
        span: [spacingX * w, i === 2 ? 901 : sy * h, spacingZ * d],
        shifted: 0,
        updated: 0,
        dispatched: 0,
      };
    });
    this.jobs = new Int32Array(this.capacity * 4);
    this.updated = 0;
  }

  update(eye, enable, reset, refresh = true, relight = []) {
    this.updated = 0;
    this.control[0] = +enable;
    const invalidate = reset || !this.active;
    this.active = enable;
    if (enable) this.control[1] = ++this.tick;
    for (const [level, l] of this.layers.entries()) {
      const { grid: g, offset } = l;
      l.shifted = l.updated = 0;
      if (!enable) continue;
      l.shifted = g.scroll(eye, invalidate);
      if (level === 0 && g.remaining < g.c.count) {
        for (const area of relight) g.relight(area);
      }
      this.control.set([...g.origin, g.epoch], offset);
      if (!refresh && !g.remaining) continue;
      const count = g.batch(this.jobs, this.updated * 4, level);
      l.updated = count;
      l.dispatched += count;
      this.updated += count;
    }
    this.control[2] = this.updated;
    return this.updated;
  }

  stats() {
    let pending = 0;
    const layers = this.layers.map(({ name, grid, span, shifted, updated, dispatched }) => {
      const { size, count, refresh, warm } = grid.c;
      const left = grid.ready ? grid.remaining : count;
      pending += left;
      return {
        name,
        shape: size.slice(),
        span: span.slice(),
        origin: grid.origin.slice(),
        revision: grid.epoch,
        probes: count,
        pending: left,
        initialized: count - left,
        shifted,
        updated,
        dispatched,
        refresh,
        warm,
      };
    });
    return {
      enabled: this.active,
      probes: this.count,
      pending,
      initialized: this.count - pending,
      updated: this.updated,
      capacity: this.capacity,
      layers,
    };
  }
}
