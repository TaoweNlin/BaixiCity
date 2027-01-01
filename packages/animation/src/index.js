// @arcforge2/animation — ArcForge 2.0 Level 3 Animation System
// Re-exports all 29 decoupled engine animation modules, generic rig/retarget utilities,
// optional @arcforge2/wasm contact kernel adapter, and data-driven Clip/BlendTree/FSM evaluators.

// Core 29-channel semantic rig, curves, IK, locomotion, skinning, hair, hands, cloth wrapping
export * from './core/index.js';
export { registerClothSolver } from './core/cloth.js';
export { clearSampleCache } from './core/motion.js';
export {
  selectMotion,
  mixMotion,
  applyMotion,
  motionStats,
} from './core/motion-match.js';
export { buildLibrary } from './core/move-library.js';
export { HumanoidAnimator } from './core/character.js';
export {
  groundYaw,
  travelStep,
  mixTravel,
  displayTravel,
} from './core/travel.js';
export { shapeGait, sampleGait } from './core/gaits.js';
export {
  footTrack,
  followTibia,
  soleFloor,
  rollDistance,
} from './core/ankle.js';
export { LooseHair } from './core/strands.js';
export {
  aimMotionStats,
  applyAim,
  matchAim,
  blendAim,
} from './core/aim-match.js';
export * from './core/grounding.js';
export * from './core/settle.js';

// Parameterized RigProfile, neutral proportion presets, generic rig builder, retargeter & contact kernel
export {
  DEFAULT_RIG_PROFILE,
  FORM_PROFILES,
  FORM_SPECS,
  computeProfileDimensions,
  listFormProfiles,
  getFormProfile,
  createRigProfile,
  resolveRigProfile,
  getProfileMetrics,
} from './rig/profile.js';
export { resolveHeadSize, fitHeadJoint, fitHeadPieces } from './rig/head-fit.js';
export {
  SWATCH_KEYS,
  createVariantRecipe,
  buildRoster,
  applySwatchTint,
} from './rig/recipe.js';
export { SIDES, vectorFor, rigMap, buildRig } from './rig/rig.js';
export { createRetargeter } from './rig/retarget.js';
export {
  setContactKernelHandle,
  getContactKernelHandle,
  createContactKernel,
  contactPlan,
  deform as deformContactField,
  contacts as queryContacts,
} from './rig/contact-kernel.js';
export { coatSamples, createClearanceAvoidance } from './rig/envelope.js';

// Data-driven Agent-Native runtime evaluators (Clip / BlendTree / AnimStateMachine)
export {
  CIRCULAR_CHANNELS,
  DEFAULT_POSE_CHANNELS,
  encodeSemanticPose,
  decodeSemanticPose,
  blendChannels,
  evaluateClip,
  createBlendTree,
  createAnimStateMachine,
} from './runtime/evaluator.js';

/**
 * Release global animation caches and optional contact kernel handle.
 * Safe and idempotent to call during shutdown or test teardown.
 */
import { clearSampleCache as _clearSampleCache } from './core/motion.js';
import { setContactKernelHandle as _setContactKernelHandle } from './rig/contact-kernel.js';
import { registerClothSolver as _registerClothSolver } from './core/cloth.js';

export function dispose() {
  _clearSampleCache();
  _setContactKernelHandle(null);
  _registerClothSolver(null);
}

export {planSupportWidth,distributeLoad} from './human/lanes.js'
export {createStrideMotion} from './human/stride.js'
export {traversalBody,traversalHands,traversalGlove} from './human/traversal.js'
export {projectHuman,readHuman,decodeSwing} from './human/projection.js'
export {createReference} from './human/reference.js'
export {createStepPlanner,outline as shoeOutline} from './human/steps.js'
export {createGrasp} from './human/grasp.js'
