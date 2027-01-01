import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTRACT_VERSION,
  DEBUG_VIEWS,
  PASS_KINDS,
  RESOURCE_KINDS,
  WASM_KERNEL_IDS,
  createDefaultLensState,
  createDefaultWeatherState,
  createEmptyResourceStats,
  isFrameSize,
  isResourceKind,
  isWorldBounds,
  validateLensState,
  validateMaterialDescriptor,
  validatePassNode,
  validateSolarProjection,
  validateWasmKernelSpec,
  validateWaterPlaneSpec,
  validateWeatherState,
} from '../src/index.js';

test('constants are frozen and complete', () => {
  assert.equal(typeof CONTRACT_VERSION, 'string');
  assert.ok(Object.isFrozen(RESOURCE_KINDS));
  assert.deepEqual([...RESOURCE_KINDS], ['buffer', 'texture', 'target', 'bindGroup', 'pipeline', 'querySet']);
  assert.deepEqual([...PASS_KINDS], ['render', 'compute', 'transfer']);
  assert.deepEqual([...WASM_KERNEL_IDS], ['stream', 'route', 'mesh-compiler', 'bake-tree', 'contact']);
  assert.equal(DEBUG_VIEWS.NONE, 0);
  assert.equal(DEBUG_VIEWS.BLOOM, 17);
});

test('resource stats and kind guard', () => {
  const s = createEmptyResourceStats();
  assert.equal(s.totalBytes, 0);
  assert.equal(s.leakedOnLastReset, 0);
  for (const k of RESOURCE_KINDS) {
    assert.deepEqual(s.byKind[k], { count: 0, bytes: 0 });
    assert.equal(isResourceKind(k), true);
  }
  assert.equal(isResourceKind('unknown'), false);
});

test('geometry bounds and frame size guards', () => {
  assert.equal(isWorldBounds({ min: [-1, -2, -3], max: [1, 2, 3] }), true);
  assert.equal(isWorldBounds({ min: [5, 0, 0], max: [1, 2, 3] }), false);
  assert.equal(isWorldBounds(null), false);
  assert.equal(isFrameSize({ width: 1280, height: 720, dpr: 2 }), true);
  assert.equal(isFrameSize({ width: 0, height: 720 }), false);
  assert.equal(isFrameSize({ width: 1280, height: -1 }), false);
});

test('weather and lens validators', () => {
  const w = createDefaultWeatherState();
  assert.equal(validateWeatherState(w).valid, true);
  assert.equal(validateWeatherState({ ...w, rainIntensity: 1.5 }).valid, false);
  assert.equal(validateWeatherState({ ...w, windDirXZ: [1] }).valid, false);

  const l = createDefaultLensState();
  assert.equal(validateLensState(l).valid, true);
  assert.equal(validateLensState({ ...l, fovDeg: 200 }).valid, false);
  assert.equal(validateLensState({ ...l, focusDistance: 0 }).valid, false);
});

test('solar, water, pass, material, wasm validators', () => {
  assert.equal(
    validateSolarProjection({ originXZ: [0, 0], spanXZ: [100, 100], altitudeTop: 50, altitudeSpan: 80 }).valid,
    true,
  );
  assert.equal(
    validateSolarProjection({ originXZ: [0, 0], spanXZ: [-1, 10], altitudeTop: 50, altitudeSpan: 80 }).valid,
    false,
  );
  assert.equal(
    validateWaterPlaneSpec({
      id: 'basin',
      elevation: 0,
      bounds: { min: [-10, -1, -10], max: [10, 1, 10] },
    }).valid,
    true,
  );
  assert.equal(validateWaterPlaneSpec({ id: '', elevation: 0, bounds: null }).valid, false);

  assert.equal(validatePassNode({ id: 'clear', kind: 'render', reads: [], writes: ['hdr'], execute() {} }).valid, true);
  assert.equal(validatePassNode({ id: 'bad', kind: 'magic', execute() {} }).valid, false);

  assert.equal(validateMaterialDescriptor({ id: 'std', wgsl: '@fragment fn main() {}', shade: 1 }).valid, true);
  assert.equal(validateMaterialDescriptor({ id: '', wgsl: 123, shade: 99 }).valid, false);

  assert.equal(
    validateWasmKernelSpec({
      id: 'route',
      bytes: new Uint8Array([0, 97, 115, 109]),
      expectedSha256: 'a'.repeat(64),
    }).valid,
    true,
  );
  assert.equal(validateWasmKernelSpec({ id: 'route', bytes: 'bad', expectedSha256: 'short' }).valid, false);
});
