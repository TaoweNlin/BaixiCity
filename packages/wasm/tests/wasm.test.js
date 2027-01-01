import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import manifest from '../manifest.json' with { type: 'json' };
import {
  assertZeroImports,
  createStreamKernelAdapter,
  createWasmRuntime,
  sha256Hex,
} from '../src/index.js';

function loadBytes(relPath) {
  return fs.readFileSync(new URL(`../${relPath}`, import.meta.url));
}

test('all 5 kernels load with SHA-256 match and zero imports', async () => {
  const runtime = createWasmRuntime();
  const ids = Object.keys(manifest.kernels).sort();
  assert.deepEqual(ids, ['bake-tree', 'contact', 'mesh-compiler', 'route', 'stream']);

  for (const [id, meta] of Object.entries(manifest.kernels)) {
    const bytes = loadBytes(meta.binary);
    assert.equal(bytes.byteLength, meta.bytes, `${id} size mismatch`);
    const handle = await runtime.load({ id, bytes, expectedSha256: meta.sha256 });
    assert.equal(handle.sha256, meta.sha256);
    assert.equal(handle.baseOffset >= 0, true);
    assertZeroImports(handle.module, id);
    for (const exp of meta.exports) {
      assert.equal(typeof handle.exports[exp], 'function', `${id} missing export ${exp}`);
    }
    assert.equal(runtime.get(id), handle);
  }

  assert.ok(runtime.totalMemoryBytes() >= 5 * 65536);
  runtime.dispose();
  assert.equal(runtime.totalMemoryBytes(), 0);
  assert.equal(runtime.get('stream'), undefined);
  runtime.dispose(); // idempotent
});

test('SHA-256 mismatch is rejected', async () => {
  const runtime = createWasmRuntime();
  const bytes = loadBytes(manifest.kernels.route.binary);
  await assert.rejects(
    () => runtime.load({ id: 'route', bytes, expectedSha256: '0'.repeat(64) }),
    /SHA-256 mismatch/,
  );
  runtime.dispose();
});

test('sha256Hex matches known digest and assertZeroImports rejects imports', async () => {
  const digest = await sha256Hex(new Uint8Array([]));
  assert.equal(digest, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');

  // Minimal valid wasm importing env.f: () -> ()
  const wasmWithImport = new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    0x01, 0x04, 0x01, 0x60, 0x00, 0x00,
    0x02, 0x09, 0x01, 0x03, 0x65, 0x6e, 0x76, 0x01, 0x66, 0x00, 0x00,
  ]);
  const mod = await WebAssembly.compile(wasmWithImport);
  assert.throws(() => assertZeroImports(mod, 'bad'), /zero imports/);
});

test('route.wasm executes A* pathfinding on a real 5x5 grid with wall detour', async () => {
  const runtime = createWasmRuntime();
  const route = await runtime.load({
    id: 'route',
    bytes: loadBytes(manifest.kernels.route.binary),
    expectedSha256: manifest.kernels.route.sha256,
  });

  // route.cpp requires outer ring padded with 0 (walkable cells inside 1..w-2, 1..h-2)
  const w = 5;
  const h = 5;
  const n = w * h;
  const need = Number(route.exports.required(n));
  assert.ok(need > 0);
  const views = route.ensureCapacity(need + 64);

  const mapPtr = route.baseOffset;
  const resultPtr = Number(route.exports.result(n));
  const costsPtr = resultPtr - 32;

  // Fill map with 0 (blocked ring), interior cells class 1 (walkable)
  views.u8.fill(0, mapPtr, mapPtr + n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      views.u8[mapPtr + y * w + x] = 1;
    }
  }
  // Wall at (1,2) and (2,2), leaving (3,2) open
  views.u8[mapPtr + 2 * w + 1] = 0;
  views.u8[mapPtr + 2 * w + 2] = 0;

  // Entry cost table: class 0 blocked, class 1 cost 1
  views.u8.fill(0, costsPtr, costsPtr + 16);
  views.u8[costsPtr + 1] = 1;

  const start = 1 * w + 1;
  const goal = 3 * w + 1;
  const length = Number(route.exports.solve(w, h, start, goal, 1));
  assert.ok(length >= 5, `expected detour path length >= 5, got ${length}`);
  assert.ok(Number(route.exports.expansions()) > 0);

  const pathNodes = new Uint32Array(route.views().buffer, resultPtr, length);
  assert.equal(pathNodes[0], goal);
  assert.equal(pathNodes[length - 1], start);
  runtime.dispose();
});

