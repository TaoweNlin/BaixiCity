/**
 * @arcforge2/types — Runtime constants, default factories, and contract validators.
 * Level 0 package: zero internal or external dependencies.
 */

export const CONTRACT_VERSION = '2.1.0';

/** @type {readonly import('./index.d.ts').ResourceKind[]} */
export const RESOURCE_KINDS = Object.freeze([
  'buffer',
  'texture',
  'target',
  'bindGroup',
  'pipeline',
  'querySet',
]);

/** @type {readonly import('./index.d.ts').PassKind[]} */
export const PASS_KINDS = Object.freeze(['render', 'compute', 'transfer']);

/** @type {readonly import('./index.d.ts').WasmKernelId[]} */
export const WASM_KERNEL_IDS = Object.freeze([
  'stream',
  'route',
  'mesh-compiler',
  'bake-tree',
  'contact',
]);

/**
 * Standard DebugInspector output view identifiers (matching ARCHITECTURE.md §4.7).
 */
export const DEBUG_VIEWS = Object.freeze({
  NONE: 0,
  ALBEDO: 1,
  OCT_NORMAL: 2,
  SURFACE: 3,
  EMISSION: 4,
  DIRECT_AO: 5,
  FLOW: 6,
  DEPTH: 7,
  DIRECT_HDR: 8,
  BLOOM: 17,
});

const RESOURCE_KIND_SET = new Set(RESOURCE_KINDS);
const PASS_KIND_SET = new Set(PASS_KINDS);

/**
 * @param {unknown} value
 * @returns {value is number}
 */
function isFiniteNum(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * @param {unknown} value
 * @returns {value is [number, number]}
 */
function isVec2(value) {
  return Array.isArray(value) && value.length === 2 && isFiniteNum(value[0]) && isFiniteNum(value[1]);
}

/**
 * @param {unknown} value
 * @returns {value is [number, number, number]}
 */
function isVec3(value) {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    isFiniteNum(value[0]) &&
    isFiniteNum(value[1]) &&
    isFiniteNum(value[2])
  );
}

/**
 * @param {unknown} value
 * @returns {value is import('./index.d.ts').WorldBounds}
 */
export function isWorldBounds(value) {
  if (!value || typeof value !== 'object') return false;
  const b = /** @type {any} */ (value);
  if (!isVec3(b.min) || !isVec3(b.max)) return false;
  return b.min[0] <= b.max[0] && b.min[1] <= b.max[1] && b.min[2] <= b.max[2];
}

/**
 * @param {unknown} value
 * @returns {value is import('./index.d.ts').FrameSize}
 */
export function isFrameSize(value) {
  if (!value || typeof value !== 'object') return false;
  const s = /** @type {any} */ (value);
  return isFiniteNum(s.width) && s.width > 0 && isFiniteNum(s.height) && s.height > 0 &&
    (s.dpr === undefined || (isFiniteNum(s.dpr) && s.dpr > 0));
}

/**
 * Create a clean ResourceStats snapshot with zero counts/bytes across all kinds.
 * @returns {import('./index.d.ts').ResourceStats}
 */
export function createEmptyResourceStats() {
  /** @type {Record<string, { count: number; bytes: number }>} */
  const byKind = {};
  for (const kind of RESOURCE_KINDS) {
    byKind[kind] = { count: 0, bytes: 0 };
  }
  return {
    totalBytes: 0,
    byKind: /** @type {import('./index.d.ts').ResourceStats['byKind']} */ (byKind),
    leakedOnLastReset: 0,
  };
}

/**
 * Create a neutral WeatherState object.
 * @param {Partial<import('./index.d.ts').WeatherState>} [overrides]
 * @returns {import('./index.d.ts').WeatherState}
 */
export function createDefaultWeatherState(overrides = {}) {
  return {
    cloudCover: 0.25,
    rainIntensity: 0,
    wetness: 0,
    windSpeed: 1.5,
    windDirXZ: [1, 0],
    umbrellaActive: false,
    covered: false,
    ...overrides,
  };
}

