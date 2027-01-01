import { rng, TAU } from '@arcforge2/core';

/**
 * Reusable, deterministic synthetic percussion impulse buffer.
 * Caches waveform in a Web Audio AudioBuffer so rapid cues avoid creating
 * per-sample filter graphs. Compatible with AudioContext & OfflineAudioContext.
 */
export function makeImpulse(ctx, { seed = 12, pitch = 1, length = 0.38, body = 1, spark = 1, tail = 1 } = {}) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = b.getChannelData(0);
  const next = rng(seed).next;
  const dt = 1 / ctx.sampleRate;
  let low = 0;
  let mid = 0;
  let thump = 0;
  let shine = 0;
  let phase = 0;
  let phase2 = 0;
  let last = 0;
  const pole = (f) => 1 - Math.exp(-TAU * f * dt);
  const a = pole(184);
  const e = pole(1430);
  const g = pole(7800);
  const echoLag = Math.ceil(ctx.sampleRate * 0.039);
  for (let i = 0; i < data.length; i++) {
    const t = i * dt;
    const n = next() * 2 - 1;
    low += a * (n - low);
    mid += e * (n - mid);
    shine += g * (n - shine);
    phase += TAU * pitch * dt * (54 + 193 * Math.exp(-t * 72));
    phase2 += TAU * pitch * dt * (380 + 1650 * Math.exp(-t * 93));
    const envelope = Math.min(1, t * 4200);
    const attack = (1.48 * (shine - mid) + 0.35 * Math.cos(phase2)) * spark * Math.exp(-t * 89);
    const texture = (mid - low) * 1.83 * Math.exp(-t * 28) + low * 3.4 * Math.exp(-t * 17);
    const bass = 0.88 * Math.sin(phase) * Math.exp(-t * 22);
    const ping = (Math.sin(phase2 * 0.71) + 0.37 * Math.sin(phase2 * 1.92)) * 0.13 * Math.exp(-t * 19);
    const y = Math.tanh((attack + body * (texture + bass) + ping) * 1.32) * envelope;
    thump = 0.986 * thump + y - last;
    last = y;
    const echo = i > echoLag ? data[i - echoLag] * 0.103 : 0;
    data[i] = (0.71 * thump + tail * echo) * Math.min(1, (length - t) * 50);
  }
  return b;
}

/**
 * Generate a deterministic stereo convolution reverb impulse response (IR).
 * Compatible with ConvolverNode and OfflineAudioContext.
 */
export function createImpulseResponse(ctx, { duration = 1.4, decay = 2.8, seed = 42, damping = 0.28, channels = 2 } = {}) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.ceil(sampleRate * duration));
  const buffer = ctx.createBuffer(channels, length, sampleRate);
  const rand = rng(seed).next;
  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = rand() * 2 - 1;
      lp += (1 - damping) * (white - lp);
      data[i] = lp * env;
    }
  }
  return buffer;
}

export function playSample(audio, buffer, { volume = 1, pan = 0, delay = 0, pitch = 1 } = {}) {
  if (!audio?.active || !audio.ctx) return null;
  const c = audio.ctx;
  const node = c.createBufferSource();
  const gain = c.createGain();
  node.buffer = buffer;
  node.playbackRate.value = pitch;
  gain.gain.value = volume;
  node.connect(gain);
  if (pan && c.createStereoPanner) {
    const stereo = c.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(audio.sfx);
  } else {
    gain.connect(audio.sfx);
  }
  node.start(c.currentTime + delay);
  return node;
}
