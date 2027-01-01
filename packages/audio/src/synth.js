import { rng } from '@arcforge2/core';
import { makeImpulse, createImpulseResponse, playSample } from './impulse.js';

/**
 * Lightweight Web Audio mixer supporting injected AudioContext / OfflineAudioContext
 * (never hard-requires `window` so headless tests & offline rendering work cleanly).
 */
export class Synth {
  constructor(opts = {}) {
    this.opts = opts;
    this.active = false;
    this.phase = 'intro';
    this.index = 0;
    this.combo = 0;
    this.volume = opts.volume ?? 0.78;
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.music = null;
    this.noise = null;
    this.reverb = null;
    this.timer = null;
    this.next = 0;
    this._ownsContext = false;
    this._rng = rng(opts.seed ?? 1337).next;
  }

  /**
   * Initialize or resume the audio graph.
   * Accepts an existing `AudioContext` / `OfflineAudioContext` via `opts.context`
   * or a constructor via `opts.AudioContextCtor`, falling back to `globalThis.AudioContext`.
   */
  wake(existingContext = this.opts.context) {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume?.().catch(() => {});
      return this.ctx;
    }
    let c = existingContext;
    if (!c) {
      const C =
        this.opts.AudioContextCtor ??
        globalThis.AudioContext ??
        globalThis.webkitAudioContext;
      if (!C) return null;
      c = new C({ latencyHint: 'interactive' });
      this._ownsContext = true;
    }
    this.ctx = c;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -11;
    comp.knee.value = 17;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.17;

    const master = (this.master = c.createGain());
    master.connect(comp).connect(c.destination);
    this.sfx = c.createGain();
    this.sfx.connect(master);
    this.music = c.createGain();
    this.music.connect(master);

    if (this.opts.useConvolver && typeof c.createConvolver === 'function') {
      const conv = c.createConvolver();
      conv.buffer = createImpulseResponse(c, this.opts.impulseOptions);
      const wet = c.createGain();
      wet.gain.value = 0.16;
      this.sfx.connect(conv).connect(wet).connect(master);
      this.reverb = conv;
    } else {
      const delay = c.createDelay();
      delay.delayTime.value = 0.186;
      const wet = c.createGain();
      wet.gain.value = 0.13;
      const loss = c.createBiquadFilter();
      loss.frequency.value = 2180;
      this.sfx.connect(delay).connect(loss).connect(wet).connect(master);
      this.reverb = delay;
    }

    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const wave = this.noise.getChannelData(0);
    for (let i = 0; i < wave.length; i++) wave[i] = this._rng() * 2 - 1;

    this.apply();
    this.next = c.currentTime + 0.11;
    this.active = true;
    if (this.score) this.timer = setInterval(() => this.score(), 70);
    c.resume?.().catch(() => {});
    return c;
  }

  apply() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.opts.muted ? 0 : 0.79, t, 0.016);
    this.sfx.gain.setTargetAtTime(this.opts.fxVolume ?? 1, t, 0.02);
    this.music.gain.setTargetAtTime((this.opts.musicVolume ?? 0.6) * 0.57, t, 0.08);
  }

  envelope(n, bus, t, len, amp, attack = 0.005, pan = 0) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, amp), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(g);
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(bus);
    } else {
      g.connect(bus);
    }
  }

  tone(hz, end, len, amp, type = 'sine', delay = 0, pan = 0, bus = this.sfx, attack = 0.005) {
    if (!this.active || !this.ctx) return null;
    const c = this.ctx;
    const t = c.currentTime + Math.max(0, delay);
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + len);
    this.envelope(osc, bus, t, len, amp, attack, pan);
    osc.start(t);
    osc.stop(t + len + 0.02);
    return osc;
  }

  wash(hz, end, len, amp, type = 'bandpass', q = 0.9, delay = 0, pan = 0, bus = this.sfx, attack = 0.01) {
    if (!this.active || !this.ctx || !this.noise) return null;
    const c = this.ctx;
    const t = c.currentTime + Math.max(0, delay);
    const s = c.createBufferSource();
    const f = c.createBiquadFilter();
    s.buffer = this.noise;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(hz, t);
    f.frequency.exponentialRampToValueAtTime(end, t + len);
    s.connect(f);
    this.envelope(f, bus, t, len, amp, attack, pan);
    s.start(t, this._rng() * 0.24);
    s.stop(t + len + 0.01);
    return s;
  }

  step({ speed, side = 1, brake = false }) {
    if (!this.active || this.opts.muted || this.phase !== 'play' || speed < 0.27) return;
    const strength = 0.45 + 0.55 * Math.min(1, speed / 5.78);
    const pan = side * 0.13;
    this.tone(142 + side * 7, 53, 0.077, 0.098 * strength, 'sine', 0, pan);
    this.wash(1480 + side * 95, 460, 0.072, 0.175 * strength, 'bandpass', 0.59, 0, pan, this.sfx, 0.003);
    this.wash(3100, 1770, brake ? 0.166 : 0.046, (brake ? 0.113 : 0.043) * strength, 'highpass', 0.84, 0.01, pan);
  }

  tap() {
    this.tone(730, 510, 0.074, 0.085, 'sine');
    this.tone(1300, 1100, 0.084, 0.043, 'sine', 0.028);
  }

  dispose() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.active = false;
    const ctx = this.ctx;
    this.ctx = null;
    this.master?.disconnect?.();
    this.sfx?.disconnect?.();
    this.music?.disconnect?.();
    this.reverb?.disconnect?.();
    this.master = null;
    this.sfx = null;
    this.music = null;
    this.noise = null;
    this.reverb = null;
    if (this._ownsContext && ctx && ctx.state !== 'closed') {
      ctx.close?.().catch(() => {});
    }
    this._ownsContext = false;
  }
}

export { makeImpulse, createImpulseResponse, playSample };
