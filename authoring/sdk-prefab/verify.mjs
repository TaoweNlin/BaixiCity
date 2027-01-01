#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import { AssetRegistryV2, unpackArcAsset } from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const jsonMode = process.argv.includes('--json');

async function verify() {
  const checks = [];
  const minimalPath = path.join(ROOT, 'examples/minimal/bundle.json');
  const fullPath = path.join(ROOT, 'examples/full/bundle.json');

  // 1. Validate minimal bundle
  const minBundle = JSON.parse(fs.readFileSync(minimalPath, 'utf8'));
  const minReg = new AssetRegistryV2({ bundle: minBundle });
  const minValid = minReg.validate();
  checks.push({ id: 'minimal-validate', ok: minValid.valid, issues: minValid.issues.length });

  // 2. Validate full bundle & inheritance/variant/composition resolution
  const fullBundle = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  const fullReg = new AssetRegistryV2({ bundle: fullBundle });
  const fullValid = fullReg.validate();
  const bakeryNight = fullReg.resolveVariant('shop.bakery.night');
  const clusterGeo = fullReg.buildGeometry('block.corner_cluster');
  checks.push({
    id: 'full-validate',
    ok: fullValid.valid && bakeryNight.extendsChain.length === 3 && clusterGeo.stats.parts > 10,
    extendsChain: bakeryNight.extendsChain,
    clusterParts: clusterGeo.stats.parts,
    clusterColliders: clusterGeo.stats.colliders,
    clusterSockets: clusterGeo.stats.sockets,
    clusterInteractions: clusterGeo.stats.interactions,
  });

  // 3. Deterministic .arcasset packing (byte-for-byte repeatability)
  const pack1 = await fullReg.pack({ force: true });
  const pack2 = await fullReg.pack({ force: true });
  const byteIdentical = pack1.bytes.equals(pack2.bytes) && pack1.sha256 === pack2.sha256;
  const unpacked = unpackArcAsset(pack1.bytes);
  checks.push({
    id: 'arcasset-determinism',
    ok: byteIdentical && unpacked.sha256 === pack1.sha256 && pack1.sectionCount > 0,
    sha256: pack1.sha256,
    totalBytes: pack1.totalBytes,
    sectionCount: pack1.sectionCount,
  });

  // 4. Incremental BuildDag skips untouched nodes on second run
  const incRun = await fullReg.build();
  checks.push({
    id: 'incremental-dag',
    ok: incRun.rebuilt.length === 0 && incRun.skipped.length === 4,
    rebuilt: incRun.rebuilt,
    skipped: incRun.skipped,
  });

  const allOk = checks.every((c) => c.ok);
  const env = allOk
    ? okEnvelope('sdk-prefab verify', { passed: checks.length, total: checks.length, checks })
    : errorEnvelope('sdk-prefab verify', checks.filter((c) => !c.ok).map((c) => ({ code: 'CHECK_FAILED', message: c.id })), [], { checks });

  console.log(jsonMode ? formatEnvelope(env, true) : `[sdk-prefab verify] ${allOk ? 'PASS' : 'FAIL'} (${checks.filter((c) => c.ok).length}/${checks.length})`);
  process.exit(allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR);
}

verify().catch((err) => {
  const env = errorEnvelope('sdk-prefab verify', err);
  console.error(jsonMode ? formatEnvelope(env, true) : err.message);
  process.exit(EXIT_CODES.ERROR);
});
