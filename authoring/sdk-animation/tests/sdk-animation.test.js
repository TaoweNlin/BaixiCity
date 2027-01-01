import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AnimationProject,
  MMDB_STRIDE,
  bakeMmdb,
  evaluate,
  packMmdbBinary,
  queryMmdbNearest,
  retarget,
  runAnimCli,
  unpackMmdbBinary,
} from '../src/index.js';

const FULL_ACTIONSET = JSON.parse(
  fs.readFileSync(new URL('../examples/full/actionset.json', import.meta.url), 'utf8'),
);

test('AnimationProject validates full actionset and detects unreachable/invalid references', () => {
  const proj = new AnimationProject({ actionset: FULL_ACTIONSET });
  const check = proj.validate();
  assert.equal(check.valid, true);
  assert.equal(check.issues.filter((i) => i.severity === 'error').length, 0);

  const bad = structuredClone(FULL_ACTIONSET);
  bad.stateMachines['combat-fsm'].states.orphan = { type: 'clip', clipId: 'missing-clip' };
  const badProj = new AnimationProject({ actionset: bad });
  const badCheck = badProj.validate();
  assert.equal(badCheck.valid, false);
  assert.ok(badCheck.issues.some((i) => i.code === 'MISSING_CLIP'));
  assert.ok(badCheck.issues.some((i) => i.code === 'UNREACHABLE_STATE'));
});

test('retarget() scales actionset across 1.62m slim and 1.88m broad proportions preserving events & cancel windows', () => {
  const rigA = FULL_ACTIONSET.rigs['rig-a'];
  const rigB = FULL_ACTIONSET.rigs['rig-b'];
  const rt = retarget(FULL_ACTIONSET, rigA, rigB);

  assert.equal(rt.sourceProfile, 'rig-a');
  assert.equal(rt.targetProfile, 'rig-b');
  assert.ok(rt.scaleRatios.height > 1.15);
  assert.ok(rt.scaleRatios.leg > 1.15);

  const slashA = FULL_ACTIONSET.clips['attack-slash'];
  const slashB = rt.clips['attack-slash'];
  assert.deepEqual(slashB.events, slashA.events);
  assert.deepEqual(slashB.cancelWindows, slashA.cancelWindows);
  assert.ok(slashB.rootMotion[0].dz > slashA.rootMotion[0].dz);

  const evalA = evaluate(slashA, 0.3, rigA, { prevTime: 0.1 });
  const evalB = evaluate(slashB, 0.3, rigB, { prevTime: 0.1 });
  assert.equal(evalA.channels.length, 29);
  assert.equal(evalB.channels.length, 29);
  assert.ok(evalB.channels[0] > evalA.channels[0], 'Taller rig pelvis height must scale upward');
  assert.equal(evalA.canCancel('dodge'), true);
  assert.equal(evalB.canCancel('dodge'), true);
  assert.equal(evalA.events.length, 2);
  assert.equal(evalB.grounding.grounded, true);
});

test('evaluate() runs BlendTree and StateMachine with InertialPose transitions & cancel windows', () => {
  const proj = new AnimationProject({ actionset: FULL_ACTIONSET });
  const bt = proj.evaluate('locomotion-1d', 0.25, 'rig-a', { params: { speed: 2.1 } });
  assert.equal(bt.kind, 'blendTree');
  assert.ok(Math.abs(bt.weights[0] - 0.5) < 1e-4);
  assert.ok(Math.abs(bt.weights[1] - 0.5) < 1e-4);

  const fsmRes = proj.evaluate('combat-fsm', 0.42, 'rig-a', {
    params: { speed: 1.5 },
    triggers: [
      { name: 'attack', at: 0.05 },
      { name: 'dodge', at: 0.38 },
    ],
  });
  assert.equal(fsmRes.kind, 'stateMachine');
  assert.equal(fsmRes.state, 'dodge');
  assert.ok(fsmRes.transitionHistory.length >= 2);
  assert.equal(fsmRes.grounding.grounded, true);
});

test('bakeMmdb() produces deterministic 56-stride Int16Array database with SHA-256 binary codec', () => {
  const baked1 = bakeMmdb(FULL_ACTIONSET.clips, FULL_ACTIONSET.rigs['rig-b'], {
    fps: 60,
    sourceRig: FULL_ACTIONSET.rigs['rig-a'],
  });
  const baked2 = bakeMmdb(FULL_ACTIONSET.clips, FULL_ACTIONSET.rigs['rig-b'], {
    fps: 60,
    sourceRig: FULL_ACTIONSET.rigs['rig-a'],
  });
  assert.equal(baked1.bank.stride, MMDB_STRIDE);
  assert.equal(baked1.sha256, baked2.sha256);

  const packed1 = packMmdbBinary(baked1);
  const packed2 = packMmdbBinary(baked2);
  assert.ok(packed1.bytes.equals(packed2.bytes));

  const unpacked = unpackMmdbBinary(packed1.bytes);
  assert.equal(unpacked.sha256, packed1.sha256);
  assert.equal(unpacked.buffer.length, baked1.buffer.length);

  // Nearest-neighbor query returns valid frame & clip
  const match = queryMmdbNearest(unpacked, { vz: 4.2, contact: 1 });
  assert.ok(match.clipId !== null);
  assert.equal(match.channels.length, 29);

  // Tamper check
  const bad = Buffer.from(packed1.bytes);
  bad[bad.length - 1] ^= 0xff;
  assert.throws(() => unpackMmdbBinary(bad), /SHA-256 mismatch/);
});

