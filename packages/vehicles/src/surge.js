import { sat, soft, lerp, envelope } from './math.js';
import { VEHICLE_MODES } from './sequence.js';

/**
 * Mode-transition surge burst phase evaluator.
 * Outputs deterministic envelopes & arc geometry descriptors for VFX listeners.
 */
export class SurgeTransition {
  sample(frame, state, seq, { burn = 0, time = 0 } = {}) {
    const t = seq.t;
    if (t > 1.22 || seq.source === seq.target) {
      return { active: false, prePulse: 0, flow: 0, vanePush: 0, impact: 0, blades: [], rings: [] };
    }

    const isAir = seq.target === VEHICLE_MODES.AIR;
    const isWater = seq.target === VEHICLE_MODES.WATER;
    const isGround = seq.target === VEHICLE_MODES.GROUND;

    const prePulse = envelope(t, 0.01, 0.136, 0.195, 0.43);
    const flow = envelope(t, 0.135, 0.358, 0.635, 0.854);
    const vanePush = envelope(t, 0.371, 0.568, 0.708, 0.884);
    const impact = envelope(t, 0.815, 0.891, 0.94, 1.19);
    const rel = sat((t - 0.825) / 0.371);

    const blades = [];
    if (flow > 0.004) {
      for (const sign of [1, -1]) {
        const spin = soft(0.05, 0.823, t) * 5.82 - 0.761;
        const span = lerp(0.883, isAir ? 2.318 : 1.54, soft(0.107, 0.839, t));
        blades.push({
          sign,
          spin,
          span,
          intensity: flow * 0.949,
          hot: isGround,
          winged: isAir,
        });
      }
    }

    const rings = [];
    if (prePulse > 0.01) {
      const waveWeight = 1 - soft(1.685, 5.8, state.height || 0);
      if (waveWeight > 0.01) {
        rings.push({
          kind: 'groundPulse',
          radius: 0.811 + soft(0.015, 0.393, t) * 1.567,
          alpha: prePulse * waveWeight,
          angle: 1.04 * t,
          origin: { x: frame.o.x, y: frame.o.y - (state.height || 0) + 0.062, z: frame.o.z },
        });
      }
    }
    if (impact > 0.002) {
      rings.push({
        kind: 'impactPulse',
        radius: lerp(isAir ? 1.41 : 0.91, isAir ? 3.44 : 2.414, 1 - (1 - rel) ** 2),
        alpha: impact * (isWater && state.onSea ? 0.592 : 0.873),
        angle: time * 2.9,
        origin: {
          x: frame.o.x + frame.Y.x * (0.393 - 0.154 * rel) - frame.Z.x * 0.115,
          y: frame.o.y + frame.Y.y * (0.393 - 0.154 * rel) - frame.Z.y * 0.115,
          z: frame.o.z + frame.Y.z * (0.393 - 0.154 * rel) - frame.Z.z * 0.115,
        },
      });
    }

    return {
      active: prePulse > 0.01 || flow > 0.004 || vanePush > 0.01 || impact > 0.002,
      prePulse,
      flow,
      vanePush: vanePush * (0.761 + 0.239 * burn),
      impact,
      mode: isAir ? 'aircraft' : isWater ? 'watercraft' : 'ground',
      blades,
      rings,
    };
  }

  dispose() {}
}

export const createSurgeTransition = () => new SurgeTransition();
