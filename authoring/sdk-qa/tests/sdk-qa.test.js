import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  acquireBrowserLock,
  auditClipping,
  auditCollisions,
  auditFootSliding,
  auditReachability,
  buildBrowserRunnerCommand,
  buildQaReport,
  checkSystemMemory,
  computeVisualDiff,
  createCheck,
  decodePng,
  encodePng,
  loadNoPointerLockGuard,
  probeBrowserRunner,
  QaReportStore,
  releaseBrowserLock,
  runBrowserQa,
  runQaSuite,
  validateQaConfig,
  validateQaReport,
  validateQaShots,
} from '../src/index.js';
import { runQaCli } from '../src/cli.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

test('no-pointer-lock.js permanently disables Element.prototype.requestPointerLock', () => {
  const guardSource = loadNoPointerLockGuard();
  class FakeElement {}
  FakeElement.prototype.requestPointerLock = () => 'locked';

  const context = vm.createContext({ Element: FakeElement });
  vm.runInContext(guardSource, context);

  const desc = Object.getOwnPropertyDescriptor(FakeElement.prototype, 'requestPointerLock');
  assert.ok(desc);
  assert.equal(desc.value, undefined);
  assert.equal(desc.writable, false);
  assert.equal(desc.configurable, false);

  // Re-running guard must be idempotent
  vm.runInContext(guardSource, context);
  assert.equal(FakeElement.prototype.requestPointerLock, undefined);
});

test('auditCollisions separates intentional mounted fixtures from illegal blockers and doorway obstruction', () => {
  const cleanScene = {
    colliders: [
      { id: 'wall-a', category: 'wall', x: 0, y: 0, z: -4, w: 8, h: 3, d: 0.3 },
      { id: 'lamp-a', category: 'fixture', tags: ['mounted'], attachTo: 'wall-a', x: -2, y: 1.5, z: -3.82, w: 0.2, h: 0.3, d: 0.2 },
      { id: 'bench-a', category: 'prop', x: 2.5, y: 0, z: 1.5, w: 1.5, h: 0.8, d: 0.6 },
    ],
    doors: [{ id: 'door-a', x: 0, z: -3.85, normalX: 0, normalZ: 1 }],
    roads: [{ id: 'road-1', width: 4, points: [[-10, 6], [10, 6]] }],
    paths: [{ id: 'path-1', points: [[-5, 2], [0, 2], [0, -2]] }],
    actors: [{ id: 'npc-1', x: -4, z: 2 }],
    anchors: [{ id: 'anchor-1', approach: { x: 2.5, z: 0.4 } }],
  };

  const okRes = auditCollisions(cleanScene);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.overlaps.length, 0);
  assert.equal(okRes.mounted.length, 1);
  assert.equal(okRes.mounted[0].b, 'lamp-a');
  assert.equal(okRes.doorBlockers.length, 0);

  const badScene = {
    colliders: [
      { id: 'wall-a', category: 'wall', x: 0, y: 0, z: -4, w: 8, h: 3, d: 0.3 },
      { id: 'crate-wall-hit', category: 'prop', x: -2, y: 0, z: -3.7, w: 1, h: 1, d: 0.6 },
      { id: 'crate-1', category: 'prop', x: 4, y: 0, z: 0, w: 1, h: 1, d: 1 },
      { id: 'crate-2', category: 'prop', x: 4.5, y: 0, z: 0, w: 1, h: 1, d: 1 },
      { id: 'door-blocker', category: 'prop', x: 0, y: 0, z: -2.9, w: 0.8, h: 1.2, d: 0.8 },
    ],
    doors: [{ id: 'door-a', x: 0, z: -3.85, normalX: 0, normalZ: 1 }],
  };

  const failRes = auditCollisions(badScene);
  assert.equal(failRes.ok, false);
  assert.ok(failRes.overlaps.some((o) => o.kind === 'prop-wall-collision'));
  assert.ok(failRes.overlaps.some((o) => o.kind === 'object-overlap'));
  assert.equal(failRes.doorBlockers.length, 1);
  assert.equal(failRes.doorBlockers[0].doorId, 'door-a');
});

