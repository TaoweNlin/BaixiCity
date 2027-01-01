export {createTrafficKernel} from './traffic-kernel.js';

// Rows are interleaved for moving queries. The first station is duplicated
// once at the wrap, so both endpoints are adjacent even on the final bend.
// Keep f64 throughout: replacing a heading, speed limit or road grade by an
// f32 approximation can change junction ownership several seconds later.
const TAU = Math.PI * 2;
export class TrafficRibbon {
  constructor(path) {
    const {length, step, size, x, z, heading, curvature, safe, gradeSamples} = path;
    const {rise, pitch, roll} = gradeSamples ?? {};
    if (!Number.isInteger(size) || size < 1 || !Number.isFinite(length) || length <= 0 ||
        !Number.isFinite(step) || step <= 0 ||
        [x,z,heading,curvature,safe,rise,pitch,roll].some(a => !a || a.length !== size)) {
      throw TypeError('A traffic ribbon requires equal-length periodic station channels');
    }
    const data = new Float64Array((size + 1) * 8);
    for (let i = 0, ptr = 0; i < size; i++, ptr += 8) {
      data[ptr] = x[i]; data[ptr + 1] = z[i];
      data[ptr + 2] = heading[i]; data[ptr + 3] = rise[i];
      data[ptr + 4] = curvature[i]; data[ptr + 5] = safe[i];
      data[ptr + 6] = pitch[i]; data[ptr + 7] = roll[i];
    }
    data.copyWithin(size * 8, 0, 8);
    this.length = length;
    this.step = step;
    this.last = size - 1;
    this.data = data;
  }

  sample(s, out, pose = true) {
    const f = (s >= 0 && s < this.length ? s : s - this.length * Math.floor(s / this.length)) / this.step;
    const i = Math.min(this.last, Math.floor(f)), u = f - i, k = i * 8, a = this.data;
    out.x = a[k] + (a[k + 8] - a[k]) * u;
    out.z = a[k + 1] + (a[k + 9] - a[k + 1]) * u;
    const heading = a[k + 2], delta = a[k + 10] - heading;
    out.yaw = heading + (delta > Math.PI ? delta - TAU : delta < -Math.PI ? delta + TAU : delta) * u;
    out.y = a[k + 3] + (a[k + 11] - a[k + 3]) * u;
    if (pose) {
      out.k = a[k + 4] + (a[k + 12] - a[k + 4]) * u;
      out.cap = a[k + 5] + (a[k + 13] - a[k + 5]) * u;
      out.pitch = a[k + 6] + (a[k + 14] - a[k + 6]) * u;
      out.roll = a[k + 7] + (a[k + 15] - a[k + 7]) * u;
    }
    return out;
  }
}

// Stable one-based linked lists in a bounded hash table. Every vehicle is
// inserted once, in lane order. A masked bucket may contain other cell keys;
// compare keys[token] before testing a candidate. No cell objects survive
// a move to a new district and no per-tick arrays are allocated.
export class TrafficIndex {
  constructor(capacity) {
    if (!Number.isSafeInteger(capacity) || capacity < 0) throw RangeError('Invalid traffic capacity');
    const buckets = 2 ** Math.ceil(Math.log2(Math.max(32, capacity * 8)));
    this.mask = buckets - 1;
    this.head = new Uint32Array(buckets);
    this.tail = new Uint32Array(buckets);
    this.next = new Uint32Array(capacity + 1);
    this.keys = new Int32Array(capacity + 1);
    this.last = -1;
  }
  clear() {
    this.head.fill(0);
    this.last = -1;
  }
  insert(key, index) {
    if ((key | 0) !== key || !Number.isInteger(index) || index <= this.last || index + 1 >= this.next.length) {
      throw RangeError('Traffic entries require signed cell keys and ascending in-range indices');
    }
    this.last = index;
    const slot = (key ^ (key >>> 8)) & this.mask, token = index + 1;
    if (this.head[slot]) this.next[this.tail[slot]] = token;
    else this.head[slot] = token;
    this.keys[token] = key;
    this.next[token] = 0;
    this.tail[slot] = token;
  }
  first(key) {
    return this.head[(key ^ (key >>> 8)) & this.mask];
  }
}
