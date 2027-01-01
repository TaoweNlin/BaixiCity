// Procedural world ambience engine (rain, canopy wind, fountains, shoreline,
// birds) decoupled from any city/game globals. Accepts generic `AmbienceFrameState`.
import { clamp, ramp } from './bank.js';
import { TAU } from '@arcforge2/core';

const { sin, cos } = Math;
const finite = (n, f = 0) => (Number.isFinite(n) ? n : f);
const ratio = (x, limit = 1) => clamp(finite(x, 1), 0, limit);
const empty = [];

function makeRng(seed) {
  let state = (seed | 0) ^ 0xa459bd19;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function normalizeRms(data, level) {
  let avg = 0;
  let e = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    avg += v;
    e += v * v;
  }
  avg /= data.length;
  const k = level / Math.max(0.00001, Math.sqrt(Math.max(0, e / data.length - avg * avg)));
  for (let i = 0; i < data.length; i++) data[i] = clamp((data[i] - avg) * k, -0.986, 0.986);
}

function buildAmbienceBank(ctx, seed, shared) {
  const rate = Math.min(12000, ctx.sampleRate);
  const n = (seconds) => Math.round(rate * seconds);
  const rnd = makeRng(seed);
  const noise = () => rnd() * 2 - 1;
  const make = (t, ch = 1) => ctx.createBuffer(ch, n(t), rate);
  const bank = { flow: make(7.313, 2), drops: make(5.573), tent: make(8.137) };
  const white = shared?.numberOfChannels ? shared.getChannelData(0) : null;

  for (let c = 0; c < 2; c++) {
    const data = bank.flow.getChannelData(c);
    let slow = 0;
    let mid = 0;
    let w = 1;
    let ptr = 0;
    for (let i = -241; i < data.length; i++) {
      if (!(i & 511)) {
        w = 0.84 + rnd() * 0.29;
        ptr = white ? Math.floor(rnd() * white.length) : 0;
      }
      const sample = white ? noise() * 0.72 + 0.388 * white[ptr++ % white.length] : noise();
      slow += 0.033 * (sample - slow);
      mid += 0.255 * (sample - mid);
      if (i >= 0) data[i] = (slow * 1.226 + 0.68 * mid + 0.174 * sample) * w;
    }
    normalizeRms(data, 0.205);
  }

  const spray = bank.drops.getChannelData(0);
  let energy = 0;
  let low = 0;
  for (let i = -210; i < spray.length; i++) {
    if (rnd() < 0.036) {
      const k = rnd();
      energy = Math.min(1.33, energy + 0.065 + 0.932 * k * k * k);
    }
    energy *= 0.981;
    const input = noise();
    low += 0.217 * (input - low);
    if (i >= 0) spray[i] = (input - low) * (0.126 + energy);
  }
  normalizeRms(spray, 0.177);

  const tent = bank.tent.getChannelData(0);
  const w0 = (TAU * 301) / rate;
  const w1 = (TAU * 564) / rate;
  const w2 = (TAU * 1117) / rate;
  const c0 = 1.977 * cos(w0);
  const c1 = 1.969 * cos(w1);
  const c2 = 1.951 * cos(w2);
  const s0 = sin(w0);
  const s1 = sin(w1);
  const s2 = sin(w2);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  let e = 0;
  let f = 0;
  let g = 0;
  for (let j = -540; j < tent.length; j++) {
    let hit = 0;
    if (rnd() < 0.0121) {
      const r = noise();
      hit = r * (0.13 + 0.94 * r * r);
      g += Math.abs(hit);
    }
    const x = c0 * a - 0.97713225 * b + s0 * hit;
    const y = c1 * c - 0.96924025 * d + s1 * hit;
    const z = c2 * e - 0.95160025 * f + s2 * hit;
    b = a;
    a = x;
    d = c;
    c = y;
    f = e;
    e = z;
    g *= 0.977;
    if (j >= 0) tent[j] = 0.543 * a + 0.52 * c + 0.36 * e + 0.528 * g * noise();
  }
  normalizeRms(tent, 0.164);

  for (const buffer of [bank.flow, bank.drops, bank.tent]) {
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      const m = n(0.047);
      const begin = data.length - m;
      for (let j = 0; j < m; j++) {
        const k = 0.5 - 0.5 * cos((Math.PI * j) / m);
        data[j] = data[j] * k + data[begin + j] * (1 - k);
      }
    }
  }

  function signal(key, duration, fn) {
    const q = (bank[key] = make(duration));
    const data = q.getChannelData(0);
    for (let j = 0; j < data.length; j++) {
      const t = j / rate;
      const u = t / duration;
      data[j] = clamp(fn(t, u) * Math.min(1, u * 52, (1 - u) * 48), -0.97, 0.97);
    }
  }
  function chirp(key, length, frequency, end, arch, rough) {
    let phase = 0;
    signal(key, length, (t, u) => {
      const pitch = frequency + (end - frequency) * u + arch * sin(Math.PI * u) + 0.024 * frequency * sin(91 * t);
      phase += (TAU * pitch) / rate;
      const amp = sin(Math.PI * u) ** 0.736;
      return amp * (0.566 * sin(phase) + 0.051 * sin(2 * phase + 0.317) + rough * noise()) * (0.829 + 0.113 * cos(76 * t));
    });
  }
  chirp('leafA', 0.189, 1374, 1487, 453, 0.024);
  chirp('leafB', 0.161, 1763, 1204, -236, 0.018);
  chirp('leafC', 0.287, 1146, 1665, 342, 0.021);

  function call(key, duration, frequency) {
    let phase = 0;
    let breath = 0;
    signal(key, duration, (t, u) => {
      const first = ramp(0.003, 0.147, u) * (1 - ramp(0.149, 0.298, u));
      const long = ramp(0.264, 0.353, u) * (1 - ramp(0.581, 0.973, u));
      const trill = sin(TAU * (14.691 * t + 1.411 * t * t));
      const pitch = frequency * (0.921 + 0.112 * first + 0.141 * long - 0.147 * u + 0.018 * trill + 0.024 * sin(t * 21));
      phase += (TAU * pitch) / rate;
      breath += 0.113 * (noise() - breath);
      return (
        (0.53 * first + long) *
        (0.725 + 0.123 * trill + 0.087 * sin(t * 32)) *
        (0.65 * sin(phase) + 0.116 * sin(phase * 2) + 0.055 * sin(phase * 3) + 0.126 * breath)
      );
    });
  }
  call('cooA', 0.853, 533);
  call('cooB', 0.673, 461);

  function flutter(key, duration, frequency) {
    let slow = 0;
    let quick = 0;
    signal(key, duration, (t, u) => {
      const pulse = 0.5 + 0.5 * sin(TAU * (frequency * t - 0.746 * t * t) + 0.186 * sin(5.74 * t));
      const beat = pulse ** 2 * (0.641 + 0.359 * sin(t * 4.472)) + 0.172;
      const w = noise();
      slow += 0.031 * (w - slow);
      quick += 0.291 * (w - quick);
      const gain = ramp(0, 0.086, u) * (1 - ramp(0.295, 1, u));
      return gain * (beat * (1.514 * quick + 1.862 * slow) + 0.254 * w * pulse ** 4);
    });
  }
  flutter('launch', 1.053, 7.417);
  flutter('settle', 0.483, 6.729);

  function tap(key, l, hz, noiseLevel) {
    let phase = 0;
    let c = 0;
    signal(key, l, (t, u) => {
      phase += (TAU * hz * (1 + 0.623 * u)) / rate;
      c += 0.617 * (noise() - c);
      return (1 - Math.exp(-t * 1600)) * Math.exp(-u * 6.204) * (0.48 * sin(phase) + noiseLevel * c);
    });
  }
  tap('pock', 0.092, 430, 0.797);
  tap('drip', 0.126, 1198, 0.643);
  return bank;
}

