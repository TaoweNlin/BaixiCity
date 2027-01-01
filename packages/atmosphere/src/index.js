/**
 * @arcforge2/atmosphere — Public API
 * WebGPU-only compute sky, atmospheric scattering, 3D volumetric clouds,
 * cloud shadow map, GGX prefiltered IBL, froxel volumetric air, analytic
 * light-shaft cones, world-space rain, and generic WeatherController.
 */

export {
  alphaBlend,
  vectorTools,
  defaultPhotometryWGSL,
  defaultShadowDomainWGSL,
  buildDefaultSolarCoordsWGSL,
} from './wgsl-common.js';
export {
  DEFAULT_WEATHER_PRESETS,
  DEFAULT_LIGHTING_GRADES,
  gradeOf,
  WeatherController,
} from './weather.js';
export { DEFAULT_CLOUD_DOMAIN, createSunColumnsWGSL, sunColumns } from './solar-disc.js';
export { conesWGSL } from './cones.js';
export { common as atmosphereCommonWGSL, transmittance, skyView } from './sky/atmosphere.js';
export { cloudAtlas, stormCells, banks } from './sky/storm.js';
export {
  noiseVolume,
  cloudLayer,
  DEFAULT_CLOUD_SHADOW_BOUNDS,
  createSunlightMapWGSL,
  createCloudFilterWGSL,
  sunlightMap,
  cloudFilter,
} from './sky/clouds.js';
export { resolve, seedLight, probe } from './sky/probe.js';
export { createSky } from './sky/index.js';
export { createAirVolumeWGSL, createAirResolveWGSL, Air } from './air.js';
export { falling as rainWGSL, Precipitation } from './rain.js';
export { createSkyPass, createRainPass, createAirVolumePass } from './passes.js';
