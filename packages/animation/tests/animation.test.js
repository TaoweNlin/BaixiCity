import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { createWasmRuntime } from '@arcforge2/wasm';
import {
  DEFAULT_RIG_PROFILE,
  PILOT,
  FORM_PROFILES,
  listFormProfiles,
  getFormProfile,
  createRigProfile,
  getProfileMetrics,
  createRetargeter,
  buildRig,
  poses,
  curves,
  compile,
  joint,
  solve,
  clearSampleCache,
  FootPlan,
  InertialPose,
  HumanoidAnimator,
  motionStats,
  buildLibrary,
  selectMotion,
  encodeSemanticPose,
  decodeSemanticPose,
  evaluateClip,
  createBlendTree,
  createAnimStateMachine,
  createContactKernel,
  setContactKernelHandle,
  getContactKernelHandle,
  registerClothSolver,
  GarmentCloth,
  dispose,
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function assertVec3Finite(v, label) {
  assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `${label} must be finite: (${v.x}, ${v.y}, ${v.z})`);
}

function assertSolvedPoseValid(s, profile, label) {
  assertVec3Finite(s.base, `${label}.base`);
  assertVec3Finite(s.head, `${label}.head`);
  assertVec3Finite(s.chest, `${label}.chest`);
  for (const legKey of ['right', 'left']) {
    const leg = s[legKey];
    assertVec3Finite(leg.hip, `${label}.${legKey}.hip`);
    assertVec3Finite(leg.knee, `${label}.${legKey}.knee`);
    assertVec3Finite(leg.ankle, `${label}.${legKey}.ankle`);
    // Foot must not sink below ground datum
    assert.ok(leg.ankle.y >= profile.footFloor - 0.002, `${label}.${legKey}.ankle.y=${leg.ankle.y} below floor ${profile.footFloor}`);
    // Preserve thigh/shin lengths within tolerance
    const thighLen = leg.hip.distanceTo(leg.knee);
    const shinLen = leg.knee.distanceTo(leg.ankle);
    assert.ok(Math.abs(thighLen - profile.thigh) < 0.015, `${label}.${legKey} thighLen=${thighLen} vs ${profile.thigh}`);
    assert.ok(Math.abs(shinLen - profile.shin) < 0.015, `${label}.${legKey} shinLen=${shinLen} vs ${profile.shin}`);
  }
  for (const armKey of ['a', 'o']) {
    const arm = s[armKey];
    assertVec3Finite(arm.sh, `${label}.${armKey}.sh`);
    assertVec3Finite(arm.elbow, `${label}.${armKey}.elbow`);
    assertVec3Finite(arm.hand, `${label}.${armKey}.hand`);
  }
  assert.ok(Number.isFinite(s.hipsQ.w) && Number.isFinite(s.bodyQ.w) && Number.isFinite(s.headQ.w), `${label} quaternions must be finite`);
}

test('29-channel rig eval & parameterized RigProfile (PILOT alias)', () => {
  assert.equal(PILOT, DEFAULT_RIG_PROFILE);
  const stand = Array.from(poses.stand);
  assert.equal(stand.length, 29);

  const solved = solve([...stand, 0, 0, 0], null, 1 / 60, true, DEFAULT_RIG_PROFILE);
  assertSolvedPoseValid(solved, DEFAULT_RIG_PROFILE, 'default-stand');
  assert.ok(solved.frames && solved.frames.thighR && solved.frames.foreL);

  const compiled = compile([
    [0, 'stand'],
    [0.5, 'stand', 30, 0],
  ]);
  const sample = compiled(0.25);
  assertSolvedPoseValid(sample, DEFAULT_RIG_PROFILE, 'compiled-sample');

  const c = curves([[0, 0, 170], [1, 10, -170]], [1]);
  const mid = c(0.5);
  assert.ok(Number.isFinite(mid[0]) && Math.abs(mid[0] - 5) < 0.5);
  assert.ok(Math.abs(Math.abs(mid[1]) - 180) < 1, `Expected wrapped angle near +-180, got ${mid[1]}`);
});

