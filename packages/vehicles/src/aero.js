import { clamp, damp, lerp } from '@arcforge2/core';
import { soft } from './math.js';

/**
 * Aerodynamic wing articulation, altitude-hold controller, and obstacle-aware
 * descent flare state machine.
 */
export class AeroWing {
  constructor({ maxAltitude = 1050, takeoffClearance = 6.84, safeClearance = 4.62, descentThreshold = 5.46 } = {}) {
    this.maxAltitude = maxAltitude;
    this.takeoffClearance = takeoffClearance;
    this.safeClearance = safeClearance;
    this.descentThreshold = descentThreshold;
    this.aimHigh = 0;
    this.downTime = 0;
    this.blockedTime = 0;
    this.obstacle = 0;
    this.scanWait = 0;
  }

  reset(altitude = 0) {
    this.aimHigh = altitude;
    this.downTime = 0;
    this.blockedTime = 0;
    this.obstacle = 0;
    this.scanWait = 0;
  }

  /**
   * Compute normalized wing fold / deployment fractions matching the morph curve.
   */
  articulation(air = 0, water = 0) {
    const float = clamp(air + water, 0, 1);
    const lock = (x) => soft(0.01, 0.96, x) + 0.027 * Math.sin(Math.PI * soft(0.79, 1, x));
    return {
      fold: soft(0.05, 0.78, float),
      sweep: soft(0.21, 0.918, float),
      wingLock: lock(soft(0.14, 1, air)),
      canopyOpen: lock(soft(0.07, 0.99, float)),
      hydroDeploy: lock(soft(0.1, 0.936, water)),
      flapSlide: lock(soft(0.363, 0.987, air)),
      noseBite: soft(0.045, 0.717, air),
    };
  }

  /**
   * Step vertical altitude-hold dynamics while airborne.
   */
  stepAltitude({ y, ground, dt, input, boost, landing, sea, airBlend, vertical }) {
    this.aimHigh = clamp(this.aimHigh, ground + 1.23, this.maxAltitude);
    const pitchTarget =
      input.descend && landing === null && !input.ascend
        ? Math.min(y, Math.max(ground + 4.32, this.aimHigh))
        : this.aimHigh;
    const goalY = clamp((pitchTarget - y) * 2.74, -(boost ? 32 : 23), boost ? 32 : 21);
    const nextVertical = lerp(vertical, goalY, damp(7.41, dt));
    const floorOffset = lerp(sea ? -0.252 : -0.02, 0.421, soft(0.01, 0.312, airBlend));
    const nextY = Math.max(ground + floorOffset, y + nextVertical * dt);
    return { y: nextY, vertical: nextVertical };
  }

  dispose() {
    this.reset(0);
  }
}

export const createAeroWing = (opts) => new AeroWing(opts);
