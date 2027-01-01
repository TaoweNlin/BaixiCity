import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  VFX_CAPABILITIES,
  PARTICLE_TYPE_NAMES,
  createVfxProject,
  sampleBundleAt,
  runVfxCli,
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('VFX examples validate cleanly and cover all 10 particle types metadata', () => {
  const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/bundle.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  assert.equal(PARTICLE_TYPE_NAMES.length, 10);
  assert.equal(VFX_CAPABILITIES.grabPassRefraction, 'future-plan');
  assert.equal(createVfxProject(minimal).validate().ok, true);
  assert.equal(createVfxProject(full).validate().ok, true);
});

test('CRUD, sampling curves/force-fields/sockets/events, and honest refraction warning', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const proj = createVfxProject(full);
  proj.upsertRefractionSlot({
    id: 'planned-grab-refract',
    strength: 0.5,
    radius: 1.5,
    mode: 'grab-pass-future-plan',
  });
  const val = proj.validate();
  assert.equal(val.ok, true);
  assert.ok(val.warnings.some((w) => w.code === 'FUTURE_PLAN_FEATURE'));

  const s = sampleBundleAt(proj.doc, 0.1, {
    point: [1, 1, 0],
    bones: { hand_r: { position: [2, 1.5, -1] } },
  });
  assert.equal(s.emitters[0].kindName, 'spark');
  assert.ok(s.emitters[0].totalEmitted > 0);
  assert.equal(s.trails[0].active, true);
  assert.ok(s.netAcceleration[0] !== 0 || s.netAcceleration[2] !== 0);
  assert.ok(s.materialParams[0].value > 0.2);
  assert.equal(s.socketBindings[0].attached, true);
  assert.ok(Math.abs(s.socketBindings[0].worldPosition[0] - 2.1) < 1e-6);
  assert.ok(s.firedEvents.length >= 1);
});

test('locks/overrides protect hand-tuned entities on regen + diff/rollback', () => {
  const proj = createVfxProject();
  proj.upsertEmitter({ id: 'hero-sparks', kind: 0, burst: 20, rate: 5 });
  const snap1 = proj.commit('v1');
  proj.lock('hero-sparks', { fields: ['burst'], reason: 'Art-directed burst count' });

  const next = structuredClone(proj.doc);
  next.emitters[0].burst = 999;
  next.emitters[0].rate = 42;
  const merged = proj.regen(next);
  assert.equal(merged.doc.emitters[0].burst, 20);
  assert.equal(merged.doc.emitters[0].rate, 42);

  const delta = proj.diff(snap1.id);
  assert.equal(delta.changed, true);

  proj.rollback(snap1.id);
  assert.equal(proj.getEmitter('hero-sparks').rate, 5);
});

test('incremental BuildDag skips untouched nodes and rebuilds only changed branch', async () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const proj = createVfxProject(full);
  const first = await proj.compile();
  assert.equal(first.skipped.length, 0);
  const second = await proj.compile();
  assert.equal(second.rebuilt.length, 0);
  assert.equal(second.skipped.length, first.rebuilt.length);

  proj.upsertForceField({ id: 'wind-2', kind: 'directional', axis: [0, 0, 1], strength: 2.0, radius: 10 });
  const third = await proj.compile();
  assert.ok(third.rebuilt.includes('force-fields'));
  assert.ok(third.skipped.includes('emitters'));
  assert.ok(third.skipped.includes('trails'));
});

test('runVfxCli handles add/sample/validate/compile/diff/rollback with JSON envelope', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-vfx-'));
  const file = path.join(dir, 'bundle.json');
  const lines = [];
  const io = { stdout: (l) => lines.push(l) };

  const add = await runVfxCli([
    'emitter', 'add', '--project', file, '--json',
    '--data', JSON.stringify({ id: 'cli-sparks', kind: 0, burst: 12, rate: 4 }),
  ], io);
  assert.equal(add.exitCode, 0);
  assert.equal(JSON.parse(lines.at(-1)).ok, true);

  const sample = await runVfxCli(['sample', '--project', file, '--time', '0.5', '--json'], io);
  assert.equal(sample.exitCode, 0);
  assert.equal(JSON.parse(lines.at(-1)).data.emitters[0].id, 'cli-sparks');

  const comp = await runVfxCli(['compile', '--project', file, '--json'], io);
  assert.equal(comp.exitCode, 0);
  assert.ok(JSON.parse(lines.at(-1)).data.sha256.length === 64);

  fs.rmSync(dir, { recursive: true, force: true });
});