test('Dual-bone IK preserves limb lengths, respects floor, and handles singularities', () => {
  const base = new T.Vector3(0, 0.9, 0);
  const tip = new T.Vector3(0, 0.08, 0);
  const pole = new T.Vector3(0, 0, 1);
  const a = 0.43;
  const b = 0.47;
  const mid = joint(base, tip.clone(), pole.clone(), a, b, 1, null, 1 / 60, 0.065);
  assertVec3Finite(mid, 'knee-ik');
  assert.ok(mid.y >= 0.065 - 1e-5, `knee below floor: ${mid.y}`);
  assert.ok(Math.abs(mid.distanceTo(base) - a) < 1e-3);
  assert.ok(Math.abs(mid.distanceTo(tip) - b) < 1e-3);

  // Near-collinear singularity pole
  const singPole = new T.Vector3(0, -1, 0);
  const midSing = joint(base, tip.clone(), singPole, a, b, -1, mid, 1 / 60, 0.065);
  assertVec3Finite(midSing, 'knee-singularity');
});

test('FootPlan and InertialPose produce smooth finite transitions', () => {
  const plan = new FootPlan();
  const inertia = new InertialPose();
  const pA = [...poses.stand];
  pA.stride = { weight: 0.5, x: 0, z: 0, cycle: 0, roll: 0, feet: [{ contact: true, phase: 0, clear: 0 }, { contact: true, phase: 6, clear: 0 }] };
  const actor = { grounded: true, y: 0, moveSpeed: 2, travel: { mode: 'move' } };

  inertia.apply(pA, actor, 1 / 60, 0, 0);
  assert.equal(inertia.mode, 'travel');
  assert.equal(inertia.transition, null);

  // Switch to stand -> triggers inertial transition offset
  const pB = [...poses.stand];
  pB[0] = 88;
  pB[7] = -30;
  pB[8] = 20;
  actor.travel = { mode: 'stand' };
  inertia.apply(pB, actor, 1 / 60, 0, 0);
  assert.equal(inertia.mode, 'stand');
  assert.ok(inertia.transition !== null);
  assert.ok(pB.every(Number.isFinite));

  // Verify FootPlan runs safely
  plan.apply(pB, actor, 1 / 60, 0, 0);
  const solved = solve([...pB, 0, 0, 0], null, 1 / 60, true, DEFAULT_RIG_PROFILE);
  plan.capture(actor, solved, 1 / 60);
  assertSolvedPoseValid(solved, DEFAULT_RIG_PROFILE, 'footplan-solved');
});

test('Motion Matching library lookup returns valid ranked match', () => {
  assert.ok(motionStats.clips > 0 && motionStats.frames > 0);
  const lib = buildLibrary();
  assert.ok(lib.buffer instanceof Int16Array);
  assert.ok(lib.bank.count === motionStats.frames);

  const actor = {
    yaw: 0,
    vx: 0,
    vz: 2.5,
    size: 1,
    moveSpeed: 2.5,
    travel: { mode: 'move', wish: 0, yaw: 0, cycle: 0.25, speed: 2.5, age: 12 },
  };
  selectMotion(actor, null, { x: 0, z: 1 });
  const match = actor.travel.match;
  assert.ok(match, 'selectMotion should populate actor.travel.match');
  assert.ok(Array.isArray(match.channels) && match.channels.length === 34);
  assert.ok(match.channels.every(Number.isFinite));
});

test('HumanoidAnimator steps cleanly across multiple ticks', () => {
  const anim = new HumanoidAnimator({ profile: DEFAULT_RIG_PROFILE });
  const actor = { grounded: true, x: 0, y: 0, z: 0, vy: 0, vx: 0, vz: 1.8, moveSpeed: 1.8, yaw: 0, size: 1, travel: { mode: 'move', wish: 0, yaw: 0, cycle: 0.1, speed: 1.8, age: 10, bank: 0 } };
  for (let i = 0; i < 6; i++) {
    const pose = anim.sample(actor, 1 / 60);
    assertSolvedPoseValid(pose, DEFAULT_RIG_PROFILE, `humanoid-tick-${i}`);
  }
});

