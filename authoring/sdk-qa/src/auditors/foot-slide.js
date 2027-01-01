/**
 * Cross-framerate (30/60/120Hz) foot contact drift, knee hyperextension/flip,
 * ground penetration, and stance clearance auditor.
 *
 * Operates directly on evaluated `@arcforge2/animation` poses OR drives a JSON
 * clip / state-machine / generator callback directly through `@arcforge2/animation`.
 * Generalized from legacy contact-drift audits with zero hardcoded characters/scenes.
 */

import {
  createAnimStateMachine,
  evaluateClip,
  resolveRigProfile,
  rollDistance,
  soleFloor,
} from '@arcforge2/animation';

function round(v, digits = 3) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

function percentile(sorted, q) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * q)));
  return sorted[idx];
}

function mean(arr) {
  if (!arr.length) return 0;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i];
  return sum / arr.length;
}

function vec3(v) {
  if (!v) return null;
  if (Array.isArray(v)) return { x: Number(v[0] ?? 0), y: Number(v[1] ?? 0), z: Number(v[2] ?? 0) };
  return { x: Number(v.x ?? 0), y: Number(v.y ?? 0), z: Number(v.z ?? 0) };
}

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function normalizeLeg(rawLeg, footContactFallback) {
  if (!rawLeg) return null;
  const ankle = vec3(rawLeg.ankle ?? rawLeg.foot ?? rawLeg.pos);
  if (!ankle) return null;
  return {
    hip: vec3(rawLeg.hip),
    knee: vec3(rawLeg.knee),
    ankle,
    yaw: Number(rawLeg.yaw ?? 0),
    pitch: Number(rawLeg.pitch ?? 0),
    contact: rawLeg.contact !== undefined ? Boolean(rawLeg.contact) : Boolean(footContactFallback),
  };
}

function extractFramePose(entry, profile, fallbackRoot, fallbackGroundY) {
  const solved = entry.solved ?? entry;
  const root = entry.root ?? fallbackRoot ?? { x: 0, y: 0, z: 0, yaw: 0 };
  const groundY = Number(entry.groundY ?? fallbackGroundY ?? 0);
  const footContacts = entry.contacts ?? solved.contacts ?? solved.stride?.feet ?? null;
  const contactR = footContacts ? Boolean(footContacts[0]?.contact ?? footContacts[0]) : undefined;
  const contactL = footContacts ? Boolean(footContacts[1]?.contact ?? footContacts[1]) : undefined;

  const right = normalizeLeg(
    solved.right ?? entry.rightFoot,
    contactR,
  );
  const left = normalizeLeg(
    solved.left ?? entry.leftFoot,
    contactL,
  );
  const base = vec3(solved.base ?? entry.base);
  const rawSole = profile.soleMM !== null && profile.soleMM !== undefined
    ? profile.soleMM
    : null;

  return {
    t: Number(entry.t ?? entry.time ?? 0),
    root: {
      x: Number(root.x ?? 0),
      y: Number(root.y ?? 0),
      z: Number(root.z ?? 0),
      yaw: Number(root.yaw ?? 0),
    },
    groundY,
    base,
    right,
    left,
    soleMM: rawSole,
    events: Array.isArray(entry.events) ? entry.events : [],
    cancelWindows: Array.isArray(entry.cancelWindows) ? entry.cancelWindows : [],
  };
}

function computeFootWorldAndClearance(leg, root, groundY, profile, leverBase) {
  const yawRad = root.yaw + (leg.yaw * Math.PI) / 180;
  const lever = profile.soleMM !== null && profile.soleMM !== undefined
    ? leverBase - rollDistance(leg.pitch)
    : 0;
  const cosRoot = Math.cos(root.yaw);
  const sinRoot = Math.sin(root.yaw);
  const x = root.x + leg.ankle.x * cosRoot + leg.ankle.z * sinRoot + lever * Math.sin(yawRad);
  const z = root.z + leg.ankle.z * cosRoot - leg.ankle.x * sinRoot + lever * Math.cos(yawRad);
  const floorOffset = profile.soleMM !== null && profile.soleMM !== undefined
    ? soleFloor(profile.soleMM, leg.pitch)
    : profile.footFloor;
  const yWorld = root.y + leg.ankle.y;
  const heightAboveGround = yWorld - (groundY + floorOffset);
  return { x, y: yWorld, z, heightAboveGround, ankle: leg.ankle, yawRad, pitch: leg.pitch };
}

