import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  JsGeometryKernel,
  PythonShapelySidecarKernel,
  WORLD_SCHEMA,
  compileWorld,
  createWorldBuildDag,
  decodeColbin,
  decodeNavbin,
  encodeColbin,
  encodeNavbin,
  generateDistrictFromIntent,
  queryWorld,
  regenerateWorld,
  runWorldCli,
} from '../src/index.js';
import { validateSchema } from '@arcforge2/sdk-core';

test('JsGeometryKernel supports polygon winding, point-in-polygon with holes, clipping, inset, SAT OBB, subdivision, and road ribbons', () => {
  const k = new JsGeometryKernel();
  const cw = [[0, 0], [0, 10], [10, 10], [10, 0]];
  const ccw = k.ensureWinding(cw, true);
  assert.equal(k.signedArea(ccw), 100);

  const hole = [[3, 3], [3, 7], [7, 7], [7, 3]];
  assert.equal(k.pointInPolygon([1, 1], ccw, [hole]), true);
  assert.equal(k.pointInPolygon([5, 5], ccw, [hole]), false);

  const clipped = k.clipPolygon(ccw, [[5, -2], [12, -2], [12, 12], [5, 12]]);
  assert.ok(Math.abs(k.signedArea(clipped) - 50) < 1e-3);

  const inset = k.insetPolygon(ccw, 1);
  assert.ok(Math.abs(k.signedArea(inset) - 64) < 1e-2);

  // SAT OBB overlap & clearance
  const a = { x: 0, z: 0, w: 4, d: 2, yaw: 0 };
  const b = { x: 5, z: 0, w: 4, d: 2, yaw: 0 };
  assert.equal(k.obbOverlap(a, b), false);
  assert.ok(Math.abs(k.obbClearance(a, b) - 1) < 1e-3);
  assert.equal(k.obbOverlap(a, { x: 2.5, z: 0, w: 4, d: 2, yaw: Math.PI / 6 }), true);

  // Parcel subdivision & road ribbon
  const lots = k.subdivideParcel([[0, 0], [30, 0], [30, 12], [0, 12]], 10, { setback: 1, gap: 0.5 });
  assert.equal(lots.length, 2);

  const ribbon = k.generateRoadRibbon([[0, 0], [40, 0], [40, 30]], 8, 2.5);
  assert.equal(ribbon.length, 70);
  assert.equal(ribbon.segments.length, 2);
  assert.ok(ribbon.carriagewayRibbon.length >= 6);
});

test('sliceBuildingShell cuts real doorway openings for walkIn: true shops and solid slices for closed buildings', () => {
  const k = new JsGeometryKernel();
  const walkInShop = {
    id: 'cafe_1',
    outline: [[-6, -10], [6, -10], [6, 0], [-6, 0]],
    floors: 1,
    floorHeight: 3.8,
    baseElevation: 0,
    walkIn: true,
    wallThickness: 0.25,
    doors: [{ id: 'door_main', edgeIndex: 2, offset: 0.5, width: 2.4, height: 2.6 }],
  };
  const shell = k.sliceBuildingShell(walkInShop);
  assert.equal(shell.walkIn, true);
  assert.equal(shell.openings.length, 1);
  assert.ok(Math.abs(shell.openings[0].width - 2.4) < 0.05);
  assert.ok(shell.wallSegments.some((w) => w.id.includes('lintel_door_main')));
  assert.ok(shell.interiorFloor && shell.interiorFloor.length >= 4);

  const closedBuilding = {
    id: 'office_1',
    outline: [[0, 0], [10, 0], [10, 10], [0, 10]],
    holes: [[[3, 3], [7, 3], [7, 7], [3, 7]]],
    floors: 3,
    floorHeight: 3.2,
    walkIn: false,
  };
  const solid = k.sliceBuildingShell(closedBuilding);
  assert.equal(solid.walkIn, false);
  assert.ok(solid.boxes.length >= 4);
  // Courtyard hole center should remain empty (no solid box covers [5, 5])
  const centerBlocked = solid.boxes.some((box) => Math.abs(box.x - 5) < box.w * 0.5 && Math.abs(box.z - 5) < box.d * 0.5);
  assert.equal(centerBlocked, false);
});