test('Data-driven evaluateClip with rootMotion, events, cancelWindows, and loop wrap', () => {
  const clip = {
    id: 'slash',
    duration: 0.5,
    loop: false,
    keys: [
      { t: 0, pose: { pelvis: { height: 94 }, handR: { pos: [-30, -40, 15] } } },
      { t: 0.25, pose: { pelvis: { height: 86 }, handR: { pos: [-10, -10, 50] } } },
      { t: 0.5, pose: { pelvis: { height: 94 }, handR: { pos: [-30, -40, 15] } } },
    ],
    rootMotion: [
      { t: 0.25, dz: 0.4 },
      { t: 0.5, dz: 0.2 },
    ],
    events: [
      { t: 0.15, type: 'swing-sfx' },
      { t: 0.22, type: 'hitbox-on' },
      { t: 0.35, type: 'hitbox-off' },
    ],
    cancelWindows: [
      { id: 'dodge', start: 0.28, end: 0.48, tags: ['dodge', 'recovery'] },
    ],
  };

  const s1 = evaluateClip(clip, 0.24, { prevTime: 0.10, solve: true });
  assert.equal(s1.events.length, 2);
  assert.deepEqual(s1.events.map((e) => e.type), ['swing-sfx', 'hitbox-on']);
  assert.equal(s1.canCancel('dodge'), false);
  assert.ok(s1.rootMotion.dz > 0.15 && s1.rootMotion.dz < 0.45);
  assertSolvedPoseValid(s1.solved, DEFAULT_RIG_PROFILE, 'clip-eval');

  const s2 = evaluateClip(clip, 0.36, { prevTime: 0.24 });
  assert.equal(s2.events.length, 1);
  assert.equal(s2.events[0].type, 'hitbox-off');
  assert.equal(s2.canCancel('dodge'), true);
  assert.equal(s2.canCancel('recovery'), true);
  assert.equal(s2.canCancel('parry'), false);

  const sLoop = evaluateClip({ ...clip, loop: true }, 0.55, { prevTime: 0.45 });
  assert.ok(sLoop.rootMotion.dz > 0.01);

  // Round-trip named semantic pose encoding
  const encoded = encodeSemanticPose({ pelvis: { height: 92, yaw: 12 }, handR: { pos: [-25, -30, 18] } });
  const decoded = decodeSemanticPose(encoded);
  assert.equal(decoded.pelvis.height, 92);
  assert.equal(decoded.pelvis.yaw, 12);
  assert.deepEqual(decoded.handR.pos, [-25, -30, 18]);
});

test('Data-driven 1D and 2D BlendTrees blend poses and wrap angles safely', () => {
  const idle = { id: 'idle', duration: 1, loop: true, keys: [{ t: 0, pose: { pelvis: { height: 95, yaw: 170 } } }] };
  const run = { id: 'run', duration: 1, loop: true, keys: [{ t: 0, pose: { pelvis: { height: 85, yaw: -170 } } }], rootMotion: [{ t: 1, dz: 4 }] };

  const bt1d = createBlendTree({
    id: 'loco-1d',
    type: '1d',
    param: 'speed',
    nodes: [
      { clip: idle, threshold: 0 },
      { clip: run, threshold: 4 },
    ],
  });
  const mid = bt1d.evaluate(0.25, { speed: 2 }, { prevTime: 0.1, solve: true });
  assert.ok(Math.abs(mid.channels[0] - 90) < 0.01);
  // Circular blend between +170 and -170 must stay near +-180, never 0
  assert.ok(Math.abs(Math.abs(mid.channels[1]) - 180) < 0.5);
  assert.ok(mid.rootMotion.dz > 0.1);
  assertSolvedPoseValid(mid.solved, DEFAULT_RIG_PROFILE, 'blend-1d');

  const bt2d = createBlendTree({
    id: 'loco-2d',
    type: '2d',
    params: ['vx', 'vz'],
    nodes: [
      { clip: idle, position: [0, 0] },
      { clip: run, position: [0, 1] },
      { clip: run, position: [1, 0] },
    ],
  });
  const weights = bt2d.computeWeights({ vx: 0.3, vz: 0.4 });
  const sum = weights.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-6);
  const res2d = bt2d.evaluate(0.3, { vx: 0.3, vz: 0.4 });
  assert.ok(res2d.channels.every(Number.isFinite));
});

