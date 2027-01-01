import { createTransportSound, createAmbience, createImpulseResponse, makeImpulse } from '../src/index.js';

function createOfflineMockContext(sampleRate = 48000) {
  const param = (v = 0) => ({
    value: v,
    setValueAtTime() {},
    setTargetAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const node = (extra = {}) => ({
    connect(target) {
      return target;
    },
    disconnect() {},
    start() {},
    stop() {},
    ...extra,
  });
  return {
    sampleRate,
    currentTime: 0,
    state: 'running',
    destination: node(),
    createBuffer(channels, length, rate) {
      const chans = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate: rate,
        duration: length / rate,
        getChannelData: (c) => chans[c],
      };
    },
    createGain: () => node({ gain: param(1) }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(1000), Q: param(1) }),
    createStereoPanner: () => node({ pan: param(0) }),
    createWaveShaper: () => node({ curve: null }),
    createBufferSource: () => node({ buffer: null, loop: false, loopEnd: 0, playbackRate: param(1), onended: null }),
    createDelay: () => node({ delayTime: param(0) }),
    createDynamicsCompressor: () => node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }),
  };
}

const ctx = createOfflineMockContext();
const hit = makeImpulse(ctx, { seed: 7 });
const ir = createImpulseResponse(ctx, { duration: 0.8, seed: 42 });
const transport = createTransportSound(ctx, ctx.destination, { seed: 73 });
const ambience = createAmbience(ctx, ctx.destination, { seed: 95 });

transport.update(1 / 60, {
  emitter: { id: 'player-veh', kind: 'combustion', speed: 14, throttle: 0.8, gear: 2 },
  listener: { x: 0, y: 0, z: 0, yaw: 0 },
  emitters: [{ id: 'other-1', kind: 'heavy', x: 8, z: 12, speed: 10, yaw: 0 }],
  at: 0.1,
});
ambience.update(1 / 60, {
  listener: { x: 0, y: 0, z: 0, yaw: 0 },
  weather: { rain: 0.6, wet: 0.8 },
  waterSources: [{ x: 6, z: 0 }],
  shoreline: { axis: 'z', coord: 40, sign: 1 },
  at: 0.1,
});

console.log(
  `audio ok: hitLen=${hit.length} irLen=${ir.length} rpm=${transport.stats().rpm} passing=${transport.stats().passing} ambNodes=${ambience.stats().nodes}`,
);

ambience.dispose();
transport.dispose();
