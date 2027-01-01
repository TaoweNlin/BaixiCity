import { Vector3 } from 'three';

// All simulation quantities use metres and seconds. Motion history belongs
// to simulation ticks, not display frames. Re-rendering a photo is side-effect free.
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const sat = (x) => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => {
  const v = sat((x - a) / (b - a));
  return v * v * (3 - 2 * v);
};
export const mix = (a, b, x) => a + (b - a) * x;

export const limits = Object.freeze({
  low: { particles: 384, spawn: 42, sections: 384, detail: 0.59, rate: 0.39 },
  medium: { particles: 1024, spawn: 102, sections: 681, detail: 0.79, rate: 0.72 },
  high: { particles: 2048, spawn: 180, sections: 1060, detail: 1, rate: 1 },
});

export const stride = 16;
export const particleStride = 20;
const UP = V(0, 1, 0);
const sq = (x) => x * x;

// Local flow field. The cross derivatives yield a divergence-free velocity
// perturbation. Curl and the background velocity can be sampled independently.
export class WindField {
  constructor() {
    this.mean = V();
    this.clock = 0;
    this.gust = 1;
  }

  update(t, wind, strength = 1) {
    this.clock = t;
    this.mean.copy(wind || UP).multiplyScalar(wind ? 1 : 0);
    this.gust = strength;
  }

  sample(p, out, frequency = 1, phase = 0) {
    const t = this.clock;
    const x = p.x * frequency + 0.71 * t + phase;
    const y = p.y * frequency - 0.79 * t;
    const z = p.z * frequency + 0.46 * t - phase;
    // Curl of (sin(y) cos(z), sin(z) cos(x), sin(x) cos(y)).
    out.set(
      -Math.sin(x) * Math.sin(y) - Math.cos(x) * Math.cos(z),
      -Math.sin(y) * Math.sin(z) - Math.cos(y) * Math.cos(x),
      -Math.sin(z) * Math.sin(x) - Math.cos(z) * Math.cos(y)
    );
    return out.multiplyScalar(this.gust).add(this.mean);
  }
}

// A named attachment is a continuous world-space socket, not a reference
// to the animation solver's mutable output. Catmull-Rom with repeated ends.
export class Track {
  constructor(size = 24) {
    this.n = size;
    this.samples = Array.from({ length: size }, () => V());
    this.pos = V();
    this.vel = V();
    this.acc = V();
    this.tmp = V();
    this.radius = 0;
    this.normals = [];
    this.h = 1 / 60;
    this.clear();
  }

  clear() {
    this.index = -1;
    this.count = 0;
    this.serial = -1;
    this.normals.length = 0;
    this.vel.set(0, 0, 0);
    this.acc.set(0, 0, 0);
  }

  put(p, r, serial, dt) {
    if (this.serial === serial) return this;
    if (this.serial !== serial - 1 || this.pos.distanceToSquared(p) > sq(5 + 110 * dt)) this.clear();
    this.serial = serial;
    this.radius = r;
    this.h = dt;
    if (this.count) {
      const x = this.vel.x;
      const y = this.vel.y;
      const z = this.vel.z;
      this.tmp.subVectors(p, this.pos).multiplyScalar(1 / dt).clampLength(0, 141);
      this.vel.lerp(this.tmp, 1 - Math.exp(-52 * dt));
      this.tmp.set(this.vel.x - x, this.vel.y - y, this.vel.z - z).multiplyScalar(1 / dt).clampLength(0, 250);
      this.acc.lerp(this.tmp, 1 - Math.exp(-17 * dt));
    }
    this.pos.copy(p);
    this.index = (this.index + 1) % this.n;
    this.count = Math.min(this.n, this.count + 1);
    this.samples[this.index].copy(p);
    return this;
  }

  back(k) {
    return this.samples[(this.index + this.n - Math.min(this.count - 1, Math.max(0, k))) % this.n];
  }

  sample(age, out = V()) {
    if (this.count < 2 || age <= 0) return out.copy(this.pos);
    const u = Math.min(this.count - 1, age / this.h);
    const i = Math.floor(u);
    const t = u - i;
    const t2 = t * t;
    const t3 = t2 * t;
    return out
      .copy(this.back(i - 1))
      .multiplyScalar(-0.5 * t + t2 - 0.5 * t3)
      .addScaledVector(this.back(i), 1 - 2.5 * t2 + 1.5 * t3)
      .addScaledVector(this.back(i + 1), 0.5 * t + 2 * t2 - 1.5 * t3)
      .addScaledVector(this.back(i + 2), -0.5 * t2 + 0.5 * t3);
  }
}

// Each ring spans the width of a real curved ribbon. The three rails
// share vertices; no line primitives, billboard chains or per-link draws.
export class SurfaceStream {
  constructor() {
    this.vertices = new Float32Array(limits.high.sections * 3 * stride);
    this.indices = new Uint16Array(limits.high.sections * 12);
    this.reset(limits.high);
  }