test('locks[], regen, diff, rollback, and incremental BuildDag work on AnimationProject', async () => {
  const proj = new AnimationProject({ actionset: FULL_ACTIONSET });
  const initialSnap = proj.history.list()[0].id;

  proj.patch([{ op: 'replace', path: '/clips/attack-slash/name', value: 'Locked Hero Slash' }]);
  proj.lock('attack-slash', { reason: 'hand-keyed-timing' });

  assert.throws(
    () => proj.patch([{ op: 'replace', path: '/clips/attack-slash/name', value: 'Clobber' }]),
    (err) => err.code === 'LOCK_CONFLICT',
  );

  const next = structuredClone(FULL_ACTIONSET);
  next.clips['attack-slash'].name = 'Regenerated Slash';
  next.clips['move-idle'].name = 'Regenerated Idle';
  proj.regen(next);
  assert.equal(proj.actionset.clips['attack-slash'].name, 'Locked Hero Slash');
  assert.equal(proj.actionset.clips['move-idle'].name, 'Regenerated Idle');

  const d = proj.diff(initialSnap);
  assert.equal(d.changed, true);
  proj.rollback(initialSnap);
  assert.equal(proj.actionset.clips['attack-slash'].name, 'Horizontal Slash');

  const r1 = await proj.build();
  assert.equal(r1.rebuilt.length, 6);
  const r2 = await proj.build();
  assert.equal(r2.rebuilt.length, 0);
  assert.equal(r2.skipped.length, 6);
});

test('CLI supports rig, pose, clip, blend-tree, fsm, retarget, bake-mmdb, evaluate, validate, diff, rollback', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-anim-cli-'));
  const file = path.join(tmpDir, 'actionset.json');
  const rtOut = path.join(tmpDir, 'retargeted.json');
  const mmdbOut = path.join(tmpDir, 'motion.mmdb');
  try {
    let r = await runAnimCli(['rig', '--file', file, '--json', '--input', JSON.stringify({ id: 'rig-a', height: 1.62 })]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli(['rig', '--file', file, '--json', '--input', JSON.stringify({ id: 'rig-b', height: 1.88 })]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli(['pose', '--file', file, '--id', 'idle', '--json', '--input', JSON.stringify({ pelvis: { height: 96 } })]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli([
      'clip', '--file', file, '--json',
      '--input', JSON.stringify({
        id: 'slash',
        duration: 0.6,
        keys: [{ t: 0, pose: { pelvis: { height: 96 } } }, { t: 0.6, pose: { pelvis: { height: 94 } } }],
        cancelWindows: [{ id: 'dodge', start: 0.25, end: 0.55, tags: ['dodge'] }],
      }),
    ]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli([
      'blend-tree', '--file', file, '--json',
      '--input', JSON.stringify({ id: 'bt', type: '1d', param: 'speed', nodes: [{ clipId: 'slash', threshold: 0 }] }),
    ]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli([
      'fsm', '--file', file, '--json',
      '--input', JSON.stringify({ id: 'sm', initial: 'main', states: { main: { type: 'clip', clipId: 'slash' } }, transitions: [] }),
    ]);
    assert.equal(r.exitCode, 0);
    r = await runAnimCli(['validate', '--file', file, '--json']);
    assert.equal(r.exitCode, 0);
    assert.equal(r.envelope.data.valid, true);
    r = await runAnimCli(['retarget', '--file', file, '--src', 'rig-a', '--dst', 'rig-b', '--out', rtOut, '--json']);
    assert.equal(r.exitCode, 0);
    assert.ok(fs.existsSync(rtOut));
    r = await runAnimCli(['bake-mmdb', '--file', file, '--rig', 'rig-b', '--out', mmdbOut, '--json']);
    assert.equal(r.exitCode, 0);
    assert.ok(fs.existsSync(mmdbOut));
    r = await runAnimCli(['evaluate', '--file', file, '--id', 'slash', '--time', '0.3', '--rig', 'rig-b', '--json']);
    assert.equal(r.exitCode, 0);
    assert.equal(r.envelope.data.cancelWindows.length, 1);
    r = await runAnimCli(['diff', '--file', file, '--json']);
    assert.equal(r.exitCode, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
