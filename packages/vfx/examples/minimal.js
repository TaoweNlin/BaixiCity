/**
 * Minimal headless example demonstrating @arcforge2/vfx descriptors,
 * analytical combat particles, dual-layer slash trail geometry, and RenderGraph wiring.
 */
import {
  normalizeEmitterConfig,
  normalizeForceFieldConfig,
  sampleForceField,
  createArcLibrary,
  buildArcSectorGeometry,
  PARTICLE_TYPES,
  Effects,
  SprayTracks,
} from '../src/index.js';

const emitter = normalizeEmitterConfig({
  id: 'hit-sparks',
  kind: PARTICLE_TYPES.SPARK,
  burst: 24,
  color: [2.1, 1.05, 0.24],
});

const wind = normalizeForceFieldConfig({
  id: 'crosswind',
  kind: 'curl',
  strength: 3.5,
  radius: 15,
});

const accel = sampleForceField(wind, [1, 1.5, 0], 0.5);
const arcs = createArcLibrary({
  slashA: [0, 12, 18, -70, 80, 1.4, 1.1, 0.2, 0.35, 1],
});
const sample = arcs.arcAt(['slashA', 0.0, 0.2, 0.08, 0.14], 0.12);
const sector = buildArcSectorGeometry(64);
const fx = new Effects('high');
const sprayTracks = new SprayTracks(2);

console.log({
  emitter: emitter.id,
  windAccel: accel,
  arcPower: sample?.power ?? 0,
  sectorIndices: sector.indexCount,
  fxBudget: fx.budget.particles,
  sprayStride: sprayTracks.data.length,
});
