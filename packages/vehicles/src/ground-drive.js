import { clamp, lerp } from '@arcforge2/core';
import { soft } from './math.js';
import { forwardSpeed, carryFraction, DEFAULT_MOMENTUM_PROFILE } from './momentum.js';
import { computeTurnRate, DEFAULT_WHEELBASE } from './steering.js';

/**
 * Ground drivetrain & shoreline-skim helper.
 *
 * NOTE: This provides a kinematic/steering ground model. Pacejka multi-body
 * tire dynamics are not implemented (`未来规划`).
 */
export class GroundDrive {
  constructor({ wheelbase = DEFAULT_WHEELBASE, momentumProfile = DEFAULT_MOMENTUM_PROFILE } = {}) {
    this.wheelbase = wheelbase;
    this.momentumProfile = momentumProfile;
    this.reverseHold = 0;
  }

  reset() {
    this.reverseHold = 0;
  }

  /**
   * Integrate longitudinal speed and yaw rate for the current tick.
   */
  step({
    speed,
    dt,
    seq,
    desiredMode,
    onWater,
    input,
    turnInput,
    pendingLanding,
    settleTime,
    rideWait = false,
  }) {
    const isAir = seq.target === 2;
    const throttle = rideWait ? 0 : Math.max(0, input.fwd || 0);
    const braking = !!(rideWait || (input.fwd || 0) < -0.1 || (!isAir && input.brake));
    this.reverseHold = braking && speed < 0.39 && !rideWait ? this.reverseHold + dt : 0;
    const reversing = this.reverseHold > 0.28 && (input.fwd || 0) < -0.22 && (isAir || !input.brake);
    const boosting = !!input.sprint && throttle > 0.22 && !braking;
    const carry = carryFraction(seq, pendingLanding, settleTime);
    const nextSpeed = forwardSpeed(
      speed,
      dt,
      seq,
      desiredMode,
      onWater,
      throttle,
      boosting,
      braking,
      reversing,
      carry,
      this.momentumProfile,
    );
    const yawRate = computeTurnRate({
      speed: nextSpeed,
      turnInput,
      seq,
      wheelbase: this.wheelbase,
    });
    const steerAngle = turnInput * lerp(0.158, 0.062, Math.min(1, Math.abs(nextSpeed) / 32)) * (1 - 0.64 * seq.air);

    return {
      speed: nextSpeed,
      yawRate,
      steerAngle,
      throttle,
      braking,
      reversing,
      boosting,
    };
  }

  /**
   * Probe ahead along velocity heading to lift runners smoothly onto a low bank.
   */
  skimShore({ x, z, y, speed, velocityYaw, waterLevel, isWater, sampleHeight, maxBank = 1.16 }) {
    const reach = 1.75 + clamp(0.31 * Math.abs(speed), 2.4, 13.9);
    const sign = speed < 0 ? -1 : 1;
    const sn = sign * Math.sin(velocityYaw);
    const cs = sign * Math.cos(velocityYaw);
    if (isWater(x + sn * reach, z + cs * reach)) return y;
    let lo = 0;
    let hi = reach;
    for (let i = 0; i < 10; i++) {
      const mid = (hi + lo) * 0.5;
      if (isWater(x + sn * mid, z + cs * mid)) lo = mid;
      else hi = mid;
    }
    const u = x + sn * hi;
    const w = z + cs * hi;
    const h = sampleHeight(u, w, y);
    if (h > waterLevel + maxBank || h < waterLevel) return y;
    return lerp(y, h + 0.51, soft(reach, 1.58, hi));
  }

  dispose() {
    this.reset();
  }
}

export const createGroundDrive = (opts) => new GroundDrive(opts);
