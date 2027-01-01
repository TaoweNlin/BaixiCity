import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  createGameplayProject,
  tickBehaviorTree,
  stepQuestGraph,
  simulateSkill,
  evaluateTrigger,
  planSpawnerWave,
  runGameplayCli,
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Gameplay examples validate cleanly via JSON Schema + @arcforge2/controller move library', () => {
  const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/bundle.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  assert.equal(createGameplayProject(minimal).validate().ok, true);
  assert.equal(createGameplayProject(full).validate().ok, true);
});

test('tickBehaviorTree evaluates selector/sequence/parallel/inverter/condition/action & running duration', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const bt = full.behaviorTrees[0];

  // Low HP, unshielded -> inverter passes -> retreat
  const r1 = tickBehaviorTree(bt, { hp: 10, shielded: false, targetDist: 10 }, 1 / 60);
  assert.equal(r1.status, 'success');
  assert.equal(r1.blackboard.mode, 'retreat');

  // Parallel node with timed charge action -> running then success
  const bb2 = { hp: 90, shielded: false, targetDist: 2.5 };
  const r2a = tickBehaviorTree(bt, bb2, 0.1);
  // Selector falls through from running parallel? No, selector returns running!
  assert.equal(r2a.status, 'running');
  const r2b = tickBehaviorTree(bt, bb2, 0.2);
  assert.equal(r2b.status, 'success');
  assert.equal(bb2.charged, true);

  // Far away -> fallback patrol
  const r3 = tickBehaviorTree(bt, { hp: 90, shielded: true, targetDist: 20 }, 1 / 60);
  assert.equal(r3.status, 'success');
  assert.equal(r3.blackboard.mode, 'patrol');
});

test('stepQuestGraph progresses multi-step counts, rewards, completion, and fail branch', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const quest = full.quests[0];

  const partial = stepQuestGraph(quest, ['gate.entered', 'enemy.defeated']);
  assert.equal(partial.currentNode, 'clear-guards');
  assert.equal(partial.status, 'active');

  const done = stepQuestGraph(quest, partial, ['enemy.defeated', 'relay.activated']);
  assert.equal(done.status, 'completed');
  assert.equal(done.currentNode, 'complete');
  assert.equal(done.rewards.xp, 50);
  assert.equal(done.rewards.credits, 200);
  assert.equal(done.rewards.badge, 'relay-keeper');

  const failed = stepQuestGraph(quest, ['gate.entered', 'player.down']);
  assert.equal(failed.status, 'failed');
  assert.equal(failed.currentNode, 'failed');
});

test('simulateSkill runs real swept hit detection, combo chaining, cancel windows, and resource cost', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const hitRes = simulateSkill(
    full.skills,
    { id: 'dummy', x: 0, y: 0, z: 2.2, radius: 0.5 },
    { entryId: 'slash-1', chainPressTicks: [16], resources: { stamina: 50 } },
  );
  assert.equal(hitRes.ok, true);
  assert.ok(hitRes.hitCount >= 2);
  assert.equal(hitRes.hits[0].skillId, 'slash-1');
  assert.equal(hitRes.hits[1].skillId, 'slash-2');
  assert.ok(hitRes.cancelTimeline.chain.length > 0);
  assert.ok(hitRes.cancelTimeline.evade.length > 0);
  assert.equal(hitRes.resources.stamina, 35);

  const missRes = simulateSkill(
    full.skills,
    { id: 'far', x: 0, y: 0, z: 10.0, radius: 0.5 },
    { entryId: 'slash-1' },
  );
  assert.equal(missRes.hitCount, 0);

  const poorRes = simulateSkill(full.skills, { id: 'dummy', x: 0, y: 0, z: 2.0 }, { resources: { stamina: 5 } });
  assert.equal(poorRes.ok, false);
  assert.equal(poorRes.reason, 'INSUFFICIENT_RESOURCE');
});

test('evaluateTrigger and planSpawnerWave are deterministic', () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const trig = full.triggers[0];
  const e1 = evaluateTrigger(trig, [0, 1, 0], { inside: false }, { blackboard: { hasKey: true } });
  assert.deepEqual(e1.firedEvents, ['onEnter']);
  const e2 = evaluateTrigger(trig, [0, 1, 0], e1.state, { blackboard: { hasKey: true } });
  assert.deepEqual(e2.firedEvents, []); // once=true

  const w1 = planSpawnerWave(full.spawners[0], 0, [[0, 0, 0]]);
  const w2 = planSpawnerWave(full.spawners[0], 0, [[0, 0, 0]]);
  assert.deepEqual(w1, w2);
  assert.equal(w1.spawns.length, 3);
});

test('Locks, incremental BuildDag, diff/rollback, and CLI JSON envelope', async () => {
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));
  const proj = createGameplayProject(full);
  const snap = proj.commit('initial-gp');
  proj.lock('slash-1', { fields: ['cooldown'] });
  const next = structuredClone(proj.doc);
  next.skills[0].cooldown = 99;
  const merged = proj.regen(next);
  assert.equal(merged.doc.skills[0].cooldown, 0.35);

  const c1 = await proj.compile();
  const c2 = await proj.compile();
  assert.equal(c2.rebuilt.length, 0);
  assert.equal(c2.skipped.length, c1.rebuilt.length);

  proj.upsertInteractable({ id: 'extra-switch', kind: 'switch', position: [1, 0, 1], radius: 1.5 });
  assert.equal(proj.diff(snap.id).changed, true);
  proj.rollback(snap.id);
  assert.equal(proj.getInteractable('extra-switch'), null);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-gp-'));
  const file = path.join(dir, 'bundle.json');
  fs.writeFileSync(file, JSON.stringify(full), 'utf8');
  const lines = [];
  const res = await runGameplayCli(['simulate', '--project', file, '--skill', 'slash-1', '--chain', '16', '--json'], {
    stdout: (l) => lines.push(l),
  });
  assert.equal(res.exitCode, 0);
  assert.ok(JSON.parse(lines.at(-1)).data.hitCount >= 2);
  fs.rmSync(dir, { recursive: true, force: true });
});