function checkKneeGeometry(leg, maxExtensionRatio, kneeFlipThreshold) {
  if (!leg.hip || !leg.knee || !leg.ankle) return { hyperextended: false, flipped: false, extension: 0, bendDot: 1 };
  const thighLen = dist3(leg.hip, leg.knee);
  const shinLen = dist3(leg.knee, leg.ankle);
  const straightLen = dist3(leg.hip, leg.ankle);
  const totalLen = Math.max(1e-6, thighLen + shinLen);
  const extension = straightLen / totalLen;

  // Vector from thigh-shin midpoint to knee projected against forward (+Z)
  const midX = (leg.hip.x + leg.ankle.x) * 0.5;
  const midZ = (leg.hip.z + leg.ankle.z) * 0.5;
  const kneeForwardZ = leg.knee.z - midZ;
  const thighVecX = leg.knee.x - leg.hip.x;
  const thighVecY = leg.knee.y - leg.hip.y;
  const thighVecZ = leg.knee.z - leg.hip.z;
  const shinVecX = leg.ankle.x - leg.knee.x;
  const shinVecY = leg.ankle.y - leg.knee.y;
  const shinVecZ = leg.ankle.z - leg.knee.z;
  const tL = Math.hypot(thighVecX, thighVecY, thighVecZ) || 1;
  const sL = Math.hypot(shinVecX, shinVecY, shinVecZ) || 1;
  const bendDot = (thighVecX * shinVecX + thighVecY * shinVecY + thighVecZ * shinVecZ) / (tL * sL);

  const hyperextended = extension > maxExtensionRatio;
  // Detect backward-bent knee (in default +Z facing rig, knee bending sharply behind hip-ankle chord)
  const flipped = Math.abs(kneeForwardZ) > kneeFlipThreshold && kneeForwardZ < -kneeFlipThreshold;
  void midX;

  return { hyperextended, flipped, extension, bendDot };
}

