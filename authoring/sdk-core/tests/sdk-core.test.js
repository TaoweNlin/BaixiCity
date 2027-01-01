import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AuthoringStore,
  BuildDag,
  DESIGN_INTENT_SCHEMA,
  EXIT_CODES,
  LockConflictError,
  SchemaValidationError,
  SnapshotHistory,
  applyPatch,
  applyRegenWithLocks,
  assertValid,
  canonicalJson,
  compileDesignIntent,
  createIssue,
  createSeededRng,
  diffDocs,
  errorEnvelope,
  okEnvelope,
  seedHash,
  sha256Hex,
  stableId,
  validateSchema,
} from '../src/index.js';

test('canonicalJson, sha256Hex, stableId, seedHash, and createSeededRng are deterministic', () => {
  assert.equal(canonicalJson({ b: 2, a: 1, c: undefined }), '{"a":1,"b":2}');
  assert.equal(sha256Hex({ b: 2, a: 1 }), sha256Hex({ a: 1, b: 2 }));
  assert.equal(stableId('Shop', { z: 1, a: 2 }, 99), stableId('shop', { a: 2, z: 1 }, 99));
  assert.equal(seedHash('proj', 'tile-1'), seedHash('proj', 'tile-1'));

  const r1 = createSeededRng('seed-alpha');
  const r2 = createSeededRng('seed-alpha');
  assert.deepEqual(
    [r1.next(), r1.int(0, 10), r1.range(-1, 1), r1.pick(['a', 'b', 'c'])],
    [r2.next(), r2.int(0, 10), r2.range(-1, 1), r2.pick(['a', 'b', 'c'])],
  );
  assert.notEqual(r1.fork('x').next(), r1.fork('y').next());
});

test('validateSchema and assertValid cover Draft 2020-12 keywords', () => {
  const schema = {
    $defs: {
      pos: {
        type: 'array',
        prefixItems: [{ type: 'number' }, { type: 'number' }],
        minItems: 2,
        maxItems: 2,
      },
    },
    type: 'object',
    required: ['id', 'kind', 'pos'],
    additionalProperties: false,
    properties: {
      id: { type: 'string', pattern: '^[a-z0-9_-]+$', minLength: 2, maxLength: 16 },
      kind: { enum: ['shop', 'plaza'] },
      version: { const: 2 },
      score: { type: 'number', minimum: 0, maximum: 10 },
      tags: { type: 'array', items: { type: 'string' }, minItems: 1, uniqueItems: true },
      pos: { $ref: '#/$defs/pos' },
      mode: { oneOf: [{ type: 'integer' }, { type: 'boolean' }] },
      meta: { anyOf: [{ type: 'null' }, { type: 'object' }] },
    },
    allOf: [{ if: { properties: { kind: { const: 'shop' } } }, then: { required: ['score'] } }],
  };

  assert.doesNotThrow(() =>
    assertValid({ id: 'shop_1', kind: 'shop', version: 2, score: 8, tags: ['cafe'], pos: [1, 2], mode: true, meta: null }, schema),
  );

  const bad = validateSchema(
    { id: 'A!', kind: 'shop', version: 3, tags: ['x', 'x'], pos: [1, 'two'], mode: 'nope', extra: 1 },
    schema,
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_PATTERN'));
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_CONST'));
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_REQUIRED' && i.path === '/score'));
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_UNIQUE_ITEMS'));
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_ONE_OF'));
  assert.ok(bad.issues.some((i) => i.code === 'SCHEMA_ADDITIONAL_PROPERTY'));
  assert.throws(() => assertValid({}, schema), SchemaValidationError);
});

test('envelopes follow CLI JSON contract and exit codes', () => {
  assert.equal(EXIT_CODES.OK, 0);
  const ok = okEnvelope('world.validate', { valid: true });
  assert.deepEqual(ok, { ok: true, command: 'world.validate', data: { valid: true }, warnings: [], errors: [] });
  const err = errorEnvelope('world.patch', [createIssue('LOCK_CONFLICT', 'Locked', { path: '/buildings/0', hint: 'unlock first' })]);
  assert.equal(err.ok, false);
  assert.equal(err.errors[0].code, 'LOCK_CONFLICT');
  assert.equal(err.errors[0].hint, 'unlock first');
});

test('applyPatch and AuthoringStore execute atomic batch ops with lock checks and undo/redo', () => {
  const schema = {
    type: 'object',
    required: ['name', 'buildings'],
    properties: {
      name: { type: 'string', minLength: 1 },
      buildings: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'height'],
          properties: {
            id: { type: 'string' },
            height: { type: 'number', minimum: 1 },
          },
        },
      },
      locks: { type: 'array' },
    },
  };

  const store = new AuthoringStore({
    name: 'TestBlock',
    buildings: [{ id: 'b1', height: 6 }],
    locks: [],
  }, { schema });

  // Dry run does not mutate state
  const dry = store.patch([{ op: 'add', path: '/buildings/-', value: { id: 'b2', height: 10 } }], { dryRun: true });
  assert.equal(dry.dryRun, true);
  assert.equal(store.value.buildings.length, 1);

  // Atomic failure rolls back completely
  assert.throws(() =>
    store.patch([
      { op: 'add', path: '/buildings/-', value: { id: 'b2', height: 10 } },
      { op: 'replace', path: '/buildings/0/height', value: -5 },
    ]),
  );
  assert.equal(store.value.buildings.length, 1);
  assert.equal(store.value.buildings[0].height, 6);

  // Lock protects entity from modification
  store.lock('b1', { reason: 'hand-tuned' });
  assert.equal(store.isLocked('b1'), true);
  assert.throws(() => applyPatch(store.value, [{ op: 'replace', path: '/buildings/0/height', value: 20 }]), LockConflictError);

  store.unlock('b1');
  store.patch([{ op: 'replace', path: '/buildings/0/height', value: 9 }]);
  assert.equal(store.value.buildings[0].height, 9);
  assert.equal(store.undo(), true);
  assert.equal(store.value.buildings[0].height, 6);
  assert.equal(store.redo(), true);
  assert.equal(store.value.buildings[0].height, 9);
});

