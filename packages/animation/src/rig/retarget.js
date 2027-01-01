// First-class cross-proportion animation retargeter.
// Supports proportion-aware limb scaling, hip-height scaling, foot grounding,
// and IK target retargeting across arbitrary RigProfiles (e.g. 1.62m vs 1.88m).

import { clamp } from '@arcforge2/core';
import { getProfileMetrics, resolveRigProfile } from './profile.js';
import { solve } from '../core/motion.js';

function sanitize(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Create a reusable retargeter mapping semantic poses, root motion, clips,
 * and solved IK skeletons from `srcProfile` to `dstProfile`.
 *
 * @param {string | object} srcProfileInput
 * @param {string | object} dstProfileInput
 * @param {{ clampReach?: number; preserveGroundContact?: boolean }} [options]
 */
export function createRetargeter(srcProfileInput, dstProfileInput, options = {}) {
  const src = resolveRigProfile(srcProfileInput);
  const dst = resolveRigProfile(dstProfileInput);
  const srcM = getProfileMetrics(src);
  const dstM = getProfileMetrics(dst);

  const clampReach = options.clampReach ?? 0.992;
  const preserveGroundContact = options.preserveGroundContact !== false;

  const heightRatio = dstM.height / Math.max(0.01, srcM.height);
  const legRatio = dstM.legLength / Math.max(0.01, srcM.legLength);
  const hipStandRatio = dstM.hipStandingHeight / Math.max(0.01, srcM.hipStandingHeight);
  const armRatio = dstM.armLength / Math.max(0.01, srcM.armLength);
  const hipWidthRatio = dst.hip / Math.max(0.01, src.hip);
  const shoulderRatio = dst.shoulder / Math.max(0.01, src.shoulder);

  const ratios = Object.freeze({
    height: heightRatio,
    leg: legRatio,
    hipStanding: hipStandRatio,
    arm: armRatio,
    hipWidth: hipWidthRatio,
    shoulder: shoulderRatio,
  });

  /**
   * Retarget a 29+ channel semantic pose vector from source to destination proportions.
   * Channel layout (cm, deg):
   *   [0] pelvisHeight, [1..6] pelvis/chest/head angles
   *   [7..12] right foot (x, z, lift, toeYaw, toePitch, kneeYaw)
   *   [13..18] left foot (x, z, lift, toeYaw, toePitch, kneeYaw)
   *   [19..24] right arm (x, y, z, strokeAz, strokeEl, elbowPole)
   *   [25..28] left arm (x, y, z, elbowPole)
   *   optional [29] travelZ, [30] travelX, [31] seatWeight
   */
  function retargetPose(pose, opts = {}) {
    const out = Array.from(pose, (v) => sanitize(v, 0));
    if (out.length < 29) {
      throw new Error(`Expected >= 29 channels to retarget, received ${out.length}`);
    }

    const scalePelvis = opts.hipScale ?? hipStandRatio;
    const scaleLeg = opts.legScale ?? legRatio;
    const scaleArm = opts.armScale ?? armRatio;
    const scaleHipX = opts.hipWidthScale ?? hipWidthRatio;
    const scaleShoulder = opts.shoulderScale ?? shoulderRatio;

    // 1. Scale pelvis height proportionally to standing hip height, clamped to max reachable leg span
    const maxPelvisCm = (dstM.maxLegReach + dst.footFloor - dst.hipOffsetY) * 100 * clampReach;
    const minPelvisCm = (dst.footFloor + dst.thigh * 0.25) * 100;
    out[0] = clamp(out[0] * scalePelvis, minPelvisCm, maxPelvisCm);

    // 2. Retarget both feet (R: 7..12, L: 13..18)
    for (const [baseIdx, sign] of [[7, -1], [13, 1]]) {
      const fx = out[baseIdx];
      const fz = out[baseIdx + 1];
      const lift = Math.max(0, out[baseIdx + 2]);

      // Lateral stance blends hip width ratio with leg reach ratio so feet don't cross or over-splay
      const lateralScale = 0.5 * (scaleHipX + scaleLeg);
      let rx = fx * lateralScale;
      let rz = fz * scaleLeg;
      let rl = lift * scaleLeg;

      // Grounding: keep planted feet cleanly at floor (lift = 0)
      if (preserveGroundContact && lift < 0.25) {
        rl = 0;
      }

      // Guard horizontal foot reach relative to destination hip socket
      const hipXCm = sign * dst.hip * 100;
      const dx = rx - hipXCm;
      const dz = rz;
      const verticalCm = Math.max(5, out[0] + dst.hipOffsetY * 100 - (dst.footFloor * 100 + rl));
      const maxReachCm = dstM.maxLegReach * 100 * clampReach;
      const maxFlatCm = Math.sqrt(Math.max(1, maxReachCm * maxReachCm - verticalCm * verticalCm));
      const flat = Math.hypot(dx, dz);
      if (flat > maxFlatCm && flat > 1e-4) {
        const s = maxFlatCm / flat;
        rx = hipXCm + dx * s;
        rz = dz * s;
      }

      out[baseIdx] = sanitize(rx, hipXCm);
      out[baseIdx + 1] = sanitize(rz, 0);
      out[baseIdx + 2] = sanitize(Math.max(0, rl), 0);
    }

    // 3. Retarget right hand (19..21) and left hand (25..27) relative to chest/shoulder span
    for (const [baseIdx, sign] of [[19, -1], [25, 1]]) {
      const hx = out[baseIdx];
      const hy = out[baseIdx + 1];
      const hz = out[baseIdx + 2];

      const srcShX = sign * src.shoulder * 100;
      const dstShX = sign * dst.shoulder * 100;
      const relX = (hx - srcShX) * scaleArm;
      const relY = hy * scaleArm;
      const relZ = hz * scaleArm;

      const maxArmCm = dstM.maxArmReach * 100 * clampReach;
      const dist = Math.hypot(relX, relY, relZ);
      let k = 1;
      if (dist > maxArmCm && dist > 1e-4) {
        k = maxArmCm / dist;
      }

      out[baseIdx] = sanitize(dstShX + relX * k, dstShX);
      out[baseIdx + 1] = sanitize(relY * k, 0);
      out[baseIdx + 2] = sanitize(relZ * k, 0);
      // Keep shoulder-offset bias meaningful for wide/narrow shoulders
      void scaleShoulder;
    }

    // 4. Optional travel channels [29]=z, [30]=x
    if (out.length > 29) out[29] = sanitize(out[29] * scaleLeg, 0);
    if (out.length > 30) out[30] = sanitize(out[30] * scaleLeg, 0);

    return out;
  }

  /**
   * Retarget a root-motion delta `{ dx, dy, dz, dyaw }` from source to destination scale.
   */
  function retargetRootMotion(delta) {
    if (!delta) return { dx: 0, dy: 0, dz: 0, dyaw: 0 };
    return {
      dx: sanitize((delta.dx ?? 0) * legRatio, 0),
      dy: sanitize((delta.dy ?? 0) * hipStandRatio, 0),
      dz: sanitize((delta.dz ?? 0) * legRatio, 0),
      dyaw: sanitize(delta.dyaw ?? 0, 0),
    };
  }

  /**
   * Retarget a JSON animation clip definition (keyframes, optional rootMotion, events, cancelWindows).
   * Preserves events and cancel windows verbatim so gameplay timing stays frame-accurate across proportions.
   */
  function retargetClip(clipDef, opts = {}) {
    if (!clipDef || !Array.isArray(clipDef.keys)) {
      throw new Error('retargetClip requires a clip definition with a keys[] array');
    }
    const keys = clipDef.keys.map((k) => {
      if (!k) return k;
      if (Array.isArray(k.channels)) {
        return { ...k, channels: retargetPose(k.channels, opts) };
      }
      if (k.pose && typeof k.pose === 'object') {
        // Scale metric/cm semantic pose fields directly while preserving angles
        const nextPose = { ...k.pose };
        if (nextPose.pelvis && Number.isFinite(nextPose.pelvis.height)) {
          nextPose.pelvis = { ...nextPose.pelvis, height: nextPose.pelvis.height * hipStandRatio };
        }
        for (const legKey of ['footR', 'footL']) {
          if (nextPose[legKey]?.pos) {
            const [x, z, lift = 0] = nextPose[legKey].pos;
            nextPose[legKey] = {
              ...nextPose[legKey],
              pos: [x * 0.5 * (hipWidthRatio + legRatio), z * legRatio, Math.max(0, lift * legRatio)],
            };
          }
        }
        for (const armKey of ['handR', 'handL']) {
          if (nextPose[armKey]?.pos) {
            const sign = armKey === 'handR' ? -1 : 1;
            const [x, y, z] = nextPose[armKey].pos;
            const srcShX = sign * src.shoulder * 100;
            const dstShX = sign * dst.shoulder * 100;
            nextPose[armKey] = {
              ...nextPose[armKey],
              pos: [dstShX + (x - srcShX) * armRatio, y * armRatio, z * armRatio],
            };
          }
        }
        return { ...k, pose: nextPose };
      }
      return { ...k };
    });

    const rootMotion = Array.isArray(clipDef.rootMotion)
      ? clipDef.rootMotion.map((rm) => ({
          t: rm.t,
          ...retargetRootMotion(rm),
        }))
      : clipDef.rootMotion;

    return {
      ...clipDef,
      sourceProfile: src.id,
      targetProfile: dst.id,
      scaleRatios: { ...ratios },
      keys,
      ...(rootMotion !== undefined ? { rootMotion } : {}),
    };
  }

  /**
   * Retarget a semantic 29-channel pose and solve full dual-bone IK on the destination RigProfile.
   */
  function retargetAndSolve(pose, prevSolved = null, dt = 1 / 60, opts = {}) {
    const channels = retargetPose(pose, opts);
    if (channels.length < 32) {
      while (channels.length < 32) channels.push(0);
    }
    return solve(channels, prevSolved, dt, true, dst);
  }

  return {
    source: src,
    target: dst,
    sourceMetrics: srcM,
    targetMetrics: dstM,
    ratios,
    retargetPose,
    retargetRootMotion,
    retargetClip,
    retargetAndSolve,
  };
}
