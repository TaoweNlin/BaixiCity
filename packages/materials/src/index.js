/**
 * @arcforge2/materials — Core MaterialRegistry, WgslAssembler, procedural
 * compute PBR library, standard surface runtime, and opt-in decoupled
 * MaterialPlugin factories.
 *
 * Minimal games can import subpath entry points (e.g.
 * `@arcforge2/materials/registry`, `@arcforge2/materials/plugins/foliage`)
 * so unused material families tree-shake cleanly.
 */

export { intersectHeightWGSL } from './procedural/parallax.js';
export { finishProfiles } from './procedural/layers.js';

export {
  recipes,
  recipeId,
  metricWGSL,
  buildCode,
  filterCode,
  surfaceWGSL,
  createSurfaceLibrary,
} from './procedural/index.js';

export {
  WgslAssembler,
  createWgslAssembler,
  WGSL_HOOK_SLOTS,
} from './wgsl-assembler.js';

export {
  MaterialRegistry,
  createMaterialRegistry,
} from './registry.js';

export {
  GFORMATS,
  alphaBlend,
  addBlend,
  standardWGSL,
  neonWGSL,
  walkGlassWGSL,
  resolveBasicMaterial,
  createStandardPlugin,
} from './standard.js';

export {
  vectorTools,
  geometryFormat,
  metadata,
  assembleWorldProgram,
  assembleGBufferOutput,
  assembleClearOutput,
  tideOutput,
  worldWGSL,
  detailedWorld,
  gbufferOutput,
  detailedGBuffer,
  clearOutput,
} from './mesh-wgsl.js';

export {
  surfaceRecipe,
  detailBindings,
  detailVertex,
  detailFinish,
} from './detail-pass.js';

export {
  packLOD,
  screenOwnership,
  sampleLOD,
  selectLOD,
  plantLOD,
} from './detail-wgsl.js';

export { weathering } from './runoff.js';

export {
  stoneCells,
  aggregatePitch,
  roadRepeat,
  ringOffsets,
  treadHalfGauge,
  matterWGSL,
} from './matter.js';

export {
  createMaterialLayouts,
  layouts,
  Materials,
} from './surfaces.js';

// Opt-in decoupled plugin factories (also exported via subpath exports for tree-shaking).
export {
  createArchPlugins,
  createMetroPlugin,
  createTowerPlugin,
  createEnamelPlugin,
  createPavementPlugin,
  createMineralPlugin,
  MineralBank,
  curtainData,
} from './plugins/arch/index.js';

export {
  createCharacterRenderer,
  createCharacterPass,
  createCharacterMaterialPlugin,
} from './plugins/character/index.js';

export { createFoliagePlugin } from './plugins/foliage/index.js';
export { createEcologyPlugin } from './plugins/ecology/index.js';
export { createFountainPlugin } from './plugins/fountain/index.js';
export { createLandPlugin } from './plugins/land/index.js';
export { createVehiclePlugin } from './plugins/vehicle/index.js';
