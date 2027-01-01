import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AssetRegistryV2,
  buildDoorwayRecipe,
  buildRooftopLayout,
  packArcAsset,
  unpackArcAsset,
  runPrefabCli,
} from '../src/index.js';

const FULL_BUNDLE = JSON.parse(
  fs.readFileSync(new URL('../examples/full/bundle.json', import.meta.url), 'utf8'),
);

test('AssetRegistryV2 resolves extends inheritance chain and merges sockets/materials', () => {
  const reg = new AssetRegistryV2({ bundle: FULL_BUNDLE });
  const bakery = reg.resolve('shop.bakery');
  assert.deepEqual(bakery.extendsChain, ['shop.base', 'shop.bakery']);
  assert.equal(bakery.materials.wall.baseColor, '#e7dfd3'); // inherited
  assert.equal(bakery.materials.accent.baseColor, '#c97a3e'); // overridden
  assert.equal(bakery.sockets.length, 1);
  assert.equal(bakery.sockets[0].id, 'window.display');

  const night = reg.resolveVariant('shop.bakery.night');
  assert.deepEqual(night.extendsChain, ['shop.base', 'shop.bakery', 'shop.bakery.night']);
  assert.equal(night.materials.fascia.emissive, '#ffbe73');
  assert.equal(night.palette.mood, 'warm-night');
});

test('AssetRegistryV2 detects inheritance and composition cycles', () => {
  const reg = new AssetRegistryV2({ name: 'cycles' });
  reg.define({ id: 'node.a', extends: 'node.b' });
  reg.define({ id: 'node.b', extends: 'node.a' });
  assert.throws(() => reg.resolve('node.a'), /Cyclic prefab inheritance/);

  const reg2 = new AssetRegistryV2({ name: 'comp-cycles' });
  reg2.define({ id: 'part.x', recipe: { kind: 'box' } });
  reg2.compose('group.a', [{ asset: 'part.x', at: [0, 0, 0] }]);
  assert.throws(() => reg2.compose('group.a', [{ asset: 'group.a' }]), /Cyclic prefab composition/);
});

test('Parametric walkIn shopfront produces sliced doorway, interior anchors, and rooftop layout', () => {
  const reg = new AssetRegistryV2({ bundle: FULL_BUNDLE });
  const geo = reg.buildGeometry('shop.bakery');
  assert.ok(geo.colliders.some((c) => c.id === 'front.col.jamb.left'));
  assert.ok(geo.colliders.some((c) => c.id === 'front.col.jamb.right'));
  assert.ok(geo.colliders.some((c) => c.id === 'front.col.doorway.portal' && c.trigger === true));
  assert.ok(geo.interactions.some((ia) => ia.action === 'enter'));
  assert.ok(geo.interactions.some((ia) => ia.action === 'trade'));
  assert.ok(geo.parts.some((p) => p.id.startsWith('roof.')));

  const door = buildDoorwayRecipe({ width: 2.6, height: 2.7, wallSpan: 8 });
  assert.ok(door.aperture.clearWidth > 1.45);
  const roofA = buildRooftopLayout({ width: 12, depth: 10, walkIn: true }, 99);
  const roofB = buildRooftopLayout({ width: 12, depth: 10, walkIn: true }, 99);
  assert.deepEqual(roofA, roofB); // deterministic
});

test('Deterministic .arcasset packer is byte-identical across repeated runs and verifies SHA-256', async () => {
  const reg = new AssetRegistryV2({ bundle: FULL_BUNDLE });
  const a = await reg.pack({ force: true });
  const b = await reg.pack({ force: true });
  assert.equal(a.sha256, b.sha256);
  assert.ok(a.bytes.equals(b.bytes), 'Two consecutive .arcasset packs must be byte-identical');

  const unpacked = unpackArcAsset(a.bytes);
  assert.equal(unpacked.sha256, a.sha256);
  assert.equal(unpacked.manifest.prefabCount, Object.keys(FULL_BUNDLE.prefabs).length);
  assert.ok(Object.keys(unpacked.sections).some((k) => k.endsWith('/positions')));

  // Tamper check
  const tampered = Buffer.from(a.bytes);
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(() => unpackArcAsset(tampered), /SHA-256 mismatch/);

  // Standalone packer round-trip with binary geometry stream
  const positions = new Float32Array(120).map((_, i) => i * 0.25);
  const p1 = packArcAsset({ manifest: { tag: 'x', a: 1 }, sections: [{ name: 'mesh/pos', kind: 'positions', data: positions }] });
  const p2 = packArcAsset({ manifest: { a: 1, tag: 'x' }, sections: [{ name: 'mesh/pos', kind: 'positions', data: positions }] });
  assert.ok(p1.bytes.equals(p2.bytes));
});