function auditSingleRateSequence(frames, hz, profile, thresholds) {
  const {
    contactHeightEps,
    maxMeanSlipMM,
    maxP95SlipMM,
    maxPeakSlipMM,
    maxPlantedPeakSlipMM,
    maxPenetrationMM,
    maxExtensionRatio,
    kneeFlipThreshold,
    minSupportRatio,
    leverBase,
  } = thresholds;

  const slips = [];
  const plantedSlips = [];
  const kneeExtensions = [];
  const penetrations = [];
  const kneeFlips = [];
  let supports = 0;
  let totalFrames = 0;
  let minAnkleClearance = Infinity;
  let minHipHeight = Infinity;

  let prev = null;
  for (let f = 0; f < frames.length; f++) {
    const raw = frames[f];
    const pose = extractFramePose(raw, profile, raw.root, raw.groundY ?? 0);
    if (pose.base && pose.base.y < minHipHeight) minHipHeight = pose.base.y;

    const legs = [pose.right, pose.left];
    const current = [];
    for (let side = 0; side < 2; side++) {
      const leg = legs[side];
      if (!leg) {
        current.push(null);
        continue;
      }
      const w = computeFootWorldAndClearance(leg, pose.root, pose.groundY, profile, leverBase);
      const down = w.heightAboveGround <= contactHeightEps;
      const explicitContact = leg.contact;
      const contact = explicitContact !== undefined ? explicitContact : down;

      if (w.heightAboveGround < -maxPenetrationMM / 1000) {
        penetrations.push({
          frame: f,
          side: side === 0 ? 'right' : 'left',
          depthMM: round(-w.heightAboveGround * 1000),
          t: round(pose.t, 4),
        });
      }

      if (prev && prev[side]) {
        const p = prev[side];
        const slipMM = Math.hypot(w.x - p.x, w.z - p.z) * 1000;
        const bothDown = down && p.down;
        const bothPinned = contact && p.contact && bothDown;
        if (bothDown) slips.push(slipMM);
        if (bothPinned) plantedSlips.push(slipMM);
      }

      if (down || contact) supports++;

      const knee = checkKneeGeometry(leg, maxExtensionRatio, kneeFlipThreshold);
      kneeExtensions.push(knee.extension);
      if (knee.flipped) {
        kneeFlips.push({
          frame: f,
          side: side === 0 ? 'right' : 'left',
          t: round(pose.t, 4),
          extension: round(knee.extension, 4),
        });
      }

      current.push({ ...w, down, contact });
    }

    if (pose.right && pose.left) {
      const ankleDist = dist3(pose.right.ankle, pose.left.ankle);
      if (ankleDist < minAnkleClearance) minAnkleClearance = ankleDist;
    }

    prev = current;
    totalFrames++;
  }

  slips.sort((a, b) => a - b);
  plantedSlips.sort((a, b) => a - b);

  const meanSlipMM = round(mean(slips));
  const p95SlipMM = round(percentile(slips, 0.95));
  const peakSlipMM = round(slips.length ? slips[slips.length - 1] : 0);
  const meanPlantedSlipMM = round(mean(plantedSlips));
  const peakPlantedSlipMM = round(plantedSlips.length ? plantedSlips[plantedSlips.length - 1] : 0);
  const maxPenMM = round(penetrations.reduce((m, p) => Math.max(m, p.depthMM), 0));
  const maxExt = round(kneeExtensions.reduce((m, v) => Math.max(m, v), 0), 4);
  const supportRatio = round(totalFrames > 0 ? supports / (totalFrames * 2) : 0, 3);

  const issues = [];
  if (meanSlipMM > maxMeanSlipMM) {
    issues.push({
      code: 'QA_FOOT_SLIDE_MEAN',
      path: `hz/${hz}/meanSlipMM`,
      message: `Mean foot contact drift ${meanSlipMM}mm exceeds ${maxMeanSlipMM}mm at ${hz}Hz`,
      severity: 'error',
    });
  }
  if (p95SlipMM > maxP95SlipMM) {
    issues.push({
      code: 'QA_FOOT_SLIDE_P95',
      path: `hz/${hz}/p95SlipMM`,
      message: `P95 foot contact drift ${p95SlipMM}mm exceeds ${maxP95SlipMM}mm at ${hz}Hz`,
      severity: 'error',
    });
  }
  if (peakSlipMM > maxPeakSlipMM) {
    issues.push({
      code: 'QA_FOOT_SLIDE_PEAK',
      path: `hz/${hz}/peakSlipMM`,
      message: `Peak foot contact drift ${peakSlipMM}mm exceeds ${maxPeakSlipMM}mm at ${hz}Hz`,
      severity: 'error',
    });
  }
  if (peakPlantedSlipMM > maxPlantedPeakSlipMM) {
    issues.push({
      code: 'QA_FOOT_SLIDE_PLANTED',
      path: `hz/${hz}/peakPlantedSlipMM`,
      message: `Peak planted foot drift ${peakPlantedSlipMM}mm exceeds ${maxPlantedPeakSlipMM}mm at ${hz}Hz`,
      severity: 'error',
    });
  }
  if (penetrations.length > 0) {
    issues.push({
      code: 'QA_FOOT_GROUND_PENETRATION',
      path: `hz/${hz}/groundPenetration`,
      message: `Ground penetration detected (${penetrations.length} sample(s), max ${maxPenMM}mm) at ${hz}Hz`,
      severity: 'error',
      data: { count: penetrations.length, maxPenMM, sample: penetrations[0] },
    });
  }
  if (kneeFlips.length > 0) {
    issues.push({
      code: 'QA_KNEE_FLIP',
      path: `hz/${hz}/kneeFlips`,
      message: `Knee flip detected (${kneeFlips.length} sample(s)) at ${hz}Hz`,
      severity: 'error',
      data: { count: kneeFlips.length, sample: kneeFlips[0] },
    });
  }
  if (maxExt > maxExtensionRatio) {
    issues.push({
      code: 'QA_KNEE_HYPEREXTENSION',
      path: `hz/${hz}/maxExtensionRatio`,
      message: `Leg extension ratio ${maxExt} exceeds ${maxExtensionRatio} at ${hz}Hz`,
      severity: 'warning',
    });
  }
  if (minSupportRatio > 0 && supportRatio < minSupportRatio) {
    issues.push({
      code: 'QA_FOOT_LOW_SUPPORT',
      path: `hz/${hz}/supportRatio`,
      message: `Foot support ratio ${supportRatio} below minimum ${minSupportRatio} at ${hz}Hz`,
      severity: 'error',
    });
  }

  return {
    hz,
    samples: totalFrames,
    touches: slips.length,
    plantedTouches: plantedSlips.length,
    meanSlipMM,
    p95SlipMM,
    peakSlipMM,
    meanPlantedSlipMM,
    peakPlantedSlipMM,
    maxPenetrationMM: maxPenMM,
    penetrationCount: penetrations.length,
    kneeFlipCount: kneeFlips.length,
    maxExtensionRatio: maxExt,
    supportRatio,
    minAnkleClearance: Number.isFinite(minAnkleClearance) ? round(minAnkleClearance) : 0,
    minHipHeight: Number.isFinite(minHipHeight) ? round(minHipHeight) : 0,
    ok: issues.every((i) => i.severity !== 'error'),
    issues,
  };
}

