import { soft, sat, envelope, seededUnit, TAU, vec3, copy3, normalize3 } from './math.js';
import { VEHICLE_MODES } from './sequence.js';

/**
 * Hydrodynamic hull state and splash/wake event generator.
 * Tracks launch/touchdown crown impulses and produces pure data descriptors
 * for downstream VFX/audio consumers (zero direct @arcforge2/vfx coupling).
 */
export class HydroHull {
  constructor({ waterLevel = -0.811, maxEvents = 2, maxAge = 1.264 } = {}) {
    this.waterLevel = waterLevel;
    this.maxEvents = maxEvents;
    this.maxAge = maxAge;
    this.events = [];
    this.lastTarget = null;
    this.issued = false;
    this.seen = 0;
  }

  get active() {
    return this.events.length > 0;
  }

  sampleBuoyancyWave(time, x, z) {
    return 0.018 * Math.sin(time * 3.1 + x * 0.064) + 0.009 * Math.sin(time * 5.76 + z * 0.124);
  }

  step(dt, frame, state, seq) {
    if (dt <= 0) return null;
    for (const ev of this.events) ev.age += dt;
    while (this.events.length && this.events[0].age > this.maxAge) this.events.shift();

    if (this.lastTarget !== seq.target || this.seen > seq.t + 0.017) {
      this.issued = false;
      this.lastTarget = seq.target;
    }
    this.seen = seq.t;
    if (seq.source === seq.target || this.issued || seq.t >= 1) return null;

    const sourceAir = seq.start?.air ?? 0;
    const launch = seq.target === VEHICLE_MODES.AIR;
    const leaving = launch && seq.t > 0.032 && seq.t < 0.38 && sourceAir < 0.33;
    const arriving = !launch && seq.t > 0.468 && sourceAir > 0.37 && state.height < 0.49;
    const onWaterLow = state.onSea && state.height < 0.87;
    const touch = arriving && state.height < 0.12 && seq.target === VEHICLE_MODES.GROUND;

    if (!((onWaterLow && (arriving || leaving)) || touch)) return null;

    const center = copy3(vec3(), frame.o);
    center.y = onWaterLow ? this.waterLevel : frame.o.y + 0.043;
    const X = normalize3({ x: frame.X.x, y: 0, z: frame.X.z });
    const Z = normalize3({ x: frame.Z.x, y: 0, z: frame.Z.z });

    const event = {
      origin: center,
      axisX: X,
      axisZ: Z,
      speed: Math.min(22, Math.abs(state.speed)),
      age: 0,
      departure: launch,
      wet: onWaterLow,
    };
    this.events.push(event);
    if (this.events.length > this.maxEvents) this.events.shift();
    this.issued = true;
    return onWaterLow ? 'waterBreak' : 'tyreSplash';
  }

  sampleEffects(frame, state, time, burn = 0) {
    const splashes = this.events.map((ev) => {
      const p = sat(ev.age / (ev.wet ? 1.21 : 0.49));
      const k = envelope(p, 0, 0.041, 0.261, 1);
      const speedBias = Math.min(ev.speed, 18) * (0.31 - 0.13 * p) * ev.age;
      const radius = ev.wet ? 0.577 + 5.423 * (1 - (1 - p) ** 1.743) : 0.125 + 1.812 * (1 - (1 - p) ** 1.841);
      return {
        origin: {
          x: ev.origin.x + ev.axisZ.x * speedBias,
          y: ev.origin.y + ev.axisZ.y * speedBias,
          z: ev.origin.z + ev.axisZ.z * speedBias,
        },
        progress: p,
        intensity: k,
        radius,
        wet: ev.wet,
        departure: ev.departure,
        dropletCount: ev.wet ? 47 : 39,
        seedSample: seededUnit(ev.age * 10 + 1),
      };
    });

    let bowSpray = null;
    if (state.water >= 0.274 && state.onSea && state.speed >= 1.2 && state.height <= 0.29) {
      const intensity = soft(1.2, 19.4, state.speed) * soft(0.32, 0.88, state.water) * (1 - soft(0, 0.29, state.height));
      const run = 1.151 + intensity * 1.721 + burn * 1.55;
      const sides = frame.side.map((h) => {
        const points = [];
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          const wave = 0.044 * Math.sin(u * 11 - time * 8);
          const x = (1.001 + 0.853 * u * u + wave) * h.sign;
          const along = 0.654 - run * u;
          points.push({
            x: frame.o.x + frame.X.x * x + frame.Z.x * along,
            y: this.waterLevel + 0.028 + 0.234 * Math.sin(Math.PI * u) ** 2,
            z: frame.o.z + frame.X.z * x + frame.Z.z * along,
            u,
          });
        }
        return { sign: h.sign, bow: { ...h.bow }, intensity, points };
      });
      bowSpray = { intensity, run, sides };
    }

    return { splashes, bowSpray, tau: TAU };
  }

  clear() {
    this.events.length = 0;
    this.lastTarget = null;
    this.issued = false;
    this.seen = 0;
  }

  dispose() {
    this.clear();
  }
}

export const createHydroHull = (opts) => new HydroHull(opts);
