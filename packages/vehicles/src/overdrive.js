import { sat, soft, envelope, seededUnit, TAU } from './math.js';

/**
 * Overdrive / boost compression-front and camera-streak descriptor generator.
 * Pure mathematical envelopes with zero direct VFX coupling.
 */
export class OverdriveState {
  constructor() {
    this.pulse = 0;
    this.burn = 0;
    this.thrust = 0;
  }

  triggerPulse() {
    this.pulse = 0.001;
  }

  step(dt, { boosting = false, speed = 0, power = 0 } = {}) {
    if (dt <= 0) return;
    const ease = (cur, target, rate) => cur + (target - cur) * (1 - Math.exp(-Math.max(0, rate * dt)));
    this.burn = ease(this.burn, boosting ? 1 : 0, boosting ? 6.5 : 4.2);
    this.thrust = ease(this.thrust, Math.min(1, Math.abs(speed) / 36) * 0.65 + power * 0.35, 5.2);
    if (this.pulse > 0) {
      this.pulse += dt * 1.45;
      if (this.pulse > 1) this.pulse = 0;
    }
  }

  sampleShockFront(frame, state, time = 0) {
    const fly = state.air || 0;
    const wet = state.water || 0;
    const ground = sat(1 - fly - wet);
    const attack = this.pulse > 0 ? envelope(this.pulse, 0, 0.072, 0.205, 0.542) : 0;

    const rings = [];
    if (attack > 0.001) {
      const lift = 0.61 + 0.117 * fly;
      for (let j = 0; j < 2; j++) {
        const r = sat((this.pulse - j * 0.089) / 0.463);
        if (r < 0.002 || r > 0.999) continue;
        const alpha = attack * (1 - r * r) * (j ? 0.497 : 0.994);
        const radius = (0.489 + 0.75 * fly) + (1 + 1.8 * fly + 0.418 * wet) * Math.sqrt(r);
        const zOffset = 0.25 - (3.37 + fly * 2.1) * r;
        rings.push({
          center: {
            x: frame.o.x + frame.Y.x * lift + frame.Z.x * zOffset,
            y: frame.o.y + frame.Y.y * lift + frame.Z.y * zOffset,
            z: frame.o.z + frame.Y.z * lift + frame.Z.z * zOffset,
          },
          radius,
          alpha,
          arcAngle: (0.09 + j * 0.574) * r + time * 0.481,
          span: 1.01 - 0.36 * j,
        });
      }
    }

    const wingCrease = fly > 0.616 ? soft(0.647, 0.94, fly) * this.burn * (0.615 + this.thrust * 0.391) : 0;
    const wheelRing = ground > 0.71 ? ground * this.burn : 0;
    const streakIntensity = this.burn * soft(12, 37, Math.abs(state.speed || 0));

    return {
      active: attack > 0.002 || this.burn > 0.01,
      attack,
      burn: this.burn,
      thrust: this.thrust,
      rings,
      wingCrease,
      wheelRing,
      streakIntensity,
      streakCount: streakIntensity > 0.015 ? 53 : 0,
      sampleAngle: (index) => seededUnit(index * 8.131) * TAU,
    };
  }

  reset() {
    this.pulse = 0;
    this.burn = 0;
    this.thrust = 0;
  }

  dispose() {
    this.reset();
  }
}

export const createOverdriveState = () => new OverdriveState();
