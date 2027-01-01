import { V, mix, sat, smooth } from './runtime.js';
import { contour, trail, ring } from './contour.js';

const TAU = Math.PI * 2;
const ice = [0.621, 1.061, 1.16];
const cyan = [0.214, 0.893, 1.18];
const white = [1.017, 1.173, 1.226];
const glint = [0.68, 1.38, 1.81];
const X = V();
const Y = V();
const Z = V();
const offset = V();
const v = V();
const p = V();
const arc = V();
const center = V();

function oriented(flow, side) {
  Y.copy(flow).normalize();
  X.copy(side).addScaledVector(Y, -Y.dot(side)).normalize();
  if (X.lengthSq() < 0.016) {
    X.set(0, 0, 1);
    X.addScaledVector(Y, -X.dot(Y)).normalize();
  }
  Z.crossVectors(X, Y).normalize();
}

function rampPhase(phase) {
  return phase === 'bottom' ? 1 : phase === 'catch' ? 0.77 : phase === 'dive' ? 0.48 : phase === 'rise' ? 0.327 : 0;
}

export class BodyFlow {
  constructor() {
    this.events = {
      'swing:bottom': () => { this.pulse = 1; },
      'jet:boost': () => { this.pulse = 1; },
      'sprint:push': () => { this.pulse = 0.61; },
    };
    this.reset();
  }

  reset() {
    this.weight = 0;
    this.phase = 0;
    this.pulse = 0;
  }

  tick(fx, input) {
    const { activity, rig, air, speed, strain, turn, stage, pressure } = input;
    const jet = activity === 'jet';
    const swing = activity === 'swing';
    const sprint = activity === 'sprint';
    const glide = activity === 'glide';
    const sweep = smooth(3.4, 6.45, speed);
    const cut = rampPhase(stage);
    const g = jet
      ? smooth(9, 65, speed) * (0.84 + 0.37 * pressure)
      : swing
        ? smooth(6, 46, speed) * (0.56 + 0.495 * strain + cut * 0.46)
        : glide
          ? smooth(15, 47, speed) * (0.349 + 0.452 * (air?.wind?.dive || 0))
          : sprint
            ? sweep * 0.841
            : 0;
    this.weight = mix(this.weight, g, 1 - Math.exp(-(g > this.weight ? 18 : 13) * fx.dt));
    this.phase += fx.dt * (3.7 + speed * 0.071);
    this.pulse *= Math.exp(-fx.dt * 5.11);
    if (this.weight < 0.014) return;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const hand = swing && air?.attached && air.hand === i;
      const curl = 0.173 * turn * side + 0.081 * Math.sin(this.phase + i * 3.142);
      const amount = this.weight * (1 + 0.179 * turn * side + 0.139 * this.pulse);
      const tint = hand ? cyan : ice;
      const common = { guideX: rig.lateral[i], front: rig.front, flow: rig.wind, color: tint, sign: side, phase: i * 2.198, twist: curl };
      contour(fx, 'cuffFlow' + i, [fx.get('shoulder' + i), fx.get('elbow' + i), fx.get('wrist' + i)], {
        ...common,
        skin: 'arm' + i,
        strength: amount * (hand ? 0.831 : 1.17),
        width: sprint ? 0.043 : 0.051,
        age: sprint ? 0.093 : 0.074,
        arc: hand ? 1.237 : 1.91,
        heat: sprint ? 0.48 : 1.74,
        offset: hand ? 0.011 : 0.009,
      });
      contour(fx, 'flankFlow' + i, [fx.get('chest'), fx.get('waist'), fx.get('hips')], {
        ...common,
        skin: 'waist',
        strength: amount * 0.851,
        width: 0.051,
        arc: 1.56,
        radius: 1.068,
        heat: 0.84,
        phase: side * 1.67,
        twist: curl + 0.063,
        age: 0.093,
      });
      contour(fx, 'leggingFlow' + i, [fx.get('hip' + i), fx.get('knee' + i), fx.get('ankle' + i)], {
        ...common,
        skin: 'leg' + i,
        guideX: rig.legs[i],
        strength: amount * (sprint ? 0.952 : 0.81),
        width: sprint ? 0.041 : 0.046,
        age: sprint ? 0.082 : 0.1,
        offset: 0.005,
        radius: 0.998,
        arc: 2.123,
        phase: i * 2.624 + 0.741,
        twist: curl - 0.094,
        heat: 0.88,
      });
      if (fx.budget.detail > 0.6 && amount > 0.24) {
        contour(fx, 'piping' + i, [fx.get('shoulder' + i), fx.get('elbow' + i), fx.get('wrist' + i)], {
          ...common,
          skin: 'arm' + i,
          strength: amount * 0.634,
          width: 0.013,
          offset: 0.011,
          arc: 1.736,
          twist: curl + 0.497,
          color: white,
          age: 0.063,
          heat: 0.379,
          phase: i + 0.619,
        });
      }
      const track = fx.get('cuffFlow' + i);
      if (!track) continue;
      const count = fx.count('shear' + i, amount * 16);
      for (let j = 0; j < count; j++) {
        p.copy(track.pos);
        v.copy(track.vel).multiplyScalar(0.46).addScaledVector(rig.wind, 1.2);
        v.addScaledVector(rig.lateral[i], 0.36 + fx.random() * 0.23);
        fx.emit(p, v, 0.024 + 0.029 * fx.random(), 0.098 + fx.random() * 0.162, tint, 0.16 * amount, 0, -0.38, 3.761, input.floor, 0.44, 1.6);
      }
    }
  }
}