test('Data-driven AnimStateMachine executes move/attack/cancel-dodge/hit-react with InertialPose', () => {
  const moveClip = {
    id: 'move',
    duration: 0.6,
    loop: true,
    keys: [
      { t: 0, pose: { pelvis: { height: 94 }, footR: { pos: [-16, 12, 0] }, footL: { pos: [16, -12, 4] } } },
      { t: 0.3, pose: { pelvis: { height: 92 }, footR: { pos: [-16, -12, 4] }, footL: { pos: [16, 12, 0] } } },
      { t: 0.6, pose: { pelvis: { height: 94 }, footR: { pos: [-16, 12, 0] }, footL: { pos: [16, -12, 4] } } },
    ],
    rootMotion: [{ t: 0.6, dz: 1.2 }],
  };
  const attackClip = {
    id: 'attack',
    duration: 0.4,
    loop: false,
    keys: [
      { t: 0, pose: { pelvis: { height: 90 }, handR: { pos: [-30, -35, 10] } } },
      { t: 0.16, pose: { pelvis: { height: 84 }, handR: { pos: [-12, -8, 46] } } },
      { t: 0.4, pose: { pelvis: { height: 92 }, handR: { pos: [-30, -35, 10] } } },
    ],
    events: [{ t: 0.15, type: 'hit-frame' }],
    cancelWindows: [{ id: 'dodge', start: 0.18, end: 0.38, tags: ['dodge'] }],
    rootMotion: [{ t: 0.2, dz: 0.5 }],
  };
  const dodgeClip = {
    id: 'dodge',
    duration: 0.3,
    loop: false,
    keys: [
      { t: 0, pose: { pelvis: { height: 80 }, chest: { pitch: 25 } } },
      { t: 0.3, pose: { pelvis: { height: 93 }, chest: { pitch: 2 } } },
    ],
    rootMotion: [{ t: 0.3, dz: 1.1 }],
  };
  const hitReactClip = {
    id: 'hit-react',
    duration: 0.25,
    loop: false,
    keys: [
      { t: 0, pose: { pelvis: { height: 88 }, chest: { pitch: -18 } } },
      { t: 0.25, pose: { pelvis: { height: 94 }, chest: { pitch: 0 } } },
    ],
  };

  const fsm = createAnimStateMachine({
    id: 'combat',
    initial: 'move',
    states: {
      move: { clip: moveClip, loop: true },
      attack: { clip: attackClip, loop: false },
      dodge: { clip: dodgeClip, loop: false },
      'hit-react': { clip: hitReactClip, loop: false },
    },
    transitions: [
      { from: 'move', to: 'attack', trigger: 'attack', duration: 0.08 },
      { from: 'attack', to: 'dodge', trigger: 'dodge', cancelTag: 'dodge', duration: 0.06, priority: 5 },
      { from: '*', to: 'hit-react', trigger: 'hit', duration: 0.05, priority: 10 },
      { from: ['attack', 'dodge', 'hit-react'], to: 'move', exitTime: 1.0, duration: 0.1 },
    ],
  }, { profile: 'default-170' });

  let res = fsm.step(0.05);
  assert.equal(res.state, 'move');
  assertSolvedPoseValid(res.solved, getFormProfile('default-170'), 'fsm-move');

  fsm.trigger('attack');
  res = fsm.step(0.05);
  assert.equal(res.state, 'attack');
  assert.equal(res.inTransition, true);

  // Trying to dodge before cancel window opens must NOT transition
  fsm.trigger('dodge');
  res = fsm.step(0.05);
  assert.equal(res.state, 'attack');

  // Advance into hitbox event + cancel window
  let sawHit = false;
  for (let i = 0; i < 6; i++) {
    res = fsm.step(0.03);
    if (res.events.some((e) => e.type === 'hit-frame')) sawHit = true;
    assertSolvedPoseValid(res.solved, getFormProfile('default-170'), `fsm-atk-${i}`);
  }
  assert.equal(sawHit, true, 'Expected hit-frame event to fire');
  assert.equal(res.canCancel('dodge'), true);

  // Now dodge cancel succeeds!
  fsm.trigger('dodge');
  res = fsm.step(0.03);
  assert.equal(res.state, 'dodge');
  assert.equal(res.inTransition, true);

  // Global any-state hit react preempts dodge
  fsm.trigger('hit');
  res = fsm.step(0.02);
  assert.equal(res.state, 'hit-react');

  // ExitTime returns cleanly to move
  for (let i = 0; i < 15; i++) {
    res = fsm.step(0.025);
  }
  assert.equal(res.state, 'move');
  assert.ok(fsm.transitionHistory.length >= 4);

  fsm.dispose();
  assert.throws(() => fsm.step(0.01));
});

