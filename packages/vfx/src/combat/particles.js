import { clamp, TAU } from '@arcforge2/core';
import { shader, upload, set, passColor } from '@arcforge2/gpu';
import { combatParticleComputeWGSL, combatParticleRenderWGSL } from './particles.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

/**
 * Stride per combat particle in floats (4 vec4f = 16 floats = 64 bytes).
 *   [0..3]   source: xyz birth position, w birth time
 *   [4..7]   flight: xyz initial velocity, w lifetime (s)
 *   [8..11]  info:   x kind [0..9], y width/length, z height, w angle/phase
 *   [12..15] pigment: rgb linear HDR tint, w gravity (m/s^2)
 */
export const COMBAT_PARTICLE_STRIDE = 16;
export const DEFAULT_COMBAT_CAPACITY = 3072;

export const PARTICLE_TYPES = Object.freeze({
  SPARK: 0,
  METAL_CHIP: 1,
  PIN_LIGHT: 2,
  GLINT: 3,
  SMOKE: 4,
  FLASH_BLADE: 5,
  GROUND_RING: 6,
  AIR_RING: 7,
  HOT_CORE: 8,
  AFTERIMAGE: 9,
});

export const PARTICLE_TYPE_NAMES = Object.freeze([
  'spark',
  'metal-chip',
  'pin-light',
  'glint',
  'smoke',
  'flash-blade',
  'ground-ring',
  'air-ring',
  'hot-core',
  'afterimage',
]);

const PALETTE = Object.freeze({
  hot: [2.42, 0.39, 0.035],
  gold: [2.1, 1.05, 0.24],
  ice: [0.084, 0.61, 2.24],
  aqua: [0.31, 1.47, 2.18],
  violet: [0.59, 0.13, 1.67],
  scarlet: [1.89, 0.047, 0.027],
  cloud: [0.38, 0.44, 0.53],
  coal: [0.036, 0.041, 0.075],
});

const FORCE_KIND_INDEX = Object.freeze({
  directional: 1,
  radial: 2,
  vortex: 3,
  curl: 4,
});

const premultBlend = {
  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
};

/**
 * WebGPU instanced combat particle system supporting all 10 analytical particle kinds,
 * preset event emission, data-driven EmitterConfig bursts, and optional compute ForceFieldConfig updates.
 */
export class CombatParticles {
  /**
   * @param {GPUDevice} device
   * @param {object} [opts]
   * @param {number} [opts.capacity=3072]
   * @param {number} [opts.softFade=0.06]
   * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
   * @param {string} [opts.scope='vfx']
   */
  constructor(device, opts = {}) {
    this.capacity = Math.max(16, (opts.capacity ?? DEFAULT_COMBAT_CAPACITY) | 0);
    this.softFade = Number.isFinite(opts.softFade) ? opts.softFade : 0.06;
    this.tracker = opts.tracker ?? null;
    this.scope = opts.scope ?? 'vfx';
    this.data = new Float32Array(this.capacity * COMBAT_PARTICLE_STRIDE);
    // CombatParams: 4 vec4f = 16 floats = 64 bytes
    this.paramsData = new Float32Array(16);
    this.activeForce = null;
    this.disposed = false;
    this.cursor = 0;
    this.count = 0;
    this.total = 0;
    this.end = -1;
    this.changed = false;
    this.batches = 0;
    this.lastTime = -1;
    this.bindRender = null;
    this.bindCompute = null;
    this._init(device);
  }

