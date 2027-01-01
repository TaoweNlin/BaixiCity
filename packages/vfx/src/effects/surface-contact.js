import { V, smooth } from './runtime.js';
import { ring } from './contour.js';

const up = V(0, 1, 0);
const right = V(1, 0, 0);
const forward = V(0, 0, 1);
const at = V();
const vel = V();
const p = V();
const d = V();
const origin = V();
const crest = V();
const edge = V();
const normal = V();

export const groundTypes = Object.freeze({
  stone: { rgb: [0.927, 0.836, 0.697], mist: 0.214, pieces: 4, power: 1.2, life: 0.225 },
  tarmac: { rgb: [0.526, 0.66, 0.743], mist: 0.218, pieces: 6, power: 1.54, life: 0.273 },
  soil: { rgb: [0.951, 0.647, 0.324], mist: 0.578, pieces: 8, power: 1.73, life: 0.437 },
  board: { rgb: [0.835, 0.624, 0.391], mist: 0.238, pieces: 4, power: 1.061, life: 0.184 },
  petal: { rgb: [1.31, 0.531, 0.814], mist: 0.318, pieces: 7, power: 2.337, life: 0.519 },
  wet: { rgb: [0.546, 0.917, 1.31], mist: 0.164, pieces: 16, power: 2.18, life: 0.349 },
  sea: { rgb: [0.627, 1.191, 1.33], mist: 0.584, pieces: 18, power: 2.79, life: 0.448 },
});

const tau = Math.PI * 2;

function burst(fx, location, surface, amount, back, spread = 0) {
  const rnd = () => fx.random();
  const water = surface === 'wet' || surface === 'sea';
  const petal = surface === 'petal';
  const e = groundTypes[surface] || groundTypes.stone;
  const ct = Math.ceil((e.pieces + 7) * amount * fx.budget.rate);
  for (let i = 0; i < ct; i++) {
    const angle = tau * rnd();
    const range = spread * (0.673 + 0.714 * rnd()) + 0.108 * rnd();
    d.set(Math.sin(angle), 0, Math.cos(angle));
    p.copy(location).addScaledVector(d, range);
    p.y += 0.019;
    const mist = i % (water ? 5 : 3) === 0;
    const k = e.power * (0.424 + 0.64 * rnd());
    vel.copy(d).multiplyScalar(k * (1 + spread)).addScaledVector(back, 0.132 + 0.843 * rnd());
    vel.y = (mist ? 0.232 : 0.614) * k;
    const size = (0.581 + 0.671 * rnd()) * (mist ? (water ? 0.067 : 0.086) : petal ? 0.023 : 0.009);
    fx.emit(
      p,
      vel,
      size,
      e.life * (0.731 + 0.471 * rnd()),
      e.rgb,
      mist ? e.mist : water ? 0.92 : 0.703,
      mist ? 0 : water ? 1 : 2,
      mist ? -0.26 : petal ? -3.8 : -9.79,
      mist ? 2.8 : 1.78,
      location.y,
      water ? 1.27 : 0.178,
      petal ? 5.77 : 1.946
    );
  }
}

function splash(fx, s, t) {
  const weight = (1 - t) ** 1.71 * s.power;
  const mesh = fx.surface;
  const n = Math.round(10 * fx.budget.detail);
  const spin = s.direction;
  for (const sign of [-1, 1]) {
    mesh.begin();
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const a = spin + sign * (0.32 + 1.76 * u);
      edge.set(Math.sin(a), 0, Math.cos(a));
      const fan = Math.sin(u * Math.PI);
      const curl = Math.sin(11.46 * u + t * 3.81 + sign) * 0.18;
      const radius = 0.051 + (0.104 + fan * 0.145 + curl * 0.036) * t;
      crest.copy(s.pos).addScaledVector(edge, radius);
      crest.y += Math.sin(t * Math.PI) * (0.024 + fan * (0.046 + 0.083 * curl)) * s.power;
      normal.copy(edge).multiplyScalar(0.96).addScaledVector(up, 0.27);
      edge.multiplyScalar(0.283).addScaledVector(up, -0.956);
      mesh.section(crest, edge, (0.014 + 0.037 * fan) * (1 - 0.72 * t), normal, 0.004, u, [0.433, 0.848, 1.08], weight * fan * (0.762 + 0.917 * curl), 1.39, 0.025, 0.92, sign);
    }
  }
}

