import { clamp, lerp } from '@arcforge2/core';
import { soft } from './math.js';

export const DEFAULT_WHEELBASE = 1.947;

/**
 * Compute yaw angular velocity blending Ackermann ground steering,
 * watercraft yaw authority, and high-speed aerodynamic turn rate.
 */
export function computeTurnRate({
  speed,
  turnInput,
  seq,
  wheelbase = DEFAULT_WHEELBASE,
  maxRoadRate = 1.91,
}) {
  const m = Math.abs(speed);
  const roadTurn = clamp((speed * Math.tan(turnInput * lerp(0.52, 0.091, soft(2, 27, m)))) / wheelbase, -maxRoadRate, maxRoadRate);
  const marineTurn = turnInput * lerp(0.84, 1.365, soft(0, 12, m)) * (speed < -0.1 ? -1 : 1);
  const airTurn = turnInput * lerp(1.427, 0.75, soft(8, 65, m));
  return seq.road * roadTurn + seq.air * airTurn + seq.water * marineTurn;
}

/**
 * Compute target chassis roll (centripetal lean + banking) and pitch
 * (longitudinal acceleration dive + hydro wave trim + air vertical pitch).
 */
export function computeLeanAndPitch({
  speed,
  prevSpeed,
  dt,
  yawRate,
  turnInput,
  vertical,
  hit,
  time,
  seq,
  grade = { bank: 0, pitch: 0 },
  plant = 0,
  mountSide = 1,
}) {
  const drive = Math.min(1, Math.abs(speed) / 32);
  const lean = -Math.atan2(yawRate * speed, 25.54) * 0.493;
  const targetRoll =
    grade.bank + clamp(lean * (1 - 0.63 * seq.water) - turnInput * 0.095 * seq.air, -0.445, 0.445) - 0.035 * plant * mountSide;
  const accelPitch = dt > 1e-6 ? clamp(((prevSpeed - speed) * 0.00118) / dt, -0.041, 0.042) : 0;
  const targetPitch =
    grade.pitch +
    accelPitch +
    seq.water * (-0.045 * drive + 0.01 * Math.sin(time * 3.33)) -
    seq.air * 0.191 * clamp(vertical / 18, -1, 1) +
    hit * 0.054 +
    0.029 * seq.click;
  return { targetRoll, targetPitch };
}

/**
 * Compute local ground/water/air contact sample circles for swept collision resolution.
 */
export function computeContactOffsets(seq, roll = 0) {
  const offsets = [
    [0, -0.971, 0.353, 0.12, 1.05],
    [0, 0, 0.445, 0.08, 1.59],
    [0, 0.88, 0.426, 0.07, 1.12],
  ];
  if (seq.water > 0.21) {
    for (const d of [-1, 1]) {
      for (const k of [-0.614, 0.09, 0.851]) {
        offsets.push([d * 0.853 * seq.water, k, 0.248, 0.091, 0.539]);
      }
    }
  }
  if (seq.air > 0.18) {
    const scale = soft(0.134, 0.868, seq.air);
    for (const d of [-1, 1]) {
      for (const k of [0.817, 1.383, 1.963, 2.406]) {
        const side = d * k * scale;
        offsets.push([side, -0.092, Math.max(0.198, (k > 1.71 ? 0.25 : 0.398) * scale), 0.434 + side * roll, 0.69 + side * roll]);
      }
    }
  }
  return offsets;
}
