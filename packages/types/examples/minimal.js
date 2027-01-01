import {
  CONTRACT_VERSION,
  DEBUG_VIEWS,
  createDefaultLensState,
  createDefaultWeatherState,
  createEmptyResourceStats,
  validatePassNode,
  validateSolarProjection,
} from '../src/index.js';

const weather = createDefaultWeatherState({ cloudCover: 0.6, wetness: 0.4 });
const lens = createDefaultLensState({ focalLengthMm: 50, dofEnabled: true });
const stats = createEmptyResourceStats();
const passCheck = validatePassNode({ id: 'gbuffer', kind: 'render', writes: ['base'], execute() {} });
const solarCheck = validateSolarProjection({
  originXZ: [0, 0],
  spanXZ: [120, 120],
  altitudeTop: 40,
  altitudeSpan: 60,
});

console.log({
  version: CONTRACT_VERSION,
  debugDepth: DEBUG_VIEWS.DEPTH,
  weather,
  lens,
  totalBytes: stats.totalBytes,
  passCheck,
  solarCheck,
});