test('auditFootSliding validates grounded @arcforge2/animation clip across 30/60/120Hz and catches drift/penetration/knee flip', () => {
  const clip = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples', 'full', 'clip.json'), 'utf8'));
  const passRes = auditFootSliding(clip, {
    rigProfile: 'default-170',
    frameRates: [30, 60, 120],
    duration: 0.5,
    maxMeanSlipMM: 2.0,
    maxPeakSlipMM: 10.0,
  });
  assert.equal(passRes.ok, true, JSON.stringify(passRes.issues));
  assert.deepEqual(passRes.frameRates, [30, 60, 120]);
  assert.ok(passRes.byRate['30']);
  assert.ok(passRes.byRate['60']);
  assert.ok(passRes.byRate['120']);

  // Synthetic sliding + penetrating + knee-flipped pose sequence
  const badPoses = [
    {
      t: 0,
      root: { x: 0, y: 0, z: 0, yaw: 0 },
      right: { hip: [0.08, 0.9, 0], knee: [0.08, 0.5, -0.25], ankle: [0.08, 0.083, 0], contact: true },
      left: { hip: [-0.08, 0.9, 0], knee: [-0.08, 0.5, 0.05], ankle: [-0.08, 0.02, 0], contact: true },
    },
    {
      t: 1 / 60,
      root: { x: 0, y: 0, z: 0, yaw: 0 },
      right: { hip: [0.08, 0.9, 0], knee: [0.08, 0.5, -0.25], ankle: [0.08, 0.083, 0.03], contact: true },
      left: { hip: [-0.08, 0.9, 0], knee: [-0.08, 0.5, 0.05], ankle: [-0.08, 0.02, 0], contact: true },
    },
  ];
  const failRes = auditFootSliding(badPoses, {
    rigProfile: 'default-170',
    frameRates: [60],
    maxPeakSlipMM: 2.0,
    maxPlantedPeakSlipMM: 1.0,
    maxPenetrationMM: 2.0,
  });
  assert.equal(failRes.ok, false);
  assert.ok(failRes.issues.some((i) => i.code === 'QA_FOOT_SLIDE_PEAK'));
  assert.ok(failRes.issues.some((i) => i.code === 'QA_FOOT_GROUND_PENETRATION'));
  assert.ok(failRes.issues.some((i) => i.code === 'QA_KNEE_FLIP'));
});