  _init(d) {
    this.d = d;
    const byteSize = this.capacity * COMBAT_PARTICLE_STRIDE * 4;
    this.buffer = upload(d, 'CombatParticles / instances', byteSize, USAGE_BUF.STORAGE | USAGE_BUF.COPY_SRC);
    this.paramsBuffer = upload(d, 'CombatParticles / params', 64, USAGE_BUF.UNIFORM);

    const renderMod = shader(d, 'CombatParticles / render', combatParticleRenderWGSL);
    this.renderPipe = d.createRenderPipeline({
      label: 'CombatParticles / analytical 10-type',
      layout: 'auto',
      vertex: { module: renderMod, entryPoint: 'vsCombatParticle' },
      fragment: {
        module: renderMod,
        entryPoint: 'fsCombatParticle',
        targets: [{ format: 'rgba16float', blend: premultBlend }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater-equal' },
    });

    const computeMod = shader(d, 'CombatParticles / compute', combatParticleComputeWGSL);
    this.computePipe = d.createComputePipeline({
      label: 'CombatParticles / force field update',
      layout: 'auto',
      compute: { module: computeMod, entryPoint: 'updateCombatParticles' },
    });

    if (this.tracker) {
      this.tracker.track('buffer', this.buffer, byteSize, this.scope, 'CombatParticles / instances');
      this.tracker.track('buffer', this.paramsBuffer, 64, this.scope, 'CombatParticles / params');
    }
  }

  resize(t, frame) {
    if (this.disposed || !this.renderPipe || !this.computePipe) return;
    const uniform = frame.uniform ?? frame;
    this.bindRender = set(
      this.d,
      this.renderPipe.getBindGroupLayout(0),
      [uniform, this.buffer, this.paramsBuffer, t.depth],
      'CombatParticles / render bind'
    );
    this.bindCompute = set(
      this.d,
      this.computePipe.getBindGroupLayout(0),
      [uniform, this.buffer, this.paramsBuffer],
      'CombatParticles / compute bind'
    );
  }

  restore(newDevice, targetsObj = null, frame = null) {
    this._releaseBuffers();
    this.disposed = false;
    this.bindRender = null;
    this.bindCompute = null;
    this.changed = this.count > 0;
    this._init(newDevice);
    if (targetsObj && frame) this.resize(targetsObj, frame);
  }

  clear() {
    this.cursor = 0;
    this.count = 0;
    this.total = 0;
    this.end = -1;
    this.changed = false;
    this.lastTime = -1;
  }

  /**
   * Append a single particle instance into the ring buffer.
   */
  add(t, kind, x, y, z, vx, vy, vz, life, w, h, rad, color, g = 0) {
    const j = this.cursor;
    const off = j * COMBAT_PARTICLE_STRIDE;
    const a = this.data;
    a[off + 0] = x;
    a[off + 1] = y;
    a[off + 2] = z;
    a[off + 3] = t;
    a[off + 4] = vx;
    a[off + 5] = vy;
    a[off + 6] = vz;
    a[off + 7] = life;
    a[off + 8] = kind;
    a[off + 9] = w;
    a[off + 10] = h;
    a[off + 11] = rad;
    a[off + 12] = color[0];
    a[off + 13] = color[1];
    a[off + 14] = color[2];
    a[off + 15] = g;

    this.cursor = (j + 1) % this.capacity;
    this.count = Math.min(this.capacity, this.count + 1);
    this.changed = true;
    this.total++;
    this.end = Math.max(this.end, t + life);
  }

  /**
   * Attach or clear a runtime ForceFieldConfig applied during compute updates.
   * @param {import('../index.d.ts').ForceFieldConfig | null} field
   */
  setForceField(field) {
    this.activeForce = field && field.enabled !== false ? field : null;
  }

  /**
   * Emit particles driven by a normalized EmitterConfig descriptor.
   */
  emitFromConfig(config, origin, clock, seed = 1) {
    if (!config) return 0;
    let s = (seed >>> 0) || 1;
    const rnd = () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
    const n = Math.max(0, config.burst | 0);
    const dir = config.direction ?? [0, 1, 0];
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const bx = dir[0] / dl;
    const by = dir[1] / dl;
    const bz = dir[2] / dl;
    const lifeMin = config.life?.[0] ?? 0.25;
    const lifeMax = config.life?.[1] ?? 0.5;
    const sizeMin = config.size?.[0] ?? 0.06;
    const sizeMax = config.size?.[1] ?? 0.12;
    const spdMin = config.speed?.[0] ?? 1.5;
    const spdMax = config.speed?.[1] ?? 4;
    const aspect = config.aspect ?? 1;
    const spread = config.spreadRad ?? Math.PI;
    const color = config.color ?? [1, 1, 1];
    const gravity = config.gravity ?? 9.81;

    for (let i = 0; i < n; i++) {
      const az = rnd() * TAU;
      const polar = rnd() * spread;
      const sinP = Math.sin(polar);
      const cosP = Math.cos(polar);
      // Mix around the configured direction axis.
      const sx = bx * cosP + Math.sin(az) * sinP;
      const sy = by * cosP + Math.cos(az) * sinP * 0.5;
      const sz = bz * cosP + Math.cos(az) * sinP;
      const sl = Math.hypot(sx, sy, sz) || 1;
      const spd = spdMin + rnd() * (spdMax - spdMin);
      const life = lifeMin + rnd() * (lifeMax - lifeMin);
      const w = sizeMin + rnd() * (sizeMax - sizeMin);
      const h = w * aspect;
      this.add(
        clock,
        config.kind ?? 0,
        origin[0] ?? origin.x ?? 0,
        origin[1] ?? origin.y ?? 0,
        origin[2] ?? origin.z ?? 0,
        (sx / sl) * spd,
        (sy / sl) * spd,
        (sz / sl) * spd,
        life,
        w,
        h,
        rnd() * TAU,
        color,
        gravity
      );
    }
    return n;
  }

  /**
   * Emit combat event bursts preserving all original event presets and seeded determinism.
   */
  emit(e, clock, quality = 'high', density = 1) {
    let seed = (((e.n || 7) * 587) + ((e.at || 1) * 23) + 103) >>> 0;
    const rnd = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const scale = clamp(density, 0, 1.5) * (quality === 'low' ? 0.34 : quality === 'auto' ? 0.81 : 1);
    const { k, x, z, kind, yaw = 0 } = e;
    if (!Number.isFinite(x + z)) return;
    const y = e.y ?? (k === 'ko' || k === 'break' ? 1.06 : k === 'parry' || k === 'perfect' ? 0.97 : 0.058);
    const cold = ['ion', 'nova', 'bolt', 'rise'].includes(kind) || ['perfect', 'parry', 'dash', 'break'].includes(k);
    const hostile = ['wave', 'red'].includes(kind) || k === 'rage' || k === 'spawn';
    const core = cold ? PALETTE.aqua : hostile ? PALETTE.hot : PALETTE.gold;
    const base = cold ? PALETTE.ice : hostile ? PALETTE.scarlet : PALETTE.hot;

    const chips = (count, size, spread, up, fan = false) => {
      for (let i = 0; i < count * scale; i++) {
        const l = rnd();
        const az = fan ? yaw + (e.direction || 1) * 1.18 + (rnd() - 0.5) * 2.8 : rnd() * TAU;
        const v = (2.9 + 7.8 * l * l) * spread;
        const vy = (rnd() - 0.3) * up;
        const type = i % 12 === 0 ? 3 : i % 4 === 1 ? 1 : i % 4 === 2 ? 2 : 0;
        const c = i % 5 === 2 ? core : cold && i % 9 === 0 ? PALETTE.violet : i % 12 === 0 ? PALETTE.aqua : base;
        const length = type === 0 ? 0.075 + l * 0.196 : type === 3 ? 0.107 + rnd() * 0.12 : type === 2 ? 0.023 + rnd() * 0.049 : 0.021 + l * 0.037;
        const width = type === 0 ? 0.006 + rnd() * 0.011 : type === 1 ? length * (0.17 + rnd() * 0.56) : length;
        const delay = i % 4 === 2 ? 0.014 + rnd() * 0.054 : rnd() * 0.021;
        const life = (type === 1 ? 0.36 : type === 2 ? 0.52 : 0.275) + rnd() * (type === 2 ? 0.42 : 0.31);
        this.add(clock + delay, type, x, y, z, Math.sin(az) * v, vy, Math.cos(az) * v, life, length * size, width * size, rnd() * TAU, c, type === 0 ? 8.2 : 13.4);
      }
    };
    const still = (type, r, h, dur, ang, color, delay = 0, above = y) => {
      this.add(clock + delay, type, x, above, z, 0, 0, 0, dur, r, h, ang, color);
    };
    const ground = (r, force = 1) => {
      still(6, r, r, 0.42 * force, seed % 51, base, 0, 0.038);
      if (scale > 0.5) still(6, r * 0.73, r * 0.73, 0.48 * force, 0.8, core, 0.06, 0.041);
      for (let i = 0; i < 24 * scale; i++) {
        const a = rnd() * TAU;
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        const v = (0.52 + rnd()) * r;
        this.add(clock + rnd() * 0.046, 4, x + dx * r * 0.085, 0.065, z + dz * r * 0.085, dx * v * 2.1, 0.17 + rnd() * 0.57, dz * v * 2.1, 0.38 + rnd() * 0.37, 0.21 + 0.19 * force, 0.09 + 0.14 * force, rnd() * 3.14, PALETTE.cloud, 0.68);
      }
    };

    if (k === 'discharge' || k === 'tide' || k === 'shell') {
      const surge = k === 'discharge';
      const boost = k === 'tide';
      const col = surge ? PALETTE.violet : boost ? [0.15, 2.31, 1.04] : PALETTE.gold;
      const radius = surge ? e.r : boost ? 0.78 : 1.67;
      still(6, radius, radius, 0.47, 0, col, 0, 0.05);
      still(8, radius * 0.64, radius * 0.6, 0.28, 0, col);
      if (!boost) still(7, radius, radius, 0.28, 0.15, col);
      for (let j = 0; j < (boost ? 39 : 107) * scale; j++) {
        const a = TAU * rnd();
        const r = radius * (boost ? 0.61 + rnd() * 0.32 : rnd() * 0.58);
        const v = boost ? 0.5 : 1.01 + rnd() * 4.1;
        const q = [col, boost ? PALETTE.aqua : surge ? PALETTE.ice : PALETTE.hot, boost ? col : PALETTE.gold][j % 3];
        this.add(clock + 0.11 * rnd(), j % 3 === 0 ? 0 : j % 5 ? 2 : 1, x + r * Math.sin(a), boost ? 0.11 : y, z + r * Math.cos(a), v * Math.sin(a), 1.12 + 5.7 * rnd(), v * Math.cos(a), 0.33 + rnd() * 0.44, j % 3 ? 0.046 : 0.16, j % 3 ? 0.032 : 0.011, a, q, boost ? 4.2 : 11.3);
      }
    } else if (k === 'skid') {
      for (let i = 0; i < 9 * scale; i++) {
        const a = yaw + (rnd() - 0.5) * 1.72;
        const s = 1.36 + rnd() * 4.1;
        this.add(clock + 0.023 * rnd(), i % 4 ? 0 : 2, x, y, z, Math.sin(a) * s, 0.71 + rnd() * 1.56, Math.cos(a) * s, 0.22 + rnd() * 0.32, 0.112 + rnd() * 0.095, i % 4 ? 0.012 : 0.033, rnd() * TAU, i % 2 ? PALETTE.gold : PALETTE.hot, 10.9);
      }
      if (scale > 0.2) this.add(clock, 4, x, y, z, 0, 0.29, 0.13, 0.37, 0.29, 0.12, 1, PALETTE.cloud);
    } else if (k === 'parry') {
      const big = e.heavy ? 1.21 : 1;
      still(8, 0.91 * big, 0.89 * big, 0.17, 0, PALETTE.violet);
      still(5, 1.96 * big, 0.123, 0.155, -0.095, PALETTE.gold);
      still(5, 1.59, 0.079, 0.16, 0.17, PALETTE.violet);
      still(5, 0.91, 0.068, 0.104, 1.43, PALETTE.aqua);
      still(7, 1.52 * big, 1.52 * big, 0.29, 0.19, PALETTE.gold);
      still(7, 1.23 * big, 1.23 * big, 0.34, 0.28, PALETTE.violet, 0.042);
      for (let i = 0; i < 99 * scale; i++) {
        const h = yaw + Math.PI * (i % 2 ? -0.5 : 0.5) + (rnd() - 0.5) * 1.6;
        const v = 4.9 + 12 * rnd();
        const l = rnd();
        this.add(clock + 0.067 * rnd(), i % 5 ? 0 : 2, x, y, z, Math.sin(h) * v, (rnd() - 0.51) * 11, Math.cos(h) * v, 0.19 + l * 0.41, 0.12 + 0.3 * l, i % 5 ? 0.009 + rnd() * 0.012 : 0.039, rnd() * TAU, [PALETTE.hot, PALETTE.gold, PALETTE.violet, PALETTE.gold][i % 4], 9.82);
      }
      chips(74, big, 1.36, 6.6);
      ground(1.74 * big, 0.75);
    } else if (k === 'hit' || k === 'perfect') {
      const impact = Boolean(e.crit || e.broken || k === 'parry');
      const size = e.guarded ? 0.54 : impact ? 1.25 : 0.93;
      const ang = (e.rising ? 1.27 : 0.28 + 0.23 * rnd()) * (e.direction || 1);
      const col = impact && !hostile ? PALETTE.gold : core;
      still(8, 0.62 * size, 0.62 * size, 0.155, 0, base);
      still(5, 1.19 * size, 0.112 * size, 0.146, ang, col);
      still(5, 0.51 * size, 0.08 * size, 0.098, ang + 1.58, base);
      if (impact || k === 'perfect') {
        still(7, 1.13 * size, 1.13 * size, 0.26, ang, base);
        still(5, 1.62 * size, 0.047, 0.179, ang - 0.045, base, 0.018);
        if (cold) still(3, 0.93, 0.66, 0.23, 0.03, PALETTE.aqua, 0.07);
      }
      chips(e.guarded ? 24 : impact ? 139 : 84, size, impact ? 1.76 : 1.18, e.rising ? 7.8 : impact ? 5.6 : 3.9, true);
      chips(impact ? 61 : 26, size * 0.71, 0.77, 3.5);
      if (impact) ground(k === 'perfect' ? 1.55 : 1.36, 1);
    } else if (k === 'swing' && ['wave', 'nova', 'bolt', 'smash'].includes(kind)) {
      const big = kind === 'nova';
      const r = big ? 5.86 : kind === 'wave' ? 3.72 : kind === 'bolt' ? 2.63 : 1.67;
      const a = e.act === 'ult' ? (e.ix - 3) * 1.8 : 0;
      const d = kind === 'wave' ? 0 : 1.12;
      this.emit({ ...e, k: 'eruption', x: x + Math.sin(yaw + a) * d, z: z + Math.cos(yaw + a) * d, y: 0.085, r }, clock, quality, density);
    } else if (k === 'eruption') {
      const big = kind === 'nova';
      ground(e.r, big ? 1.65 : 1.18);
      still(8, big ? 1.56 : 0.84, big ? 1.32 : 0.61, 0.23, 0.02, base);
      chips(big ? 223 : 91, big ? 1.45 : 1.13, big ? 2.34 : 1.52, big ? 10 : 6.7);
      for (let j = 0; j < (big ? 59 : 31) * scale; j++) {
        const a = rnd() * TAU;
        const r = 0.19 + rnd() * e.r * 0.61;
        this.add(clock + 0.045 + rnd() * 0.113, 0, x + Math.sin(a) * r, 0.067, z + Math.cos(a) * r, 0, 2 + 6 * rnd(), 0, 0.29 + 0.34 * rnd(), 0.19 + rnd() * 0.24, 0.008, 0, j % 3 ? base : core, 10.2);
      }
    } else if (k === 'armourContact') {
      const power = e.force ?? 1;
      const slide = clamp((e.speed ?? 0) / 4, 0.09, 1);
      for (let i = 0; i < (5 + 15 * power) * scale; i++) {
        const az = yaw + (rnd() - 0.5) * (6.1 - 3.1 * slide);
        const dx = Math.sin(az);
        const dz = Math.cos(az);
        const m = (0.63 + 2.7 * power) * (0.48 + rnd());
        const l = 0.034 + rnd() * 0.095;
        this.add(clock + rnd() * 0.018, 0, x, 0.038, z, dx * m, 0.67 + rnd() * 1.94 * power, dz * m, 0.084 + rnd() * 0.205, l, 0.006 + rnd() * 0.006, rnd() * TAU, i % 4 ? PALETTE.hot : PALETTE.gold, 9.82);
        if (i % 3 === 0) {
          this.add(clock + 0.015 + rnd() * 0.025, 4, x + dx * 0.08, 0.061, z + dz * 0.08, dx * m * 0.33, 0.12 + 0.18 * rnd(), dz * m * 0.33, 0.24 + rnd() * 0.28, 0.17 + power * 0.15, 0.09 + power * 0.084, rnd() * 3.14, PALETTE.cloud, 0.38);
        }
      }
      if (scale > 0.55 && power > 0.57) still(6, 0.39 + 0.35 * power, 0.39 + 0.35 * power, 0.21, yaw, PALETTE.hot, 0, 0.035);
    } else if (k === 'dissolve') {
      for (let i = 0; i < 86 * scale; i++) {
        const a = rnd() * TAU;
        const d = 0.07 + rnd() * 0.43;
        const b = 0.008 + rnd() * 0.038;
        this.add(clock + rnd() * 0.23, 1, x + d * Math.sin(a), y + rnd() * 0.49 - 0.26, z + d * Math.cos(a), Math.sin(a) * 1.23, 0.3 + rnd() * 2.53, Math.cos(a) * 1.2, 0.26 + rnd() * 0.4, b, b * 0.94, a, i % 6 === 0 ? PALETTE.gold : i % 3 ? PALETTE.hot : PALETTE.coal, 1.07);
      }
    } else if (k === 'ko' || k === 'break') {
      chips(k === 'ko' ? 156 : 93, 1.3, 1.36, 6.1);
      ground(k === 'ko' ? 1.75 : 1.38, 1.4);
      still(8, 1.24, 1.3, 0.24, 0, core);
      for (let i = 0; i < 25 * scale; i++) {
        const ang = rnd() * TAU;
        const rad = (1 + rnd()) * 2.3;
        const d = 0.027 + rnd() * 0.057;
        this.add(clock + 0.085 * rnd(), 1, x + 0.37 * Math.sin(ang), 0.42 + rnd(), z + 0.37 * Math.cos(ang), Math.sin(ang) * rad, 1.3 + rnd() * 4.4, Math.cos(ang) * rad, 0.37 + rnd() * 0.55, d, d * 0.75, rnd() * TAU, i % 2 ? PALETTE.coal : base, 16.4);
      }
    } else if (k === 'dash') {
      for (let j = 0; j < 41 * scale; j++) {
        const l = rnd() * 2;
        const dx = Math.sin(yaw);
        const dz = Math.cos(yaw);
        const w = (rnd() - 0.5) * 1.2;
        this.add(clock + 0.024 * l, 9, x + dx * l + dz * w, 0.045 + rnd() ** 1.95 * 1.18, z + dz * l - dx * w, -dx * (1 + rnd() * 4), rnd() * 0.55, -dz * 3, 0.134 + rnd() * 0.157, 0.19 + rnd() * 0.49, 0.003 + rnd() * 0.009, 0, j % 3 ? PALETTE.ice : PALETTE.aqua);
      }
      ground(0.81, 0.74);
    } else if (k === 'land') {
      const s = clamp((e.speed || 4) / 5, 0.28, 1.51);
      ground(s * 0.91, s * 0.71);
      chips(22 * s, 0.72, 0.62, 2.8);
    } else if (k === 'spawn' || k === 'rage') {
      ground(k === 'spawn' ? 0.94 : 2.5, 1);
      for (let j = 0; j < 34 * scale; j++) {
        const a = rnd() * TAU;
        const d = 0.21 + rnd() * 0.51;
        this.add(clock + 0.28 * rnd(), j % 4 ? 0 : 1, x + Math.sin(a) * d, 0.04, z + Math.cos(a) * d, 0, 1 + rnd() * 3.74, 0, 0.47 + 0.31 * rnd(), 0.05 + rnd() * 0.107, 0.009, a, j % 3 ? base : core, 1.3);
      }
    }
  }

  encode(encoder, targets, frame, timer, time = frame?.time ?? 0) {
    if (this.disposed || !this.bindRender || frame?.settings?.debug) return;
    if (time > this.end) {
      this.count = 0;
      this.cursor = 0;
      return;
    }
    if (this.count <= 0) return;
    const dt = this.lastTime >= 0 ? Math.min(0.1, Math.max(0, time - this.lastTime)) : 0;
    this.lastTime = time;

    if (this.changed) {
      this.d.queue.writeBuffer(this.buffer, 0, this.data, 0, this.count * COMBAT_PARTICLE_STRIDE);
      this.changed = false;
    }

    const p = this.paramsData;
    p[0] = time;
    p[1] = this.count;
    p[2] = this.softFade;
    p[3] = 1;
    const f = this.activeForce;
    if (f && FORCE_KIND_INDEX[f.kind]) {
      p[4] = f.origin[0];
      p[5] = f.origin[1];
      p[6] = f.origin[2];
      p[7] = f.strength;
      p[8] = f.axis[0];
      p[9] = f.axis[1];
      p[10] = f.axis[2];
      p[11] = f.radius;
      p[12] = FORCE_KIND_INDEX[f.kind];
      p[13] = f.falloff ?? 1;
      p[14] = f.frequency ?? 1;
      p[15] = dt;
    } else {
      p[12] = 0;
      p[15] = dt;
    }
    this.d.queue.writeBuffer(this.paramsBuffer, 0, p);

    if (f && dt > 0 && this.bindCompute) {
      const compute = encoder.beginComputePass({
        label: 'CombatParticles / force field',
        timestampWrites: timer?.stamp?.('combatFxSim'),
      });
      compute.setPipeline(this.computePipe);
      compute.setBindGroup(0, this.bindCompute);
      compute.dispatchWorkgroups(Math.ceil(this.count / 64));
      compute.end();
    }

    const pass = encoder.beginRenderPass({
      label: 'CombatParticles / draw',
      colorAttachments: [passColor(targets.main, null)],
      depthStencilAttachment: { view: targets.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('combatFxDraw'),
    });
    pass.setPipeline(this.renderPipe);
    pass.setBindGroup(0, this.bindRender);
    pass.draw(6, this.count);
    pass.end();
    this.batches++;
  }

  stats() {
    return {
      capacity: this.capacity,
      active: this.count,
      totalEmitted: this.total,
      batches: this.batches,
      bytes: this.disposed ? 0 : this.capacity * COMBAT_PARTICLE_STRIDE * 4 + 64,
      disposed: this.disposed,
    };
  }

  _releaseBuffers() {
    for (const b of [this.buffer, this.paramsBuffer]) {
      if (!b) continue;
      if (this.tracker) this.tracker.release(b);
      else b.destroy?.();
    }
    this.buffer = null;
    this.paramsBuffer = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.bindRender = null;
    this.bindCompute = null;
    this.renderPipe = null;
    this.computePipe = null;
    this._releaseBuffers();
  }
}

export function createCombatParticles(device, opts = {}) {
  return new CombatParticles(device, opts);
}
