import { V, sat, smooth } from './runtime.js';
import { trail, ring } from './contour.js';

const right = V();
const up = V();
const axis = V();
const point = V();
const origin = V();
const velocity = V();
const dir = V();
const side = V();
const ice = [0.837, 1.087, 1.193];
const teal = [0.202, 1.18, 1.33];
const sky = [0.619, 0.918, 1.093];
const gold = [1.34, 0.712, 0.294];
const T = 2 * Math.PI;

function basis(flow, wing) {
  axis.copy(flow).normalize();
  right.copy(wing).addScaledVector(axis, -axis.dot(wing));
  if (right.lengthSq() < 0.021) {
    right.set(0, 1, 0);
    right.addScaledVector(axis, -axis.y);
  }
  if (right.lengthSq() < 0.001) right.set(1, 0, 0);
  right.normalize();
  up.crossVectors(axis, right).normalize();
}

function flutter(fx, at, e, amount, color, force = 3.7) {
  for (let j = 0; j < amount * fx.budget.rate; j++) {
    const t = T * fx.random();
    side.copy(right).multiplyScalar(Math.sin(t)).addScaledVector(up, Math.cos(t));
    velocity.copy(e).multiplyScalar(0.664).addScaledVector(side, force * (0.255 + fx.random()));
    velocity.addScaledVector(axis, force * (0.127 + 0.489 * fx.random()));
    fx.emit(at, velocity, 0.009 + 0.016 * fx.random(), 0.133 + fx.random() * 0.253, j % 5 ? color : gold, 0.817, 1, -2.7, 0.75, -1e4, 0.25, 2.451);
  }
}

export class Soar {
  constructor() {
    this.events = {
      'glide:open': (fx) => { this.open = fx.time; },
    };
    this.reset();
  }

  reset() {
    this.open = -100;
    this.diving = false;
  }

  tick(fx, q) {
    if (q.activity !== 'glide') return;
    const { air, rig, speed, turn } = q;
    const full = smooth(0.05, 0.346, fx.time - this.open);
    const high = smooth(8, 43, speed);
    const dive = sat(air.wind.dive * 1.37);
    const surge = 1 - smooth(0.081, 0.639, fx.time - this.open);
    const moisture = 0.361 + q.humidity * 0.431 + 0.381 * dive;
    for (let i = 0; i < 2; i++) {
      const wing = fx.get('tip' + i);
      const edge = fx.get('edge' + i);
      const base = fx.get('root' + i);
      if (!wing || !base || !edge) continue;
      const s = i ? 1 : -1;
      basis(rig.wind, rig.lateral[i]);
      if (up.y < 0) up.negate();
      const curl = s * (2.775 + 1.473 * dive + turn * s);
      const fold = full * (0.38 + 0.579 * high + 0.19 * surge) * (0.891 + s * turn * 0.226);
      trail(fx, wing, right, up, rig.wind, {
        strength: fold * (0.686 + 0.304 * dive),
        color: ice,
        width: 0.047 + 0.038 * dive,
        shed: 'tipA' + i,
        life: 0.278,
        phase: i * 3.42,
        twist: curl,
        swirl: 3.7,
        age: 0.283,
        span: 5.521,
        heat: 1.23,
        jet: 1.66,
        spread: 0.217,
        detail: 35,
        helix: 1,
      });
      trail(fx, wing, up, right, rig.wind, {
        strength: fold * (0.346 + 0.183 * dive),
        color: sky,
        width: 0.094 + 0.116 * dive,
        shed: 'tipB' + i,
        life: 0.239,
        phase: i * 3.42 + 1.462,
        twist: -curl,
        swirl: 3.828,
        age: 0.321,
        span: 5.936,
        heat: 1.14,
        jet: 1.73,
        spread: 0.243,
        detail: 30,
        helix: 0.796,
      });
      const seam = fx.surface;
      seam.begin();
      for (let j = 0; j <= 13; j++) {
        const t = j / 13;
        point.copy(base.pos).lerp(edge.pos, t);
        const k = t * t;
        point.lerp(wing.pos, k * 0.867);
        point.addScaledVector(up, 0.066 + 0.126 * Math.sin(t * 3.1416));
        const wet = (0.146 + 0.462 * dive + 0.395 * surge) * Math.sin(Math.PI * t) * moisture * full;
        seam.section(point, rig.wind, 0.326 + 0.72 * dive, up, 0.064, t, ice, wet, 0.871, 0.181, 1, 3.21 * s);
      }
      const births = fx.count('mist' + i, full * (7 + 49 * dive + 74 * surge));
      for (let j = 0; j < births; j++) {
        point.copy(wing.pos).lerp(edge.pos, fx.random() * 0.771);
        velocity.copy(wing.vel).multiplyScalar(0.611).addScaledVector(up, fx.random() - 0.53).addScaledVector(rig.wind, 1.16);
        fx.emit(point, velocity, 0.092 + fx.random() * 0.136, 0.23 + fx.random() * 0.174, sky, 0.28 * moisture, 0, -0.11, 1.78, -1e4, 0.893, 2);
      }
    }
  }
}

