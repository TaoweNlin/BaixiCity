// A one-sided collision surface for layered, flared garments. Builds an
// angular height field in the lining's moving frame using four periodic
// linear quadrants.
const { max, min, abs, sqrt, floor, ceil } = Math;
const topology = new WeakMap();

function edges(index, from, count) {
  let cache = topology.get(index);
  if (!cache) topology.set(index, (cache = new Map()));
  if (cache.has(from)) return cache.get(from);
  const seen = new Set();
  const list = [];
  function add(i, j) {
    const k = min(i, j) * count + max(i, j);
    if (!seen.has(k)) {
      list.push(3 * i, 3 * j);
      seen.add(k);
    }
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i];
    const b = index[i + 1];
    const c = index[i + 2];
    if (a < from || b < from || c < from) continue;
    add(a, b);
    add(b, c);
    add(c, a);
  }
  const result = new Uint32Array(list);
  cache.set(from, result);
  return result;
}

function polar(x, z, N) {
  const f = abs(x) / max(1e-9, abs(x) + abs(z));
  const u = z >= 0 ? f : 2 - f;
  return (x < 0 ? 4 - u : u) * (0.25 * N);
}

export class ClothShell {
  constructor(index, limit, { cx = 0, cz = 0, bottom = 0.6, bands = 96, sectors = 96, step = 0.007 } = {}) {
    const tris = [];
    for (let j = 0; j < index.length; j += 3) {
      if (index[j] < limit && index[j + 1] < limit && index[j + 2] < limit) {
        tris.push(index[j], index[j + 1], index[j + 2]);
      }
    }
    if (!tris.length || sectors < 8 || bands < 2 || !(step > 0)) {
      throw new Error('Invalid cloth shell');
    }
    this.triangles = new Uint32Array(tris);
    Object.assign(this, { cx, cz, bottom, step, bands, sectors, limit });
    this.radii = new Float32Array(bands * sectors);
    this.x = new Float32Array(limit);
    this.y = new Float32Array(limit);
    this.r = new Float32Array(limit);
    this.disposed = false;
  }

  update(points) {
    if (this.disposed) return this;
    const { cx, cz, bottom, step, bands: M, sectors: N, radii: v, triangles: t, x, y, r } = this;
    v.fill(0);
    for (let i = 0, k = 0; i < this.limit; i++, k += 3) {
      const a = points[k] - cx;
      const b = points[k + 2] - cz;
      x[i] = polar(a, b, N);
      y[i] = (points[k + 1] - bottom) / step;
      r[i] = sqrt(a * a + b * b);
    }
    const half = N / 2;
    for (let k = 0; k < t.length; k += 3) {
      const a = t[k];
      const b = t[k + 1];
      const c = t[k + 2];
      const x0 = x[a];
      const x1 = x[b] + (x[b] - x0 > half ? -N : x0 - x[b] > half ? N : 0);
      const x2 = x[c] + (x[c] - x0 > half ? -N : x0 - x[c] > half ? N : 0);
      const lo = floor(min(x0, x1, x2));
      const hi = floor(max(x0, x1, x2)) + 1;
      const first = max(0, floor(min(y[a], y[b], y[c])));
      const last = min(M - 1, floor(max(y[a], y[b], y[c])) + 1);
      const size = max(r[a], r[b], r[c]);
      for (let j = first * N; j <= last * N; j += N) {
        for (let i = lo; i <= hi; i++) {
          const at = j + (i >= N ? i - N : i < 0 ? i + N : i);
          if (size > v[at]) v[at] = size;
        }
      }
    }
    for (let j = 0; j < M * N; j += N) {
      const d = 0.014;
      v[j] = max(v[j], v[j + N - 1] - d);
      for (let i = j + 1; i < j + N; i++) v[i] = max(v[i], v[i - 1] - d);
      v[j + N - 1] = max(v[j + N - 1], v[j] - d);
      for (let i = j + N - 2; i >= j; i--) v[i] = max(v[i], v[i + 1] - d);
    }
    for (let j = N; j < M * N; j++) v[j] = max(v[j], v[j - N] - step * 1.62);
    for (let j = (M - 1) * N - 1; j >= 0; j--) v[j] = max(v[j], v[j + N] - step * 2.4);
    return this;
  }

  radius(x, y, z) {
    const { bottom, step, sectors: N, bands: M, radii: v } = this;
    const h = (y - bottom) / step;
    if (h < 0 || h >= M - 1) return 0;
    let u = polar(x - this.cx, z - this.cz, N);
    if (u >= N) u = 0;
    const ux = floor(u);
    const iy = floor(h);
    const a = u - ux;
    const b = h - iy;
    const k = iy * N + ux;
    const l = ux === N - 1 ? k - N + 1 : k + 1;
    return (v[k] * (1 - a) + v[l] * a) * (1 - b) + (v[k + N] * (1 - a) + v[l + N] * a) * b;
  }

  push(points, from, to, margin = 0.004) {
    const { cx, cz } = this;
    let hits = 0;
    for (let i = from * 3; i < to * 3; i += 3) {
      const x = points[i] - cx;
      const z = points[i + 2] - cz;
      const r = this.radius(points[i], points[i + 1], points[i + 2]);
      if (!r) continue;
      const d = x * x + z * z;
      const extent = r + margin;
      if (d >= (extent + 0.005) ** 2) continue;
      if (d < 1e-12) {
        points[i + 2] = cz + extent;
        continue;
      }
      const len = sqrt(d);
      const diff = extent - len;
      const correction = diff >= 0.005 ? diff : (diff + 0.005) ** 2 / 0.02;
      const k = 1 + correction / len;
      points[i] = cx + k * x;
      points[i + 2] = cz + k * z;
      hits++;
    }
    return hits;
  }

  bridge(points, index, from = 0, margin = 0.003) {
    const { cx, cz } = this;
    const edge = (i, j) => {
      const dx = points[j] - points[i];
      const dy = points[j + 1] - points[i + 1];
      const dz = points[j + 2] - points[i + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < 0.000144) return;
      const n = min(18, max(2, ceil(sqrt(d) / 0.011)));
      let ux = 0;
      let uz = 0;
      let push = 0;
      for (let s = 1; s < n; s++) {
        const t = s / n;
        const x = points[i] + t * dx;
        const z = points[i + 2] + t * dz;
        const r = this.radius(x, points[i + 1] + t * dy, z);
        if (r <= 0) continue;
        const u = x - cx;
        const v = z - cz;
        const h = sqrt(u * u + v * v);
        const excess = r + margin - h;
        if (excess > push && h > 0.0001) {
          push = excess;
          ux = (u * push) / h;
          uz = (v * push) / h;
        }
      }
      if (push) {
        points[i] += ux;
        points[j] += ux;
        points[i + 2] += uz;
        points[j + 2] += uz;
      }
    };
    const spans = edges(index, from, points.length / 3);
    for (let k = 0; k < spans.length; k += 2) edge(spans[k], spans[k + 1]);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.radii.fill(0);
    this.triangles = new Uint32Array(0);
    this.x = new Float32Array(0);
    this.y = new Float32Array(0);
    this.r = new Float32Array(0);
  }
}