function slew(param, v, eps = 0.0001) {
  param.value = v;
  return (target, t, lag) => {
    if (!Number.isFinite(target) || target === v || (target !== 0 && Math.abs(target - v) < eps)) return;
    param.setTargetAtTime(target, t, lag);
    v = target;
  };
}

function buildAmbienceGraph(ctx, output, bank, volume) {
  const permanent = [];
  const loops = new Set();
  const shots = new Set();
  const voices = [];
  let running = 0;
  const events = { pock: 0, drip: 0, launch: 0, settle: 0, cooA: 0, cooB: 0, leafA: 0, leafB: 0, leafC: 0 };

  const node = (n, to) => {
    permanent.push(n);
    n.connect(to);
    return n;
  };
  const filter = (to, type, cut, res = 0.21) => {
    const f = node(ctx.createBiquadFilter(), to);
    f.type = type;
    f.frequency.value = cut;
    f.Q.value = res;
    return f;
  };

  const master = node(ctx.createGain(), output);
  const gain = slew(master.gain, volume);
  const rim = filter(master, 'highpass', 62, 0.191);
  const air = filter(rim, 'lowpass', 3874);
  const screen = slew(air.frequency, 3874, 8);
  const wirePan = ctx.createStereoPanner ? () => ctx.createStereoPanner() : null;

  function bed(key, kind, cut, q, start, pan = false) {
    const side = pan && wirePan ? node(wirePan(), air) : null;
    const amp = node(ctx.createGain(), side || air);
    const tone = filter(amp, kind, cut, q);
    const vol = slew(amp.gain, 0);
    const frequency = slew(tone.frequency, cut, 3.1);
    const bearing = side ? slew(side.pan, 0, 0.015) : null;
    let source = null;
    let rate = null;
    let recent = -1;
    let retiring = null;
    let until = 0;

    function suspend(t, fade = 0.37) {
      if (!source) return;
      until = t + fade;
      retiring = source;
      source.stop(until);
      source = rate = null;
      running--;
    }
    function startAt(t, r) {
      if (retiring && until > t) retiring.stop(t);
      retiring = null;
      const src = (source = ctx.createBufferSource());
      src.loop = true;
      src.buffer = bank[key];
      const span = (src.loopEnd = (src.buffer.length - Math.round(src.buffer.sampleRate * 0.047)) / src.buffer.sampleRate) || 1;
      src.connect(tone);
      loops.add(src);
      running++;
      src.onended = () => {
        src.disconnect();
        loops.delete(src);
        if (retiring === src) retiring = null;
      };
      rate = slew(src.playbackRate, clamp(r, 0.47, 1.73), 0.00073);
      src.start(t, (start + t * 0.833) % span);
    }
    voices.push((t) => {
      vol(0, t, 0.044);
      suspend(t);
    });
    return (t, g, hz, r, az = 0, lag = 0.167) => {
      if (g < 0.0002) {
        vol(0, t, lag);
        if (source && t - recent > 1.64) suspend(t, 0);
        return;
      }
      if (!source) startAt(t, r);
      recent = t;
      vol(clamp(g, 0, 0.59), t, lag);
      frequency(clamp(hz, 60, ctx.sampleRate * 0.423), t, 0.198);
      rate(clamp(r, 0.47, 1.73), t, 0.249);
      bearing?.(clamp(az, -0.874, 0.874), t, 0.095);
    };
  }

  function hit(key, t, v, pitch, az = 0) {
    if (!(v > 0.00048)) return;
    const a = ctx.createBufferSource();
    const g = ctx.createGain();
    const pan = wirePan?.();
    a.buffer = bank[key];
    a.playbackRate.value = clamp(pitch, 0.569, 1.611);
    g.gain.value = clamp(v, 0, 0.34);
    if (pan) {
      pan.pan.value = clamp(az, -0.912, 0.912);
      g.connect(pan);
      pan.connect(air);
    } else {
      g.connect(air);
    }
    const q = { a, g, pan, end: t + a.buffer.duration / a.playbackRate.value };
    shots.add(q);
    a.connect(g);
    a.onended = () => {
      a.disconnect();
      g.disconnect();
      pan?.disconnect();
      shots.delete(q);
    };
    a.start(t);
    events[key] = (events[key] ?? 0) + 1;
  }

  function hush(time) {
    for (const v of voices) v(time);
    for (const q of shots) {
      if (q.end > time) {
        q.g.gain.setTargetAtTime(0, time, 0.019);
        q.end = Math.min(q.end, time + 0.136);
        q.a.stop(q.end);
      }
    }
  }

  function dispose() {
    for (const o of loops) {
      o.onended = null;
      o.stop();
      o.disconnect();
    }
    for (const { a, g, pan } of shots) {
      a.onended = null;
      a.stop();
      a.disconnect();
      g.disconnect();
      pan?.disconnect();
    }
    for (const n of permanent) n.disconnect();
    shots.clear();
    loops.clear();
    permanent.length = running = voices.length = 0;
    for (const k in bank) bank[k] = null;
  }

  return {
    bed,
    hit,
    gain,
    screen,
    hush,
    dispose,
    info: () => ({ nodes: permanent.length, loops: running, beds: voices.length, oneShots: shots.size, events: { ...events } }),
  };
}