test('Cross-proportion retargeting slim-162 (1.62m) vs athletic-188 (1.88m)', () => {
  const presets = listFormProfiles();
  assert.ok(presets.includes('slim-162'));
  assert.ok(presets.includes('athletic-188'));
  assert.ok(presets.includes('default-170'));
  assert.ok(FORM_PROFILES['slim-162']);

  const slim = createRigProfile({ from: 'slim-162' });
  const tall = createRigProfile({ from: 'athletic-188' });
  assert.ok(Math.abs(slim.height - 1.62) < 0.01, `slim height=${slim.height}`);
  assert.ok(Math.abs(tall.height - 1.88) < 0.01, `tall height=${tall.height}`);

  const retargeter = createRetargeter(slim, tall);
  assert.ok(retargeter.ratios.height > 1.14 && retargeter.ratios.height < 1.18);
  assert.ok(retargeter.ratios.arm > 1.0);

  const actionClip = {
    id: 'combo-action',
    duration: 0.4,
    loop: false,
    keys: [
      { t: 0, channels: Array.from(poses.stand) },
      { t: 0.2, pose: { pelvis: { height: 84 }, footR: { pos: [-18, 22, 0] }, footL: { pos: [18, -20, 6] }, handR: { pos: [-22, -20, 40] } } },
      { t: 0.4, channels: Array.from(poses.stand) },
    ],
    rootMotion: [{ t: 0.4, dz: 0.8 }],
    events: [{ t: 0.2, type: 'impact' }],
    cancelWindows: [{ id: 'dodge', start: 0.25, end: 0.38, tags: ['dodge'] }],
  };

  const tallClip = retargeter.retargetClip(actionClip);
  assert.equal(tallClip.sourceProfile, 'slim-162');
  assert.equal(tallClip.targetProfile, 'athletic-188');
  assert.deepEqual(tallClip.events, actionClip.events);
  assert.deepEqual(tallClip.cancelWindows, actionClip.cancelWindows);
  assert.ok(tallClip.rootMotion[0].dz > actionClip.rootMotion[0].dz);

  const slimSolved = evaluateClip(actionClip, 0.2, { solve: true, profile: slim }).solved;
  const tallSolved = evaluateClip(tallClip, 0.2, { solve: true, profile: tall }).solved;
  assertSolvedPoseValid(slimSolved, slim, 'slim-162');
  assertSolvedPoseValid(tallSolved, tall, 'athletic-188');
  assert.ok(tallSolved.head.y > slimSolved.head.y + 0.1, `Expected taller head (${tallSolved.head.y} vs ${slimSolved.head.y})`);

  // Verify metrics and retargetAndSolve directly
  const sm = getProfileMetrics(slim);
  const tm = getProfileMetrics(tall);
  assert.ok(tm.legLength > sm.legLength);
  const direct = retargeter.retargetAndSolve(poses.stand);
  assertSolvedPoseValid(direct, tall, 'direct-retarget');

  // Verify generic buildRig works with neutral profiles
  const built = buildRig('slim-162');
  assert.ok(built.skeleton.bones.length > 10);
  built.dispose();
});