test('mesh-compiler.wasm and bake-tree.wasm report SIMD lanes === 4', async () => {
  const runtime = createWasmRuntime();
  const mc = await runtime.load({
    id: 'mesh-compiler',
    bytes: loadBytes(manifest.kernels['mesh-compiler'].binary),
    expectedSha256: manifest.kernels['mesh-compiler'].sha256,
  });
  const bt = await runtime.load({
    id: 'bake-tree',
    bytes: loadBytes(manifest.kernels['bake-tree'].binary),
    expectedSha256: manifest.kernels['bake-tree'].sha256,
  });
  assert.equal(mc.exports.lanes(), 4);
  assert.equal(bt.exports.lanes(), 4);

  // Verify mesh-compiler required() works on a valid triangle mesh size
  assert.ok(Number(mc.exports.required(128, 256, 4)) > 0);
  runtime.dispose();
});

test('contact.wasm executes sphere-contact probe deterministically', async () => {
  const runtime = createWasmRuntime();
  const contact = await runtime.load({
    id: 'contact',
    bytes: loadBytes(manifest.kernels.contact.binary),
    expectedSha256: manifest.kernels.contact.sha256,
  });
  const base = contact.baseOffset;
  const fieldPtr = base;
  const spheresPtr = base + 512; // 7 * 32B = 224B
  const outPtr = base + 1024;    // 7 * 8B  = 56B
  const views = contact.ensureCapacity(base + 2048);
  const f64 = new Float64Array(views.buffer);

  // Write 7 unit-radius spheres
  for (let i = 0; i < 7; i++) {
    const idx = (spheresPtr >> 3) + i * 4;
    f64[idx] = 0;
    f64[idx + 1] = 0;
    f64[idx + 2] = 0;
    f64[idx + 3] = 0.1;
  }

  // Empty vertex count -> sentinel -0.014 across all 7 probes
  contact.exports.contacts(fieldPtr, 0, spheresPtr, outPtr);
  for (let i = 0; i < 7; i++) {
    assert.equal(f64[(outPtr >> 3) + i], -0.014);
  }
  runtime.dispose();
});

test('memory.grow() automatically rebinds views in ensureCapacity()', async () => {
  const runtime = createWasmRuntime();
  const route = await runtime.load({
    id: 'route',
    bytes: loadBytes(manifest.kernels.route.binary),
    expectedSha256: manifest.kernels.route.sha256,
  });
  const initialBytes = route.memoryByteLength();
  const initialBuffer = route.views().buffer;
  const targetBytes = initialBytes + 256 * 1024;
  const v = route.ensureCapacity(targetBytes);
  assert.equal(v.grew, true);
  assert.notEqual(v.buffer, initialBuffer);
  assert.ok(v.u8.byteLength >= targetBytes);
  assert.equal(route.views().buffer, v.buffer);
  v.u32[route.baseOffset >> 2] = 0x12345678;
  assert.equal(route.views().u32[route.baseOffset >> 2], 0x12345678);
  runtime.dispose();
});

test('createStreamKernelAdapter packs vertices, runs visibility, and supports post-processor hooks', async () => {
  const runtime = createWasmRuntime();
  const stream = await runtime.load({
    id: 'stream',
    bytes: loadBytes(manifest.kernels.stream.binary),
    expectedSha256: manifest.kernels.stream.sha256,
  });
  let hookCalls = 0;
  let bound = false;
  const adapter = createStreamKernelAdapter(stream, {
    onBindExports(exp) {
      bound = typeof exp.streams === 'function';
    },
  });
  assert.equal(bound, true);
  const off = adapter.addPackPostProcessor((heap, headOff, geom, stride) => {
    hookCalls++;
    assert.ok(heap instanceof Float32Array);
    assert.equal(stride, 8);
    assert.equal(geom.name, 'tri');
  });

  const packed = adapter.pack({
    name: 'tri',
    attributes: {
      position: { count: 3, itemSize: 3, array: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]) },
      normal: { count: 3, itemSize: 3, array: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]) },
      uv: { count: 3, itemSize: 2, array: new Float32Array([0, 0, 1, 0, 0, 1]) },
    },
  });
  assert.equal(packed.byteLength, 3 * 32);
  assert.equal(hookCalls, 1);
  off();

  // SIMD visibility test: SoA group of 4 spheres (x[4], y[4], z[4], r[4]).
  // Lane 0 visible inside cube, lanes 1..3 invalid (r = -1).
  const ranges = new Float32Array(16);
  ranges[12] = 1;  // lane 0 radius
  ranges[13] = -1; // lane 1 culled
  ranges[14] = -1; // lane 2 culled
  ranges[15] = -1; // lane 3 culled
  const planes = new Float32Array([
    1, 0, 0, 10, -1, 0, 0, 10,
    0, 1, 0, 10, 0, -1, 0, 10,
    0, 0, 1, 10, 0, 0, -1, 10,
  ]);
  const out = new Uint8Array(1);
  const visibleGroups = adapter.visibility(ranges, planes, out);
  assert.equal(visibleGroups, 1);
  assert.equal(out[0], 0b0001);

  runtime.dispose();
});