  reset(budget) {
    this.limit = budget.sections;
    this.count = 0;
    this.indexCount = 0;
    this.sheets = 0;
    this.last = -1;
    this.dropped = 0;
  }

  begin() {
    this.last = -1;
    this.sheets++;
  }

  section(p, axis, width, normal, camber, t, color, opacity, refraction = 0, soft = 0.048, noise = 1, phase = 0) {
    if (this.count >= this.limit) {
      this.dropped++;
      return;
    }
    const j = this.count * 3;
    const b = this.vertices;
    const i = this.indices;
    for (let lane = -1; lane <= 1; lane++) {
      const q = (j + lane + 1) * stride;
      const x = lane * width;
      const y = lane ? 0 : camber;
      b[q] = p.x + axis.x * x + normal.x * y;
      b[q + 1] = p.y + axis.y * x + normal.y * y;
      b[q + 2] = p.z + axis.z * x + normal.z * y;
      b[q + 3] = t;
      b[q + 4] = color[0];
      b[q + 5] = color[1];
      b[q + 6] = color[2];
      b[q + 7] = opacity;
      b[q + 8] = normal.x;
      b[q + 9] = normal.y;
      b[q + 10] = normal.z;
      b[q + 11] = lane;
      b[q + 12] = refraction;
      b[q + 13] = soft;
      b[q + 14] = noise;
      b[q + 15] = phase;
    }
    if (this.last >= 0) {
      for (let side = 0; side < 2; side++) {
        const a = this.last + side;
        const c = j + side;
        const k = this.indexCount;
        i[k] = a;
        i[k + 1] = a + 1;
        i[k + 2] = c;
        i[k + 3] = c;
        i[k + 4] = a + 1;
        i[k + 5] = c + 1;
        this.indexCount += 6;
      }
    }
    this.last = j;
    this.count++;
  }
}

// Preserve the shed part of a ribbon in world space when its socket is
// retracted. Only fabric/jet wake vertices are retained, never equipment.
export class WakeMemory {
  constructor() {
    this.streams = new Map();
    this.p = V();
    this.width = V();
    this.vector = V();
    this.n = V();
    this.rgb = [0, 0, 0];
    this.visible = 0;
  }

  keep(fx, key, start, flow, speed, lifetime) {
    const stream = fx.surface;
    const count = stream.count - start;
    if (count < 2) return;
    let slot = this.streams.get(key);
    if (!slot) {
      slot = { records: new Float32Array(40 * 3 * stride), drift: V(), count: 0, serial: -1, time: 0, life: lifetime };
      this.streams.set(key, slot);
    }
    const size = count * 3 * stride;
    const offset = start * 3 * stride;
    if (slot.records.length < size) slot.records = new Float32Array(size);
    slot.records.set(stream.vertices.subarray(offset, offset + size));
    slot.drift.copy(flow).multiplyScalar(speed);
    slot.count = count;
    slot.serial = fx.serial;
    slot.time = fx.time;
    slot.life = lifetime;
  }

  shed(fx) {
    const m = fx.surface;
    this.visible = 0;
    for (const entry of this.streams.values()) {
      if (!entry.count || entry.serial === fx.serial) continue;
      const age = fx.time - entry.time;
      const u = age / entry.life;
      if (u >= 1 || u < 0) {
        entry.count = 0;
        continue;
      }
      const n = Math.min(entry.count, m.limit - m.count);
      if (n < 4) continue;
      this.visible++;
      const { p, width, vector, n: normal, rgb } = this;
      const b = entry.records;
      m.begin();
      for (let i = 0; i < n; i++) {
        const k = (Math.round((i * (entry.count - 1)) / (n - 1)) * 3 + 1) * stride;
        p.fromArray(b, k);
        width.fromArray(b, k + stride).sub(vector.fromArray(b, k - stride)).multiplyScalar(0.5);
        const half = Math.max(0.00001, width.length());
        width.multiplyScalar(1 / half);
        normal.fromArray(b, k + 8);
        fx.wind.sample(p, vector, 0.948, b[k + 15]);
        p.addScaledVector(entry.drift, age * (1 - 0.52 * u)).addScaledVector(vector, age * 0.584);
        p.addScaledVector(normal, age * (0.248 + 0.331 * Math.sin(b[k + 3] * 5.14 - u * 3.18)));
        rgb[0] = b[k + 4];
        rgb[1] = b[k + 5];
        rgb[2] = b[k + 6];
        const fade = (1 - u) ** 1.62 * (1 - u * (1 - b[k + 3]) * 0.831);
        m.section(
          p,
          width,
          half * (1 + 0.687 * u),
          normal,
          0,
          b[k + 3],
          rgb,
          b[k + 7] * fade,
          b[k + 12] * (1 - u),
          b[k + 13],
          b[k + 14],
          b[k + 15]
        );
      }
    }
  }