test('colbin and navbin binary codecs round-trip with checksum verification', () => {
  const boxes = [
    { id: 'wall_1', x: 1, y: 0, z: 2, w: 4, h: 3, d: 0.25, yaw: 0.5, flags: 1 },
    { id: 'wall_2', x: -3, y: 2.6, z: 2, w: 2.4, h: 1.2, d: 0.25, yaw: 0, flags: 1 },
  ];
  const colEnc = encodeColbin(boxes);
  const colDec = decodeColbin(colEnc.bytes);
  assert.equal(colDec.count, 2);
  assert.equal(colDec.boxes[0].id, 'wall_1');
  assert.ok(Math.abs(colDec.boxes[0].yaw - 0.5) < 1e-6);

  const corrupted = new Uint8Array(colEnc.bytes);
  corrupted[corrupted.length - 1] ^= 0xff;
  assert.throws(() => decodeColbin(corrupted), /checksum/);

  const navEnc = encodeNavbin({
    rect: [-40, -40, 40, 40],
    unit: 0.625,
    seed: { x: 0, z: 5 },
    boxes: new Float32Array([0, 0, 80, 80, 0, 1]),
  });
  const navDec = decodeNavbin(navEnc.bytes);
  assert.equal(navDec.boxes.length, 6);
  assert.deepEqual(navDec.seed, { x: 0, z: 5 });
});

test('generateDistrictFromIntent produces schema-valid world with reachable walk-in shop via route.wasm', async () => {
  const world = generateDistrictFromIntent({
    version: '2.0',
    projectId: 'test-market',
    title: 'Test Market',
    seed: 4242,
    districts: [{ id: 'mkt', purpose: 'commercial', style: 'modern', targetShops: 3, walkInShops: 1, hasPlaza: true }],
  });
  assert.equal(validateSchema(world, WORLD_SCHEMA).valid, true);
  assert.equal(world.buildings.length, 3);
  assert.equal(world.buildings.filter((b) => b.walkIn).length, 1);

  const compiled = await compileWorld(world, { verifyRoutes: true });
  assert.equal(compiled.navigation.stats.allWalkInsReachable, true);
  assert.equal(compiled.navigation.routeChecks.length, 1);
  assert.equal(compiled.navigation.routeChecks[0].reachable, true);
  assert.ok(compiled.manifest.sectors.length >= 1);
  assert.ok(compiled.manifest.bakeTasks.length >= 4);
});

test('regenerateWorld strictly protects locks[] and BuildDag skips untouched nodes', async () => {
  const full = JSON.parse(fs.readFileSync(new URL('../examples/full/world.json', import.meta.url), 'utf8'));
  const next = structuredClone(full);
  next.buildings.find((b) => b.id === 'shop_bakery').floors = 11;
  next.buildings.find((b) => b.id === 'shop_bookshop').floors = 5;

  const merged = regenerateWorld(full, next);
  assert.equal(merged.doc.buildings.find((b) => b.id === 'shop_bakery').floors, 2);
  assert.equal(merged.doc.buildings.find((b) => b.id === 'shop_bookshop').floors, 5);

  const dag = createWorldBuildDag();
  const r1 = await compileWorld(full, { dag });
  assert.equal(r1.skipped.length, 0);
  const r2 = await compileWorld(full, { dag });
  assert.equal(r2.rebuilt.length, 0);
  assert.equal(r2.skipped.length, r1.rebuilt.length);

  const ecoChanged = structuredClone(full);
  ecoChanged.ecology.push({ id: 'tree_extra', kind: 'tree', x: -29, z: -6, radius: 1.3 });
  const r3 = await compileWorld(ecoChanged, { dag });
  assert.ok(r3.rebuilt.includes('ecology'));
  assert.ok(r3.rebuilt.includes('sectors'));
  assert.ok(r3.skipped.includes('terrain'));
  assert.ok(r3.skipped.includes('collision'));
  assert.ok(r3.skipped.includes('navigation'));
});