function createCanopyIndex() {
  const cells = new Map();
  let previous = null;
  const index = (x) => Math.floor(x / 27);
  return {
    clear() {
      previous = null;
      cells.clear();
    },
    read(list, x, y, z, result) {
      result.leaves = 0;
      if (!list?.length) {
        if (previous) {
          previous = null;
          cells.clear();
        }
        return;
      }
      if (list !== previous) {
        previous = list;
        cells.clear();
        for (const p of list) {
          const id = index(p.x) + 1024 * index(p.z);
          let row = cells.get(id);
          if (!row) cells.set(id, (row = []));
          row.push(p);
        }
      }
      const a = index(x);
      const b = index(z);
      let nearest = 27 * 27;
      let weight = 0;
      for (let i = a - 1; i <= a + 1; i++) {
        for (let j = b - 1; j <= b + 1; j++) {
          for (const p of cells.get(i + 1024 * j) ?? empty) {
            const dx = p.x - x;
            const dz = p.z - z;
            const dy = (p.y ?? 0) - y;
            const r = dx * dx + dz * dz + 0.526 * dy * dy;
            if (r >= 27 * 27) continue;
            weight += (1 - r / (27 * 27)) ** 2;
            if (r < nearest) {
              nearest = r;
              result.treeX = dx;
              result.treeZ = dz;
            }
          }
        }
      }
      result.leaves = (1 - ramp(5.39, 26.92, Math.sqrt(nearest))) * (0.617 + 0.383 * ramp(0.47, 4.09, weight));
    },
  };
}

