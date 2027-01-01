import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { validateLensState } from '@arcforge2/types';
import {
  createCameraProject,
  focalLengthToFov,
  fovToFocalLength,
  evaluateDofState,
  evaluateShake,
  evaluateTrack,
  simulateFollowRig,
  runCameraCli,
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Camera focalLength/FOV roundtrip and DoF hyperfocal math', () => {
  const fov = focalLengthToFov(35, 24);
  const back = fovToFocalLength(fov, 24);
  assert.ok(Math.abs(back - 35) < 1e-6);
  const dof = evaluateDofState({ focalLengthMm: 50, aperture: 2.0, focusDistance: 4.0 });
  assert.ok(dof.nearFocus < 4.0 && dof.farFocus > 4.0);
  assert.ok(dof.hyperfocalDistance > 4.0);
});

test('Catmull-Rom & cubic spline evaluation produce valid LensState curves', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/sequence.json'), 'utf8'));
  const proj = createCameraProject(full);
  assert.equal(proj.validate().ok, true);

  const s0 = evaluateTrack(full.tracks[0], 0);
  const sMid = evaluateTrack(full.tracks[0], 1.75);
  assert.ok(sMid.lens.focalLengthMm > s0.lens.focalLengthMm);
  assert.ok(validateLensState(sMid.lens).valid);
  assert.equal(sMid.lens.dofEnabled, true);

  const cMid = evaluateTrack(full.tracks[1], 1.5);
  assert.ok(validateLensState(cMid.lens).valid);
  assert.ok(cMid.position[0] < 1.8 && cMid.position[0] > -0.9);
});

test('Transition blending and closed-form Spring camera shake layering', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/sequence.json'), 'utf8'));
  const proj = createCameraProject(full);

  const blend = proj.evaluate(3.15);
  assert.equal(blend.activeTransition, 'blend-to-closeup');
  assert.ok(blend.lens.focalLengthMm > 50 && blend.lens.focalLengthMm < 85);

  const sh = evaluateShake(full.shakes[0], 0.08);
  assert.equal(sh.active, true);
  assert.ok(sh.magnitude > 0.01);

  const shaken = proj.evaluate(3.68);
  assert.ok(shaken.activeShakes.includes('impact-kick'));
  assert.notEqual(shaken.shakeOffset.upward, 0);
});

test('Follow rig obstacle avoidance delegates cleanly to ShoulderCamera', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/sequence.json'), 'utf8'));
  const wallProbe = (from, to) => {
    if (to.z > 1.8) return { t: 1.2, point: { x: to.x, y: to.y, z: 1.8 }, normal: { x: 0, y: 0, z: -1 } };
    return null;
  };
  const frames = simulateFollowRig(full.rigs[0], wallProbe, [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0.5 },
  ]);
  assert.equal(frames.length, 2);
  assert.equal(frames[0].avoidedObstacle, true);
  assert.ok(frames[0].arm < full.rigs[0].distance);
});

test('Locks, diff/rollback, incremental BuildDag, and CLI JSON envelope', async () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/sequence.json'), 'utf8'));
  const proj = createCameraProject(full);
  const snap = proj.commit('base');
  proj.lock('impact-kick', { fields: ['duration'] });
  const next = structuredClone(proj.doc);
  next.shakes[0].duration = 9.0;
  const merged = proj.regen(next);
  assert.equal(merged.doc.shakes[0].duration, 0.65);

  const c1 = await proj.compile();
  const c2 = await proj.compile();
  assert.equal(c2.rebuilt.length, 0);
  assert.equal(c2.skipped.length, c1.rebuilt.length);

  proj.upsertShake({ id: 'micro', duration: 0.2, axes: { lateral: { frequency: 8, damping: 0.8, impulse: 0.2 } } });
  assert.equal(proj.diff(snap.id).changed, true);
  proj.rollback(snap.id);
  assert.equal(proj.getShake('micro'), null);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-cam-'));
  const file = path.join(dir, 'seq.json');
  fs.writeFileSync(file, JSON.stringify(full), 'utf8');
  const lines = [];
  const res = await runCameraCli(['evaluate', '--project', file, '--time', '2.0', '--json'], { stdout: (l) => lines.push(l) });
  assert.equal(res.exitCode, 0);
  assert.equal(JSON.parse(lines.at(-1)).ok, true);
  fs.rmSync(dir, { recursive: true, force: true });
});