test('applyRegenWithLocks preserves full entity locks, field locks, deleted locked entities, and replays overrides', () => {
  const base = {
    buildings: [
      { id: 'shop_a', name: 'Corner Cafe', height: 8, color: 'warm', interior: true },
      { id: 'shop_b', name: 'Bakery', height: 7, color: 'cream' },
      { id: 'shop_c', name: 'Kept Shop', height: 5, color: 'sage' },
    ],
    locks: [
      { targetId: 'shop_a', reason: 'locked-full' },
      { targetId: 'shop_b', fields: ['color'], reason: 'locked-palette' },
      { targetId: 'shop_c', reason: 'survives-delete' },
    ],
    overrides: [
      { targetPath: '/buildings/1', patch: { featured: true } },
    ],
  };

  const next = {
    buildings: [
      { id: 'shop_a', name: 'Auto Replaced', height: 30, color: 'gray', interior: false },
      { id: 'shop_b', name: 'Auto Bakery', height: 12, color: 'blue' },
    ],
  };

  const res = applyRegenWithLocks(base, next, base.locks, base.overrides);
  const byId = new Map(res.doc.buildings.map((b) => [b.id, b]));
  assert.deepEqual(byId.get('shop_a'), base.buildings[0]);
  assert.equal(byId.get('shop_b').height, 12);
  assert.equal(byId.get('shop_b').color, 'cream');
  assert.equal(byId.get('shop_b').featured, true);
  assert.deepEqual(byId.get('shop_c'), base.buildings[2]);
  assert.equal(res.preserved.length, 3);
  assert.equal(res.overridden.length, 1);
});