  reset() {
    for (const v of this.streams.values()) v.count = 0;
    this.visible = 0;
  }
}

export class Effects {
  constructor(profile = 'high') {
    this.tracks = new Map();
    this.surface = new SurfaceStream();
    this.wind = new WindField();
    this.wakes = new WakeMemory();
    this.rates = new Map();
    this.events = new Map();
    this.systems = [];
    this.queue = new Float32Array(limits.high.particles * particleStride);
    this.seed = 46897;
    this.epoch = 0;
    this.serial = 0;
    this.timeline = [];
    this.visible = true;
    this.budget = limits[profile] || limits.high;
    this.phase = 'idle';
    this.reset();
  }

  register(emitter) {
    this.systems.push(emitter);
    for (const [name, fn] of Object.entries(emitter.events || {})) {
      this.on(name, fn.bind(emitter));
    }
    return this;
  }

  on(event, fn) {
    if (!this.events.has(event)) this.events.set(event, new Set());
    this.events.get(event).add(fn);
    return () => this.events.get(event).delete(fn);
  }

  signal(name, payload = {}) {
    this.timeline.push({ name, t: this.time, amount: payload.amount ?? 0 });
    if (this.timeline.length > 72) this.timeline.shift();
    for (const fn of this.events.get(name) || []) fn(this, payload);
  }

  reset() {
    this.epoch++;
    this.visible = true;
    this.emitted = this.pending = this.frameSpawns = this.rejected = this.serial = 0;
    this.aliveUntil = -1;
    this.time = 0;
    this.dt = 1 / 60;
    this.rates.clear();
    this.timeline.length = 0;
    this.surface.reset(this.budget);
    this.wakes.reset();
    for (const a of this.tracks.values()) a.clear();
    for (const e of this.systems) e.reset?.();
  }

  begin(dt, time, profile, wind, weather = 1) {
    if (limits[profile] && this.budget !== limits[profile]) {
      this.budget = limits[profile];
      this.reset();
    }
    this.serial++;
    this.time = time;
    this.dt = Math.max(0.0001, Math.min(0.1, dt));
    this.frameSpawns = 0;
    this.wind.update(time, wind, weather);
    this.surface.reset(this.budget);
  }

  bind(id, position, radius = 0) {
    let track = this.tracks.get(id);
    if (!track) {
      track = new Track();
      this.tracks.set(id, track);
    }
    return track.put(position, radius, this.serial, this.dt);
  }

  get(id) {
    const track = this.tracks.get(id);
    return track?.serial === this.serial ? track : null;
  }

  tick(data) {
    for (const e of this.systems) e.tick?.(this, data);
    this.wakes.shed(this);
  }

  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  count(tag, perSecond) {
    const x = (this.rates.get(tag) || 0) + this.dt * perSecond * this.budget.rate;
    this.rates.set(tag, x - Math.floor(x));
    return Math.floor(x);
  }

  // Staged births only. The GPU owns positions, velocities and collisions
  // after upload. Multiple simulation ticks may precede a single submission.
  emit(p, v, radius, life, tint, alpha, kind = 0, gravity = -3, drag = 1.22, floor = -1e4, heat = 0, swirl = 1) {
    if (this.pending >= this.budget.particles || this.frameSpawns >= this.budget.spawn) {
      this.rejected++;
      return false;
    }
    const a = this.queue;
    const i = particleStride * this.pending++;
    const seed = this.random();
    a[i] = p.x;
    a[i + 1] = p.y;
    a[i + 2] = p.z;
    a[i + 3] = this.time;
    a[i + 4] = v.x;
    a[i + 5] = v.y;
    a[i + 6] = v.z;
    a[i + 7] = life;
    a[i + 8] = tint[0];
    a[i + 9] = tint[1];
    a[i + 10] = tint[2];
    a[i + 11] = alpha;
    a[i + 12] = radius;
    a[i + 13] = kind;
    a[i + 14] = gravity;
    a[i + 15] = drag;
    a[i + 16] = floor;
    a[i + 17] = heat;
    a[i + 18] = swirl;
    a[i + 19] = seed;
    this.aliveUntil = Math.max(this.aliveUntil, this.time + life);
    this.frameSpawns++;
    this.emitted++;
    return true;
  }

  get active() {
    return this.pending !== 0 || this.surface.indexCount > 0 || this.time < this.aliveUntil;
  }

  stats() {
    return {
      age: this.time,
      tick: this.serial,
      epoch: this.epoch,
      budget: this.budget.particles,
      tracks: this.tracks.size,
      wakes: this.wakes.visible,
      spawned: this.emitted,
      dropped: this.rejected,
      sheets: this.surface.sheets,
      sections: this.surface.count,
      evicted: this.surface.dropped,
      phase: this.phase,
      events: this.timeline.slice(-9),
    };
  }
}
