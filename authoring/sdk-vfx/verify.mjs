#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import { createVfxProject, VFX_CAPABILITIES, runVfxCli } from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const asJson = process.argv.includes('--json');

async function main() {
  const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/bundle.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/bundle.json'), 'utf8'));

  const checks = [];
  const pMin = createVfxProject(minimal);
  const vMin = pMin.validate();
  checks.push({ id: 'minimal-valid', ok: vMin.ok, errors: vMin.errors.length });

  const pFull = createVfxProject(full);
  const vFull = pFull.validate();
  checks.push({ id: 'full-valid', ok: vFull.ok, errors: vFull.errors.length });

  const c1 = await pFull.compile();
  const c2 = await pFull.compile();
  checks.push({
    id: 'dag-incremental-skip',
    ok: c1.rebuilt.length > 0 && c2.rebuilt.length === 0 && c2.skipped.length === c1.rebuilt.length,
    rebuilt1: c1.rebuilt.length,
    skipped2: c2.skipped.length,
  });

  const sample = pFull.sample(0.1, { point: [1, 1, 0], bones: { hand_r: { position: [0.5, 1.2, 0.3] } } });
  checks.push({
    id: 'sample-active',
    ok: sample.emitters.length === 3 && sample.trails[0].active && sample.firedEvents.length >= 1,
    firedEvents: sample.firedEvents.length,
    particleTypes: VFX_CAPABILITIES.particleTypeCount,
  });

  let cliOut = '';
  const cliRes = await runVfxCli(['validate', '--project', path.join(ROOT, 'examples/full/bundle.json'), '--json'], {
    stdout: (line) => { cliOut = line; },
  });
  const parsed = JSON.parse(cliOut);
  checks.push({ id: 'cli-validate-json', ok: cliRes.exitCode === 0 && parsed.ok === true });

  const allOk = checks.every((c) => c.ok);
  const env = allOk
    ? okEnvelope('sdk-vfx verify', { checks, capabilities: VFX_CAPABILITIES })
    : errorEnvelope('sdk-vfx verify', checks.filter((c) => !c.ok).map((c) => ({ code: 'CHECK_FAILED', path: c.id, message: `Check ${c.id} failed`, severity: 'error' })));
  console.log(asJson ? formatEnvelope(env) : (allOk ? 'PASS sdk-vfx verify' : 'FAIL sdk-vfx verify'));
  process.exitCode = allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR;
}

main().catch((err) => {
  console.log(asJson ? formatEnvelope(errorEnvelope('sdk-vfx verify', err)) : err.message);
  process.exitCode = EXIT_CODES.ERROR;
});
