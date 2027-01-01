#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import { validateLensState } from '@arcforge2/types';
import { createCameraProject, runCameraCli } from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const asJson = process.argv.includes('--json');

async function main() {
  const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/sequence.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/sequence.json'), 'utf8'));

  const checks = [];
  checks.push({ id: 'minimal-valid', ok: createCameraProject(minimal).validate().ok });
  const proj = createCameraProject(full);
  checks.push({ id: 'full-valid', ok: proj.validate().ok });

  const c1 = await proj.compile();
  const c2 = await proj.compile();
  checks.push({
    id: 'dag-incremental-skip',
    ok: c1.rebuilt.length > 0 && c2.rebuilt.length === 0 && c2.skipped.length === c1.rebuilt.length,
  });

  const sMid = proj.evaluate(3.1);
  const sShake = proj.evaluate(3.65);
  checks.push({
    id: 'evaluate-transition-and-lens',
    ok: sMid.activeTransition === 'blend-to-closeup' && validateLensState(sMid.lens).valid,
  });
  checks.push({
    id: 'evaluate-spring-shake',
    ok: sShake.activeShakes.includes('impact-kick') && sShake.shakeOffset.upward !== 0,
  });

  const rigFrames = proj.simulateRig(
    'tps-shoulder',
    (from, to) => (to.z > 2 ? { t: 1.5, point: { x: to.x, y: to.y, z: 2 }, normal: { x: 0, y: 0, z: -1 } } : null),
    [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1.2 }],
  );
  checks.push({ id: 'follow-rig-avoidance', ok: rigFrames.length === 2 && rigFrames[1].avoidedObstacle });

  let cliOut = '';
  const cliRes = await runCameraCli(['evaluate', '--project', path.join(ROOT, 'examples/full/sequence.json'), '--time', '1.0', '--json'], {
    stdout: (l) => { cliOut = l; },
  });
  checks.push({ id: 'cli-evaluate-json', ok: cliRes.exitCode === 0 && JSON.parse(cliOut).ok === true });

  const allOk = checks.every((c) => c.ok);
  const env = allOk
    ? okEnvelope('sdk-camera verify', { checks })
    : errorEnvelope('sdk-camera verify', checks.filter((c) => !c.ok).map((c) => ({ code: 'CHECK_FAILED', path: c.id, message: `Check ${c.id} failed`, severity: 'error' })));
  console.log(asJson ? formatEnvelope(env) : (allOk ? 'PASS sdk-camera verify' : 'FAIL sdk-camera verify'));
  process.exitCode = allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR;
}

main().catch((err) => {
  console.log(asJson ? formatEnvelope(errorEnvelope('sdk-camera verify', err)) : err.message);
  process.exitCode = EXIT_CODES.ERROR;
});
