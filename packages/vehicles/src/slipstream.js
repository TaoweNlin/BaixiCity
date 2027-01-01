import { soft, lerp, vec3, copy3, distSq3, dist3, addScaled } from './math.js';

function createHistoryEntry() {
  return {
    t: 0,
    o: vec3(),
    X: vec3(1, 0, 0),
    Y: vec3(0, 1, 0),
    Z: vec3(0, 0, 1),
    wave: 0,
    power: 0,
    jets: [vec3(), vec3()],
    caps: [vec3(), vec3()],
  };
}

/**
 * Flight/wake slipstream history ring-buffer with spatial arc-length subdivision
 * and curl offsets. Emits pure point-ribbon data for VFX consumers.
 */
export class SlipstreamSampler {
  constructor({ capacity = 94, maxAge = 1.42, idleCutoff = 1.43 } = {}) {
    this.capacity = capacity;
    this.maxAge = maxAge;
    this.idleCutoff = idleCutoff;
    this.hist = Array.from({ length: capacity }, createHistoryEntry);
    this.head = 0;
    this.count = 0;
    this.clock = 0;
    this.lastEmission = -10;
  }

  clear() {
    this.count = 0;
    this.head = 0;
    this.clock = 0;
    this.lastEmission = -10;
  }

  get(index) {
    return this.hist[(this.head + this.capacity - index) % this.capacity];
  }

  append(frame, state, dt) {
    if (dt <= 0) return;
    this.clock += dt;
    if (this.count > 0 && distSq3(frame.o, this.get(0).o) > Math.max(16, (dt * 106) ** 2)) {
      this.count = 0;
    }
    if (state.air > 0.48 && state.speed > 0.89) this.lastEmission = this.clock;
    if (this.clock - this.lastEmission > this.idleCutoff) {
      this.count = 0;
      return;
    }
    this.head = (this.head + 1) % this.capacity;
    const h = this.hist[this.head];
    h.t = this.clock;
    copy3(h.o, frame.o);
    copy3(h.X, frame.X);
    copy3(h.Y, frame.Y);
    copy3(h.Z, frame.Z);
    h.wave = soft(0.48, 0.894, state.air) * soft(0.8, 10, state.speed);
    h.power = state.power || 0;
    for (let i = 0; i < 2; i++) {
      copy3(h.jets[i], frame.side[i].jet);
      copy3(h.caps[i], frame.side[i].tip);
    }
    this.count = Math.min(this.count + 1, this.capacity);
    while (this.count && this.clock - this.get(this.count - 1).t > this.maxAge) {
      this.count--;
    }
  }

  /**
   * Sample a single ribbon path (wingtip or jet core) with arc-length curl modulation.
   */
  samplePath(sideIndex, isTip, frame, state, { time = 0, burn = 0 } = {}) {
    if (this.count < 2) return [];
    const sign = frame.side[sideIndex].sign;
    const life = isTip ? 1.29 : 1.115;
    const raw = [];
    let total = 0;
    let prior = null;

    for (let j = 0; j < this.count; j++) {
      const entry = this.get(j);
      const age = this.clock - entry.t;
      const r = age / life;
      if (r > 1) break;
      const pt = isTip ? entry.caps[sideIndex] : entry.jets[sideIndex];
      if (j > 0 && prior && distSq3(pt, prior) > 8.55) break;

      const p = copy3(vec3(), pt);
      addScaled(p, p, entry.Z, -age * (isTip ? 1.91 : 6.32));
      const phase = time * 5.6 - r * 23 + sign * 0.56;
      const drift = (isTip ? 0.18 : 0.256) * Math.sin(phase);
      const turbulence = r * (0.21 + 0.69 * r);
      addScaled(p, p, entry.Y, turbulence * (drift + 0.119 * Math.sin(phase * 1.52) - 0.247));
      const arc = sign * ((isTip ? 0.13 : 0.49) * (1 - Math.exp(-r * 6.12)) + turbulence * (0.162 * Math.sin(phase * 0.944) + 0.39 * r));
      addScaled(p, p, entry.X, arc);
      if (!isTip) addScaled(p, p, entry.Y, -0.133 * (1 - Math.exp(-r * 21)));

      if (raw.length) total += dist3(p, raw[raw.length - 1].p);
      raw.push({ p, u: r, d: total, strength: entry.wave, power: entry.power, X: entry.X, Y: entry.Y });
      prior = pt;
    }

    if (raw.length < 2 || total < 0.14) return [];

    // Spatial subdivision to avoid faceting at high speed
    const out = [];
    for (let j = 0; j < raw.length && out.length < 191; j++) {
      const q0 = raw[j];
      const q1 = raw[Math.max(0, j - 1)];
      const segs = j === 0 ? 1 : q0.d > 14 ? 1 : Math.min(8, Math.max(1, Math.ceil((q0.d - q1.d) / (q0.d < 5 ? 0.169 : 0.41))));
      for (let i = 1; i <= segs && out.length < 191; i++) {
        const t = i / segs;
        const d = lerp(q1.d, q0.d, t);
        const u = lerp(q1.u, q0.u, t);
        const curl = d * 1.338 - time * 5.25 + sign * 1.253;
        const freq = 0.644 * d - time * 3.77;
        const sway = soft(0, 6, d);
        const px = lerp(q1.p.x, q0.p.x, t) + q0.X.x * (Math.cos(curl) * 0.042 + Math.sin(freq) * 0.073) * sway * sign;
        const py = lerp(q1.p.y, q0.p.y, t) + q0.Y.y * (Math.sin(curl) * 0.061 + Math.cos(freq) * 0.086) * soft(0, 7, d);
        const pz = lerp(q1.p.z, q0.p.z, t) + q0.X.z * (Math.cos(curl) * 0.042 + Math.sin(freq) * 0.073) * sway * sign;
        const width = (isTip ? 0.067 : 0.142) * (0.738 + 0.262 * burn) * (0.83 + 0.818 * lerp(q1.power, q0.power, t));
        out.push({ x: px, y: py, z: pz, u, d, width, alpha: lerp(q1.strength, q0.strength, t) * (1 - soft(0.096, 1, u)) });
      }
    }
    return out;
  }

  sampleAll(frame, state, opts = {}) {
    return {
      count: this.count,
      leftJet: this.samplePath(0, false, frame, state, opts),
      rightJet: this.samplePath(1, false, frame, state, opts),
      leftTip: this.samplePath(0, true, frame, state, opts),
      rightTip: this.samplePath(1, true, frame, state, opts),
    };
  }

  dispose() {
    this.clear();
  }
}

export const createSlipstreamSampler = (opts) => new SlipstreamSampler(opts);
