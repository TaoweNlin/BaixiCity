// Procedural offline audio buffer synthesis bank.
// All signals are generated on the host AudioContext / OfflineAudioContext
// timeline without touching hardware devices or globals.
import { TAU } from '@arcforge2/core';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
export const ramp = (from, to, x) => smooth((x - from) / (to - from));
export const chase = (v, target, dt, tau) => v + (target - v) * (1 - Math.exp(-dt / tau));

function normalize(data, target) {
  let mean = 0;
  let energy = 0;
  for (let i = 0; i < data.length; i++) {
    const q = data[i];
    mean += q;
    energy += q * q;
  }
  mean /= data.length;
  energy = Math.max(0, energy - data.length * mean * mean);
  const k = target / Math.max(0.000001, Math.sqrt(energy / data.length));
  for (let i = 0; i < data.length; i++) data[i] = clamp((data[i] - mean) * k, -0.984, 0.984);
}

export const referenceRPM = 2040;

function camshaft(ctx, rnd) {
  const rate = ctx.sampleRate;
  const cycles = 41;
  const seconds = (cycles * 120) / referenceRPM;
  const length = Math.round(seconds * rate);
  const exhaust = ctx.createBuffer(1, length, rate);
  const intake = ctx.createBuffer(1, length, rate);
  const a = exhaust.getChannelData(0);
  const b = intake.getChannelData(0);
  const n = Math.ceil(0.047 * rate);
  const low = new Float32Array(n);
  const high = new Float32Array(n);
  const pressure = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t * 5637);
    const knock = Math.exp(-t * 225) * Math.sin(TAU * (151 * t - 1483 * t * t));
    const chest = Math.exp(-t * 111) * Math.sin(TAU * (72 * t - 224 * t * t));
    const vent = Math.exp(-t * 346) * Math.sin(TAU * (447 * t - 2900 * t * t));
    low[i] = attack * (0.709 * knock + 0.53 * chest + 0.147 * vent);
    high[i] = attack * (0.249 * knock + 0.149 * vent + 0.13 * Math.exp(-396 * t) * Math.sin(956 * TAU * t));
    pressure[i] = attack * Math.exp(-345 * t);
  }
  const fire = [1.066, 0.393, 0.811, 0.721, 0.592, 0.473];
  const irregularity = [-0.017, 0.062, -0.049, 0.014, -0.061, 0.026];
  let load = 0.87;
  for (let j = 0; j < cycles * 6; j++) {
    const k = j % 6;
    const travel = length / (cycles * 6);
    load = 0.646 * load + 0.354 * (0.86 + 0.281 * rnd());
    const power = load * fire[k] * (0.812 + 0.371 * rnd());
    const index = Math.floor((j + 0.5 + irregularity[k] + 0.103 * (rnd() - 0.5)) * travel);
    let flutter = 0;
    for (let i = 0; i < n; i++) {
      const u = (index + i) % length;
      flutter = 0.613 * flutter + 0.387 * (rnd() * 2 - 1);
      const puff = pressure[i] * flutter;
      a[u] += power * (low[i] + puff * 0.316);
      b[u] += power * (high[i] + puff * 0.669);
    }
  }
  normalize(a, 0.24);
  normalize(b, 0.18);
  return { exhaust, intake };
}

function magnetic(ctx, rnd) {
  const n = ctx.sampleRate * 3;
  const result = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = result.getChannelData(0);
  const modulation = new Float32Array(n);
  for (let i = 0; i < n; i++) modulation[i] = rnd() * 2 - 1;
  let buzz = 0;
  for (let i = -192; i < n; i++) {
    buzz = 0.928 * buzz + 0.072 * modulation[(i + n) % n];
    if (i < 0) continue;
    const t = (TAU * i) / n;
    const swing = 0.191 * Math.sin(t * 5) + 0.128 * Math.sin(t * 13) + 0.032 * Math.sin(t * 32);
    const phase = t * 264 + swing;
    const rotor = 0.263 * Math.sin(phase) + 0.227 * Math.sin(phase * 2 + 0.17) + 0.095 * Math.sin(phase * 3 + 0.38);
    const mesh = 0.041 * Math.cos(phase * 5.5 + 0.132) + 0.014 * Math.cos(phase * 8.5);
    data[i] = (0.872 + 0.171 * Math.sin(15 * t) + 0.827 * buzz) * (rotor + mesh) + buzz * 0.958;
  }
  normalize(data, 0.237);
  return result;
}

