/**
 * Dual-nozzle vector propulsion kinematics & exhaust plume envelope calculator.
 * Pure math/state output with zero direct Three.js mesh or VFX coupling.
 */
export class PropulsionSystem {
  constructor({ nozzleCount = 2 } = {}) {
    this.nozzleCount = nozzleCount;
    this.nozzles = Array.from({ length: nozzleCount }, (_, i) => ({
      index: i,
      pistonScaleX: 0.165,
      baseRotZ: 0,
      baseOffset: { x: 0, y: 0, z: 0 },
      extensionX: 0,
      extensionScale: { x: 1, y: 1, z: 1 },
      flameVisible: false,
      flameScaleX: 0.01,
    }));
  }

  /**
   * Evaluate nozzle articulation & exhaust plume state.
   */
  update({ air = 0, water = 0, power = 0, time = 0, unitScale = 0.00236 } = {}) {
    const run = air + water;
    for (let i = 0; i < this.nozzleCount; i++) {
      const n = this.nozzles[i];
      n.pistonScaleX = 0.165 + 0.835 * run;
      n.baseRotZ = -0.145 * air - 0.079 * water;
      n.baseOffset.x = (890 + 91 * air + 130 * water) * unitScale;
      n.baseOffset.y = (-208 - 20 * air - 32 * water) * unitScale;
      n.baseOffset.z = (36 + 16 * water + 36 * air) * unitScale;
      n.extensionX = (991 + 39 * run) * unitScale;
      n.extensionScale.x = 1 + 0.46 * run;
      n.extensionScale.y = 1 + 0.53 * run;
      n.extensionScale.z = 1 + 0.53 * run;
      n.flameVisible = air > 0.12;
      n.flameScaleX = 0.01 + air * (0.391 + power * 0.797 + 0.091 * Math.sin(time * 39));
    }
    return this.nozzles;
  }

  getExhaustIntensity({ air = 0, water = 0, power = 0 } = {}) {
    return Math.min(1, air * (0.4 + 0.6 * power) + water * (0.25 + 0.45 * power));
  }

  dispose() {
    this.nozzles.length = 0;
  }
}

export const createPropulsionSystem = (opts) => new PropulsionSystem(opts);