test('SnapshotHistory supports persistent content-addressed commit, diffDocs, and rollback', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'af2-snap-'));
  try {
    const hist = new SnapshotHistory({ storageDir: tmpDir });
    const a = hist.commit({ name: 'v1', items: [{ id: 'x', val: 1 }, { id: 'y', val: 2 }] }, { label: 'init' });
    const b = hist.commit({ name: 'v2', items: [{ id: 'x', val: 10 }, { id: 'z', val: 3 }] }, { label: 'edit' });

    const d = hist.diff(a.shortId, b.shortId);
    assert.equal(d.changed, true);
    assert.equal(d.added, 1);
    assert.equal(d.removed, 1);
    assert.equal(d.modified, 2); // name + items[id=x]/val

    const hist2 = new SnapshotHistory({ storageDir: tmpDir });
    const rb = hist2.rollback(a.shortId);
    assert.equal(rb.doc.name, 'v1');
    assert.equal(hist2.list().length, 3);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('BuildDag tracks content hashes, skips untouched nodes, invalidates downstream, and emits events', async () => {
  const events = [];
  const counts = { terrain: 0, roads: 0, nav: 0, props: 0 };
  const dag = new BuildDag();
  dag.onEvent((e) => events.push(e));

  dag.addNode({
    id: 'terrain',
    inputs: ({ input }) => input.terrain,
    build: ({ input }) => { counts.terrain++; return { h: input.terrain.seed }; },
  });
  dag.addNode({
    id: 'roads',
    deps: ['terrain'],
    inputs: ({ input }) => input.roads,
    build: ({ input, depOutputs }) => { counts.roads++; return { r: input.roads.count + depOutputs.terrain.h }; },
  });
  dag.addNode({
    id: 'nav',
    deps: ['roads'],
    inputs: ({ input }) => input.nav,
    build: ({ depOutputs }) => { counts.nav++; return { n: depOutputs.roads.r * 10 }; },
  });
  dag.addNode({
    id: 'props',
    inputs: ({ input }) => input.props,
    build: ({ input }) => { counts.props++; return { p: input.props.count }; },
  });

  const input1 = { terrain: { seed: 1 }, roads: { count: 2 }, nav: { unit: 1 }, props: { count: 5 } };
  const r1 = await dag.run(input1);
  assert.deepEqual(r1.rebuilt, ['terrain', 'roads', 'nav', 'props']);
  assert.deepEqual(r1.skipped, []);

  // No changes -> skip all
  const r2 = await dag.run(input1);
  assert.deepEqual(r2.rebuilt, []);
  assert.equal(r2.skipped.length, 4);

  // Change roads -> rebuild roads & nav, skip terrain & props
  const input2 = { ...input1, roads: { count: 9 } };
  const plan = dag.plan(input2);
  assert.deepEqual(plan.toRebuild, ['roads', 'nav']);
  assert.deepEqual(plan.toSkip, ['terrain', 'props']);
  const r3 = await dag.run(input2);
  assert.deepEqual(r3.rebuilt, ['roads', 'nav']);
  assert.deepEqual(r3.skipped, ['terrain', 'props']);
  assert.equal(counts.terrain, 1);
  assert.equal(counts.props, 1);
  assert.equal(counts.roads, 2);
  assert.equal(counts.nav, 2);
  assert.ok(events.some((e) => e.type === 'node-rebuilt' && e.nodeId === 'nav'));
  assert.ok(events.some((e) => e.type === 'node-skipped' && e.nodeId === 'props'));

  // Cycle detection
  const cyclic = new BuildDag();
  cyclic.addNode({ id: 'a', deps: ['b'], build: () => 1 });
  cyclic.addNode({ id: 'b', deps: ['a'], build: () => 2 });
  assert.throws(() => cyclic.topologicalOrder(), /Cycle/);
});

test('compileDesignIntent validates schema, fills defaults, and reports gaps', () => {
  const minimal = JSON.parse(fs.readFileSync(new URL('../examples/minimal/design-intent.json', import.meta.url), 'utf8'));
  const full = JSON.parse(fs.readFileSync(new URL('../examples/full/design-intent.json', import.meta.url), 'utf8'));
  assert.equal(validateSchema(minimal, DESIGN_INTENT_SCHEMA).valid, true);
  assert.equal(validateSchema(full, DESIGN_INTENT_SCHEMA).valid, true);

  const cMin = compileDesignIntent(minimal);
  assert.ok(cMin.gaps.some((g) => g.code === 'INTENT_DEFAULT_SEED'));
  assert.equal(cMin.districts[0].targetShops, 3);
  assert.equal(cMin.districts[0].walkInShops, 1);

  const cFull = compileDesignIntent(full);
  assert.equal(cFull.projectId, 'harbor-market-demo');
  assert.equal(cFull.gaps.length, 0);
  assert.equal(cFull.actions.length, 1);
  assert.equal(cFull.interactions.length, 2);

  // Clamp warning when walkInShops > targetShops
  const clamped = compileDesignIntent({
    version: '2.0',
    title: 'Clamp Test',
    seed: 1,
    districts: [{ purpose: 'commercial', style: 'modern', targetShops: 2, walkInShops: 5 }],
  });
  assert.equal(clamped.districts[0].walkInShops, 2);
  assert.ok(clamped.warnings.some((w) => w.code === 'INTENT_WALKIN_CLAMPED'));
});