function generatePosesFromClipOrFsm(source, hz, durationSec, profile) {
  const dt = 1 / hz;
  const totalSteps = Math.max(2, Math.ceil(durationSec * hz));
  const frames = [];
  let prevSolved = null;
  let rootX = 0;
  let rootY = 0;
  let rootZ = 0;
  let rootYaw = 0;

  if (source && source.states) {
    const fsm = createAnimStateMachine(source, { profile, solve: true });
    for (let i = 0; i < totalSteps; i++) {
      const res = fsm.step(dt);
      if (res.rootMotion) {
        rootX += res.rootMotion.dx ?? 0;
        rootY += res.rootMotion.dy ?? 0;
        rootZ += res.rootMotion.dz ?? 0;
        rootYaw += res.rootMotion.dyaw ?? 0;
      }
      frames.push({
        t: i * dt,
        solved: res.solved,
        root: { x: rootX, y: rootY, z: rootZ, yaw: rootYaw },
        events: res.events,
        cancelWindows: res.cancelWindows,
      });
    }
    fsm.dispose();
    return frames;
  }

  // Single clip definition evaluated directly through @arcforge2/animation
  for (let i = 0; i < totalSteps; i++) {
    const t = i * dt;
    const prevTime = i === 0 ? 0 : (i - 1) * dt;
    const res = evaluateClip(source, t, {
      prevTime,
      dt,
      solve: true,
      prevSolved,
      profile,
    });
    prevSolved = res.solved;
    if (res.rootMotion) {
      rootX += res.rootMotion.dx ?? 0;
      rootY += res.rootMotion.dy ?? 0;
      rootZ += res.rootMotion.dz ?? 0;
      rootYaw += res.rootMotion.dyaw ?? 0;
    }
    frames.push({
      t,
      solved: res.solved,
      root: { x: rootX, y: rootY, z: rootZ, yaw: rootYaw },
      events: res.events,
      cancelWindows: res.cancelWindows,
    });
  }
  return frames;
}

