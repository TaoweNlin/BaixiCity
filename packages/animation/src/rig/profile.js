// Parameterized RigProfile schema and proportion helpers.
// Replaces legacy hardcoded PILOT constants so any body proportion (e.g. 1.62m vs 1.88m)
// runs through the exact same IK, grounding, and retargeting solvers with zero code edits.

import formsData from './forms.json' with { type: 'json' };
import { resolveHeadSize } from './head-fit.js';
import { buildRoster } from './recipe.js';

/**
 * Default neutral RigProfile (metres, degrees for dockYaw).
 * Mirrors the exact joint-centre geometry of the reference humanoid solver.
 */
export const DEFAULT_RIG_PROFILE = Object.freeze({
  id: 'default',
  height: 1.70,
  shoulder: 0.149,
  rise: 0.01,
  upper: 0.282,
  lower: 0.275,
  hip: 0.075,
  hipOffsetY: -0.015,
  thigh: 0.432,
  shin: 0.473,
  kneeFloor: 0.065,
  footFloor: 0.083,
  waistHeight: 0.147,
  chestHeight: 0.266,
  neckOffsetY: 0.091,
  neckOffsetZ: 0.012,
  headHeight: 0.155,
  headOffsetZ: 0.014,
  handFloor: 0.075,
  dockX: -0.105,
  dockZ: -0.152,
  dockYaw: 15,
  soleMM: null,
});

function segLen(a, b, unit) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * unit;
}

/**
 * Convert a drafting-space form specification (from forms.json) into a metric RigProfile.
 */
export function computeProfileDimensions(rawForm) {
  const form = resolveHeadSize(rawForm);
  const u = form.unit;
  const height = (form.floor - form.crown) * u;
  const hip = Math.max(0.04, Math.abs(form.hip[0]) * u);
  const thigh = segLen(form.hip, form.knee, u);
  const shin = segLen(form.knee, form.foot, u);
  const footFloor = Math.max(0.04, (form.floor - form.foot[1]) * u);
  const shoulder = Math.max(0.09, Math.abs(form.arm[0]) * u);
  const upper = segLen(form.arm, form.elbow, u);
  const lower = segLen(form.elbow, form.hand, u);
  const rise = (form.chest[1] - form.arm[1]) * u;
  const waistHeight = Math.max(0.06, (form.hip[1] - form.spine[1]) * u);
  const chestHeight = Math.max(0.08, (form.spine[1] - form.chest[1]) * u);
  const neckOffsetY = Math.max(0.04, (form.chest[1] - form.neck[1]) * u);
  const neckOffsetZ = (form.neck[2] - form.chest[2]) * u;
  const headHeight = Math.max(0.08, (form.neck[1] - form.head[1]) * u);
  const headOffsetZ = (form.head[2] - form.neck[2]) * u;
  const scale = height / DEFAULT_RIG_PROFILE.height;

  return Object.freeze({
    id: form.id,
    name: form.name ?? form.id,
    feminine: Boolean(form.feminine),
    height,
    shoulder,
    rise,
    upper,
    lower,
    hip,
    hipOffsetY: DEFAULT_RIG_PROFILE.hipOffsetY * scale,
    thigh,
    shin,
    kneeFloor: Math.max(0.03, DEFAULT_RIG_PROFILE.kneeFloor * scale),
    footFloor,
    waistHeight,
    chestHeight,
    neckOffsetY,
    neckOffsetZ,
    headHeight,
    headOffsetZ,
    handFloor: Math.max(0.04, DEFAULT_RIG_PROFILE.handFloor * scale),
    dockX: DEFAULT_RIG_PROFILE.dockX * scale,
    dockZ: DEFAULT_RIG_PROFILE.dockZ * scale,
    dockYaw: DEFAULT_RIG_PROFILE.dockYaw,
    soleMM: null,
  });
}

const resolvedMasters = Object.fromEntries(
  Object.entries(formsData.masters).map(([id, spec]) => [id, resolveHeadSize(spec)]),
);

export const FORM_SPECS = Object.freeze(buildRoster(resolvedMasters, formsData.variants));

export const FORM_PROFILES = Object.freeze(
  Object.fromEntries(
    Object.entries(FORM_SPECS).map(([id, spec]) => [id, computeProfileDimensions(spec)]),
  ),
);

/**
 * List built-in neutral proportion profiles (e.g. 'slim-162', 'athletic-188', 'default-170').
 */
export function listFormProfiles() {
  return Object.keys(FORM_PROFILES);
}

/**
 * Get a built-in drafting form spec or metric profile by id.
 */
export function getFormProfile(id) {
  const p = FORM_PROFILES[id];
  if (!p) {
    throw new Error(`Unknown form profile "${id}". Available: ${listFormProfiles().join(', ')}`);
  }
  return p;
}

