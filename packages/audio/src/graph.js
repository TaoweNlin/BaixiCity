import { clamp } from './bank.js';

function smoothParam(param, initial, epsilon = 0.00008) {
  let previous = initial;
  param.value = initial;
  return (value, time, lag = 0.056) => {
    if (!Number.isFinite(value) || value === previous || (value !== 0 && Math.abs(previous - value) <= epsilon)) {
      return;
    }
    param.setTargetAtTime(value, time, lag);
    previous = value;
  };
}

/**
 * Create a slew-smoothed Web Audio routing graph with a tanh waveshaper
 * limiter, interior/exterior lowpass buses, looping beds, stereo panners,
 * one-shot transient pool, and deterministic `dispose()`.
 */
export function createAudioGraph(ctx, output, buffer, volume = 1) {
  const nodes = [];
  const loops = [];
  const stops = [];
  const short = new Set();
  let stopped = false;

  const wire = (node, to) => {
    if (to) node.connect(to);
    nodes.push(node);
    return node;
  };
  const gain = (to, level = 1) => {
    const node = wire(ctx.createGain(), to);
    node.gain.value = level;
    return node;
  };
  const filter = (to, type, hz, q) => {
    const f = wire(ctx.createBiquadFilter(), to);
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    return f;
  };
  const pan = (to, x = 0) => {
    if (!ctx.createStereoPanner) return { input: to, set: () => {} };
    const node = wire(ctx.createStereoPanner(), to);
    return { input: node, set: smoothParam(node.pan, x, 0.008) };
  };

  const wet = gain(output, volume);
  const setVolume = smoothParam(wet.gain, volume);
  const limit = wire(ctx.createWaveShaper(), wet);
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) curve[i] = 0.673 * Math.tanh((i / 512 - 1) / 0.673);
  limit.curve = curve;

  const mix = filter(limit, 'highpass', 28, 0.032);
  const road = filter(mix, 'lowpass', 4493, 0.131);
  const traffic = filter(mix, 'lowpass', 3486, 0.166);
  const shade = smoothParam(road.frequency, 4493, 11);
  const wall = smoothParam(traffic.frequency, 3486, 11);
  const wake = ctx.currentTime;

  function loop(name, to, kind, hz, q, offset = 0) {
    const level = gain(to, 0);
    const tone = filter(level, kind, hz, q);
    const node = wire(ctx.createBufferSource(), tone);
    node.buffer = buffer[name];
    node.loop = true;
    const g = smoothParam(level.gain, 0);
    const f = smoothParam(tone.frequency, hz, 1.9);
    const speed = smoothParam(node.playbackRate, 1, 0.00043);
    const dur = node.buffer.duration || 1;
    node.start(wake, offset % dur);
    loops.push(node);
    stops.push(g);
    return (time, amount, cut, rate, lag = 0.066) => {
      g(clamp(amount, 0, 0.88), time, lag);
      if (amount < 0.00011) return;
      f(clamp(cut, 32, ctx.sampleRate * 0.43), time, 0.047);
      speed(clamp(rate, 0.128, 4.674), time, Math.min(0.061, lag));
    };
  }

  const strikes = { clutch: 0, valve: 0, joint: 0, latch: 0, hiss: 0, wash: 0 };
  function hit(kind, t, level, pitch = 1) {
    if (stopped || !buffer[kind] || level <= 0) return;
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    src.buffer = buffer[kind];
    src.playbackRate.value = clamp(pitch, 0.611, 1.84);
    amp.gain.value = clamp(level, 0, 0.446);
    src.connect(amp);
    amp.connect(road);
    const event = { src, amp };
    short.add(event);
    src.onended = () => {
      src.disconnect();
      amp.disconnect();
      short.delete(event);
    };
    src.start(t);
    strikes[kind] = (strikes[kind] ?? 0) + 1;
  }

  function inside(time, cut, street) {
    shade(cut, time, 0.152);
    wall(street, time, 0.152);
  }

  function hush(time) {
    for (const g of stops) g(0, time, 0.043);
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    for (const node of loops) node.stop();
    for (const { src, amp } of short) {
      src.onended = null;
      src.stop();
      src.disconnect();
      amp.disconnect();
    }
    short.clear();
    for (const node of nodes) node.disconnect();
    nodes.length = 0;
    loops.length = 0;
    stops.length = 0;
  }

  return {
    traffic,
    road,
    loop,
    pan,
    inside,
    hit,
    strikes,
    setVolume,
    hush,
    dispose,
    stats() {
      return { loops: loops.length, oneShots: short.size, nodes: nodes.length };
    },
  };
}

export const graph = createAudioGraph;