function airBuffer(ctx, rnd, provided) {
  const n = Math.round(ctx.sampleRate * 3.781);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  const shared = provided?.numberOfChannels ? provided.getChannelData(0) : null;
  for (let channel = 0; channel < 2; channel++) {
    const end = Math.ceil(ctx.sampleRate * 0.046);
    const d = new Float32Array(n + end);
    let x = 0;
    let y = 0;
    let z = 0;
    let w = 1;
    const ratio = provided?.sampleRate / ctx.sampleRate || 1;
    for (let i = 0; i < d.length; i++) {
      const u = shared && !channel ? shared[Math.floor(i * ratio) % shared.length] : rnd() * 2 - 1;
      x = x * 0.978 + u * 0.022;
      y = y * 0.816 + u * 0.184;
      z = z * 0.374 + u * 0.626;
      if ((i & 127) === 0) {
        w = 0.911 + 0.066 * Math.sin(TAU * ((7 * i) / n + 0.37 * channel)) + 0.044 * Math.sin(TAU * ((19 * i) / n + 0.61 * channel));
      }
      d[i] = (x * 1.22 + y * 0.713 + z * 0.151) * w;
    }
    for (let i = 0; i < end; i++) {
      const a = smooth(i / end);
      d[i] = d[i] * a + d[n + i] * (1 - a);
    }
    const out = b.getChannelData(channel);
    out.set(d.subarray(0, n));
    normalize(out, 0.217);
  }
  return b;
}

function hitBuffer(ctx, rnd, shape) {
  const { duration, attack, release, lo, hi, noise, gain, cut } = shape;
  const n = Math.round(duration * ctx.sampleRate);
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  let colour = 0;
  let slow = 0;
  let phase = 0;
  const roll = 1 - Math.exp((-TAU * cut) / ctx.sampleRate);
  for (let i = 0; i < n; i++) {
    const t = i / ctx.sampleRate;
    const u = i / n;
    const rate = hi + (lo - hi) * Math.exp(-u * 4.741);
    phase += (TAU * rate) / ctx.sampleRate;
    const w = (1 - Math.exp(-t / attack)) * Math.exp(-t / release) * (1 - smooth((u - 0.64) / 0.36));
    colour += roll * (rnd() * 2 - 1 - colour);
    slow += 0.14 * roll * (colour - slow);
    const pulse = (0.696 * Math.sin(phase) + 0.301 * Math.sin(phase * 1.91 + 0.1)) * Math.exp(-u * 1.209);
    d[i] = w * (noise * (colour - slow) + pulse * gain);
  }
  return b;
}

/**
 * Synthesize the deterministic procedural sound bank (10 buffers:
 * `exhaust`, `intake`, `air`, `rotor`, `clutch`, `valve`, `joint`,
 * `latch`, `hiss`, `wash`).
 */
export function patches(host, opts = {}) {
  const ctx = {
    sampleRate: Math.min(16000, host.sampleRate),
    createBuffer: (...args) => host.createBuffer(...args),
  };
  let seed = (opts.seed ?? 73) >>> 0;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const base = camshaft(ctx, rnd);
  base.air = airBuffer(ctx, rnd, opts.noise);
  base.rotor = magnetic(ctx, rnd);
  const event = (duration, attack, release, lo, hi, noise, gain, cut) =>
    hitBuffer(ctx, rnd, { duration, attack, release, lo, hi, noise, gain, cut });
  base.clutch = event(0.263, 0.0021, 0.056, 116, 47, 0.47, 0.687, 1031);
  base.valve = event(0.448, 0.017, 0.133, 274, 112, 1.13, 0.036, 3311);
  base.joint = event(0.137, 0.0016, 0.031, 137, 74, 0.497, 0.688, 1748);
  base.latch = event(0.17, 0.0027, 0.039, 207, 88, 0.881, 0.543, 1384);
  base.hiss = event(0.668, 0.036, 0.209, 185, 164, 1.077, 0.034, 1626);
  base.wash = event(0.874, 0.081, 0.326, 82, 53, 1.346, 0.044, 1139);
  return base;
}
