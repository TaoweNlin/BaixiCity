import test from 'node:test';
import assert from 'node:assert/strict';
import { TrafficIndex, TrafficRibbon } from '../src/traffic.js';

test('interleaved traffic samples preserve exact cyclic values, headings and road grade', () => {
  const size = 12, step = .487, length = size * step;
  const generate = f => Float64Array.from({length: size}, (_,i) => f(i));
  const x = generate(i => Math.sin(i * 5.21) * 3280);
  const z = generate(i => Math.cos(i * 2.7) * -3721);
  const heading = generate(i => (i % 2 ? -1 : 1) * (Math.PI - i / 50));
  const curvature = generate(i => i * .002), safe = generate(i => 27 - i);
  const pitch = new Float32Array(curvature), roll = new Float32Array(heading), rise = new Float32Array(z);
  const ribbon = new TrafficRibbon({ x,z,heading,curvature,safe,size,step,length,gradeSamples:{pitch,roll,rise} });
  for (let tick = -976; tick <= 976; tick++) {
    const s = tick * step / 11, f = (s - length * Math.floor(s / length)) / step;
    const i = Math.min(size - 1, Math.floor(f)), j = (i + 1) % size, t = f - i;
    const value = a => a[i] + (a[j] - a[i]) * t;
    let angle = heading[j] - heading[i];
    if (angle > Math.PI) angle -= 2 * Math.PI;
    if (angle < -Math.PI) angle += 2 * Math.PI;
    const q = {x:value(x), z:value(z), y:value(rise), yaw:heading[i] + angle * t};
    assert.deepEqual(ribbon.sample(s, {}, false), q);
    assert.deepEqual(ribbon.sample(s, {}), {...q, pitch:value(pitch), roll:value(roll), k:value(curvature), cap:value(safe)});
  }
  assert.throws(() => new TrafficRibbon({length,step,size}), /channels/);
});

test('bounded traffic bins retain exact key order across collisions and density changes', () => {
  const grid = new TrafficIndex(512);
  const keys = [-1025,-1,0,1,1023,1024,1025,4112,-205007];
  assert.equal(grid.first(0),0);
  for (let frame = 0; frame < 128; frame++) {
    const count = (frame * 239) % 512;
    const rows = Array.from({length: count}, (_,i) => keys[(i + frame) % keys.length]);
    grid.clear();
    for (let i=0;i<rows.length;i++) grid.insert(rows[i], i);
    for (const k of keys) {
      const actual = [];
      for (let id=grid.first(k); id; id=grid.next[id]) if (grid.keys[id] === k) actual.push(id-1);
      assert.deepEqual(actual, rows.flatMap((v,i) => v === k ? [i] : []));
    }
  }
  assert.throws(() => grid.insert(0,0), RangeError);
  assert.throws(() => grid.insert(42,512), RangeError);
});