test('PythonShapelySidecarKernel reports availability safely and falls back to JS kernel', () => {
  const sidecar = new PythonShapelySidecarKernel({ sidecarScript: null });
  const status = sidecar.isAvailable();
  assert.equal(status.available, false);
  const clipped = sidecar.clipPolygon([[0, 0], [10, 0], [10, 10], [0, 10]], [[0, 0], [4, 0], [4, 10], [0, 10]]);
  assert.ok(Math.abs(sidecar.signedArea(clipped) - 40) < 1e-3);
});

test('queryWorld and runWorldCli execute init/validate/query/patch/lock/unlock/regen/compile/diff/rollback', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'af2-world-'));
  try {
    const worldPath = path.join(tmpDir, 'world.json');
    const opsPath = path.join(tmpDir, 'ops.json');
    const distDir = path.join(tmpDir, 'dist');

    const init = await runWorldCli(['init', '--out', worldPath, '--title', 'CLI Demo', '--id', 'cli-demo', '--seed', '77', '--json']);
    assert.equal(init.exitCode, 0);
    assert.equal(init.envelope.ok, true);
    const rev1 = init.envelope.data.snapshotId;

    const val = await runWorldCli(['validate', '--world', worldPath, '--json']);
    assert.equal(val.exitCode, 0);
    assert.equal(val.envelope.data.valid, true);

    const q = await runWorldCli(['query', '--world', worldPath, '--kind', 'buildings', '--walk-in', '--json']);
    assert.equal(q.exitCode, 0);
    assert.equal(q.envelope.data.count, 1);

    const lock = await runWorldCli(['lock', '--world', worldPath, '--target', 'shop_1', '--reason', 'manual', '--json']);
    assert.equal(lock.exitCode, 0);

    fs.writeFileSync(opsPath, JSON.stringify([{ op: 'replace', path: '/buildings/0/floors', value: 9 }]));
    const blockedPatch = await runWorldCli(['patch', '--world', worldPath, '--ops', opsPath, '--json']);
    assert.equal(blockedPatch.exitCode, 4); // LOCK_CONFLICT
    assert.equal(blockedPatch.envelope.ok, false);

    const unlock = await runWorldCli(['unlock', '--world', worldPath, '--target', 'shop_1', '--json']);
    assert.equal(unlock.exitCode, 0);

    const patch = await runWorldCli(['patch', '--world', worldPath, '--ops', opsPath, '--json']);
    assert.equal(patch.exitCode, 0);
    const rev2 = patch.envelope.data.snapshotId;

    const diff = await runWorldCli(['diff', '--world', worldPath, '--from', rev1, '--to', rev2, '--json']);
    assert.equal(diff.exitCode, 0);
    assert.equal(diff.envelope.data.changed, true);

    const comp = await runWorldCli(['compile', '--world', worldPath, '--out', distDir, '--verify-routes', '--json']);
    assert.equal(comp.exitCode, 0);
    assert.equal(comp.envelope.data.navigation.allWalkInsReachable, true);
    assert.ok(fs.existsSync(path.join(distDir, 'world.colbin')));
    assert.ok(fs.existsSync(path.join(distDir, 'world.navbin')));
    assert.ok(fs.existsSync(path.join(distDir, 'chunk-manifest.json')));

    const rb = await runWorldCli(['rollback', '--world', worldPath, '--rev', rev1, '--json']);
    assert.equal(rb.exitCode, 0);
    const restored = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
    assert.equal(queryWorld(restored, { kind: 'buildings', id: 'shop_1' })[0].item.floors, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