test('Optional @arcforge2/wasm contact kernel matches pure-JS fallback', async () => {
  const manifestPath = path.join(ROOT, 'packages/wasm/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const contactSpec = manifest.kernels.contact;
  const wasmBytes = fs.readFileSync(path.join(ROOT, 'packages/wasm', contactSpec.binary));

  const runtime = createWasmRuntime();
  const handle = await runtime.load({
    id: 'contact',
    bytes: wasmBytes,
    expectedSha256: contactSpec.sha256,
  });

  setContactKernelHandle(handle);
  assert.equal(getContactKernelHandle(), handle);

  const rig = buildRig('slim-162');
  const rows = [
    [-0.12, 1.05, 0.04, { chest: 1 }],
    [-0.14, 0.96, 0.02, { hip: 0.6, chest: 0.4 }],
    [-0.11, 0.85, -0.02, { thigh1: 1 }],
  ];
  const elbow = new T.Vector3(0.18, 1.15, 0.02);
  const wrist = new T.Vector3(0.22, 0.92, 0.12);
  const forward = new T.Vector3(0, 0, 1);

  const wasmKernel = createContactKernel(handle);
  const jsKernel = createContactKernel(null);
  assert.equal(wasmKernel.backend, 'wasm');
  assert.equal(jsKernel.backend, 'js');

  const wp = wasmKernel.contactPlan(rig, rows);
  const jp = jsKernel.contactPlan(rig, rows);
  wasmKernel.deform(wp, 1);
  jsKernel.deform(jp, 1);

  const wr = wasmKernel.contacts(wp, 1, true, elbow, wrist, forward, new T.Vector3());
  const jr = jsKernel.contacts(jp, 1, true, elbow, wrist, forward, new T.Vector3());
  assert.equal(wr.length, 7);
  for (let i = 0; i < 7; i++) {
    assert.ok(Number.isFinite(wr[i]) && Number.isFinite(jr[i]));
    assert.ok(Math.abs(wr[i] - jr[i]) < 1e-6, `Mismatch at probe ${i}: wasm=${wr[i]} js=${jr[i]}`);
  }

  rig.dispose();
  setContactKernelHandle(null);
  runtime.dispose();
});

test('GarmentCloth uses DI cloth solver without sibling physics imports', () => {
  const geom = new T.BufferGeometry();
  const pos = new Float32Array([
    0, 0, 0, 0.1, 0, 0,
    0, -0.1, 0, 0.1, -0.1, 0,
  ]);
  const nrm = new Float32Array([
    0, 0, 1, 0, 0, 1,
    0, 0, 1, 0, 0, 1,
  ]);
  const si = new Uint16Array(4 * 4);
  const sw = new Float32Array([
    1, 0, 0, 0, 1, 0, 0, 0,
    1, 0, 0, 0, 1, 0, 0, 0,
  ]);
  geom.setAttribute('position', new T.BufferAttribute(pos, 3));
  geom.setAttribute('normal', new T.BufferAttribute(nrm, 3));
  geom.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  geom.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));

  let stepCalls = 0;
  class MockClothSheet {
    constructor({ cols, rows, rest }) {
      this.count = cols * rows;
      this.ready = true;
      this.points = rest.slice();
    }
    step(_dt, target) {
      stepCalls++;
      this.points.set(target);
      return this.points;
    }
    stats() {
      return { mode: 'mock-injected', particles: this.count };
    }
  }

  registerClothSolver(MockClothSheet);
  const bone = new T.Bone();
  const skeleton = new T.Skeleton([bone]);
  const rig = {
    root: new T.Group(),
    skeleton,
    world: [new T.Matrix4()],
  };
  const cloth = new GarmentCloth(rig, [{ geometry: geom, cols: 2, rows: 2, resolution: [2, 2] }]);
  const solved = solve([...poses.stand, 0, 0, 0], null, 1 / 60, true, DEFAULT_RIG_PROFILE);
  cloth.update(solved, { x: 0, y: 0, z: 0, yaw: 0 }, 1 / 60, 0.1);
  assert.equal(stepCalls, 1);
  assert.equal(cloth.stats()[0].mode, 'mock-injected');

  cloth.dispose();
  geom.dispose();
  skeleton.dispose();
  registerClothSolver(null);
});

test('Global dispose() is idempotent and clears caches/handles', () => {
  clearSampleCache();
  dispose();
  dispose();
  assert.equal(getContactKernelHandle(), null);
});
