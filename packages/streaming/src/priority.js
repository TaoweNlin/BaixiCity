// Streaming prediction never changes visibility or camera pose.
// Lower scores enter residency first. Protect the last visible page until a
// substantially better candidate can replace it.

export class AssetFocus {
  constructor() {
    this.scales = new WeakMap();
    this.serial = 0;
    this.x = 0; this.y = 0; this.z = 0;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.fx = 0; this.fy = 0; this.fz = -1;
    this.speed = 0;
    this.cut = true;
    this.focal = 0;
  }

  begin(frame) {
    const { eye, axis, dt } = frame;
    const dx = eye.x - this.x;
    const dy = eye.y - this.y;
    const dz = eye.z - this.z;
    const dt1 = Math.max(0.001, dt);
    this.cut = !this.serial || !frame.history || Math.hypot(dx, dy, dz) > Math.max(5, dt1 * 164);
    const k = 1 - Math.exp(-Math.min(0.09, dt) * 13);
    this.vx = this.cut ? 0 : this.vx + (dx / dt1 - this.vx) * k;
    this.vy = this.cut ? 0 : this.vy + (dy / dt1 - this.vy) * k;
    this.vz = this.cut ? 0 : this.vz + (dz / dt1 - this.vz) * k;
    this.speed = Math.hypot(this.vx, this.vy, this.vz);
    this.x = eye.x; this.y = eye.y; this.z = eye.z;
    this.fx = axis.x; this.fy = axis.y; this.fz = axis.z;
    this.focal = frame.height * 0.5 * frame.proj.elements[5];
    this.serial++;
  }

  bound(o) {
    if (!o.isInstancedMesh) return 1;
    if (o.geometry.afMaxScale > 0) return o.geometry.afMaxScale;
    const data = o.instanceMatrix;
    const prev = this.scales.get(data);
    if (prev && prev.version === data.version && prev.count === o.count) return prev.max;
    const a = data.array;
    let r = 0;
    for (let i = 0; i < o.count; i++) {
      const k = i * 16;
      let total = 0;
      for (let j = 0; j < 12; j += 4) {
        const s = k + j;
        total += a[s] * a[s] + a[s + 1] * a[s + 1] + a[s + 2] * a[s + 2];
      }
      r = Math.max(r, total);
    }
    const max = Math.sqrt(r);
    this.scales.set(data, { version: data.version, count: o.count, max });
    return max;
  }

  touch(entry, o) {
    if (entry.seen !== this.serial) {
      entry.score = 1e12;
      entry.instances = 0;
      entry.pixels = 0;
      entry.seen = this.serial;
    }
    const inst = !!o.isInstancedMesh;
    if (inst && !o.boundingSphere) o.computeBoundingSphere();
    const bound = (inst ? o.boundingSphere : null) || entry.geometry.boundingSphere;
    if (!bound) return;
    const a = o.matrixWorld.elements;
    const c = bound.center;
    const x = a[0] * c.x + a[4] * c.y + a[8] * c.z + a[12] - this.x;
    const y = a[1] * c.x + a[5] * c.y + a[9] * c.z + a[13] - this.y;
    const z = a[2] * c.x + a[6] * c.y + a[10] * c.z + a[14] - this.z;
    const scale = o.matrixWorld.getMaxScaleOnAxis();
    const r = bound.radius * scale;
    this.measure(entry, x, y, z, r, scale, o, inst ? o.count : 1);
  }

  // A fixed instanced cell is already in world space at unit scale.
  // Its placement epoch invalidates the cached aggregate bounds.
  placed(entry, centre, r, maxScale, count) {
    if (entry.seen !== this.serial) {
      entry.score = 1e12;
      entry.instances = 0;
      entry.pixels = 0;
      entry.seen = this.serial;
    }
    this.measure(entry, centre.x-this.x, centre.y-this.y, centre.z-this.z, r, 1, null, count, maxScale);
  }

  measure(entry, x, y, z, r, scale, o, count, known) {
    const here = Math.max(0.1, Math.sqrt(x * x + y * y + z * z) - r);
    const depth = this.fx * x + this.fy * y + this.fz * z + r;
    const ahead = this.speed > 4 ? Math.max(0.1, Math.hypot(x - this.vx * 0.63, y - this.vy * 0.63, z - this.vz * 0.63) - r) : here;
    const dist = Math.min(here, ahead * 1.13);
    const approach = Math.max(0, (x * this.vx + y * this.vy + z * this.vz) / Math.max(0.01, here + r));
    const closest = Math.max(0.1, here - approach * 0.184);
    const pixels = entry.ranges?.length > 1 ? (scale * this.focal / closest) * (known ?? this.bound(o)) : Infinity;
    const score = ((dist + 7) * (depth > 0 ? 1 : 3.9)) / entry.class.rank;
    entry.score = Math.min(entry.score, score);
    entry.pixels = Math.max(entry.pixels, pixels);
    entry.instances += count;
  }
}

export function chooseRange(ranges, pixels, previous = 0) {
  let selected = 0;
  for (let j = 1; j < ranges.length; j++) {
    const p = ranges[j];
    const allowed = j <= previous ? 0.245 : 0.159;
    if (pixels * (p.error * 1.26 + 0.018 * p.offset) > allowed) break;
    selected = j;
  }
  return selected;
}

export function pickVictim(entries, serial, incoming) {
  let worst = -Infinity;
  let target = null;
  for (const a of entries) {
    if (a.cancel || a.busy) continue;
    const age = serial - a.seen;
    const score = age > 6 ? 5000 + age : a.score * 0.61;
    if (age < 7 && serial - a.entered < 80) continue;
    if (score > worst && score > incoming) {
      target = a;
      worst = score;
    }
  }
  return target;
}

export function pageGain(t) {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
}
