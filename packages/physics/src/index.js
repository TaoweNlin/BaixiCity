/**
 * @arcforge2/physics — Analytic Space collision, XPBD ClothSheet,
 * layered ClothShell, and parameterized 17-node XPBD Active Ragdolls.
 *
 * Honest capability boundary:
 * - Implemented: analytic OBB/sphere/floor Space queries & swept movement,
 *   XPBD ClothSheet, layered angular-heightfield ClothShell, parameterized
 *   17-node XPBD ActiveBody & ActivePilot ragdolls.
 * - Future plan: general 3D rigid-body dynamics engine and continuous
 *   collision detection (CCD).
 */

export * from './space.js';
export * from './cloth.js';
export * from './cloth-shell.js';
export * from './rig-math.js';
export * from './active-body.js';
export * from './active-pilot.js';

export const PHYSICS_CAPABILITIES = Object.freeze({
  analyticSpace: 'implemented',
  xpbdClothSheet: 'implemented',
  layeredClothShell: 'implemented',
  activeRagdoll17: 'implemented',
  general3DRigidBody: 'future-plan',
  continuousCollisionDetection: 'future-plan',
});

export * from './human/index.js'