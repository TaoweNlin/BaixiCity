export const qualityLevels = Object.freeze({
  high: { size: [24, 8, 24], pitch: [2.16, 1.894, 2.16], span: 24, refresh: 312, warm: 1088, limit: 2750, lights: 22 },
  medium: { size: [20, 7, 20], pitch: [2.58, 2.212, 2.58], span: 21, refresh: 192, warm: 672, limit: 1920, lights: 14 },
  low: { size: [16, 5, 16], pitch: [3.217, 2.617, 3.217], span: 17, refresh: 88, warm: 336, limit: 1080, lights: 8 },
});

export function tuning(o = {}) {
  const base = qualityLevels[o.quality] ?? qualityLevels.medium;
  const q = { ...base, ...o };
  q.size = q.size.map((v) => Math.min(64, Math.max(3, Math.floor(v))));
  q.pitch = q.pitch.map((v) => Math.min(10, Math.max(0.4, v)));
  q.refresh = Math.min(65535, Math.max(1, q.refresh | 0));
  q.warm = Math.min(65535, Math.max(q.refresh, q.warm | 0));
  q.lights = Math.max(0, Math.min(64, q.lights | 0));
  q.count = q.size.reduce((v, n) => v * n, 1);
  q.limit = Math.max(8, q.limit | 0);
  return q;
}

const mod = (v, m) => ((v % m) + m) % m;

/**
 * Choose a coprime golden-ratio stride so background refreshes visit
 * every probe uniformly with zero clustering.
 */
export function stride(count) {
  let n = Math.max(1, Math.round(count * 0.61803398875));
  for (;;) {
    let a = n;
    let b = count;
    while (b) {
      const m = a % b;
      a = b;
      b = m;
    }
    if (a === 1) return n;
    n++;
  }
}

export class Lattice {
  constructor(config) {
    this.c = config;
    this.origin = [0, 0, 0];
    this.ready = false;
    this.epoch = 0;
    this.cursor = 0;
    this.warmed = 0;
    const n = config.count;
    this.live = new Uint8Array(n);
    this.selected = new Uint8Array(n);
    this.stride = stride(n);
    this.coords = new Int32Array(n * 4);
    this.jobs = new Int32Array(n * 4);
    this.pending = new Int32Array(n);
    this.tail = 0;
    this.head = 0;
  }

  slot(x, y, z) {
    const [w, h, d] = this.c.size;
    return mod(x, w) + w * (mod(y, h) + h * mod(z, d));
  }

  scroll(x, y, z, reset = false) {
    const {
      size: [w, h, d],
      pitch: [sx, sy, sz],
    } = this.c;
    const a = Math.floor(x / sx) - (w >> 1);
    const b = Math.floor((y - 0.37) / sy) - Math.max(1, h >> 2);
    const c = Math.floor(z / sz) - (d >> 1);
    if (!this.ready || reset) {
      this.epoch = (this.epoch % 1000000) + 1;
      this.live.fill(0);
      this.ready = true;
      this.warmed = 0;
    } else if (this.origin[0] === a && this.origin[1] === b && this.origin[2] === c) {
      return 0;
    }
    this.origin = [a, b, c];
    const stripes = [[], [], [], []];
    let count = 0;
    for (let dz = 0; dz < d; dz++) {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const kx = a + dx;
          const ky = b + dy;
          const kz = c + dz;
          const index = this.slot(kx, ky, kz);
          const p = index * 4;
          if (this.live[index] && this.coords[p] === kx && this.coords[p + 1] === ky && this.coords[p + 2] === kz) {
            continue;
          }
          this.live[index] = 0;
          this.coords[p] = kx;
          this.coords[p + 1] = ky;
          this.coords[p + 2] = kz;
          this.coords[p + 3] = index;
          const stripe = ((kx ^ ky) & 1) + 2 * ((kz ^ ky) & 1);
          stripes[stripe].push(index);
          count++;
        }
      }
    }
    this.head = 0;
    this.tail = 0;
    for (const list of stripes) {
      this.pending.set(list, this.tail);
      this.tail += list.length;
    }
    this.warming = count > this.c.refresh;
    if (count === this.c.count) this.warmed = 0;
    return count;
  }

  batch(changed = [], relight = false) {
    const urgent = changed.length > 0 && this.head === this.tail;
    const capacity = Math.min(this.c.count, this.warming || urgent || relight ? this.c.warm : this.c.refresh);
    const { coords, jobs } = this;
    let n = 0;
    const add = (k) => {
      const start = k * 4;
      const to = n * 4;
      jobs[to] = coords[start];
      jobs[to + 1] = coords[start + 1];
      jobs[to + 2] = coords[start + 2];
      jobs[to + 3] = k;
      n++;
    };
    if (this.head < this.tail) {
      while (this.head < this.tail && n < capacity) {
        const k = this.pending[this.head++];
        add(k);
        this.live[k] = 1;
      }
      if (this.warming) this.warmed++;
      if (this.head === this.tail) this.warming = false;
    } else {
      if (urgent) {
        this.selected.fill(0);
        const { size, pitch } = this.c;
        const budget = Math.max(1, capacity - Math.floor(this.c.refresh * 0.49));
        for (const lamp of changed) {
          if (n >= budget) break;
          const reach = lamp.reach + 2.32;
          const center = [lamp.x, lamp.y, lamp.z];
          const lo = center.map((v, k) => Math.max(this.origin[k], Math.floor((v - reach) / pitch[k])));
          const hi = center.map((v, k) => Math.min(this.origin[k] + size[k] - 1, Math.ceil((v + reach) / pitch[k])));
          outer: for (let y = lo[1]; y <= hi[1]; y++) {
            for (let z = lo[2]; z <= hi[2]; z++) {
              for (let x = lo[0]; x <= hi[0]; x++) {
                const k = this.slot(x, y, z);
                if (this.selected[k]) continue;
                const dx = (x + 0.5) * pitch[0] - lamp.x;
                const dy = y * pitch[1] + 0.713 - lamp.y;
                const dz = (z + 0.5) * pitch[2] - lamp.z;
                if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
                add(k);
                this.selected[k] = 1;
                if (n >= budget) break outer;
              }
            }
          }
        }
      }
      const limit = relight ? capacity : Math.min(capacity, n + this.c.refresh);
      while (n < limit) {
        if (!urgent || !this.selected[this.cursor]) add(this.cursor);
        this.cursor = (this.cursor + this.stride) % this.c.count;
      }
    }
    return n;
  }

  get remaining() {
    return this.tail - this.head;
  }
}
