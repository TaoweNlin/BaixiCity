// Rectangular XPBD cloth domains in SI units. The renderer is optional.
// Structural, bias and flexural constraints have independent compliance.
// Multipliers persist over the iterations of one substep only.
// Macklin, Müller & Chentanez (2016) / Macklin et al. (2019).
const { abs, sqrt, max, min, exp } = Math;
const zero = [0, 0, 0];
const down = [0, -9.81, 0];
const fresh = (n) => new Float64Array(n);
const blend = (a, b, t) => a + (b - a) * t;
const clip = (t) => min(1, max(0, t));
const distance = (p, i, j) =>
  sqrt((p[i] - p[j]) ** 2 + (p[i + 1] - p[j + 1]) ** 2 + (p[i + 2] - p[j + 2]) ** 2);
const xyz = (p, k) => p[k] ?? p['xyz'[k]];

function distanceBetween(a, b, i = 0) {
  return Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]);
}

export const clothPresets = Object.freeze({
  // Mass per square metre, compliance in m/N, drag per second.
  canvas: { density: 0.43, stretch: 0.00017, shear: 0.0011, bend: 0.063, drag: 3.2, follow: 3.2, pressure: 0.34 },
  satin: { density: 0.21, stretch: 0.00027, shear: 0.0024, bend: 0.24, drag: 2.5, follow: 2.43, pressure: 0.27 },
  silk: { density: 0.13, stretch: 0.00042, shear: 0.0038, bend: 0.61, drag: 2.9, follow: 2.08, pressure: 0.23 },
  chiffon: { density: 0.072, stretch: 0.00072, shear: 0.0061, bend: 1.26, drag: 3.2, follow: 1.78, pressure: 0.21 },
});

function packed(list, arity) {
  const n = list.length / arity;
  return { list: new Float64Array(list), lambda: fresh(n * (arity === 4 ? 1 : 3)) };
}

function readCapsules(list) {
  const data = fresh(list.length * 8);
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const k = i * 8;
    for (let j = 0; j < 3; j++) {
      data[k + j] = xyz(c.a, j);
      data[k + 3 + j] = xyz(c.b ?? c.a, j);
    }
    data[k + 6] = c.radius;
    data[k + 7] = c.endRadius ?? c.radius;
  }
  return data;
}

