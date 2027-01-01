import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { SceneStreams } from '../src/geometry.js';
import { HLODRanges } from '../src/hlod-ranges.js';

test('HLOD spans coalesce only on equal ownership, cast, history and coverage', () => {
  const table = new HLODRanges(2048, 6);
  table.push(0, 40, false);
  table.push(40, 227, false);
  table.push(267, 5, true);
  table.push(272, 1, true, { word: 42, flags: 4096 });
  table.push(273, 1, true, { word: 43, flags: 4096 });
  table.push(274, 1, true, { word: 43, flags: 4096 }, true);
  table.push(276, 1, true, { word: 43, flags: 4096 }, true);
  assert.equal(table.runs, 6);
  assert.equal(table.count, 276);
  assert.equal(table.jobs, 7);
  assert.throws(() => table.push(273, 1), RangeError);
  assert.throws(() => table.push(2047, 2), RangeError);
  const jobs = new Uint32Array(8 * 8);
  assert.equal(table.emit(jobs, 1, 40, 3, 2, 9, false, 1), 8);
  assert.deepEqual(Array.from(jobs.slice(8)), [
    40,256,3,2,8,0,0,0, 296,11,3,2,8,0,0,0, 307,5,3,2,9,0,0,0,
    312,1,3,2,4105,0,0,42, 313,1,3,2,4105,0,0,43,
    314,1,1,2,4105,0,0,43, 316,1,1,2,4105,0,0,43,
  ]);
  table.reset();
  assert.equal(table.jobs, 0);
  assert.equal(table.castShadow, false);
});

test('SceneStreams registers full pages once but plans only visible HLOD spans on cold and reused frames', () => {
  const uploads = [];
  const device = {
    createBuffer: ({size}) => ({size, getMappedRange: () => new ArrayBuffer(size), unmap(){}, destroy(){}}),
    createShaderModule: () => ({}),
    createBindGroup: () => ({}),
    createComputePipeline: () => ({getBindGroupLayout: () => ({})}),
    queue: { writeBuffer(){} },
  };
  const pack = {
    pack: g => new Uint8Array(g.attributes.position.count * 32),
    instances: (_m, _c, count) => { uploads.push(count); return new Float32Array(count * 20); },
  };
  const mat = { key: 'shared', order: 0, sort: 0, live: true, visible: true, cast: false, reflectable: true };
  const streams = new SceneStreams(device, pack, {resolve: () => mat}, null, {}, {bench: true});
  const cam = new T.PerspectiveCamera(60, 16 / 9, .1, 4500);
  const frame = {
    history: false, quality: 'high', width: 1440, height: 810, eye: cam.position, cam,
    proj: cam.projectionMatrix, prevVP: new T.Matrix4(), planes: Array.from({length: 4}, () => new Float32Array(24)),
    settings: {shadows: true}, tide: {enabled: false, planes: new Float32Array(24), opt: [1]}, uniform: {}, roofs: {},
  };
  const carrier = new T.Group(), source = new T.BoxGeometry();
  carrier.userData.afStationary = true;
  carrier.afPacket = 'fixed'; carrier.afSurvey = true; carrier.afPlacementEpoch = 5;
  const scene = new T.Scene();
  scene.add(carrier);
  const pages = Array.from({length: 4}, () => {
    const o = new T.InstancedMesh(source, mat, 900);
    o.receiveShadow = true;
    o.afHLOD = new HLODRanges(o.count, 3);
    carrier.add(o);
    return o;
  });
  streams.jobs = new Uint32Array(8);
  for (let step = 0; step < 12; step++) {
    const cast = step % 3 === 1;
    const extra = step % 2 === 0;
    frame.history = step > 0 && step !== 7;
    frame.tide.enabled = step >= 2;
    mat.cast = step === 9;
    for (const o of pages) {
      const spans = o.afHLOD;
      spans.reset();
      spans.push(22, 257, false);
      spans.push(280, 1, cast, {word: 40 + step, flags: 4096});
      if (extra) spans.push(855, 9, false, null, true);
      o.castShadow = spans.castShadow;
    }
    streams.collect(scene, frame, {range: {}});
    const per = extra ? 4 : 3;
    assert.equal(streams.jobCount, per * 4);
    assert.equal(streams.metric.sources, (extra ? 267 : 258) * 4);
    assert.equal(streams.ring[0].n, streams.metric.sources);
    for (const [i, o] of pages.entries()) {
      const base = streams.entries.get(o.id).first;
      const flags = (frame.tide.enabled ? 8 : 0) | (mat.cast ? 1 : 0);
      const owner = streams.bankBase + (frame.history ? 3 : 1);
      const expected = [
        base + 22,256,owner,0,flags,0,0,0, base + 278,1,owner,0,flags,0,0,0,
        base + 280,1,owner,0,flags | +cast | 4096,0,0,40 + step,
      ];
      if (extra) expected.push(base + 855,9,streams.bankBase + 1,0,flags,0,0,0);
      assert.deepEqual(Array.from(streams.jobs.slice(i * per * 8, (i + 1) * per * 8)), expected);
    }
  }
  assert.deepEqual(uploads, [900, 900, 900, 900]);
  streams.dispose();
});
