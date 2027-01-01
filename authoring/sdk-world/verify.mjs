#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIssue, errorEnvelope, okEnvelope, validateSchema } from '@arcforge2/sdk-core';
import {
  JsGeometryKernel,
  WORLD_SCHEMA,
  compileWorld,
  createWorldBuildDag,
  decodeColbin,
  decodeNavbin,
  regenerateWorld,
} from './src/index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const jsonOut = process.argv.includes('--json');

async function verify() {
  const checks = [];
  const runCheck = async (name, fn) => {
    try {
      const detail = await fn();
      checks.push({ name, ok: true, detail });
    } catch (err) {
      checks.push({ name, ok: false, error: err.message });
    }
  };

  await runCheck('schema-examples', () => {
    const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/world.json'), 'utf8'));
    const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/world.json'), 'utf8'));
    const rMin = validateSchema(minimal, WORLD_SCHEMA);
    const rFull = validateSchema(full, WORLD_SCHEMA);
    if (!rMin.valid || !rFull.valid) {
      throw new Error([...rMin.errors, ...rFull.errors].join('; '));
    }
    return { minimalBuildings: minimal.buildings.length, fullBuildings: full.buildings.length };
  });

  await runCheck('geometry-kernel-sat-clip', () => {
    const k = new JsGeometryKernel();
    const clipped = k.clipPolygon([[0, 0], [10, 0], [10, 10], [0, 10]], [[5, 0], [15, 0], [15, 10], [5, 10]]);
    if (Math.abs(k.signedArea(clipped) - 50) > 1e-3) throw new Error('Clip area mismatch');
    if (k.obbOverlap({ x: 0, z: 0, w: 4, d: 4, yaw: 0 }, { x: 6, z: 0, w: 4, d: 4, yaw: 0 })) {
      throw new Error('False OBB overlap');
    }
    if (!k.obbOverlap({ x: 0, z: 0, w: 4, d: 4, yaw: 0 }, { x: 3, z: 0, w: 4, d: 4, yaw: 0 })) {
      throw new Error('Missed OBB overlap');
    }
    return { clippedArea: k.signedArea(clipped) };
  });

  await runCheck('compile-full-colbin-navbin-route-wasm', async () => {
    const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/world.json'), 'utf8'));
    const res = await compileWorld(full, { verifyRoutes: true });
    const col = decodeColbin(res.collision.bytes);
    const nav = decodeNavbin(res.navigation.bytes);
    if (col.count !== res.collision.boxes.length) throw new Error('colbin count mismatch');
    if (nav.boxCount * 6 !== nav.boxes.length) throw new Error('navbin boxCount mismatch');
    if (!res.navigation.stats.allWalkInsReachable) {
      throw new Error(`Walk-in shop not reachable: ${JSON.stringify(res.navigation.routeChecks)}`);
    }
    return {
      colBoxes: col.count,
      navBoxes: nav.boxCount,
      routeChecks: res.navigation.routeChecks,
      sectors: res.manifest.sectors.length,
    };
  });

  await runCheck('locks-protect-partial-regen', () => {
    const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/world.json'), 'utf8'));
    const next = structuredClone(full);
    const idx = next.buildings.findIndex((b) => b.id === 'shop_bakery');
    next.buildings[idx].floors = 9;
    next.buildings[idx].name = 'Overwritten Bakery';
    const merged = regenerateWorld(full, next);
    const kept = merged.doc.buildings.find((b) => b.id === 'shop_bakery');
    if (kept.floors !== 2 || kept.name !== 'Harbor Bakery') {
      throw new Error('Locked building was overwritten during regen');
    }
    return { preserved: merged.preserved.length };
  });

  await runCheck('incremental-build-dag-skips-untouched', async () => {
    const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/world.json'), 'utf8'));
    const dag = createWorldBuildDag();
    const cold = await compileWorld(full, { dag });
    const warm = await compileWorld(full, { dag });
    if (warm.rebuilt.length !== 0 || warm.skipped.length !== cold.rebuilt.length) {
      throw new Error(`Warm build did not skip all nodes: rebuilt=${warm.rebuilt.join(',')}`);
    }
    const edited = structuredClone(full);
    edited.ecology.push({ id: 'tree_new', kind: 'tree', x: -30, z: -2, radius: 1.5 });
    const partial = await compileWorld(edited, { dag });
    if (!partial.skipped.includes('collision') || !partial.skipped.includes('navigation') || !partial.rebuilt.includes('ecology')) {
      throw new Error(`Incremental invalidation wrong: rebuilt=${partial.rebuilt.join(',')}, skipped=${partial.skipped.join(',')}`);
    }
    return { coldRebuilt: cold.rebuilt.length, warmSkipped: warm.skipped.length, partialRebuilt: partial.rebuilt };
  });

  const failed = checks.filter((c) => !c.ok);
  const env = failed.length === 0
    ? okEnvelope('sdk-world.verify', { checks })
    : errorEnvelope('sdk-world.verify', failed.map((f) => createIssue('VERIFY_FAIL', `${f.name}: ${f.error}`)), [], { checks });

  if (jsonOut) {
    console.log(JSON.stringify(env, null, 2));
  } else {
    console.log(`[sdk-world verify] ${env.ok ? 'PASS' : 'FAIL'} (${checks.length - failed.length}/${checks.length} checks)`);
  }
  process.exit(env.ok ? 0 : 1);
}

verify();