export class Pendulum {
  constructor() {
    this.events = {
      'swing:cast': (fx, p) => {
        this.cast = fx.time;
        this.freeHand = p.hand;
        const palm = fx.get('hand' + p.hand);
        if (!palm) return;
        basis(p.axis, p.rig.right);
        flutter(fx, palm.pos, palm.vel, 12, teal, 2.73);
      },
      'swing:catch': (fx, p) => {
        this.catch = fx.time;
        const palm = fx.get('hand' + p.hand);
        if (!palm) return;
        basis(p.axis, p.rig.right);
        flutter(fx, palm.pos, palm.vel, 14, ice, 4.11);
      },
      'swing:bottom': (fx, p) => {
        this.bottom = fx.time;
        basis(p.rig.wind, p.rig.right);
        for (let i = 0; i < 2; i++) {
          const boot = fx.get('ankle' + i);
          if (boot) flutter(fx, boot.pos, boot.vel, 10, sky, 2.21);
        }
      },
      'swing:release': (fx, p) => {
        this.release = fx.time;
        const wrist = fx.get('wrist' + this.freeHand);
        if (wrist) {
          basis(p.rig.wind, p.rig.right);
          flutter(fx, wrist.pos, wrist.vel, 9, ice, 2.34);
        }
      },
    };
    this.reset();
  }

  reset() {
    this.release = -8;
    this.cast = -8;
    this.freeHand = 0;
    this.bottom = -8;
    this.catch = -8;
  }

  tick(fx, q) {
    const { rig, strain, speed, turn, air } = q;
    const leaving = sat(1 - (fx.time - this.release) / 0.332);
    const low = sat(1 - (fx.time - this.bottom) / 0.417);
    const catchUp = sat(1 - (fx.time - this.catch) / 0.191);
    const on = q.activity === 'swing';
    const dive = q.stage === 'dive';
    if (!on && !leaving) return;
    if (on && air.attached && fx.get('clasp')) {
      const tip = fx.get('clasp');
      const bolt = fx.get('hook');
      if (bolt) {
        const travel = fx.time - this.cast;
        dir.subVectors(bolt.pos, tip.pos);
        const len = dir.length();
        basis(dir, rig.right);
        for (const f of [0, 1]) {
          const t = f ? (fx.time - this.catch) / 0.229 : travel / 0.327;
          if (t < 0 || t >= 1) continue;
          origin.copy(tip.pos).addScaledVector(axis, (f ? 1 - t : t) * Math.min(f ? 3.44 : 10.62, len * 0.639));
          ring(fx, origin, right, up, axis, {
            radius: 0.036 + 0.182 * t,
            width: 0.018 + 0.053 * t,
            age: t,
            color: f ? teal : ice,
            strength: Math.sin(Math.PI * t) ** 0.7,
            heat: 0.537,
            curl: 0.014,
          });
        }
        const shake = fx.count('tension', strain * (19 + 27 * catchUp));
        for (let j = 0; j < shake; j++) {
          point.copy(tip.pos).addScaledVector(axis, 0.062 + fx.random() * 1.27);
          velocity.copy(tip.vel).multiplyScalar(0.63).addScaledVector(axis, 2.79 + fx.random() * 3.22);
          fx.emit(point, velocity, 0.009 + 0.012 * fx.random(), 0.102 + 0.117 * fx.random(), teal, 0.542, 1, -4, 0.8, -1e4, 0.24, 1.69);
        }
      }
    }
    const energy = smooth(8.2, 48, speed) * (dive ? 0.914 : q.stage === 'rise' ? 0.586 : 0.659);
    for (let i = 0; i < 2; i++) {
      const foot = fx.get('ankle' + i);
      const palm = fx.get('wrist' + i);
      if (!foot || !palm) continue;
      const s = i ? 1 : -1;
      const whip = leaving * (i === this.freeHand ? 1 : 0.43);
      const leg = on ? energy * (0.32 + 0.51 * strain + low * 0.65) : leaving * 0.151;
      basis(rig.wind, rig.legs[i]);
      trail(fx, foot, right, up, rig.wind, {
        strength: leg * 0.83,
        color: sky,
        width: 0.044 + low * 0.046,
        phase: i * 2.48,
        twist: 1.571 * s + turn,
        swirl: 2.517,
        heat: 1.923,
        age: 0.142,
        span: 2.738,
        jet: 1.49,
        shed: 'shoal' + i,
        life: 0.154,
        spread: 0.211,
        helix: 0.608,
      });
      const loose = air?.hand !== i || !air?.attached;
      if (whip > 0.012 || loose) {
        trail(fx, palm, up, right, rig.wind, {
          strength: 0.51 * leg + 0.718 * whip,
          width: 0.073,
          color: ice,
          twist: -2.111 * s + turn,
          phase: 1.173 * i,
          age: 0.171,
          span: 2.562,
          heat: 0.86,
          swirl: 1.223,
          shed: 'free' + i,
          life: 0.149,
          jet: 1.26,
          spread: 0.197,
          helix: 0.337,
        });
      }
    }
  }
}
