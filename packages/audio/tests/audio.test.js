import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeImpulse,
  createImpulseResponse,
  Synth,
  patches,
  createAudioGraph,
  createTransportSound,
  createAmbience,
} from '../src/index.js';

function createMockAudioContext(sampleRate = 48000) {
  const stats = { createdBuffers: 0, started: 0, stopped: 0, disconnected: 0 };
  const makeParam = (initial = 0) => ({
    value: initial,
    events: [],
    setValueAtTime(v, t) {
      this.value = v;
      this.events.push(['set', v, t]);
    },
    setTargetAtTime(v, t, lag) {
      this.value = v;
      this.events.push(['target', v, t, lag]);
    },
    exponentialRampToValueAtTime(v, t) {
      this.value = v;
      this.events.push(['exp', v, t]);
    },
  });
  const makeNode = (extra = {}) => ({
    connected: false,
    disconnected: false,
    connect(target) {
      this.connected = true;
      return target;
    },
    disconnect() {
      this.disconnected = true;
      stats.disconnected++;
    },
    ...extra,
  });
  const makeSource = (extra = {}) =>
    makeNode({
      started: false,
      stopped: false,
      onended: null,
      start() {
        this.started = true;
        stats.started++;
      },
      stop() {
        this.stopped = true;
        stats.stopped++;
      },
      ...extra,
    });

  return {
    sampleRate,
    currentTime: 0,
    state: 'running',
    _stats: stats,
    destination: makeNode(),
    resume: () => Promise.resolve(),
    close() {
      this.state = 'closed';
      return Promise.resolve();
    },
    createBuffer(channels, length, rate) {
      stats.createdBuffers++;
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate: rate,
        duration: length / rate,
        getChannelData: (c) => data[c],
      };
    },
    createGain: () => makeNode({ gain: makeParam(1) }),
    createBiquadFilter: () => makeNode({ type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1) }),
    createStereoPanner: () => makeNode({ pan: makeParam(0) }),
    createWaveShaper: () => makeNode({ curve: null }),
    createBufferSource: () => makeSource({ buffer: null, loop: false, loopEnd: 0, playbackRate: makeParam(1) }),
    createOscillator: () => makeSource({ type: 'sine', frequency: makeParam(440) }),
    createDelay: () => makeNode({ delayTime: makeParam(0) }),
    createConvolver: () => makeNode({ buffer: null }),
    createDynamicsCompressor: () =>
      makeNode({
        threshold: makeParam(-10),
        knee: makeParam(12),
        ratio: makeParam(4),
        attack: makeParam(0.003),
        release: makeParam(0.1),
      }),
  };
}

function rms(buf) {
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}

test('makeImpulse and createImpulseResponse are deterministic and finite', () => {
  const ctx = createMockAudioContext(48000);
  const a = makeImpulse(ctx, { seed: 42, length: 0.25 });
  const b = makeImpulse(ctx, { seed: 42, length: 0.25 });
  const da = a.getChannelData(0);
  const db = b.getChannelData(0);
  assert.equal(da.length, db.length);
  for (let i = 0; i < da.length; i++) {
    assert.equal(da[i], db[i]);
    assert.ok(Number.isFinite(da[i]));
  }
  assert.ok(rms(da) > 0.01);

  const ir = createImpulseResponse(ctx, { duration: 0.5, decay: 2.5, seed: 99, channels: 2 });
  assert.equal(ir.numberOfChannels, 2);
  assert.ok(rms(ir.getChannelData(0)) > 0.01);
  assert.ok(rms(ir.getChannelData(1)) > 0.01);
  assert.ok(Math.abs(ir.getChannelData(0).at(-1)) < 1e-4);
});

test('patches synthesizes all 10 procedural buffers deterministically', () => {
  const ctx = createMockAudioContext(48000);
  const bankA = patches(ctx, { seed: 73 });
  const bankB = patches(ctx, { seed: 73 });
  const expected = ['exhaust', 'intake', 'air', 'rotor', 'clutch', 'valve', 'joint', 'latch', 'hiss', 'wash'];
  for (const key of expected) {
    assert.ok(bankA[key], `missing buffer ${key}`);
    const ch0A = bankA[key].getChannelData(0);
    const ch0B = bankB[key].getChannelData(0);
    assert.equal(ch0A.length, ch0B.length);
    assert.ok(rms(ch0A) > 0.001, `silent buffer ${key}`);
    assert.equal(ch0A[123], ch0B[123], `non-deterministic buffer ${key}`);
  }
});

test('Synth works with injected context / convolver and disposes cleanly', () => {
  const ctx = createMockAudioContext(44100);
  const synth = new Synth({ context: ctx, useConvolver: true, fxVolume: 0.9 });
  synth.wake();
  synth.phase = 'play';
  synth.tap();
  synth.step({ speed: 4.5, side: -1, brake: true });
  assert.ok(ctx._stats.started >= 5);
  synth.dispose();
  assert.equal(synth.active, false);
  assert.equal(synth.ctx, null);
});