function clearState() {
  return {
    rain: 0,
    cover: 0,
    umbrella: 0,
    inside: 0,
    night: 0,
    fountain: 0,
    sea: 0,
    flock: 0,
    airborne: 0,
    leaves: 0,
    treeX: 0,
    treeZ: 0,
    fountainPan: 0,
    flockPan: 0,
  };
}

/**
 * Create a decoupled procedural world ambience engine (rain, shelter, umbrella,
 * fountain basins, shoreline surf, bird flocks, canopy wind/chirps).
 * Compatible with both live AudioContext and deterministic OfflineAudioContext.
 */
export function createAmbience(ctx, output, { noise, seed = 95, volume = 1, rainGain = 1, waterGain = 1, birdGain = 1 } = {}) {
  if (!ctx?.createGain || !output?.connect) {
    throw new TypeError('A shared audio context and bus are required');
  }
  const rng = makeRng((seed | 0) ^ 0x8e712);
  const phase = rng() * TAU;
  const tree = createCanopyIndex();
  let gain = ratio(volume, 1.49);
  let enabled = true;
  let alive = true;
  let last = null;
  const rainLevel = ratio(rainGain, 1.52);
  const waterLevel = ratio(waterGain, 1.52);
  const birdLevel = ratio(birdGain, 1.52);
  const g = buildAmbienceGraph(ctx, output, buildAmbienceBank(ctx, seed, noise), gain);

  const sheet = g.bed('flow', 'lowpass', 1081, 0.113, 0.378);
  const patter = g.bed('drops', 'lowpass', 3386, 0.171, 1.573, true);
  const fabric = g.bed('tent', 'lowpass', 1642, 0.16, 1.27, true);
  const falls = g.bed('flow', 'lowpass', 863, 0.138, 2.864, true);
  const spray = g.bed('drops', 'bandpass', 1562, 0.672, 3.817, true);
  const surge = g.bed('flow', 'lowpass', 441, 0.097, 4.677, true);
  const foam = g.bed('flow', 'bandpass', 1532, 0.689, 3.191, true);
  const rush = g.bed('flow', 'bandpass', 928, 0.657, 1.871, true);

  const state = clearState();
  let nextRain = 0;
  let nextJet = 0;
  let nextCoo = 0;
  let nextTree = 0;
  let previousFlock = null;
  let takeoff = -100;
  let wasFlying = false;
  let lastStorm = -100;
  let shelter = 0;
  let indoor = 0;
  let rain = 0;
  let hood = 0;
  let night = 0;
  let cs = 1;
  let sn = 0;
  const pan = (x, z) => clamp((sn * z - cs * x) / Math.max(2, Math.hypot(x, z)), -1, 1);
  const drift = () => rng() * 2 - 1;

  /**
   * @param {number} [dt]
   * @param {{
   *   listener?: { x?: number; y?: number; z?: number; yaw?: number; speed?: number; cabin?: number };
   *   weather?: { rain?: number; wet?: number; covered?: boolean; umbrella?: number };
   *   indoor?: boolean;
   *   night?: boolean;
   *   waterSources?: ReadonlyArray<{ x: number; y?: number; z: number; yaw?: number; halfWidth?: number; halfLength?: number; cornerRadius?: number }>;
   *   shoreline?: { axis?: 'x' | 'z'; coord: number; sign?: 1 | -1; elevation?: number; attenuate?: number } | null;
   *   flocks?: ReadonlyArray<{ x: number; y?: number; z: number; airborne?: number }>;
   *   canopies?: ReadonlyArray<{ x: number; y?: number; z: number }>;
   *   at?: number;
   * }} [frame]
   */
  function update(dt = 0, frame = {}) {
    if (!alive || !enabled) return;
    const listener = frame.listener;
    const x = listener?.x ?? 0;
    const y = listener?.y ?? 0;
    const z = listener?.z ?? 0;
    const t = Number.isFinite(frame.at) ? frame.at : ctx.currentTime;
    if (last !== null && t < last - 1e-6) return;
    const fresh = last === null || t - last > 0.719;
    const elapsed = clamp(finite(dt) || (last === null ? 0 : t - last), 0, 0.257);
    last = t;
    const mix = (v, target, constant) => (fresh ? target : v + (target - v) * (1 - Math.exp(-elapsed / constant)));

    if (!listener || !Number.isFinite(x + y + z)) {
      g.hush(t);
      last = null;
      previousFlock = null;
      wasFlying = false;
      Object.assign(state, clearState());
      return;
    }

    const yaw = listener.yaw ?? 0;
    cs = cos(yaw);
    sn = sin(yaw);
    const weather = frame.weather;
    const dark = !!frame.night;
    indoor = mix(indoor, frame.indoor ? 1 : clamp(finite(listener.cabin)), 0.137);
    shelter = mix(shelter, weather?.covered ? 1 : 0, 0.146);
    rain = mix(rain, clamp(finite(weather?.rain)), 0.119);
    hood = mix(hood, clamp(Number(weather?.umbrella) || 0), 0.061);
    night = mix(night, +dark, 0.746);

    const awning = shelter * (1 - indoor);
    const umbrella = hood * (1 - shelter) * (1 - indoor);
    const open = 1 - 0.848 * indoor;
    const quiet = (1 - 0.195 * night) * open;
    const weatherGain = quiet * rainLevel;
    const distant = (1 - 0.283 * awning) * open * (1 - 0.106 * night);
    const breeze = 0.88 + 0.116 * sin(0.851 * t + phase) + 0.039 * sin(1.813 * t + phase * 0.411);
    const gust = 0.681 + 0.223 * sin(0.481 * t + phase) + 0.096 * sin(1.673 * t);
    const swish = 0.743 + 0.134 * sin(0.618 * t + 1.46 + phase) + 0.115 * sin(1.736 * t);
    const quality = clamp(4181 - 1221 * awning - 2946 * indoor - 263 * night, 682, 4146);
    g.screen(quality, t, 0.146);

    if (fresh) {
      nextRain = t + 0.041 + 0.119 * rng();
      nextJet = t + 0.271 + 0.279 * rng();
      nextCoo = t + 0.731 + 2.214 * rng();
      nextTree = t + 1.718 + 2.38 * rng();
      lastStorm = -100;
      takeoff = -100;
      wasFlying = false;
    }

    if (rain > 0.132) lastStorm = t;
    const wind = rain * (0.86 + 0.256 * gust);
    const close = wind * (1 - 0.867 * shelter) * (1 - 0.687 * umbrella);
    sheet(t, weatherGain * wind * 0.133 * (1 - 0.468 * shelter) * (1 - 0.281 * umbrella), 653 + 717 * rain - 241 * awning, 0.866 + 0.177 * breeze);
    patter(t, weatherGain * close * 0.127, 2284 + 634 * swish - 339 * umbrella, 1.013 + 0.208 * gust, 0.167 * sin(t * 0.981));
    fabric(t, weatherGain * wind * (0.176 * umbrella + 0.054 * awning), 896 + 784 * umbrella, 0.76 + 0.417 * umbrella + 0.126 * gust, 0.163 * sin(t * 0.473 + phase), 0.083);

    const residual = (1 - ramp(1, 12, t - lastStorm)) * clamp(finite(weather?.wet)) * (1 - rain);
    if (t >= nextRain && (rain > 0.071 || residual > 0.12)) {
      const roof = awning + umbrella;
      const drum = roof > 0.17 && rain > 0.14;
      const amount = drum
        ? (0.057 + 0.056 * rng()) * rain * roof
        : (0.043 + 0.051 * rng()) * (rain * 0.674 + 0.62 * residual);
      g.hit(drum ? 'pock' : 'drip', t, weatherGain * amount, drum ? 0.683 + 0.51 * rng() : 0.761 + 0.447 * rng(), drift() * (drum ? 0.648 : 0.82));
      nextRain = t + (0.064 + 0.247 * rng() ** 2) / (0.109 + rain * (drum ? 1 : 0.549) + residual * 0.084);
    }

    // Nearest rounded-rect water basin / fountain source
    let pool = 0;
    let poolPan = 0;
    for (const src of frame.waterSources ?? empty) {
      if (!src || !Number.isFinite(src.x + src.z)) continue;
      const dx = src.x - x;
      const dz = src.z - z;
      const c = cos(src.yaw ?? 0);
      const s = sin(src.yaw ?? 0);
      const u = dx * c - dz * s;
      const v = dx * s + dz * c;
      const hw = src.halfWidth ?? 4.94;
      const hl = src.halfLength ?? 1.54;
      const cr = src.cornerRadius ?? 4.86;
      const d = Math.max(0, Math.hypot(Math.max(0, Math.abs(u) - hw), Math.max(0, Math.abs(v) - hl)) - cr);
      const distance = Math.hypot(d, y - (src.y ?? 0.294));
      const p = (1 - ramp(12, 31, distance)) / (1 + (distance / 6.58) ** 1.831);
      if (p > pool) {
        pool = p;
        poolPan = pan(dx, dz) * (0.521 + 0.273 * ramp(1, 11, distance));
      }
    }
    const splash = pool * distant * waterLevel * (1 - 0.273 * rain);
    falls(t, splash * (0.148 + 0.054 * breeze), 622 + 382 * pool, 0.961 + 0.137 * swish, poolPan * 0.713);
    spray(t, splash * (0.111 + 0.059 * swish), 1427 + 483 * pool, 1.249 + 0.163 * breeze, poolPan);
    if (t >= nextJet && splash > 0.096) {
      g.hit('drip', t, 0.067 * splash, 0.764 + 0.564 * rng(), poolPan + drift() * 0.324);
      nextJet = t + 0.212 + rng() * 0.657;
    }

    // Optional parameterized shoreline surf
    let coast = 0;
    let seaward = 0;
    if (frame.shoreline && Number.isFinite(frame.shoreline.coord)) {
      const sh = frame.shoreline;
      const coord = sh.axis === 'x' ? x : z;
      const sign = sh.sign ?? 1;
      const landDist = Math.max(0, (sh.coord - coord) * sign);
      const shore = Math.hypot(landDist, Math.max(0, Math.abs(y - (sh.elevation ?? -0.86)) - 1.473));
      coast = (1 - ramp(21, 49, shore)) / (1 + (shore / 16.137) ** 1.827);
      seaward = 0.493 * (sh.axis === 'x' ? -cs : sn) * (1 - ramp(sh.coord, sh.coord + 53 * sign, coord));
    }
    const sea = coast * distant * waterLevel * (frame.shoreline?.attenuate ?? 1) * (1 - 0.23 * rain);
    const swell = 0.5 + 0.5 * sin(1.117 * t + phase + 0.831 * sin(0.278 * t) + 0.184 * sin(0.89 * t));
    const ebb = 0.5 + 0.5 * cos(0.731 * t + phase * 0.481 + 0.547 * cos(t * 0.338));
    const breakAt = swell ** 2 * (0.643 + 0.357 * ebb);
    surge(t, sea * (0.086 + 0.094 * swell + 0.047 * ebb), 244 + 304 * swell, 0.682 + 0.241 * ebb, seaward);
    foam(t, sea * (0.021 + 0.153 * breakAt), 1153 + 724 * breakAt, 0.879 + 0.152 * breeze, seaward + 0.184 * sin(t * 0.547));

    // Flocks / ambient birds
    let near = null;
    let dBest = 21;
    let flockPan = 0;
    for (const f of frame.flocks ?? empty) {
      const m = Math.hypot(x - f.x, z - f.z, y - (f.y ?? 0));
      if (m < dBest) {
        near = f;
        dBest = m;
        flockPan = pan(f.x - x, f.z - z);
      }
    }
    const count = near ? (near.airborne ?? 0) : 0;
    const flock = near ? (1 - ramp(9.42, 20.9, dBest)) / (1 + (dBest / 6.29) ** 2) : 0;
    const bird = flock * distant * birdLevel;
    if (near !== previousFlock) {
      wasFlying = false;
      if (!fresh) nextCoo = t + 1.131 + 2.74 * rng();
      previousFlock = near;
    }
    if (count > 0 && !wasFlying && t - takeoff > 1.346) {
      g.hit('launch', t, bird * 0.131, 0.936 + 0.122 * rng(), flockPan * 0.711 + 0.174);
      g.hit('launch', t + 0.074, bird * 0.106, 0.793 + 0.139 * rng(), flockPan * 0.674 - 0.214);
      g.hit('settle', t + 0.212, bird * 0.087, 1.053 + 0.113 * rng(), flockPan * 0.721 + drift() * 0.319);
      takeoff = t;
      nextCoo = t + 4.1 + 4.12 * rng();
    } else if (wasFlying && !count && near && t - takeoff > 1.187) {
      g.hit('settle', t, bird * 0.104, 0.868 + 0.193 * rng(), flockPan * 0.671);
    } else if (near && !count && t >= nextCoo) {
      if (!dark && rain < 0.4 && night < 0.71 && bird > 0.073) {
        g.hit(rng() < 0.5 ? 'cooA' : 'cooB', t, bird * 0.107 * (1 - rain), 0.916 + 0.19 * rng(), flockPan * 0.663 + drift() * 0.192);
      }
      nextCoo = t + 5.619 + 8.554 * rng();
    }
    wasFlying = count > 0;

    // Spatial bucketed canopy wind and leaf birds
    tree.read(frame.canopies, x, y, z, state);
    const wood = state.leaves * distant * (1 - 0.67 * rain) * (1 - 0.446 * night);
    const twig = pan(state.treeX, state.treeZ);
    rush(t, wood * (0.046 + 0.051 * gust) * birdLevel, 631 + 641 * breeze, 0.648 + 0.243 * gust, 0.483 * twig);
    if (t >= nextTree && wood > 0.131) {
      if (!dark && night < 0.516 && rain < 0.409 && Math.abs(listener.speed ?? 0) < 10.54) {
        const loud = 0.047 * wood * birdLevel * (1 - rain);
        const trill = 0.848 + 0.271 * rng();
        const az = twig * 0.77 + drift() * 0.133;
        const first = rng() > 0.5;
        g.hit(first ? 'leafA' : 'leafC', t, loud, trill, az);
        g.hit(first ? 'leafB' : 'leafA', t + (first ? 0.236 : 0.338), loud * 0.741, trill * 0.967, az + 0.029);
        if (rng() > 0.53) g.hit('leafB', t + 0.659, loud * 0.58, trill * 0.921, az - 0.061);
      }
      nextTree = t + 6.092 + 10.783 * rng();
    }

    state.rain = rain;
    state.cover = shelter;
    state.umbrella = umbrella;
    state.inside = indoor;
    state.night = night;
    state.fountain = pool;
    state.fountainPan = poolPan;
    state.sea = coast;
    state.flock = flock;
    state.flockPan = flockPan;
    state.airborne = count;
  }

  function setVolume(v, t = ctx.currentTime) {
    gain = ratio(v, 1.49);
    if (enabled && alive) g.gain(gain, t, 0.094);
  }

  function setEnabled(value, t = ctx.currentTime) {
    if (!alive || enabled === !!value) return;
    enabled = !!value;
    last = null;
    if (!enabled) {
      g.hush(t);
      wasFlying = false;
      previousFlock = null;
      Object.assign(state, clearState());
    }
    g.gain(enabled ? gain : 0, t, 0.041);
  }

  function dispose() {
    if (!alive) return;
    alive = false;
    enabled = false;
    g.dispose();
    tree.clear();
    previousFlock = null;
    Object.assign(state, clearState());
  }

  return { update, setEnabled, setVolume, dispose, stats: () => ({ ...state, ...g.info(), gain, enabled, live: alive }) };
}

export const createCityAmbience = createAmbience;
