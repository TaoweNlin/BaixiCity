/**
 * @arcforge2/lighting — Public API
 * WebGPU-only lighting, CSM cascades, tiled light culling, GGX LTC area lights,
 * parameterized SolarMap, SkyTransfer, voxel-scrolling Irradiance GI probes,
 * pure stackless BVH flatten(), and contact AO.
 */

export {
  vectorTools,
  DEFAULT_CLOUD_SHADOW_DOMAIN,
  buildSunColumnsWGSL,
  defaultFoliageLighting,
  defaultGroundFieldWGSL,
} from './wgsl-common.js';
export { shadowDomain } from './cascade.js';
export { maxLights, tile, maxPerTile, lightData, tiled } from './photometry.js';
export { ltcSize, ltcFit, makeLTC, ltcWGSL } from './ltc.js';
export { aperture } from './penumbra.js';
export { indexRegions, sunBounds, eachRun, finishSurface } from './mesh-ranges.js';
export { solarRoots, districtOccluders } from './district-occlusion.js';
export {
  DEFAULT_RELIEF_BOUNDS,
  createSurveySlopeWGSL,
  createUplandLightWGSL,
  surveySlope,
  uplandLight,
} from './landform-light.js';
export {
  DEFAULT_SOLAR_PROJECTION,
  resolveSolarProjection,
  createSolarCoordinatesWGSL,
  createFarShadeWGSL,
  coordinates,
  farShade,
  SolarMap,
} from './solar-map.js';
export { DEFAULT_SKY_VIEW_BOUNDS, createReliefWGSL, reliefWGSL } from './sky-view.js';
export {
  DEFAULT_TRANSFER_BOUNDS,
  directionTable,
  createBakeSkyWGSL,
  createSkyTransferWGSL,
  bakeSky,
  skyTransferWGSL,
  SkyTransfer,
} from './transfer.js';
export { createSkylineLightWGSL, skylineLight } from './skyline-light.js';
export { ContactLight, contactAOShader } from './contact.js';
export {
  tileCullingWGSL,
  lightFunctions,
  createDirectLightingWGSL,
  lighting,
  DirectLight,
} from './lighting.js';

// Irradiance GI probe subsystem + pure stackless BVH flatten() helper
export { createIrradiance } from './irradiance/index.js';
export { staticWorld, flatten, tiltedBasis } from './irradiance/world.js';
export { Lattice, qualityLevels, tuning, stride } from './irradiance/lattice.js';
export { WorldLattice, worldStride, worldHeader, DEFAULT_WORLD_LATTICE_BOUNDS } from './irradiance/strata.js';
export { directions, bytesPerProbe, shared as irradianceSharedWGSL } from './irradiance/shared.js';
export { geometry as irradianceGeometryWGSL, localLights as irradianceLocalLightsWGSL, createTraceWGSL, trace as irradianceTraceWGSL } from './irradiance/trace.js';
export { createRegionalWGSL, regional as irradianceRegionalWGSL, createRegionalTraceWGSL, regionalTrace as irradianceRegionalTraceWGSL } from './irradiance/regional.js';
export { createInterpolateWGSL, interpolate as irradianceInterpolateWGSL } from './irradiance/interpolate.js';
export { createGatherWGSL, gather as irradianceGatherWGSL } from './irradiance/gather.js';

// RenderGraph PassNode factories
export {
  createSolarMapPass,
  createShadowCascadePass,
  createDirectLightingPass,
  createIrradiancePass,
  createContactShadowPass,
} from './passes.js';