export class ClothSheet {
  constructor({
    cols,
    rows,
    rest,
    material = 'canvas',
    limits,
    pin = 0,
    maxDistance = 0.23,
    iterations = 3,
    frequency = 120,
    ...options
  }) {
    if (
      !Number.isInteger(cols) ||
      !Number.isInteger(rows) ||
      cols < 2 ||
      rows < 2 ||
      rest?.length !== cols * rows * 3 ||
      !Number.isInteger(iterations) ||
      iterations < 1 ||
      !Number.isFinite(frequency) ||
      frequency < 30 ||
      frequency > 1000 ||
      !Object.hasOwn(clothPresets, material)
    ) {
      throw new Error('Invalid cloth grid or material');
    }
    const cfg = (this.config = {
      ...clothPresets[material],
      damping: 0.57,
      thickness: 0.0028,
      friction: 0.36,
      guideContacts: false,
      freeHem: 0,
      flow: 0,
      strainLimit: 0,
      selfDistance: 0,
      inertia: 0.81,
      shape: 0,
      maxSpeed: 18,
      teleport: 1.6,
      ...options,
    });
    if (
      !(cfg.density > 0) ||
      [
        cfg.stretch,
        cfg.shear,
        cfg.bend,
        cfg.damping,
        cfg.drag,
        cfg.thickness,
        cfg.pressure,
        cfg.follow,
      ].some((v) => !Number.isFinite(v) || v < 0)
    ) {
      throw new Error('Invalid cloth parameters');
    }
    this.cols = cols;
    this.rows = rows;
    this.iterations = iterations;
    this.h = 1 / frequency;
    this.time = 0;
    const n = (this.count = cols * rows);
    const size = n * 3;
    this.rest = new Float64Array(rest);
    this.pos = fresh(size);
    this.output = fresh(size);
    this.vel = fresh(size);
    this.old = fresh(size);
    this.source = fresh(size);
    this.goal = fresh(size);
    this.rate = fresh(size);
    this.limit = fresh(n);
    this.inv = fresh(n);
    this.touch = fresh(n);
    this.trail = fresh(n);
    const links = [];
    const bends = [];
    const link = (i, j, k) => {
      const span = distance(rest, i * 3, j * 3);
      if (span > 1e-7) links.push(i, j, span, k);
    };
    for (let i = 0; i < n; i++) {
      const x = i % cols;
      const y = Math.floor(i / cols);
      const v = y / (rows - 1);
      const width = distance(rest, (x ? i - 1 : i) * 3, (x + 1 < cols ? i + 1 : i) * 3) * 0.5;
      const height = distance(rest, (y ? i - cols : i) * 3, (y + 1 < rows ? i + cols : i) * 3) * 0.5;
      const l =
        typeof limits === 'function'
          ? limits(x / (cols - 1), v)
          : (limits?.[i] ?? maxDistance * clip((v - pin) / max(0.001, 1 - pin)));
      if (!Number.isFinite(l) || l < 0 || !Number.isFinite(width * height)) {
        throw new Error('Invalid cloth vertex ' + i);
      }
      this.limit[i] = l;
      this.trail[i] = cfg.freeHem * clip((v - pin) / max(0.001, 1 - pin));
      this.inv[i] = l > 1e-7 ? 1 / (cfg.density * max(0.00006, width * height)) : 0;
      if (x) link(i - 1, i, cfg.stretch);
      if (y) link(i - cols, i, cfg.stretch);
      if (y && x) {
        link(i - cols - 1, i, cfg.shear);
        link(i - cols, i - 1, cfg.shear);
      }
      if (x > 1) bends.push(i - 2, i - 1, i);
      if (y > 1) bends.push(i - cols * 2, i - cols, i);
    }
    this.links = packed(links, 4);
    this.bends = packed(bends, 3);
    this.ready = false;
    this.history = fresh(0);
    this.contacts = fresh(0);
    this.steps = 0;
    this.disposed = false;
  }

  reset(points = this.rest, obstacles = []) {
    if (points.length !== this.pos.length || !points.every(Number.isFinite)) {
      throw new Error('Invalid cloth targets');
    }
    for (const v of [this.pos, this.source, this.goal, this.old, this.output]) v.set(points);
    this.vel.fill(0);
    this.rate.fill(0);
    this.touch.fill(0);
    this.history = readCapsules(obstacles);
    this.contacts = this.history.slice();
    this.ready = true;
    this.time = 0;
    this.steps = 0;
    return this.output;
  }

