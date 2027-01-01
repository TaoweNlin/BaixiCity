// Data-driven runtime VFX descriptor API (ready for Wave 2C-2 sdk-vfx)
export {
  FORCE_FIELD_KINDS,
  VFX_TRACK_KINDS,
  evaluateCurve,
  normalizeEmitterConfig,
  normalizeTrailConfig,
  normalizeForceFieldConfig,
  sampleForceField,
  normalizeVfxTimelineTrack,
  sampleTimelineTrack,
  validateVfxDescriptor,
} from './descriptors.js';

// Extracted NativeEffects (GPU instanced particles, ribbons, heat distortion)
export {
  V,
  sat,
  smooth,
  mix,
  limits,
  stride,
  particleStride,
  WindField,
  Track,
  SurfaceStream,
  WakeMemory,
  Effects,
} from './effects/runtime.js';
export {
  base as particleBaseWGSL,
  integrate as particleIntegrateWGSL,
  output as particleOutputWGSL,
  surface as ribbonSurfaceWGSL,
  sprites as particleSpritesWGSL,
} from './effects/particle.wgsl.js';
export { SkeletonSurface } from './effects/skeleton.js';
export { SkinEnvelope } from './effects/skin-envelope.js';
export { contour, trail, ring } from './effects/contour.js';
export { BodyFlow, Compression, JetWake } from './effects/body-flow.js';
export { Soar, Pendulum } from './effects/air-movement.js';
export { ContactEffects, groundTypes } from './effects/surface-contact.js';
export { TraversalEffects } from './effects/traversal.js';
export { NativeEffects } from './effects/webgpu.js';

// Extracted TyreSpray (wet-road film, shoulder sheets, mist plumes, ballistic spray)
export {
  rate as SPRAY_RATE,
  ring as SPRAY_RING,
  history as SPRAY_HISTORY,
  header as SPRAY_HEADER,
  stride as SPRAY_STRIDE,
  DEFAULT_AXLE_SPECS,
  SprayTracks,
} from './spray/tracks.js';
export { highCount, mediumCount, trafficCount, sprayWGSL } from './spray/spray.wgsl.js';
export { createTyreSpray } from './spray/index.js';

// Extracted arc / beam / clash helpers
export { createArcLibrary, pointAt } from './fx/arc.js';
export { Beams, BEAM_INSTANCE_STRIDE, burst } from './fx/beam.js';
export { computeSignalMetrics, computeClashMetrics, drawSignal, drawClash } from './fx/clash.js';

// True WGSL ports of legacy combat VFX (10-type particles, dual-layer slash trails, skin-wake, footfalls)
export {
  combatParticleBaseWGSL,
  combatParticleComputeWGSL,
  combatParticleRenderWGSL,
} from './combat/particles.wgsl.js';
export {
  CombatParticles,
  createCombatParticles,
  COMBAT_PARTICLE_STRIDE,
  DEFAULT_COMBAT_CAPACITY,
  PARTICLE_TYPES,
  PARTICLE_TYPE_NAMES,
} from './combat/particles.js';
export { slashTrailWGSL, slashMotesWGSL } from './combat/trail.wgsl.js';
export {
  SlashTrail,
  createSlashTrail,
  buildArcSectorGeometry,
  buildArcMoteSeeds,
  ARC_UNIFORM_FLOATS,
  DEFAULT_ARC_SEGMENTS,
  DEFAULT_ARC_MOTE_COUNT,
} from './combat/trail.js';
export { skinWakeCaptureWGSL, skinWakeCompositeWGSL } from './combat/skin-wake.wgsl.js';
export { SkinHistory, SkinWake, createSkinWake } from './combat/skin-wake.js';
export { footfallsWGSL } from './combat/steps.wgsl.js';
export {
  Footfalls,
  createFootfalls,
  DEFAULT_FOOTFALL_CAPACITY,
  FOOTFALL_STRIDE,
} from './combat/steps.js';

// RenderGraph PassNode factories & managed stack
export {
  createNativeEffectsPass,
  createTyreSprayPass,
  createCombatParticlesPass,
  createSlashTrailPass,
  createSkinWakePass,
  createFootfallsPass,
  createVfxStack,
} from './passes.js';
