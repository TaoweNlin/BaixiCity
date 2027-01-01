// All contacts are world-space. The clock is the simulation clock, never
// performance.now(), frameIndex, or the camera seed. Record one pose per 1/96 s
// and one extra endpoint at the actual frame time. Even a 30 Hz recording has
// the same birth grid as a 144 Hz session. No per-drop CPU updates are needed.
export const rate = 96;
export const ring = 32;
export const history = 0.294;
export const header = 12;
export const stride = header + 16 * (ring + 1);

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ramp = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
const interpolate = (a, b, t) => a + (b - a) * t;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const NO_CARS = [];

function inView(c, planes) {
  if (!planes) return true;
  for (let i = 0; i < 24; i += 4) {
    if (planes[i] * c.x + planes[i + 1] * (c.y ?? 0) + planes[i + 2] * c.z + planes[i + 3] < -4.86) return false;
  }
  return true;
}

// [half track, rear Z, front Z, half tread], relative to vehicle ground pivot.
export const DEFAULT_AXLE_SPECS = Object.freeze({
  coupe: [0.81, -1.359, 1.359, 0.1195],
  scooter: [0, -0.686, 0.692, 0.07],
  suv: [0.838, -1.4275, 1.4275, 0.1305],
  mini: [0.724, -1.15, 1.15, 0.0935],
  hatch: [0.789, -1.239, 1.239, 0.106],
  van: [0.889, -1.593, 1.593, 0.117],
  sedan: [0.817, -1.418, 1.418, 0.106],
  taxi: [0.817, -1.418, 1.418, 0.106],
});

function pose() {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, speed: 0, steer: 0, load: 0, water: 0 };
}

function read(p, v, actor, spec, weather) {
  const root = v?.model?.root;
  p.x = root?.position?.x ?? v.x;
  p.y = root?.position?.y ?? v.y ?? 0;
  p.z = root?.position?.z ?? v.z;
  p.yaw = root?.rotation?.y ?? v.yaw ?? 0;
  p.pitch = root?.rotation?.x ?? v.pitch ?? 0;
  p.bank = root?.rotation?.z ?? v.roll ?? v.bank ?? 0;
  const estimate = actor === v;
  const dir = estimate && v.vx * Math.sin(p.yaw) + v.vz * Math.cos(p.yaw) < 0 ? -1 : 1;
  const speed = (p.speed = clamp((v.speed ?? 0) * dir, -48, 48));
  const base = spec[2] - spec[1];
  const turn = Number.isFinite(actor?.turn) ? actor.turn : null;
  const steer = (p.steer = clamp(v.steer ?? (turn && Math.abs(speed) > 1 ? Math.atan((turn * base) / speed) : 0), -0.7, 0.7));
  const lateral = (turn ?? (speed * Math.tan(steer)) / base) * speed;
  p.load = clamp(lateral * 0.073 - (v.slip ?? 0) * 2.34, -1, 1);
  const bike = spec[0] === 0;
  const s = Math.abs(speed);
  const speedGain = ramp(bike ? 0.96 : 1.38, bike ? 5.4 : 7.15, s) * (0.58 + 0.42 * ramp(4, bike ? 14 : 24, s));
  const wet = clamp(weather?.wet || 0, 0, 1);
  const rain = clamp(weather?.rain || 0, 0, 1);
  p.water = speedGain * ramp(0.045, 0.91, wet) * (0.427 + 0.573 * rain) * (v.brake ? 1.135 : 1);
  return Number.isFinite(p.x + p.y + p.z + p.yaw + p.pitch + p.bank + p.speed + p.steer + p.load + p.water);
}

class Trail {
  constructor(axleSpecs) {
    this.axleSpecs = axleSpecs;
    this.data = new Float32Array(stride);
    this.prev = pose();
    this.next = pose();
    this.clear();
  }

  clear() {
    this.source = null;
    this.spec = null;
    this.last = -Infinity;
    this.live = -Infinity;
    this.tick = 0;
    this.start = 0;
    this.delta = 0;
  }