export class Compression {
  constructor() {
    this.events = {
      'jet:boost': (fx, payload) => this.pulse(fx, payload, 'jet'),
      'swing:bottom': (fx, payload) => this.pulse(fx, payload, 'bottom'),
      'swing:catch': (fx, payload) => this.pulse(fx, payload, 'catch'),
      'glide:open': (fx, payload) => this.pulse(fx, payload, 'glide'),
    };
    this.reset();
  }

  reset() {
    this.pulses = [];
    this.last = -100;
  }

  pulse(fx, event, mode) {
    if (fx.time - this.last < 0.284) return;
    this.last = fx.time;
    this.pulses.push({ start: fx.time, mode, power: event.amount ?? 1, source: event.point?.clone() });
  }

  tick(fx, q) {
    const { rig } = q;
    oriented(rig.wind, rig.right);
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const e = this.pulses[i];
      const small = e.mode === 'catch';
      const open = e.mode === 'glide';
      const age = (fx.time - e.start) / (open ? 0.474 : small ? 0.301 : 0.469);
      if (age >= 1) {
        this.pulses.splice(i, 1);
        continue;
      }
      if ((small && q.activity !== 'swing') || (open && q.activity !== 'glide')) continue;
      const t = age;
      const amp = Math.sin(t * Math.PI) ** 0.916 * e.power;
      if (small && e.source) center.copy(e.source).lerp(fx.get('chest').pos, t);
      else center.lerpVectors(fx.get('chest').pos, fx.get('hips').pos, 0.265);
      center.addScaledVector(Y, small ? 0.421 * t : open ? 0.67 * t : 0.185 - 0.927 + t * 2.13);
      ring(fx, center, X, Z, Y, {
        radius: small ? 0.073 + 0.483 * t : open ? 0.32 + 1.733 * t : 0.171 + 1.586 * t ** 0.794,
        width: (small ? 0.046 : 0.071) + t * 0.148,
        color: small ? cyan : ice,
        strength: amp * (open ? 0.343 : 0.834),
        heat: 3.41,
        age: t,
        phase: -0.52 * t,
        curl: 0.027,
      });
      if (!small && fx.budget.detail > 0.65) {
        for (const side of [-1, 1]) {
          ring(fx, center, X, Z, Y, {
            radius: 0.169 + 1.274 * t ** 0.761,
            width: 0.049 + 0.068 * t,
            color: white,
            strength: 0.497 * amp,
            heat: 2,
            phase: side < 0 ? Math.PI : 0,
            start: -0.92,
            arc: 1.89,
            age: t,
            curl: 0.051,
          });
        }
      }
    }
  }
}