test('auditClipping detects capsule-capsule, capsule-box, and mesh-mesh interpenetration depths', () => {
  const clean = auditClipping({
    capsules: [
      { id: 'c1', ownerId: 'a', a: [0, 0, 0], b: [0, 1, 0], radius: 0.1 },
      { id: 'c2', ownerId: 'a', a: [0.05, 0, 0], b: [0.05, 1, 0], radius: 0.1 }, // ignored same owner
      { id: 'c3', ownerId: 'b', a: [2, 0, 0], b: [2, 1, 0], radius: 0.1 },
    ],
    boxes: [{ id: 'b1', x: 5, y: 0, z: 0, w: 1, h: 1, d: 1 }],
  });
  assert.equal(clean.ok, true);

  const hit = auditClipping({
    capsules: [
      { id: 'c1', ownerId: 'a', a: [0, 0, 0], b: [0, 1, 0], radius: 0.15 },
      { id: 'c2', ownerId: 'b', a: [0.2, 0, 0], b: [0.2, 1, 0], radius: 0.15 }, // depth 0.1
    ],
    boxes: [{ id: 'b1', x: 0.05, y: 0, z: 0, w: 0.4, h: 1, d: 0.4 }],
    meshes: [
      {
        id: 'm1',
        ownerId: 'x',
        vertices: [-1, 0, -1, 1, 0, -1, 0, 0, 1],
        indices: [0, 1, 2],
      },
      {
        id: 'm2',
        ownerId: 'y',
        vertices: [0, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
        indices: [0, 1, 2],
      },
    ],
  });
  assert.equal(hit.ok, false);
  assert.ok(hit.penetrations.some((p) => p.type === 'capsule-capsule' && p.depth >= 0.09));
  assert.ok(hit.penetrations.some((p) => p.type === 'capsule-box'));
  assert.ok(hit.penetrations.some((p) => p.type === 'mesh-mesh'));
});

test('auditReachability uses real @arcforge2/navigation + route.wasm for doorway reachability and blocked rooms', async () => {
  const nav = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples', 'full', 'nav.json'), 'utf8'));
  const okRes = await auditReachability(nav, [
    { id: 'road-to-room', from: { x: 0, z: 6 }, to: { x: 0, z: -5 }, mode: 'free' },
  ]);
  assert.equal(okRes.engine, 'route.wasm');
  assert.equal(okRes.ok, true, JSON.stringify(okRes.issues));
  assert.equal(okRes.metrics.reachableCount, 2); // 1 explicit + 1 door

  // Seal the doorway completely with a solid wall
  const blockedNav = {
    ...nav,
    obstacles: [
      ...nav.obstacles,
      { id: 'sealed-door', x: 0, y: 0, z: -2, w: 5.0, d: 0.4, h: 3.2 },
    ],
    doors: [],
  };
  const failRes = await auditReachability(blockedNav, [
    { id: 'sealed-check', from: { x: 0, z: 6 }, to: { x: 0, z: -5 }, mode: 'free' },
  ]);
  assert.equal(failRes.ok, false);
  assert.equal(failRes.issues[0].code, 'QA_NAV_UNREACHABLE');

  const negRes = await auditReachability(blockedNav, [
    { id: 'expect-blocked', from: { x: 0, z: 6 }, to: { x: 0, z: -5 }, expectReachable: false },
  ]);
  assert.equal(negRes.ok, true);
});

test('computeVisualDiff computes accurate PSNR & SSIM on raw buffers and PNG files', () => {
  const w = 16;
  const h = 16;
  const bufA = new Uint8Array(w * h * 4);
  const bufB = new Uint8Array(w * h * 4);
  const bufC = new Uint8Array(w * h * 4);

  for (let i = 0; i < w * h; i++) {
    const x = i % w;
    const y = Math.floor(i / w);
    const o = i * 4;
    bufA[o] = x * 16;
    bufA[o + 1] = y * 16;
    bufA[o + 2] = 128;
    bufA[o + 3] = 255;

    bufB[o] = Math.min(255, bufA[o] + 1);
    bufB[o + 1] = bufA[o + 1];
    bufB[o + 2] = bufA[o + 2];
    bufB[o + 3] = 255;

    bufC[o] = 255 - bufA[o];
    bufC[o + 1] = 255 - bufA[o + 1];
    bufC[o + 2] = 255 - bufA[o + 2];
    bufC[o + 3] = 255;
  }

  // Round-trip PNG codec
  const pngA = encodePng(w, h, bufA);
  const decoded = decodePng(pngA);
  assert.equal(decoded.width, w);
  assert.equal(decoded.height, h);
  assert.deepEqual(decoded.data, bufA);

  const same = computeVisualDiff({ width: w, height: h, data: bufA }, pngA);
  assert.equal(same.ok, true);
  assert.equal(same.ssim, 1);
  assert.equal(same.psnr, Infinity);
  assert.equal(same.changedPixels, 0);

  const slight = computeVisualDiff(
    { width: w, height: h, data: bufA },
    { width: w, height: h, data: bufB },
    { minSsim: 0.99, minPsnr: 45 },
  );
  assert.equal(slight.ok, true);
  assert.ok(slight.ssim > 0.999);
  assert.ok(slight.psnr > 48);

  const diffRes = computeVisualDiff(
    { width: w, height: h, data: bufA },
    { width: w, height: h, data: bufC },
    { minSsim: 0.95, minPsnr: 30, includeDiffBuffer: true },
  );
  assert.equal(diffRes.ok, false);
  assert.ok(diffRes.ssim < 0.2);
  assert.ok(diffRes.diffBuffer instanceof Uint8Array);
  assert.equal(diffRes.diffBuffer.length, w * h * 4);
});

test('browser runner enforces RAM gate, single-GPU-browser PID mutex, and stale lock reclamation', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-qa-lock-'));
  const lockFile = path.join(tmpDir, 'gpu.lock');
  try {
    // RAM gate check
    const lowMem = checkSystemMemory({ minFreeMemoryGiB: 8, freeBytes: 4 * 1024 ** 3 });
    assert.equal(lowMem.ok, false);
    const highMem = checkSystemMemory({ minFreeMemoryGiB: 8, freeBytes: 12 * 1024 ** 3 });
    assert.equal(highMem.ok, true);

    // runBrowserQa refuses immediately on low RAM without spawning Python
    const blocked = await runBrowserQa({
      targetHtml: path.join(tmpDir, 'fake.html'),
      minFreeMemoryGiB: 1024 * 1024, // guaranteed above host RAM
      lockFile,
    });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.issues[0].code, 'QA_LOW_MEMORY');
    assert.equal(fs.existsSync(lockFile), false);

    // Exclusive lock acquisition
    const lock1 = acquireBrowserLock({ lockFile, label: 'holder-1' });
    assert.throws(() => acquireBrowserLock({ lockFile, label: 'holder-2' }), (err) => err.code === 'QA_BROWSER_LOCK_BUSY');

    // Release and re-acquire
    assert.equal(releaseBrowserLock(lock1), true);
    assert.equal(fs.existsSync(lockFile), false);

    // Stale dead-PID lock is reclaimed automatically
    fs.writeFileSync(
      lockFile,
      JSON.stringify({ pid: 9999999, token: 'stale', label: 'crashed', acquiredAtMs: 0 }),
      'utf8',
    );
    const lock2 = acquireBrowserLock({ lockFile, label: 'reclaimed' });
    assert.equal(lock2.label, 'reclaimed');
    releaseBrowserLock(lock2);

    // Probe & command builder work without launching a browser
    const probe = probeBrowserRunner({ lockFile });
    assert.equal(probe.guard.valid, true);
    assert.equal(probe.runnerScript.exists, true);
    assert.equal(probe.lock.held, false);

    const cmd = buildBrowserRunnerCommand({ targetHtml: path.join(tmpDir, 'app.html'), outDir: tmpDir });
    assert.equal(cmd.payload.offline, true);
    assert.ok(cmd.guardPath.endsWith('no-pointer-lock.js'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('QaReportStore supports CRUD, locks, diff, rollback, and schema validation', () => {
  const store = new QaReportStore(buildQaReport({ label: 'v1', checks: [] }));
  const snap0 = store.listSnapshots()[0];

  store.upsertCheck(createCheck({ id: 'collisions', category: 'collisions', status: 'pass', message: 'clean' }));
  const snap1 = store.listSnapshots().at(-1);
  assert.equal(store.getCheck('collisions')?.status, 'pass');

  store.lock('collisions', { reason: 'human verified' });
  store.upsertCheck(createCheck({ id: 'collisions', category: 'collisions', status: 'fail', message: 'clobber attempt' }));
  // Locked check stays protected
  assert.equal(store.getCheck('collisions')?.status, 'pass');

  const diff = store.diff(snap0.id, snap1.id);
  assert.equal(diff.changed, true);

  store.rollback(snap0.id);
  assert.equal(store.listChecks().length, 0);
  assert.equal(validateQaReport(store.value).valid, true);
});

test('runQaCli dispatches all subcommands with valid JSON envelopes', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-qa-cli-'));
  try {
    const minCfg = path.join(ROOT, 'examples', 'minimal', 'qa-config.json');
    const fullCfg = path.join(ROOT, 'examples', 'full', 'qa-config.json');
    const scene = path.join(ROOT, 'examples', 'minimal', 'scene.json');
    const clip = path.join(ROOT, 'examples', 'full', 'clip.json');
    const prims = path.join(ROOT, 'examples', 'full', 'primitives.json');
    const nav = path.join(ROOT, 'examples', 'full', 'nav.json');
    const shots = path.join(ROOT, 'examples', 'full', 'shots.json');

    const r1 = await runQaCli(['run', '--config', minCfg, '--skip-browser', '--json']);
    assert.equal(r1.exitCode, 0);
    assert.equal(r1.envelope.ok, true);

    const r2 = await runQaCli(['run', '--config', fullCfg, '--skip-browser', '--json']);
    assert.equal(r2.exitCode, 0);
    assert.equal(r2.envelope.data.summary.total, 4);

    assert.equal((await runQaCli(['collisions', scene, '--json'])).exitCode, 0);
    assert.equal((await runQaCli(['foot-slide', clip, '--json'])).exitCode, 0);
    assert.equal((await runQaCli(['clipping', prims, '--json'])).exitCode, 0);
    assert.equal((await runQaCli(['reachability', nav, '--json'])).exitCode, 0);
    assert.equal((await runQaCli(['capture', '--probe', '--json'])).exitCode, 0);
    assert.equal((await runQaCli(['validate', shots, '--kind', 'shots', '--json'])).exitCode, 0);

    // Visual diff via CLI on generated PNG files
    const imgBuf = new Uint8Array(8 * 8 * 4).fill(120);
    const pngPathA = path.join(tmpDir, 'a.png');
    const pngPathB = path.join(tmpDir, 'b.png');
    fs.writeFileSync(pngPathA, encodePng(8, 8, imgBuf));
    fs.writeFileSync(pngPathB, encodePng(8, 8, imgBuf));
    const rDiff = await runQaCli(['diff', pngPathA, pngPathB, '--json']);
    assert.equal(rDiff.exitCode, 0);
    assert.equal(rDiff.envelope.data.ssim, 1);

    // Schema validators on example docs
    assert.equal(validateQaConfig(JSON.parse(fs.readFileSync(fullCfg, 'utf8'))).valid, true);
    assert.equal(validateQaShots(JSON.parse(fs.readFileSync(shots, 'utf8'))).valid, true);

    // Unknown command returns structured error envelope
    const rBad = await runQaCli(['bogus', '--json']);
    assert.notEqual(rBad.exitCode, 0);
    assert.equal(rBad.envelope.ok, false);
    assert.equal(rBad.envelope.errors[0].code, 'QA_UNKNOWN_COMMAND');

    // runQaSuite matches direct execution
    const suite = await runQaSuite(JSON.parse(fs.readFileSync(minCfg, 'utf8')), { baseDir: path.dirname(minCfg) });
    assert.equal(suite.status, 'pass');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