test('createTransportSound driven purely by generic AudioEmitterState with shifts, rail, watercraft, and passers', () => {
  const ctx = createMockAudioContext(48000);
  const sound = createTransportSound(ctx, ctx.destination, { seed: 73 });

  // Combustion acceleration + gear shift + lift-off valve
  sound.update(1 / 60, {
    emitter: { id: 'e1', kind: 'combustion', speed: 12, throttle: 0.9, gear: 1, cabin: 0.8 },
    listener: { x: 0, y: 0, z: 0, vx: 0, vz: 12, yaw: 0 },
    emitters: [
      { id: 'p1', kind: 'heavy', x: 6, z: 10, speed: 11, yaw: 0 },
      { id: 'p2', kind: 'electric', x: -5, z: 15, speed: 9, yaw: Math.PI },
    ],
    at: 0.1,
  });
  sound.update(1 / 60, {
    emitter: { id: 'e1', kind: 'combustion', speed: 16, throttle: 0.85, gear: 2, cabin: 0.8 },
    listener: { x: 0, y: 0, z: 0, vx: 0, vz: 16, yaw: 0 },
    emitters: [{ id: 'p1', kind: 'heavy', x: 6, z: 8, speed: 11, yaw: 0 }],
    at: 0.4,
  });
  let st = sound.stats();
  assert.equal(st.kind, 'combustion');
  assert.ok(st.rpm > 800);
  assert.ok(st.events.clutch >= 1, 'expected shift clutch transient');
  assert.ok(st.events.valve >= 1, 'expected shift valve transient');
  assert.equal(st.passing, 1);

  // Rail joint clicks & door latch (step monotonically below the 0.741s reset threshold)
  sound.update(0.2, { emitter: { id: 'r1', kind: 'rail', speed: 15, doorOpen: 0 }, at: 1.0 });
  sound.update(0.2, { emitter: { id: 'r1', kind: 'rail', speed: 15, doorOpen: 0 }, at: 1.2 });
  sound.update(0.2, { emitter: { id: 'r1', kind: 'rail', speed: 15, doorOpen: 0 }, at: 1.4 });
  sound.update(0.2, { emitter: { id: 'r1', kind: 'rail', speed: 15, doorOpen: 0 }, at: 1.6 });
  sound.update(0.2, { emitter: { id: 'r1', kind: 'rail', speed: 15, doorOpen: 0.5 }, at: 1.8 });
  st = sound.stats();
  assert.equal(st.kind, 'rail');
  assert.ok(st.events.joint >= 2, 'expected rail joint transients');
  assert.ok(st.events.latch >= 1, 'expected door latch transient');

  // Watercraft hull wash
  for (let i = 0; i < 12; i++) {
    sound.update(0.2, { emitter: { id: 'w1', kind: 'watercraft', speed: 14 }, at: 2.2 + i * 0.2 });
  }
  st = sound.stats();
  assert.equal(st.kind, 'watercraft');
  assert.ok(st.events.wash >= 1, 'expected hull wash transient');

  // Disable & dispose
  sound.setEnabled(false, 5.0);
  assert.equal(sound.stats().enabled, false);
  sound.dispose();
  assert.equal(sound.stats().live, false);
  assert.equal(sound.stats().nodes, 0);
});

test('createAmbience driven by generic AmbienceFrameState with weather, basin, shoreline, flocks, canopies, and dispose', () => {
  const ctx = createMockAudioContext(48000);
  const amb = createAmbience(ctx, ctx.destination, { seed: 95 });
  const frame = {
    listener: { x: 0, y: 0, z: 0, yaw: 0, speed: 1 },
    weather: { rain: 0.8, wet: 1, covered: true, umbrella: 0 },
    indoor: false,
    night: false,
    waterSources: [{ x: 4, z: 0, halfWidth: 3, halfLength: 2, cornerRadius: 2 }],
    shoreline: { axis: 'z', coord: 25, sign: 1 },
    flocks: [{ x: 5, z: 3, airborne: 0 }],
    canopies: [{ x: 2, z: 2, y: 0 }, { x: 3, z: -2, y: 0 }],
    at: 0.5,
  };
  amb.update(0.1, frame);
  let st = amb.stats();
  assert.ok(st.rain > 0.5);
  assert.ok(st.fountain > 0.5);
  assert.ok(st.sea > 0.1);
  assert.ok(st.leaves > 0.5);
  assert.ok(st.loops > 0);

  // Trigger flock launch
  amb.update(0.1, { ...frame, flocks: [{ x: 5, z: 3, airborne: 4 }], at: 1.0 });
  assert.ok(amb.stats().events.launch >= 2);

  // Trigger hush via invalid listener
  amb.update(0.1, { listener: null, at: 1.2 });
  assert.equal(amb.stats().rain, 0);

  amb.dispose();
  assert.equal(amb.stats().live, false);
  assert.equal(amb.stats().nodes, 0);
});

test('createAudioGraph direct one-shot, inside filter, hush, and dispose', () => {
  const ctx = createMockAudioContext(48000);
  const bank = patches(ctx, { seed: 11 });
  const g = createAudioGraph(ctx, ctx.destination, bank, 0.8);
  g.hit('clutch', 0.1, 0.2, 1.0);
  g.inside(0.1, 1500, 900);
  g.hush(0.2);
  assert.equal(g.strikes.clutch, 1);
  g.dispose();
  assert.equal(g.stats().nodes, 0);
  assert.equal(g.stats().oneShots, 0);
});