/**
 * Create a validated, frozen metric RigProfile from partial dimensions,
 * height scaling, or a built-in form id.
 *
 * Accepts either:
 * - `{ id, height, ... }` (auto-scales unset dimensions from DEFAULT_RIG_PROFILE)
 * - `{ from: 'slim-162', ...overrides }` (clones and overrides a preset)
 * - `{ floor, crown, unit, hip: [x,y,z], ... }` (drafting-space form spec)
 */
export function createRigProfile(spec = {}) {
  if (!spec || typeof spec !== 'object') {
    throw new TypeError('RigProfile spec must be an object');
  }
  // Drafting-space form spec detection
  if (Array.isArray(spec.hip) && Array.isArray(spec.knee) && Number.isFinite(spec.unit)) {
    return computeProfileDimensions(spec);
  }
  const base = spec.from ? getFormProfile(spec.from) : DEFAULT_RIG_PROFILE;
  const targetHeight = spec.height ?? base.height;
  if (!Number.isFinite(targetHeight) || targetHeight <= 0.3 || targetHeight > 4.0) {
    throw new RangeError(`Invalid RigProfile height: ${targetHeight}`);
  }
  const s = targetHeight / base.height;

  const pick = (key, minVal = 0.001) => {
    const val = spec[key] !== undefined ? spec[key] : base[key] * s;
    if (!Number.isFinite(val) || val < minVal) {
      throw new RangeError(`Invalid RigProfile.${key}: ${val}`);
    }
    return val;
  };

  const hipOffsetY = spec.hipOffsetY !== undefined ? spec.hipOffsetY : base.hipOffsetY * s;
  const rise = spec.rise !== undefined ? spec.rise : base.rise * s;
  const neckOffsetZ = spec.neckOffsetZ !== undefined ? spec.neckOffsetZ : base.neckOffsetZ * s;
  const headOffsetZ = spec.headOffsetZ !== undefined ? spec.headOffsetZ : base.headOffsetZ * s;
  const dockX = spec.dockX !== undefined ? spec.dockX : base.dockX * s;
  const dockZ = spec.dockZ !== undefined ? spec.dockZ : base.dockZ * s;
  const dockYaw = spec.dockYaw !== undefined ? spec.dockYaw : base.dockYaw;

  return Object.freeze({
    id: String(spec.id ?? base.id ?? 'custom'),
    name: String(spec.name ?? spec.id ?? base.name ?? 'Custom'),
    feminine: Boolean(spec.feminine ?? base.feminine ?? false),
    height: targetHeight,
    shoulder: pick('shoulder', 0.02),
    rise,
    upper: pick('upper', 0.05),
    lower: pick('lower', 0.05),
    hip: pick('hip', 0.01),
    hipOffsetY,
    thigh: pick('thigh', 0.05),
    shin: pick('shin', 0.05),
    kneeFloor: pick('kneeFloor', 0.0),
    footFloor: pick('footFloor', 0.0),
    waistHeight: pick('waistHeight', 0.02),
    chestHeight: pick('chestHeight', 0.02),
    neckOffsetY: pick('neckOffsetY', 0.01),
    neckOffsetZ,
    headHeight: pick('headHeight', 0.02),
    headOffsetZ,
    handFloor: pick('handFloor', 0.0),
    dockX,
    dockZ,
    dockYaw,
    soleMM: spec.soleMM ?? base.soleMM ?? null,
    // Optional joint proportions for SDK inspection / retargeters
    ...(spec.meta ? { meta: Object.freeze({ ...spec.meta }) } : {}),
  });
}

/**
 * Resolve a profile argument (null/undefined, preset id, drafting spec, or metric RigProfile)
 * into a metric RigProfile object.
 */
export function resolveRigProfile(input) {
  if (!input) return DEFAULT_RIG_PROFILE;
  if (typeof input === 'string') return getFormProfile(input);
  if (Array.isArray(input.hip)) return computeProfileDimensions(input);
  // Already a full metric profile
  if (
    Number.isFinite(input.thigh) &&
    Number.isFinite(input.shin) &&
    Number.isFinite(input.upper) &&
    Number.isFinite(input.lower) &&
    Number.isFinite(input.height)
  ) {
    return input;
  }
  return createRigProfile(input);
}

/**
 * Compute derived reach/height metrics for a RigProfile.
 */
export function getProfileMetrics(profile) {
  const p = resolveRigProfile(profile);
  const legLength = p.thigh + p.shin;
  const armLength = p.upper + p.lower;
  const hipStandingHeight = legLength + p.footFloor - p.hipOffsetY;
  const shoulderHeight = hipStandingHeight + p.waistHeight + p.chestHeight + p.rise;
  return {
    id: p.id,
    height: p.height,
    legLength,
    armLength,
    hipStandingHeight,
    shoulderHeight,
    footFloor: p.footFloor,
    maxLegReach: legLength - 0.002,
    maxArmReach: armLength - 0.002,
  };
}
