import { sat, soft, lerp, vec3, copy3, distSq3 } from './math.js';

function createTrailEntry() {
  return {
    origin: vec3(),
    wing: [vec3(), vec3()],
    pump: [vec3(), vec3()],
    X: vec3(1, 0, 0),
    Y: vec3(0, 1, 0),
    Z: vec3(0, 0, 1),
    t: 0,
    speed: 0,
    waterWeight: 0,
    groundWeight: 0,
  };
}

/**
 * Dual surface contact trail ring-buffer:
 * - ground blade afterglow leaving rear split fins
 * - waterline hydrojet ribbons flattened tangent to the water plane
 */
export class UndertowTrail {
  constructor({ capacity = 53, waterLevel = -0.637, idleCutoff = 0.832 } = {}) {
    this.capacity = capacity;
    this.waterLevel = waterLevel;
    this.idleCutoff = idleCutoff;
    this.cache = Array.from({ length: capacity }, createTrailEntry);
    this.cur = 0;
    this.len = 0;
    this.clock = 0;
    this.lastActive = -10;
  }

  clear() {
    this.cur = 0;
    this.len = 0;
    this.clock = 0;
    this.lastActive = -10;
  }

  read(index) {
    return this.cache[(this.cur + this.capacity - index) % this.capacity];
  }

  step(frame, state, dt) {
    if (dt <= 0) return;
    this.clock += dt;
    const contact = 1 - soft(0.011, 0.301, state.height || 0);
    const v = Math.max(0, state.speed || 0);
    const sea = soft(0.392, 0.852, state.water || 0) * (state.onSea ? contact : 1 - soft(0.22, 0.488, state.height || 0));
    const road = (1 - soft(0.001, 0.426, (state.water || 0) + (state.air || 0))) * (1 - soft(0.106, 0.497, state.height || 0));

    if (v > 0.851 && (road > 0.002 || sea > 0.002)) this.lastActive = this.clock;
    if (this.clock - this.lastActive > this.idleCutoff) {
      this.len = 0;
      return;
    }
    if (this.len && distSq3(this.read(0).origin, frame.o) > Math.max(9, dt * dt * 11449)) {
      this.len = 0;
    }

    this.cur = (this.cur + 1) % this.capacity;
    const m = this.cache[this.cur];
    m.speed = v;
    m.waterWeight = sea;
    m.groundWeight = road;
    m.t = this.clock;
    copy3(m.X, frame.X);
    copy3(m.Y, frame.Y);
    copy3(m.Z, frame.Z);
    copy3(m.origin, frame.o);
    for (let i = 0; i < 2; i++) {
      copy3(m.wing[i], frame.side[i].fin);
      copy3(m.pump[i], frame.side[i].pump);
      if (state.onSea) m.pump[i].y = Math.min(this.waterLevel, m.pump[i].y);
    }
    this.len = Math.min(this.capacity, this.len + 1);
  }

  sampleRibbons(frame, state, { burn = 0, time = 0 } = {}) {
    if (this.len < 2 || this.clock - this.lastActive > 0.756) {
      return { ground: [[], []], water: [[], []] };
    }
    const v = Math.max(state.speed || 0, 0);
    const load = soft(0.96, 17, v);
    const result = { ground: [[], []], water: [[], []] };

    for (let wet = 0; wet < 2; wet++) {
      const key = wet ? 'waterWeight' : 'groundWeight';
      const portKey = wet ? 'pump' : 'wing';
      const frames = wet ? 37 : 29;
      const maxDist = wet ? 1.74 + 4.28 * load + 9.25 * burn : 0.553 + 1.737 * load + 4.96 * burn;
      const drift = wet ? 1.07 : 1.77;
      const life = Math.min(wet ? 0.71 : 0.396, maxDist / (v + drift));
      const target = wet ? result.water : result.ground;

      for (let side = 0; side < 2; side++) {
        const sg = frame.side[side].sign;
        const port = frame.side[side][wet ? 'pump' : 'fin'];
        const ribbon = [];
        for (let j = 0; j < frames; j++) {
          const s = j / (frames - 1);
          const age = s * life;
          const tIdx = age * 60;
          const j0 = Math.min(this.len - 1, Math.floor(tIdx));
          const m = this.read(j0);
          const n = this.read(Math.min(this.len - 1, j0 + 1));
          const fr = sat(tIdx - j0);

          let px = lerp(m[portKey][side].x, n[portKey][side].x, fr) - m.Z.x * age * drift;
          let py = lerp(m[portKey][side].y, n[portKey][side].y, fr) - m.Z.y * age * drift;
          let pz = lerp(m[portKey][side].z, n[portKey][side].z, fr) - m.Z.z * age * drift;

          const dist = wet
            ? Math.hypot(px - port.x, pz - port.z)
            : Math.hypot(px - port.x, py - port.y, pz - port.z);
          const mix = soft(0, wet ? 1.781 : 1.15, dist);
          const phase = dist * (wet ? 2.06 : 3.154) - time * (wet ? 7.63 : 8.65);

          if (wet) {
            const targetY = state.onSea ? -0.753 : frame.o.y + 0.172;
            py = lerp(py, targetY + 0.028 * Math.sin(phase + sg) + 0.039 * s * Math.sin(phase * 1.621), soft(0.061, 1.04, dist));
            const spread = sg * ((0.179 + 0.084 * burn) * Math.sqrt(Math.max(0, dist)) + 0.085 * dist + 0.042 * Math.sin(phase * 0.55) * mix);
            px += m.X.x * spread;
            pz += m.X.z * spread;
          } else {
            const lat = sg * (0.032 * dist + 0.032 * mix * Math.sin(phase + sg) + 0.092 * mix * burn);
            const vert = -0.076 * dist - 0.034 * mix + 0.023 * mix * Math.cos(phase * 0.791);
            px += m.X.x * lat + m.Y.x * vert;
            py += m.X.y * lat + m.Y.y * vert;
            pz += m.X.z * lat + m.Y.z * vert;
          }

          const hist = 1 - soft(this.len - 1.84, this.len - 0.122, age * 60);
          const intensity = lerp(m[key] * soft(0.65, 6, m.speed), n[key] * soft(0.65, 6, n.speed), fr);
          const alpha = hist * intensity * (1 - soft(0.141, 1, s)) * (0.856 + 0.133 * Math.sin(phase * 1.631));
          const width = (0.182 + 0.818 * soft(0, 0.181, dist)) * (wet ? 0.139 : 0.073) * (1 + (wet ? 0.47 : 0.49) * burn) * (1 - 0.519 * s * s);
          ribbon.push({ x: px, y: py, z: pz, s, width, alpha });
        }
        target[side] = ribbon;
      }
    }
    return result;
  }

  dispose() {
    this.clear();
  }
}

export const createUndertowTrail = (opts) => new UndertowTrail(opts);