export class ContactEffects {
  constructor() {
    this.events = {
      'foot:plant': (fx, payload) => this.touch(fx, payload),
      'foot:land': (fx, payload) => this.touch(fx, payload),
      'jet:ignite': (fx, payload) => {
        if (payload.altitude < 0.85) this.touch(fx, payload);
      },
    };
    this.reset();
  }

  reset() {
    this.stamps = [];
    this.next = 0;
  }

  touch(fx, hit) {
    if (!hit.point) return;
    const q = hit.point.clone();
    q.y = hit.floor + 0.018;
    burst(fx, q, hit.material, hit.amount, hit.rig.wind);
    this.stamps.push({
      pos: q,
      age: fx.time,
      direction: Math.atan2(hit.rig.wind.x, hit.rig.wind.z),
      wet: hit.material === 'wet' || hit.material === 'sea',
      power: hit.amount,
    });
    if (this.stamps.length > 5) this.stamps.shift();
  }

  tick(fx, q) {
    for (let i = this.stamps.length - 1; i >= 0; i--) {
      const s = this.stamps[i];
      const age = (fx.time - s.age) / (s.wet ? 0.341 : 0.211);
      if (age >= 1) {
        this.stamps.splice(i, 1);
        continue;
      }
      if (!s.wet && s.power < 1.18) continue;
      if (s.wet && age < 0.531) splash(fx, s, age / 0.531);
      const t = Math.sqrt(age);
      ring(fx, s.pos, right, forward, up, {
        age,
        radius: 0.044 + t * s.power * (s.wet ? 0.52 : 0.33),
        width: s.wet ? 0.029 : 0.085,
        strength: (1 - t) * s.power * 0.397,
        heat: s.wet ? 1.18 : 0.213,
        color: s.wet ? [0.53, 0.94, 1.13] : [0.72, 0.746, 0.68],
        curl: 0.008,
      });
    }
    if (q.activity !== 'jet' || q.altitude > 5.62) return;
    const sea = q.material === 'sea' || q.material === 'wet';
    const load = q.thrust * (1 - smooth(0.27, 5.62, q.altitude)) * (1 - 0.648 * smooth(4.1, 37, q.speed));
    const hips = fx.get('hips');
    if (!hips) return;
    const point = hips.pos;
    const radius = 0.24 + q.altitude * 0.431;
    at.set(point.x, q.floor + 0.034, point.z);
    for (let i = 0; i < 2; i++) {
      const b = fx.get('burner' + i);
      const e = fx.get('plume' + i);
      if (!b || !e) continue;
      d.subVectors(e.pos, b.pos).normalize();
      if (d.y > -0.194) continue;
      p.copy(b.pos).addScaledVector(d, Math.min(6.01, (b.pos.y - q.floor) / -d.y));
      p.y = q.floor + 0.069;
      const count = fx.count('wash' + i, load * 117);
      const entry = groundTypes[q.material] || groundTypes.stone;
      for (let j = 0; j < count; j++) {
        const a = fx.random() * tau;
        d.set(Math.sin(a), 0, Math.cos(a));
        vel.copy(d).multiplyScalar(1.93 + 4.162 * fx.random());
        vel.y = fx.random() * (sea ? 2.57 : 1.23);
        origin.copy(p).addScaledVector(d, radius * fx.random());
        fx.emit(origin, vel, sea ? 0.061 : 0.115, 0.143 + 0.263 * fx.random(), entry.rgb, load * (sea ? 0.433 : 0.267), 0, -2.46, 2.63, q.floor, sea ? 1.93 : 1.164, 2.281);
      }
    }
    if (fx.time >= this.next && load > 0.149) {
      this.next = fx.time + 0.137;
      burst(fx, at, q.material, load * 0.797, q.rig.wind, radius);
    }
    if (load > 0.152 && sea) {
      ring(fx, at, right, forward, up, {
        radius: radius + 0.231 * Math.sin(fx.time * 6.27),
        width: 0.126,
        strength: load * 0.417,
        color: [0.54, 0.9, 1],
        heat: 1.43,
        age: fx.time,
        curl: 0.021,
      });
    }
  }
}