  write(index, k, weather) {
    const a = this.prev;
    const b = this.next;
    const d = this.data;
    const g = this.spec;
    const i = header + 16 * index;
    const x = (d[i] = interpolate(a.x, b.x, k));
    const y = (d[i + 1] = interpolate(a.y, b.y, k));
    const z = (d[i + 2] = interpolate(a.z, b.z, k));
    const speed = (d[i + 3] = interpolate(a.speed, b.speed, k));
    const yaw = a.yaw + this.delta * k;
    const pitch = interpolate(a.pitch, b.pitch, k);
    const bank = interpolate(a.bank, b.bank, k);
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const sp = Math.sin(pitch);
    const cp = Math.cos(pitch);
    const sb = Math.sin(bank);
    const cb = Math.cos(bank);
    const rx = (d[i + 4] = cy * cb + sy * sp * sb);
    const ry = (d[i + 5] = cp * sb);
    const rz = (d[i + 6] = -sy * cb + cy * sp * sb);
    const load = (d[i + 7] = interpolate(a.load, b.load, k));
    const fx = (d[i + 8] = sy * cp);
    const fy = (d[i + 9] = -sp);
    const fz = (d[i + 10] = cy * cp);
    d[i + 11] = interpolate(a.steer, b.steer, k);
    const wet = interpolate(a.water, b.water, k);
    const bike = g[0] === 0;
    const count = bike ? 2 : 4;
    for (let j = 0; j < count; j++) {
      const side = bike ? 0 : j & 1 ? 1 : -1;
      const front = bike ? j > 0 : j > 1;
      const ox = side * g[0];
      const oz = g[front ? 2 : 1];
      const px = x + ox * rx + oz * fx;
      const py = y + ox * ry + oz * fy;
      const pz = z + ox * rz + oz * fz;
      const covered = weather?.sheet?.shelter?.(px, py, pz) ?? weather?.covered;
      const pockets = 0.89 + 0.118 * Math.sin(px * 1.27 + pz * 1.831) + 0.126 * Math.sin(px * 3.04 - pz * 0.439);
      const lead = front === (speed >= 0);
      const axle = lead ? (bike ? 0.64 : 0.736) : 1;
      const weight = 1 + 0.142 * Math.abs(load) - 0.316 * side * load;
      d[i + 12 + j] = wet * pockets * weight * axle * (covered ? 0.073 : 1);
    }
  }

  update(time, v, actor, kind, weather, seed) {
    const spec = this.axleSpecs[kind];
    const a = this.prev;
    const b = this.next;
    if (!spec || !v || !read(b, v, actor, spec, weather)) {
      this.clear();
      return false;
    }
    const dt = time - this.last;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const cut =
      this.source !== v ||
      this.spec !== spec ||
      dt < 0 ||
      dt > history ||
      Math.abs(b.y - a.y) > 0.64 + dt * 9 ||
      dx * dx + dz * dz > (0.85 + dt * (Math.max(Math.abs(a.speed), Math.abs(b.speed)) + 3)) ** 2;
    const tick = Math.floor(time * rate + 1e-7);
    const sub = Math.max(0, time * rate - tick);
    const data = this.data;
    if (cut) {
      this.source = v;
      this.spec = spec;
      this.start = time;
      this.live = -Infinity;
      this.delta = 0;
      Object.assign(a, b);
      data.set(spec, 0);
      data[7] = seed;
      this.write(1 + (tick & (ring - 1)), 1, weather);
    } else if (dt > 0) {
      this.delta = wrap(b.yaw - a.yaw);
      for (let q = this.tick + 1; q <= tick; q++) {
        this.write(1 + (q & (ring - 1)), clamp((q / rate - this.last) / dt, 0, 1), weather);
      }
    } else {
      return this.live >= time;
    }
    this.write(0, 1, weather);
    data[4] = tick & (ring - 1);
    data[5] = sub;
    data[6] = Math.min(history, time - this.start);
    const bike = spec[0] === 0;
    data[8] = bike ? -0.654 * Math.sin(v.lean || 0) : spec[0] * 0.879;
    data[9] = bike ? 0.659 : 0.637;
    data[10] = bike ? -0.837 : -0.481 * (v.model?.size?.l ?? v.l ?? spec[2] * 3.395);
    data[11] = v.brake ? 1 : (v.model?.headlights?.enabled ?? v.lights) ? 0.302 : 0;
    this.prev = b;
    this.next = a;
    this.last = time;
    this.tick = tick;
    if (b.water > 0.003) this.live = time + history;
    return this.live >= time;
  }
}

