#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import { AnimationProject, bakeMmdb, packMmdbBinary, unpackMmdbBinary } from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const jsonMode = process.argv.includes('--json');

async function verify() {
  const checks = [];
  const minDoc = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/actionset.json'), 'utf8'));
  const fullDoc = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/actionset.json'), 'utf8'));

  // 1. Minimal validation
  const minProj = new AnimationProject({ actionset: minDoc });
  const minV = minProj.validate();
  checks.push({ id: 'minimal-validate', ok: minV.valid, issues: minV.issues.length });

  // 2. Full actionset validation
  const fullProj = new AnimationProject({ actionset: fullDoc });
  const fullV = fullProj.validate();
  checks.push({ id: 'full-validate', ok: fullV.valid, issues: fullV.issues.length });

  // 3. Cross-proportion retargeting (1.62m -> 1.88m) + grounded evaluation
  const retargeted = fullProj.retargetTo('rig-a', 'rig-b');
  const evalA = fullProj.evaluate('attack-slash', 0.32, 'rig-a', { prevTime: 0.1 });
  const evalB = fullProj.evaluate(retargeted.clips['attack-slash'], 0.32, 'rig-b', { prevTime: 0.1 });
  checks.push({
    id: 'retarget-and-evaluate',
    ok:
      evalA.channels.length === 29 &&
      evalB.channels.length === 29 &&
      evalA.cancelWindows.some((w) => w.id === 'dodge-cancel') &&
      evalB.cancelWindows.some((w) => w.id === 'dodge-cancel') &&
      evalA.events.some((e) => e.type === 'hit.active') &&
      evalB.grounding.grounded &&
      evalB.channels[0] > evalA.channels[0],
    rigAPelvisCm: evalA.channels[0],
    rigBPelvisCm: evalB.channels[0],
    eventsA: evalA.events.length,
    cancelWindowsB: evalB.cancelWindows.length,
  });

  // 4. Deterministic MMDB bake + binary round-trip
  const mmdb1 = bakeMmdb(retargeted.clips, retargeted.rigs['rig-b'], { fps: 60 });
  const mmdb2 = bakeMmdb(retargeted.clips, retargeted.rigs['rig-b'], { fps: 60 });
  const bin1 = packMmdbBinary(mmdb1);
  const bin2 = packMmdbBinary(mmdb2);
  const unpacked = unpackMmdbBinary(bin1.bytes);
  checks.push({
    id: 'mmdb-bake-determinism',
    ok: bin1.bytes.equals(bin2.bytes) && unpacked.sha256 === bin1.sha256 && mmdb1.bank.stride === 56 && mmdb1.bank.count > 100,
    frames: mmdb1.bank.count,
    clips: mmdb1.bank.clips.length,
    sha256: bin1.sha256,
    bytes: bin1.bytes.length,
  });

  // 5. Incremental BuildDag
  const run1 = await fullProj.build();
  const run2 = await fullProj.build();
  checks.push({
    id: 'incremental-dag',
    ok: run1.rebuilt.length === 6 && run2.rebuilt.length === 0 && run2.skipped.length === 6,
    rebuilt: run2.rebuilt,
    skipped: run2.skipped,
  });

  const allOk = checks.every((c) => c.ok);
  const env = allOk
    ? okEnvelope('sdk-animation verify', { passed: checks.length, total: checks.length, checks })
    : errorEnvelope('sdk-animation verify', checks.filter((c) => !c.ok).map((c) => ({ code: 'CHECK_FAILED', message: c.id })), [], { checks });

  console.log(jsonMode ? formatEnvelope(env, true) : `[sdk-animation verify] ${allOk ? 'PASS' : 'FAIL'} (${checks.filter((c) => c.ok).length}/${checks.length})`);
  process.exit(allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR);
}

verify().catch((err) => {
  const env = errorEnvelope('sdk-animation verify', err);
  console.error(jsonMode ? formatEnvelope(env, true) : err.message);
  process.exit(EXIT_CODES.ERROR);
});
