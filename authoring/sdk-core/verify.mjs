#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AuthoringStore,
  BuildDag,
  DESIGN_INTENT_SCHEMA,
  SnapshotHistory,
  applyRegenWithLocks,
  compileDesignIntent,
  createIssue,
  createSeededRng,
  diffDocs,
  errorEnvelope,
  okEnvelope,
  stableId,
  validateSchema,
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
    const minimal = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/minimal/design-intent.json'), 'utf8'));
    const full = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/full/design-intent.json'), 'utf8'));
    const rMin = validateSchema(minimal, DESIGN_INTENT_SCHEMA);
    const rFull = validateSchema(full, DESIGN_INTENT_SCHEMA);
    if (!rMin.valid || !rFull.valid) {
      throw new Error(`Validation failed: ${[...rMin.errors, ...rFull.errors].join('; ')}`);
    }
    const cMin = compileDesignIntent(minimal);
    const cFull = compileDesignIntent(full);
    return { minimalGaps: cMin.gaps.length, fullDistricts: cFull.districts.length };
  });

  await runCheck('determinism-prng-ids', () => {
    const a = createSeededRng('demo-seed');
    const b = createSeededRng('demo-seed');
    const seqA = [a.next(), a.int(1, 100), a.range(-5, 5)];
    const seqB = [b.next(), b.int(1, 100), b.range(-5, 5)];
    if (JSON.stringify(seqA) !== JSON.stringify(seqB)) throw new Error('PRNG mismatch');
    const id1 = stableId('shop', { name: 'cafe', x: 10 }, 42);
    const id2 = stableId('shop', { x: 10, name: 'cafe' }, 42);
    if (id1 !== id2) throw new Error('stableId not canonical');
    return { id: id1 };
  });

  await runCheck('locks-overrides-regen', () => {
    const store = new AuthoringStore({
      buildings: [
        { id: 'b1', name: 'Hand Tuned', height: 9 },
        { id: 'b2', name: 'Auto Gen', height: 6 },
      ],
      locks: [{ targetId: 'b1', reason: 'manual-polish' }],
    });
    const next = {
      buildings: [
        { id: 'b1', name: 'Overwritten', height: 99 },
        { id: 'b2', name: 'Regenerated', height: 12 },
      ],
    };
    const merged = applyRegenWithLocks(store.value, next, store.value.locks, [
      { targetPath: '/buildings/1', patch: { tag: 'override' } },
    ]);
    if (merged.doc.buildings[0].height !== 9 || merged.doc.buildings[1].height !== 12) {
      throw new Error('Lock protection failed');
    }
    if (merged.doc.buildings[1].tag !== 'override') {
      throw new Error('Override replay failed');
    }
    return { preserved: merged.preserved.length, overridden: merged.overridden.length };
  });

  await runCheck('snapshots-diff-rollback', () => {
    const history = new SnapshotHistory();
    const s1 = history.commit({ items: [{ id: 'a', v: 1 }] }, { label: 'v1' });
    const s2 = history.commit({ items: [{ id: 'a', v: 2 }, { id: 'b', v: 3 }] }, { label: 'v2' });
    const d = diffDocs(history.get(s1.id), history.get(s2.id));
    const rb = history.rollback(s1.id);
    if (!d.changed || d.added !== 1 || d.modified !== 1) throw new Error('Diff mismatch');
    if (rb.doc.items.length !== 1) throw new Error('Rollback mismatch');
    return { changes: d.changes.length };
  });

  await runCheck('build-dag-incremental', async () => {
    let calls = 0;
    const dag = new BuildDag();
    dag.addNode({ id: 'a', build: ({ input }) => { calls++; return input.x * 2; } });
    dag.addNode({ id: 'b', deps: ['a'], inputs: ({ input }) => input.y, build: ({ input, depOutputs }) => { calls++; return depOutputs.a + input.y; } });
    dag.addNode({ id: 'c', inputs: ({ input }) => input.z, build: ({ input }) => { calls++; return input.z; } });
    const r1 = await dag.run({ x: 2, y: 3, z: 4 });
    if (r1.rebuilt.length !== 3 || calls !== 3) throw new Error('Cold build failed');
    const r2 = await dag.run({ x: 2, y: 3, z: 4 });
    if (r2.rebuilt.length !== 0 || r2.skipped.length !== 3) throw new Error('Cache skip failed');
    const r3 = await dag.run({ x: 5, y: 3, z: 4 });
    if (!r3.skipped.includes('c') || !r3.rebuilt.includes('a') || !r3.rebuilt.includes('b')) {
      throw new Error('Selective invalidation failed');
    }
    return { cold: r1.rebuilt.length, warmSkipped: r2.skipped.length, partialRebuilt: r3.rebuilt };
  });

  const failed = checks.filter((c) => !c.ok);
  const env = failed.length === 0
    ? okEnvelope('sdk-core.verify', { checks })
    : errorEnvelope('sdk-core.verify', failed.map((f) => createIssue('VERIFY_FAIL', `${f.name}: ${f.error}`)), [], { checks });

  if (jsonOut) {
    console.log(JSON.stringify(env, null, 2));
  } else {
    console.log(`[sdk-core verify] ${env.ok ? 'PASS' : 'FAIL'} (${checks.length - failed.length}/${checks.length} checks)`);
  }
  process.exit(env.ok ? 0 : 1);
}

verify();