test('locks[], overrides, regen, diff, rollback, and incremental BuildDag', async () => {
  const reg = new AssetRegistryV2({ bundle: FULL_BUNDLE });
  const firstSnap = reg.history.list()[0].id;

  // Customize & lock shop.bakery
  reg.patch([{ op: 'replace', path: '/prefabs/shop.bakery/name', value: 'Hand-Tuned Bakery' }]);
  reg.lock('shop.bakery', { reason: 'art-director-approved' });

  // Attempt direct edit of locked target -> LockConflictError
  assert.throws(
    () => reg.patch([{ op: 'replace', path: '/prefabs/shop.bakery/name', value: 'Overwrite Attempt' }]),
    (err) => err.code === 'LOCK_CONFLICT',
  );

  // Partial regen must strictly preserve locked shop.bakery
  const nextBundle = structuredClone(FULL_BUNDLE);
  nextBundle.prefabs['shop.bakery'].name = 'Regenerated Bakery';
  nextBundle.prefabs['street.bench'].name = 'Regenerated Bench';
  reg.regen(nextBundle);

  assert.equal(reg.bundle.prefabs['shop.bakery'].name, 'Hand-Tuned Bakery');
  assert.equal(reg.bundle.prefabs['street.bench'].name, 'Regenerated Bench');

  // Diff & rollback
  const d = reg.diff(firstSnap);
  assert.equal(d.changed, true);
  assert.ok(d.changes.length > 0);
  reg.rollback(firstSnap);
  assert.equal(reg.bundle.prefabs['shop.bakery'].name, 'Neighborhood Bakery');

  // Incremental BuildDag
  const run1 = await reg.build();
  assert.equal(run1.rebuilt.length, 4);
  const run2 = await reg.build();
  assert.equal(run2.rebuilt.length, 0);
  assert.equal(run2.skipped.length, 4);
});

test('CLI supports define, variant, compose, query, patch, delete, pack, validate, diff, rollback', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcforge2-prefab-cli-'));
  const bundleFile = path.join(tmpDir, 'prefabs.json');
  const assetOut = path.join(tmpDir, 'prefabs.arcasset');
  try {
    let r = await runPrefabCli([
      'define', '--file', bundleFile, '--json',
      '--input', JSON.stringify({ id: 'prop.box', name: 'Crate', category: 'street-prop', recipe: { kind: 'box', options: { width: 1, height: 1, depth: 1 } } }),
    ]);
    assert.equal(r.exitCode, 0);
    assert.equal(r.envelope.ok, true);

    r = await runPrefabCli([
      'variant', '--file', bundleFile, '--json',
      '--input', JSON.stringify({ id: 'prop.box.red', base: 'prop.box', materials: { default: { baseColor: '#aa2222' } } }),
    ]);
    assert.equal(r.exitCode, 0);

    r = await runPrefabCli([
      'compose', '--file', bundleFile, '--id', 'prop.stack', '--json',
      '--children', JSON.stringify([{ asset: 'prop.box', at: [0, 0, 0] }, { asset: 'prop.box.red', at: [0, 1, 0] }]),
    ]);
    assert.equal(r.exitCode, 0);

    r = await runPrefabCli(['query', '--file', bundleFile, '--category', 'street-prop', '--json']);
    assert.equal(r.exitCode, 0);
    assert.equal(r.envelope.data.count, 2);

    r = await runPrefabCli(['validate', '--file', bundleFile, '--json']);
    assert.equal(r.exitCode, 0);
    assert.equal(r.envelope.data.valid, true);

    r = await runPrefabCli(['pack', '--file', bundleFile, '--out', assetOut, '--json']);
    assert.equal(r.exitCode, 0);
    assert.ok(fs.existsSync(assetOut));

    r = await runPrefabCli(['diff', '--file', bundleFile, '--json']);
    assert.equal(r.exitCode, 0);

    r = await runPrefabCli(['delete', '--file', bundleFile, '--id', 'prop.stack', '--json']);
    assert.equal(r.exitCode, 0);

    r = await runPrefabCli(['patch', '--file', bundleFile, '--json', '--ops', JSON.stringify([{ op: 'replace', path: '/name', value: 'Updated' }])]);
    assert.equal(r.exitCode, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