export class SprayTracks {
  constructor(maxTraffic = 3, opts = {}) {
    this.limit = clamp(maxTraffic | 0, 0, 5);
    this.axleSpecs = opts.axles ? { ...DEFAULT_AXLE_SPECS, ...opts.axles } : DEFAULT_AXLE_SPECS;
    this.main = new Trail(this.axleSpecs);
    this.near = Array.from({ length: this.limit }, () => new Trail(this.axleSpecs));
    this.list = new Array(this.limit);
    this.cost = new Float64Array(this.limit);
    this.data = new Float32Array(4 + (this.limit + 1) * stride);
    this.revision = 0;
    this.reset();
  }

  reset() {
    this.main.clear();
    for (const t of this.near) t.clear();
    this.list.fill(null);
    this.scene = null;
    this.time = -Infinity;
    this.mainWheels = 0;
    this.cars = 0;
    this.bytes = 0;
  }

  collect(world, frame, actor) {
    const weather = frame?.weather ?? world?.climate;
    const time = frame?.time;
    if (!Number.isFinite(time) || !(weather?.wet > 0.045) || frame?.quality === 'low') {
      if (this.scene) this.reset();
      return false;
    }
    if (this.scene !== world || time < this.time || time - this.time > history) {
      this.reset();
      this.scene = world;
    }
    if (time === this.time) return this.bytes > 0;
    this.time = time;
    const hero = actor?.status === 'drive' ? 'coupe' : actor?.status === 'ride' ? 'scooter' : actor?.vehicleKind ?? null;
    const v = world?.tyreVehicle ?? actor;
    let n = 0;
    let w = 0;
    if (hero && this.axleSpecs[hero] && v?.model?.root?.visible !== false) {
      if (this.main.update(time, v, actor, hero, weather, 13573)) {
        w = this.axleSpecs[hero][0] === 0 ? 2 : 4;
        this.data.set(this.main.data, 4 + n++ * stride);
      }
    } else {
      this.main.clear();
    }
    const limit = frame?.quality === 'medium' ? Math.min(1, this.limit) : this.limit;
    const eye = frame?.eye ?? actor;
    this.list.fill(null);
    this.cost.fill(Infinity);
    if (limit && eye) {
      for (const c of world?.traffic?.cars ?? NO_CARS) {
        if (
          c === v ||
          c.parked ||
          !Object.hasOwn(this.axleSpecs, c.kind) ||
          this.axleSpecs[c.kind][0] === 0 ||
          c.root?.visible === false ||
          c.visual?.visible === false
        ) {
          continue;
        }
        const dist = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2 + ((c.y ?? 0) - (eye.y ?? 0)) ** 2;
        if (!(dist < 21 ** 2) || !inView(c, frame?.planes?.[0])) continue;
        let old = false;
        for (const t of this.near) {
          if (t.source === c && t.live >= time) {
            old = true;
            break;
          }
        }
        if (!old && (!(Math.abs(c.speed) > 2.86) || dist > 18 ** 2)) continue;
        const cost = old ? dist * 0.708 : dist;
        let k = limit - 1;
        if (cost >= this.cost[k]) continue;
        while (k > 0 && cost < this.cost[k - 1]) {
          this.cost[k] = this.cost[k - 1];
          this.list[k] = this.list[k - 1];
          k--;
        }
        this.cost[k] = cost;
        this.list[k] = c;
      }
    }
    for (const t of this.near) {
      if (t.source && !this.list.includes(t.source)) t.clear();
    }
    for (let i = 0; i < limit && this.list[i]; i++) {
      const c = this.list[i];
      let t = null;
      for (const candidate of this.near) {
        if (candidate.source === c) {
          t = candidate;
          break;
        }
        if (!candidate.source && !t) t = candidate;
      }
      const id = Number.isFinite(c.id) ? c.id : Number.isFinite(c.seed) ? c.seed : 1;
      if (t && t.update(time, c, null, c.kind, weather, 2731 + ((id * 14393) & 0x3fffff))) {
        this.data.set(t.data, 4 + n++ * stride);
      }
    }
    this.mainWheels = w;
    this.cars = n - (w ? 1 : 0);
    this.bytes = n ? (4 + n * stride) * 4 : 0;
    if (n) {
      this.data[0] = w;
      this.data[1] = frame?.quality === 'high' ? 1 : 0;
      this.data[2] = Math.floor(time);
      this.data[3] = time - Math.floor(time);
      this.revision++;
    }
    return n > 0;
  }
}