export class JetWake {
  tick(fx, { activity, air, rig, speed, turn, floor, thrust }) {
    if (activity !== 'jet' || thrust < 0.053) return;
    const wind = air.wind;
    const power = thrust * sat(0.267 + 0.254 * air.drive + 0.282 * air.boost + 0.264 * air.climb + 0.177 * (wind.flash || 0));
    for (let i = 0; i < 2; i++) {
      const emitter = fx.get('burner' + i);
      const exit = fx.get('plume' + i);
      if (!emitter || !exit) continue;
      const s = i ? 1 : -1;
      const forward = arc.subVectors(exit.pos, emitter.pos).normalize();
      oriented(forward, rig.lateral[i]);
      const boost = 0.62 * power + 0.433 * wind.pressure;
      const radius = 0.092 + 0.061 * power;
      const sheet = fx.surface;
      for (let j = 0; j < 3; j++) {
        const phi = (j * TAU) / 3;
        sheet.begin();
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const angle = phi + s * (u * 1.439 + fx.time * 0.763);
          offset.copy(X).multiplyScalar(Math.cos(angle)).addScaledVector(Z, Math.sin(angle));
          p.copy(emitter.pos).addScaledVector(Y, u * (0.59 + power * 1.135));
          p.addScaledVector(offset, radius * (0.653 + 0.503 * u));
          v.crossVectors(Y, offset);
          const opacity = smooth(0.0, 0.12, u) * (1 - u) ** 0.79 * (0.384 + 0.486 * power) * thrust;
          sheet.section(p, v, radius * (1.17 + 0.61 * u), offset, 0.037, u, [0.021, 0.114, 0.139], opacity, 6.65, 0.057, 1, s * 3.61 + j * 0.731);
        }
      }
      if (speed > 8) {
        const gain = smooth(8, 52, speed) * 0.763 * thrust;
        trail(fx, exit, rig.lateral[i], rig.up, forward, {
          width: 0.057 + 0.041 * power,
          color: glint,
          strength: gain * 0.441,
          shed: 'nozzle' + i,
          life: 0.148,
          age: 0.132,
          span: 2.455,
          heat: 3.8,
          phase: s * 1.913,
          swirl: 3.897,
          twist: s + 0.853 * turn,
          spread: 0.121,
          jet: 7.6,
          helix: 0.641,
        });
        trail(fx, exit, rig.up, rig.lateral[i], forward, {
          width: 0.126 + 0.02 * boost,
          color: cyan,
          strength: gain * 0.271,
          shed: 'hotAir' + i,
          life: 0.138,
          age: 0.113,
          span: 2.818,
          heat: 3.1,
          phase: s * 0.041,
          swirl: 4.43,
          twist: s * 1.4,
          spread: 0.181,
          jet: 6.1,
          helix: 0.714,
        });
      }
      const total = fx.count('plasma' + i, 33 * thrust + 147 * power);
      for (let j = 0; j < total; j++) {
        const t = fx.random();
        const a = fx.random() * TAU;
        p.copy(emitter.pos).lerp(exit.pos, 0.126 + 0.84 * t).addScaledVector(X, 0.069 * Math.cos(a)).addScaledVector(Z, 0.069 * Math.sin(a));
        v.copy(emitter.vel).multiplyScalar(0.61).addScaledVector(forward, 6.67 + fx.random() * 12.6);
        v.addScaledVector(X, 0.917 * Math.cos(a)).addScaledVector(Z, 0.917 * Math.sin(a));
        const spark = j % 3 === 1;
        fx.emit(
          p,
          v,
          spark ? 0.008 + fx.random() * 0.008 : 0.066 + 0.064 * t,
          spark ? 0.122 : 0.143,
          spark ? glint : [0.093, 0.419, 0.561],
          spark ? 0.941 : 0.321,
          spark ? 1 : 0,
          -1,
          1.19,
          floor,
          spark ? 0.19 : 4.81,
          2.32
        );
      }
    }
  }
}