  predict(h, alpha, points, wind, gravity) {
    const { cols, pos, vel, goal, old, rate, inv, count, config: c } = this;
    const frequency = 2 * Math.PI * c.follow;
    const baseDamp = exp(-h * (c.drag + 2 * frequency * c.damping));
    const wx = xyz(wind, 0);
    const wy = xyz(wind, 1);
    const wz = xyz(wind, 2);
    const air = (0.6 * c.pressure) / c.density;
    old.set(pos);
    for (let j = 0; j < pos.length; j++) {
      const g = blend(this.source[j], points[j], alpha);
      const u = (g - goal[j]) / h;
      vel[j] += (u - rate[j]) * (1 - c.inertia) * (1 - this.trail[(j / 3) | 0]);
      goal[j] = g;
      rate[j] = u;
    }
    for (let j = 0, i = 0; j < count; j++, i += 3) {
      if (!inv[j]) {
        pos[i] = goal[i];
        pos[i + 1] = goal[i + 1];
        pos[i + 2] = goal[i + 2];
        continue;
      }
      const l = j % cols ? i - 3 : i;
      const r = (j + 1) % cols ? i + 3 : i;
      const u = j >= cols ? i - 3 * cols : i;
      const d = j < count - cols ? i + 3 * cols : i;
      const ax = old[r] - old[l];
      const ay = old[r + 1] - old[l + 1];
      const az = old[r + 2] - old[l + 2];
      const bx = old[d] - old[u];
      const by = old[d + 1] - old[u + 1];
      const bz = old[d + 2] - old[u + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      const scale = 1 / sqrt(nx * nx + ny * ny + nz * nz + 1e-18);
      const free = this.trail[j];
      const spring = frequency * (1 - 0.7 * free);
      const damp = free ? exp(-h * (c.drag + 2 * spring * c.damping)) : baseDamp;
      const phase = c.flow ? 3.82 * old[i] + 6.73 * old[i + 1] + 5.22 * old[i + 2] + this.steps * h * 5.2 : 0;
      const wave = c.flow * (0.28 + free);
      const rx = wx - vel[i] + (wave ? wave * Math.sin(phase) : 0);
      const ry = wy - vel[i + 1] + (wave ? wave * 0.59 * Math.cos(0.82 * phase) : 0);
      const rz = wz - vel[i + 2] + (wave ? wave * Math.sin(0.94 * phase + 1.34) : 0);
      const v = (rx * nx + ry * ny + rz * nz) * scale;
      const pressure = scale * max(-41, min(41, air * v * abs(v)));
      for (let a = 0; a < 3; a++) {
        const k = i + a;
        const accel =
          xyz(gravity, a) +
          pressure * (a === 0 ? nx : a === 1 ? ny : nz) +
          free * air * 0.42 * (a === 0 ? rx : a === 1 ? ry : rz);
        const force = (goal[k] - old[k] - rate[k] * h) * spring * spring;
        pos[k] = old[k] + h * (rate[k] + (vel[k] - rate[k]) * damp + h * (force + accel));
      }
    }
  }

  stretch(h) {
    const {
      pos: p,
      inv: w,
      links: { list, lambda },
      goal,
      config: { shape },
    } = this;
    for (let n = 0, j = 0; n < list.length; n += 4, j++) {
      const a = list[n];
      const b = list[n + 1];
      const i = a * 3;
      const k = b * 3;
      const sum = w[a] + w[b];
      if (!sum) continue;
      const x = p[i] - p[k];
      const y = p[i + 1] - p[k + 1];
      const z = p[i + 2] - p[k + 2];
      const len = sqrt(x * x + y * y + z * z);
      if (len < 1e-9) continue;
      const L = shape ? blend(list[n + 2], distance(goal, i, k), shape) : list[n + 2];
      const alpha = list[n + 3] / (h * h);
      const dl = (L - len - alpha * lambda[j]) / (sum + alpha);
      lambda[j] += dl;
      const l = (w[a] * dl) / len;
      const r = (w[b] * dl) / len;
      p[i] += x * l;
      p[i + 1] += y * l;
      p[i + 2] += z * l;
      p[k] -= x * r;
      p[k + 1] -= y * r;
      p[k + 2] -= z * r;
    }
  }

  flex(h) {
    const {
      pos: p,
      inv: w,
      bends: { list, lambda },
      goal: g,
    } = this;
    const alpha = this.config.bend / (h * h);
    for (let n = 0; n < list.length; n += 3) {
      const a = list[n];
      const b = list[n + 1];
      const c = list[n + 2];
      const i = 3 * a;
      const j = 3 * b;
      const k = 3 * c;
      const sum = w[a] + 4 * w[b] + w[c];
      if (!sum) continue;
      const s = 1 / (sum + alpha);
      for (let t = 0; t < 3; t++) {
        const bend = p[i + t] - 2 * p[j + t] + p[k + t] - (g[i + t] - 2 * g[j + t] + g[k + t]);
        const dl = (-bend - alpha * lambda[n + t]) * s;
        lambda[n + t] += dl;
        p[i + t] += w[a] * dl;
        p[j + t] -= 2 * w[b] * dl;
        p[k + t] += w[c] * dl;
      }
    }
  }

  limitStrain() {
    const {
      links: { list },
      pos: p,
      goal,
      inv,
      config: { shape, strainLimit },
    } = this;
    if (!strainLimit) return;
    for (let pass = 0; pass < 3; pass++) {
      let strained = false;
      const step = pass % 2 ? -4 : 4;
      for (let n = step > 0 ? 0 : list.length - 4; n >= 0 && n < list.length; n += step) {
        const a = list[n];
        const b = list[n + 1];
        const i = 3 * a;
        const k = 3 * b;
        const l = blend(list[n + 2], distance(goal, i, k), shape) * (1 + strainLimit);
        const dx = p[i] - p[k];
        const dy = p[i + 1] - p[k + 1];
        const dz = p[i + 2] - p[k + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 <= l * l || inv[a] + inv[b] === 0) continue;
        strained = true;
        const move = (1 - l / sqrt(d2)) / (inv[a] + inv[b]);
        const x = move * inv[a];
        const y = move * inv[b];
        p[i] -= dx * x;
        p[i + 1] -= dy * x;
        p[i + 2] -= dz * x;
        p[k] += dx * y;
        p[k + 1] += dy * y;
        p[k + 2] += dz * y;
      }
      if (!strained) break;
    }
  }

  separate() {
    const {
      pos: p,
      inv,
      cols,
      count,
      config: { selfDistance: d },
    } = this;
    if (!(d > 0)) return;
    for (let a = 0; a < count; a++) {
      const i = a * 3;
      for (let b = a + 2; b < count; b++) {
        const j = b * 3;
        const x = p[i] - p[j];
        if (abs(x) >= d) continue;
        const y = p[i + 1] - p[j + 1];
        if (abs(y) >= d) continue;
        const z = p[i + 2] - p[j + 2];
        const q = x * x + y * y + z * z;
        if (q >= d * d || q < 1e-16 || (abs((a % cols) - (b % cols)) <= 1 && b - a <= cols + 1)) continue;
        const sum = inv[a] + inv[b];
        if (!sum) continue;
        const s = (d / sqrt(q) - 1) / sum;
        const l = s * inv[a];
        const r = s * inv[b];
        p[i] += x * l;
        p[i + 1] += y * l;
        p[i + 2] += z * l;
        p[j] -= x * r;
        p[j + 1] -= y * r;
        p[j + 2] -= z * r;
      }
    }
  }

  project(p, g, ground, contacts = this.contacts, record = true) {
    const {
      count,
      inv,
      limit,
      touch,
      config: { thickness: t },
    } = this;
    for (let j = 0, i = 0; j < count; j++, i += 3) {
      if (!inv[j]) {
        p[i] = g[i];
        p[i + 1] = g[i + 1];
        p[i + 2] = g[i + 2];
        continue;
      }
      let x = p[i];
      let y = p[i + 1];
      let z = p[i + 2];
      const a = x - g[i];
      const b = y - g[i + 1];
      const c = z - g[i + 2];
      const d2 = a * a + b * b + c * c;
      if (d2 > limit[j] ** 2) {
        const s = limit[j] / sqrt(d2);
        x = g[i] + a * s;
        y = g[i + 1] + b * s;
        z = g[i + 2] + c * s;
      }
      let hit = 0;
      for (let k = 0; k < contacts.length; k += 8) {
        const ax = contacts[k];
        const ay = contacts[k + 1];
        const az = contacts[k + 2];
        const dx = contacts[k + 3] - ax;
        const dy = contacts[k + 4] - ay;
        const dz = contacts[k + 5] - az;
        const u = clip(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / max(1e-10, dx * dx + dy * dy + dz * dz));
        let r = blend(contacts[k + 6], contacts[k + 7], u) + t;
        let nx = x - ax - u * dx;
        let ny = y - ay - u * dy;
        let nz = z - az - u * dz;
        const len = nx * nx + ny * ny + nz * nz;
        if (len >= r * r) continue;
        if (this.config.guideContacts) {
          const along = clip(
            ((g[i] - ax) * dx + (g[i + 1] - ay) * dy + (g[i + 2] - az) * dz) / max(1e-10, dx * dx + dy * dy + dz * dz),
          );
          const sx = g[i] - ax - along * dx;
          const sy = g[i + 1] - ay - along * dy;
          const sz = g[i + 2] - az - along * dz;
          const norm = sqrt(sx * sx + sy * sy + sz * sz);
          if (norm < 1e-7) continue;
          r = min(r, norm);
          if (len >= r * r) continue;
          const side = (nx * sx + ny * sy + nz * sz) / norm;
          const shift = r - side;
          x += (sx * shift) / norm;
          y += (sy * shift) / norm;
          z += (sz * shift) / norm;
          hit = 1;
          continue;
        }
        if (len < 1e-14) {
          nx = g[i] - ax - u * dx;
          ny = g[i + 1] - ay - u * dy;
          nz = g[i + 2] - az - u * dz;
          if (nx * nx + ny * ny + nz * nz < 1e-14) {
            if (abs(dx) > abs(dz)) {
              nx = -dy;
              ny = dx;
              nz = 0;
            } else {
              nx = 0;
              ny = -dz;
              nz = dy || 1;
            }
          }
        }
        const s = r / sqrt(nx * nx + ny * ny + nz * nz);
        x = ax + u * dx + nx * s;
        y = ay + u * dy + ny * s;
        z = az + u * dz + nz * s;
        hit = 1;
      }
      if (y < ground + t) {
        y = ground + t;
        hit = 1;
      }
      if (record) touch[j] = hit;
      p[i] = x;
      p[i + 1] = y;
      p[i + 2] = z;
    }
  }

  step(dt, target = this.rest, { wind = zero, gravity = down, colliders = [], floor = -Infinity, reset = false } = {}) {
    if (this.disposed) return this.output;
    const { h, config: c, source, goal, pos, vel, inv, old, rate, output } = this;
    if (!Number.isFinite(dt) || dt < 0 || target.length !== pos.length) {
      throw new Error('Invalid cloth timestep or targets');
    }
    const jump = reset || dt > 0.1 || (this.ready && distanceBetween(target, source) > c.teleport);
    if (jump || !this.ready || this.history.length !== colliders.length * 8) {
      this.reset(target, colliders);
    }
    if (jump) dt = 0;
    const bounds = readCapsules(colliders);
    const t = this.time + dt;
    const steps = Math.floor(t / h + 1e-8);
    for (let it = 0; it < steps; it++) {
      const fraction = clip((h * (it + 1) - this.time) / dt);
      for (let i = 0; i < bounds.length; i++) this.contacts[i] = blend(this.history[i], bounds[i], fraction);
      this.predict(h, fraction, target, wind, gravity);
      this.steps++;
      this.links.lambda.fill(0);
      this.bends.lambda.fill(0);
      for (let j = 0; j < this.iterations; j++) {
        this.stretch(h);
        this.flex(h);
        if (j === this.iterations - 1) {
          this.separate();
          this.limitStrain();
        }
        this.project(pos, goal, floor);
      }
      for (let j = 0, i = 0; j < this.count; j++, i += 3) {
        const f = this.touch[j] ? min(1, c.friction) : 0;
        let s = 0;
        for (let k = i; k <= i + 2; k++) {
          vel[k] = inv[j] ? blend((pos[k] - old[k]) / h, rate[k], f) : rate[k];
          s += vel[k] * vel[k];
        }
        if (s > c.maxSpeed ** 2) {
          const r = c.maxSpeed / sqrt(s);
          vel[i] *= r;
          vel[i + 1] *= r;
          vel[i + 2] *= r;
        }
      }
    }
    this.time = max(0, t - h * steps);
    source.set(target);
    this.history.set(bounds);
    for (let i = 0; i < output.length; i++) {
      output[i] = pos[i] + (target[i] - goal[i]) + (vel[i] - rate[i]) * this.time;
    }
    this.project(output, target, floor, bounds, false);
    return output;
  }

  stats() {
    const {
      goal,
      output: p,
      links: { list },
      config: { shape },
    } = this;
    let extension = 0;
    let excursion = 0;
    let pinned = 0;
    let contacts = 0;
    for (let k = 0; k < list.length; k += 4) {
      const i = list[k] * 3;
      const j = list[k + 1] * 3;
      const len = blend(list[k + 2], distance(goal, i, j), shape);
      extension = max(extension, distance(p, i, j) / max(0.00001, len) - 1);
    }
    for (let j = 0; j < this.count; j++) {
      const d = distanceBetween(this.source, p, j * 3);
      if (!this.inv[j]) pinned = max(pinned, d);
      else excursion = max(excursion, d);
      if (this.touch[j]) contacts++;
    }
    return { vertices: this.count, steps: this.steps, extension, excursion, pinned, contacts };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    this.history = fresh(0);
    this.contacts = fresh(0);
    this.links.lambda.fill(0);
    this.bends.lambda.fill(0);
  }
}