/**
 * Audit foot sliding, ground penetration, and knee hyperextension/flip across
 * frame rates (default `[30, 60, 120]` Hz).
 *
 * `poses` may be:
 * - an array of already-evaluated pose frames
 * - an object keyed by rate (`{ 30: [...], 60: [...], 120: [...] }`)
 * - a generator function `(hz) => Array<PoseFrame>`
 * - a JSON clip (`{ keys, duration, ... }`) or FSM (`{ states, ... }`) evaluated via `@arcforge2/animation`
 *
 * @param {Array<object>|Record<string, Array<object>>|Function|object} poses
 * @param {object} [spec]
 */
export function auditFootSliding(poses, spec = {}) {
  const t0 = performance.now();
  const profile = resolveRigProfile(spec.rigProfile ?? spec.profile);
  const frameRates = Array.isArray(spec.frameRates) && spec.frameRates.length > 0
    ? spec.frameRates.map(Number)
    : [30, 60, 120];
  const durationSec = Number(spec.duration ?? (poses?.duration > 0 ? poses.duration : 1.0));

  const thresholds = {
    contactHeightEps: Number(spec.contactHeightEps ?? 0.008),
    maxMeanSlipMM: Number(spec.maxMeanSlipMM ?? 1.5),
    maxP95SlipMM: Number(spec.maxP95SlipMM ?? 4.0),
    maxPeakSlipMM: Number(spec.maxPeakSlipMM ?? 8.0),
    maxPlantedPeakSlipMM: Number(spec.maxPlantedPeakSlipMM ?? 2.5),
    maxPenetrationMM: Number(spec.maxPenetrationMM ?? 5.0),
    maxExtensionRatio: Number(spec.maxExtensionRatio ?? 1.005),
    kneeFlipThreshold: Number(spec.kneeFlipThreshold ?? 0.08),
    minSupportRatio: Number(spec.minSupportRatio ?? 0.0),
    leverBase: Number(spec.leverBase ?? 0.157),
  };

  const byRate = {};
  const allIssues = [];
  let maxPeakSlipMM = 0;
  let maxMeanSlipMM = 0;
  let totalPenetrations = 0;
  let totalKneeFlips = 0;

  for (const hz of frameRates) {
    let frames;
    if (typeof poses === 'function') {
      frames = poses(hz, profile);
    } else if (Array.isArray(poses)) {
      frames = poses;
    } else if (poses && typeof poses === 'object' && Array.isArray(poses[hz] ?? poses[String(hz)])) {
      frames = poses[hz] ?? poses[String(hz)];
    } else if (poses && typeof poses === 'object' && (poses.keys || poses.states || poses.pose)) {
      frames = generatePosesFromClipOrFsm(poses, hz, durationSec, profile);
    } else {
      throw new TypeError('auditFootSliding expects poses array, rate map, generator fn, or clip/FSM definition');
    }

    const res = auditSingleRateSequence(frames, hz, profile, thresholds);
    byRate[String(hz)] = res;
    allIssues.push(...res.issues);
    if (res.peakSlipMM > maxPeakSlipMM) maxPeakSlipMM = res.peakSlipMM;
    if (res.meanSlipMM > maxMeanSlipMM) maxMeanSlipMM = res.meanSlipMM;
    totalPenetrations += res.penetrationCount;
    totalKneeFlips += res.kneeFlipCount;
  }

  const ok = allIssues.every((i) => i.severity !== 'error');
  return {
    ok,
    status: ok ? 'pass' : 'fail',
    durationMs: round(performance.now() - t0, 3),
    profileId: profile.id,
    frameRates,
    byRate,
    metrics: {
      ratesChecked: frameRates.length,
      maxMeanSlipMM: round(maxMeanSlipMM),
      maxPeakSlipMM: round(maxPeakSlipMM),
      totalPenetrations,
      totalKneeFlips,
    },
    issues: allIssues,
  };
}
