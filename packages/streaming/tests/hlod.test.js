import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { compileHLOD, HLODIndex } from '../src/hlod.js';

function fixture() {
  const geo = new T.BoxGeometry(), material = new T.MeshStandardMaterial();
  const inputs = [];
  for (let i = 0; i < 18; i++) {
    const owner = {visible: true, shadows: true};
    const source = new T.InstancedMesh(geo, material, i + 2);
    source.userData.afBand = {word: 11, flags: 4096};
    source.userData.skipTide = true;
    source.castShadow = source.receiveShadow = true;
    for (let j = 0; j < source.count; j++) {
      const xf = new T.Matrix4().makeScale(.1 + j, 1 + i, .117);
      xf.elements[4] = .23;
      source.setMatrixAt(j, xf.setPosition(-1001 + i * 10, i + .5, j * 3.33));
      source.setColorAt(j, new T.Color().setRGB(1 + i, .241, 2.41 + j));
    }
    inputs.push({source, owner});
  }
  return {geo, material, inputs};
}

test('HLOD phase changes conserve all matrix, HDR tint, caster and coverage words', () => {
  const {inputs, geo, material} = fixture();
  let released = 0;
  const result = compileHLOD(inputs, {maxInstances: 58});
  assert.ok(result.stats.pages < inputs.length / 3);
  for (const o of result.root.children) {
    assert.equal(o.geometry, geo);
    assert.equal(o.material, material);
    assert.equal(o.userData.skipTide, true);
    assert.equal(o.receiveShadow, true);
    assert.equal(o.userData.afBand, undefined);
    o.addEventListener('dispose', () => released++);
  }
  const prior = inputs.map(() => true);
  for (let tick = 0; tick < 24; tick++) {
    const reference = [];
    for (const [i,{source,owner}] of inputs.entries()) {
      const band = source.userData.afBand;
      if (tick < 20) {
        owner.visible = tick !== 6 && (i + tick) % 5 !== 3;
        owner.shadows = (i + tick) % 4 > 0;
        band.word = (tick < 8 ? 1 : i * 971 + tick) >>> 0;
        band.flags = i > 11 ? 128 : 4096;
      }
      if (owner.visible) for (let j = 0; j < source.count; j++) {
        reference.push(...source.instanceMatrix.array.subarray(j * 16, j * 16 + 16),
          ...source.instanceColor.array.subarray(j * 3, j * 3 + 3),
          band.word, band.flags | +owner.shadows, prior[i] ? 3 : 1);
      }
      prior[i] = owner.visible;
    }
    const actual = [], stats = result.update();
    assert.equal(stats.active, inputs.filter(x => x.owner.visible).length);
    assert.equal(stats.submitted, reference.length / 22);
    for (const o of result.root.children) {
      const table = o.afHLOD, jobs = new Uint32Array(table.jobs * 8);
      assert.equal(o.visible, table.count > 0);
      assert.equal(o.castShadow, table.castShadow);
      assert.equal(table.emit(jobs, 0, 0, 3, 0, +o.castShadow, false, 1), table.jobs);
      for (let k = 0; k < jobs.length; k += 8) {
        for (let i = jobs[k]; i < jobs[k] + jobs[k + 1]; i++) {
          actual.push(...o.instanceMatrix.array.subarray(i * 16, i * 16 + 16),
            ...o.instanceColor.array.subarray(i * 3, i * 3 + 3),
            jobs[k + 7], jobs[k + 4], jobs[k + 2]);
        }
      }
    }
    assert.deepEqual(actual, reference);
  }
  const scene = new T.Scene();
  scene.add(result.root);
  result.dispose();
  result.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(released, result.stats.pages);
  assert.throws(() => result.update(), /Disposed/);
});

test('HLOD preserves distinct render keys and rejects unsupported moving and skinned paths', () => {
  const {inputs} = fixture();
  inputs[1].source.layers.set(1);
  inputs[2].source.userData.skipTide = false;
  inputs[3].source.receiveShadow = false;
  inputs[4].source.instanceColor = null;
  inputs[5].variant = 'special';
  inputs[6].source.material = new T.MeshStandardMaterial();
  inputs[7].source.userData.surface = 17;
  const h = compileHLOD(inputs);
  assert.equal(h.stats.pages, 8);
  h.dispose();
  const a = inputs[0];
  a.source.position.x = 8;
  assert.throws(() => compileHLOD([a]), /world space/);
  a.source.position.x = 0;
  a.source.userData.afTransit = {weight: .5};
  assert.throws(() => compileHLOD([a]), /fixed/);
  delete a.source.userData.afTransit;
  a.source.material.transparent = true;
  assert.throws(() => compileHLOD([a]), /opaque/);
});

test('stackless HLOD query agrees with direct tests across zoom, altitude, turns and guarded cuts', () => {
  const rows = Array.from({length: 1843}, (_, i) => {
    const p = new T.Vector3(i % 57 * 67 - 1920, i % 7, (i / 57 | 0) * 79 - 1300);
    return {bounds: new T.Box3(p, p.clone().add(new T.Vector3(87, i % 5 ? 42 : 410, 96)))};
  });
  const index = new HLODIndex(rows);
  const camera = new T.PerspectiveCamera(), vp = new T.Matrix4(), frustum = new T.Frustum();
  for (let step = 0; step < 65; step++) {
    camera.position.set(1450 * Math.sin(step), (step % 9) * 53 + .5, 720 * Math.cos(step * .3));
    camera.rotation.set(-.014 * step, .8 * step, 0);
    camera.fov = 29 + step;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const expected = [], actual = [], r = 319 + step * 5;
    for (const [i, {bounds}] of rows.entries()) {
      const d = bounds.distanceToPoint(camera.position);
      if (d < r && (d < 111 || frustum.intersectsBox(bounds))) expected.push(i);
    }
    const n = index.query(camera.position, r, (item, d, i) => {
      assert.equal(item, rows[i]);
      assert.equal(d, item.bounds.distanceToPoint(camera.position));
      actual.push(i);
    }, frustum, 111);
    assert.deepEqual(actual.sort((a, b) => a - b), expected);
    assert.equal(n, expected.length);
    assert.ok(index.stats.tested < rows.length / 2);
  }
});
