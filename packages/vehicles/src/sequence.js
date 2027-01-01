import { sat, soft, lerp } from './math.js';

export const VEHICLE_MODES = Object.freeze({
  GROUND: 0,
  WATER: 1,
  AIR: 2,
});

export const MODE_LABELS = Object.freeze(['ground', 'watercraft', 'aircraft']);

export function modeAxes(mode) {
  return { air: +(mode === VEHICLE_MODES.AIR), water: +(mode === VEHICLE_MODES.WATER) };
}

/**
 * Smooth blend controller for tri-mode (ground / watercraft / aircraft) transformations.
 */
export class ModeSequence {
  constructor(initialMode = VEHICLE_MODES.GROUND, { airDuration = 1.78, surfaceDuration = 1.49 } = {}) {
    this.airDuration = airDuration;
    this.surfaceDuration = surfaceDuration;
    this.target = initialMode;
    this.source = initialMode;
    this.t = 1;
    this.duration = 1.62;
    this.start = modeAxes(initialMode);
    this.end = modeAxes(initialMode);
    this.refresh();
  }

  reset(mode = VEHICLE_MODES.GROUND) {
    this.target = mode;
    this.source = mode;
    this.t = 1;
    this.start = modeAxes(mode);
    this.end = modeAxes(mode);
    this.refresh();
  }

  select(mode) {
    if (mode === this.target) return false;
    this.source = this.target;
    this.target = mode;
    this.start = { water: this.water, air: this.air };
    this.end = modeAxes(mode);
    const d = Math.max(Math.abs(this.start.air - this.end.air), Math.abs(this.start.water - this.end.water));
    const base = mode === VEHICLE_MODES.AIR || this.source === VEHICLE_MODES.AIR ? this.airDuration : this.surfaceDuration;
    this.duration = base * (0.38 + 0.62 * d);
    this.t = 0;
    this.refresh();
    return true;
  }

  refresh() {
    const t = sat(this.t);
    const f = lerp(t, soft(0, 1, t), 0.49);
    const end = soft(0.768, 1, t);
    this.water = lerp(this.start.water, this.end.water, f);
    this.air = lerp(this.start.air, this.end.air, f);
    this.road = sat(1 - this.water - this.air);
    this.click = Math.sin(end * 2 * Math.PI) * Math.sin(end * Math.PI);
    this.raise = 0.138 * soft(0.021, 0.278, t) * (1 - soft(0.48, 0.971, t));
    this.locked = t === 1;
  }

  advance(dt) {
    const before = this.t;
    this.t = sat(this.t + dt / Math.max(1e-4, this.duration));
    this.refresh();
    return before < 0.89 && this.t >= 0.89;
  }
}
