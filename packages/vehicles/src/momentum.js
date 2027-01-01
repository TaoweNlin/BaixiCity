import { clamp, lerp, smooth } from '@arcforge2/core';
import { VEHICLE_MODES } from './sequence.js';

export const DEFAULT_MOMENTUM_PROFILE = Object.freeze({
  groundMaxSpeed: 21.9,
  waterMaxSpeed: 29,
  shallowMaxSpeed: 11.4,
  airMaxSpeed: 46,
  boostSpeedScale: 1.584,
  boostPowerScale: 1.52,
  reverseGroundSpeed: -3.75,
  reverseAirSpeed: -8,
  basePower: 9.3,
  airPowerBonus: 10,
  waterPowerBonus: 2.8,
  baseDrag: 4.46,
  airDragBonus: 3.91,
  reverseForce: 5.68,
  brakeBaseForce: 17.4,
  brakeAirBonus: 13,
  stopEpsilon: 0.019,
});

/**
 * Longitudinal drivetrain speed integrator.
 * Owns horizontal velocity across mode transitions so autoland/flare never
 * injects discontinuous horizontal speeds.
 */
export function forwardSpeed(
  v,
  dt,
  seq,
  mode,
  onWater,
  throttle,
  boost,
  braking,
  reverse,
  carry,
  profile = DEFAULT_MOMENTUM_PROFILE,
) {
  const air = mode === VEHICLE_MODES.AIR;
  const maxBase = air
    ? profile.airMaxSpeed
    : mode === VEHICLE_MODES.WATER
      ? (onWater ? profile.waterMaxSpeed : profile.shallowMaxSpeed)
      : profile.groundMaxSpeed;
  const limit = maxBase * (boost ? profile.boostSpeedScale : 1);
  const target = braking
    ? (reverse ? (air ? profile.reverseAirSpeed : profile.reverseGroundSpeed) : 0)
    : throttle * limit;
  const power = (profile.basePower + seq.air * profile.airPowerBonus + seq.water * profile.waterPowerBonus) *
    (boost ? profile.boostPowerScale : 1);
  const drag = profile.baseDrag + seq.air * profile.airDragBonus;
  let force = power;
  if (braking) {
    force = reverse ? profile.reverseForce : profile.brakeBaseForce + seq.air * profile.brakeAirBonus;
  } else if (!throttle) {
    // Preserve a signed coast, including slow manoeuvres and reversing.
    force = lerp(drag, Math.min(0.36 + Math.abs(v) * 0.015, Math.abs(v) * 0.034), carry);
  } else if (v > target) {
    // Above the new cruise speed, transfer the load to drag progressively.
    force = Math.min(lerp(8.3 + 3.7 * seq.air, Math.min(0.7, 0.038 * v), carry), 2.65 * (v - target));
  }
  const next = v + clamp(target - v, -force * dt, force * dt);
  return Math.abs(next) < profile.stopEpsilon ? 0 : next;
}

export function carryFraction(seq, pending, settle) {
  return pending || !seq.locked ? 1 : 1 - smooth(settle / 0.46);
}

/**
 * Cubic Hermite height above the moving floor.
 * Matches descent rate at wing fold and meets road/water with zero relative vertical velocity.
 */
export function flarePath(clearance, vertical, duration) {
  const h = Math.max(0, clearance);
  const span = duration * 0.953;
  const slope = clamp(vertical * span, -2.84 * h, 16.5);
  return (t) => {
    const p = clamp(t / 0.953, 0, 1);
    const r = 1 - p;
    return r * r * (h * (1 + 2 * p) + slope * p);
  };
}
