#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import { createGameplayProject, runGameplayCli } from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const asJson = process.argv.includes('--json');

async function main() {
  const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/bundle.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));

  const checks = [];
  checks.push({ id: 'minimal-valid', ok: createGameplayProject(minimal).validate().ok });
  const proj = createGameplayProject(full);
  checks.push({ id: 'full-valid', ok: proj.validate().ok });

  const c1 = await proj.compile();
  const c2 = await proj.compile();
  checks.push({
    id: 'dag-incremental-skip',
    ok: c1.rebuilt.length > 0 && c2.rebuilt.length === 0 && c2.skipped.length === c1.rebuilt.length,
  });

  const btRes = proj.tickBt('bt-sentinel', { hp: 10, shielded: false, targetDist: 5 }, 1 / 60);
  checks.push({ id: 'bt-tick', ok: btRes.status === 'success' && btRes.blackboard.mode === 'retreat' });

  const qRes = proj.stepQuest('q-courtyard', ['gate.entered', 'enemy.defeated', 'enemy.defeated', 'relay.activated']);
  checks.push({ id: 'quest-step', ok: qRes.status === 'completed' && qRes.rewards.badge === 'relay-keeper' });

  const simRes = proj.simulate('slash-1', { id: 'dummy', x: 0, y: 0, z: 2.2, radius: 0.5 }, { chainPressTicks: [16] });
  checks.push({ id: 'skill-simulate', ok: simRes.ok && simRes.hitCount >= 2 && Array.isArray(simRes.cancelTimeline.chain) });

  let cliOut = '';
  const cliRes = await runGameplayCli(['validate', '--project', path.join(ROOT, 'examples/full/bundle.json'), '--json'], {
    stdout: (l) => { cliOut = l; },
  });
  checks.push({ id: 'cli-validate-json', ok: cliRes.exitCode === 0 && JSON.parse(cliOut).ok === true });

  const allOk = checks.every((c) => c.ok);
  const env = allOk
    ? okEnvelope('sdk-gameplay verify', { checks })
    : errorEnvelope('sdk-gameplay verify', checks.filter((c) => !c.ok).map((c) => ({ code: 'CHECK_FAILED', path: c.id, message: `Check ${c.id} failed`, severity: 'error' })));
  console.log(asJson ? formatEnvelope(env) : (allOk ? 'PASS sdk-gameplay verify' : 'FAIL sdk-gameplay verify'));
  process.exitCode = allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR;
}

main().catch((err) => {
  console.log(asJson ? formatEnvelope(errorEnvelope('sdk-gameplay verify', err)) : err.message);
  process.exitCode = EXIT_CODES.ERROR;
});