/**
 * Create a neutral LensState object.
 * @param {Partial<import('./index.d.ts').LensState>} [overrides]
 * @returns {import('./index.d.ts').LensState}
 */
export function createDefaultLensState(overrides = {}) {
  return {
    fovDeg: 50,
    focalLengthMm: 35,
    aperture: 4.0,
    focusDistance: 10,
    shutterAngleDeg: 180,
    exposureBias: 0,
    dofEnabled: false,
    motionBlurEnabled: true,
    rushAmount: 0,
    ...overrides,
  };
}

/**
 * Validate a ResourceKind string.
 * @param {unknown} kind
 * @returns {kind is import('./index.d.ts').ResourceKind}
 */
export function isResourceKind(kind) {
  return typeof kind === 'string' && RESOURCE_KIND_SET.has(/** @type {any} */ (kind));
}

/**
 * Validate a WeatherState object and return structured error messages.
 * @param {unknown} value
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateWeatherState(value) {
  const errors = [];
  if (!value || typeof value !== 'object') {
    return { valid: false, errors: ['WeatherState must be an object'] };
  }
  const w = /** @type {any} */ (value);
  for (const key of ['cloudCover', 'rainIntensity', 'wetness']) {
    if (!isFiniteNum(w[key]) || w[key] < 0 || w[key] > 1) {
      errors.push(`${key} must be a finite number in [0, 1]`);
    }
  }
  if (!isFiniteNum(w.windSpeed) || w.windSpeed < 0) {
    errors.push('windSpeed must be a non-negative finite number');
  }
  if (!isVec2(w.windDirXZ)) {
    errors.push('windDirXZ must be a finite [x, z] tuple');
  }
  if (w.shelterTileOrigin !== undefined && !isVec2(w.shelterTileOrigin)) {
    errors.push('shelterTileOrigin must be a finite [x, z] tuple');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a LensState object.
 * @param {unknown} value
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateLensState(value) {
  const errors = [];
  if (!value || typeof value !== 'object') {
    return { valid: false, errors: ['LensState must be an object'] };
  }
  const l = /** @type {any} */ (value);
  if (!isFiniteNum(l.fovDeg) || l.fovDeg <= 1 || l.fovDeg >= 179) {
    errors.push('fovDeg must be in (1, 179)');
  }
  if (!isFiniteNum(l.focusDistance) || l.focusDistance <= 0) {
    errors.push('focusDistance must be > 0');
  }
  if (l.aperture !== undefined && (!isFiniteNum(l.aperture) || l.aperture <= 0)) {
    errors.push('aperture must be > 0');
  }
  if (l.shutterAngleDeg !== undefined && (!isFiniteNum(l.shutterAngleDeg) || l.shutterAngleDeg < 0 || l.shutterAngleDeg > 360)) {
    errors.push('shutterAngleDeg must be in [0, 360]');
  }
  if (l.rushAmount !== undefined && (!isFiniteNum(l.rushAmount) || l.rushAmount < 0 || l.rushAmount > 1)) {
    errors.push('rushAmount must be in [0, 1]');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a SolarProjectionSpec object.
 * @param {unknown} value
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateSolarProjection(value) {
  const errors = [];
  if (!value || typeof value !== 'object') {
    return { valid: false, errors: ['SolarProjectionSpec must be an object'] };
  }
  const s = /** @type {any} */ (value);
  if (!isVec2(s.originXZ)) errors.push('originXZ must be a finite [x, z] tuple');
  if (!isVec2(s.spanXZ) || s.spanXZ[0] <= 0 || s.spanXZ[1] <= 0) {
    errors.push('spanXZ must be positive finite [w, h]');
  }
  if (!isFiniteNum(s.altitudeTop)) errors.push('altitudeTop must be finite');
  if (!isFiniteNum(s.altitudeSpan) || s.altitudeSpan <= 0) errors.push('altitudeSpan must be > 0');
  if (s.coarseBoundsXZ !== undefined) {
    if (!Array.isArray(s.coarseBoundsXZ) || s.coarseBoundsXZ.length !== 4 || !s.coarseBoundsXZ.every(isFiniteNum)) {
      errors.push('coarseBoundsXZ must be a finite 4-tuple');
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a WaterPlaneSpec object.
 * @param {unknown} value
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateWaterPlaneSpec(value) {
  const errors = [];
  if (!value || typeof value !== 'object') {
    return { valid: false, errors: ['WaterPlaneSpec must be an object'] };
  }
  const w = /** @type {any} */ (value);
  if (typeof w.id !== 'string' || !w.id.length) errors.push('id must be a non-empty string');
  if (!isFiniteNum(w.elevation)) errors.push('elevation must be finite');
  if (!isWorldBounds(w.bounds)) errors.push('bounds must be a valid WorldBounds');
  if (w.farSpan !== undefined && (!isFiniteNum(w.farSpan) || w.farSpan < 0)) {
    errors.push('farSpan must be non-negative finite');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a PassNode contract before registering into a RenderGraph.
 * @param {unknown} node
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validatePassNode(node) {
  const errors = [];
  if (!node || typeof node !== 'object') {
    return { valid: false, errors: ['PassNode must be an object'] };
  }
  const p = /** @type {any} */ (node);
  if (typeof p.id !== 'string' || !p.id.trim()) errors.push('id must be a non-empty string');
  if (!PASS_KIND_SET.has(p.kind)) errors.push(`kind must be one of: ${PASS_KINDS.join(', ')}`);
  if (typeof p.execute !== 'function') errors.push('execute must be a function');
  if (p.reads !== undefined && (!Array.isArray(p.reads) || !p.reads.every((/** @type {unknown} */ x) => typeof x === 'string'))) {
    errors.push('reads must be an array of string resource ids');
  }
  if (p.writes !== undefined && (!Array.isArray(p.writes) || !p.writes.every((/** @type {unknown} */ x) => typeof x === 'string'))) {
    errors.push('writes must be an array of string resource ids');
  }
  if (p.enabled !== undefined && typeof p.enabled !== 'function') {
    errors.push('enabled must be a function when provided');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a MaterialDescriptor contract.
 * @param {unknown} desc
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateMaterialDescriptor(desc) {
  const errors = [];
  if (!desc || typeof desc !== 'object') {
    return { valid: false, errors: ['MaterialDescriptor must be an object'] };
  }
  const m = /** @type {any} */ (desc);
  if (typeof m.id !== 'string' || !m.id.trim()) errors.push('id must be a non-empty string');
  if (typeof m.wgsl !== 'string') errors.push('wgsl must be a string');
  if (m.shade !== undefined && (!Number.isInteger(m.shade) || m.shade < 0 || m.shade > 15)) {
    errors.push('shade must be an integer in [0, 15]');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate a WasmKernelSpec before passing to WasmRuntime.load().
 * @param {unknown} spec
 * @returns {{ valid: boolean; errors: string[] }}
 */
export function validateWasmKernelSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== 'object') {
    return { valid: false, errors: ['WasmKernelSpec must be an object'] };
  }
  const s = /** @type {any} */ (spec);
  if (typeof s.id !== 'string' || !s.id.trim()) errors.push('id must be a non-empty string');
  if (!(s.bytes instanceof ArrayBuffer || ArrayBuffer.isView(s.bytes))) {
    errors.push('bytes must be an ArrayBuffer or ArrayBufferView');
  }
  if (s.expectedSha256 !== undefined && (typeof s.expectedSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(s.expectedSha256))) {
    errors.push('expectedSha256 must be a 64-character hex string');
  }
  return { valid: errors.length === 0, errors };
}
