import { Vector3, Quaternion } from 'three';
import { rng, TAU } from '@arcforge2/core';

const UP = new Vector3(0, 1, 0);
const BEAM_LAYER_SCALES = Object.freeze([1, 3, 7]);
const BEAM_LAYER_OPACITIES = Object.freeze([1, 0.56, 0.12]);

/**
 * Per-beam GPU storage record stride: 16 floats (64 bytes).
 *  [0..3]  from.xyz, life
 *  [4..7]  to.xyz, startTime
 *  [8..11] color.rgb, width
 *  [12..15] opacity, active, layerScale, pad
 */
export const BEAM_INSTANCE_STRIDE = 16;

function unpackRgb(color) {
  if (typeof color === 'number') {
    return [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
  }
  if (Array.isArray(color) || color instanceof Float32Array) {
    return [color[0] ?? 1, color[1] ?? 1, color[2] ?? 1];
  }
  return [0.204, 0.918, 1.0];
}

/**
 * Pure WebGPU beam pool & transform buffer manager.
 * Generates 3 concentric additive layers per active beam directly into a flat Float32Array
 * suitable for GPU storage buffer upload — zero Three.js materials or WebGL dependencies.
 */
export class Beams {
  constructor(capacity = 12) {
    this.capacity = Math.max(1, capacity | 0);
    this.cursor = 0;
    this.items = Array.from({ length: this.capacity }, () => ({
      active: false,
      visible: false,
      t: 0,
      life: 0.138,
      width: 0.012,
      length: 0,
      color: [0.204, 0.918, 1.0],
      from: new Vector3(),
      to: new Vector3(),
      mid: new Vector3(),
      quaternion: new Quaternion(),
      layerOpacities: [0, 0, 0],
      layerScales: [...BEAM_LAYER_SCALES],
    }));
    // 3 concentric layers per beam slot.
    this.buffer = new Float32Array(this.capacity * 3 * BEAM_INSTANCE_STRIDE);
    this.activeCount = 0;
    this.dirty = false;
    this._dir = new Vector3();
  }

  /**
   * Emit a beam segment from `from` to `to` at simulation time `time`.
   */
  emit(from, to, time, { life = 0.138, color = 0x34eaff, width = 0.012 } = {}) {
    const item = this.items[this.cursor++ % this.capacity];
    const v = this._dir.subVectors(to, from);
    const len = v.length();
    if (len < 0.001) return false;
    item.active = true;
    item.visible = true;
    item.from.copy(from);
    item.to.copy(to);
    item.mid.copy(from).addScaledVector(v, 0.5);
    item.quaternion.setFromUnitVectors(UP, v.multiplyScalar(1 / len));
    item.length = len;
    item.width = width;
    item.color = unpackRgb(color);
    item.t = time;
    item.life = Math.max(0.001, life);
    item.layerOpacities[0] = BEAM_LAYER_OPACITIES[0];
    item.layerOpacities[1] = BEAM_LAYER_OPACITIES[1];
    item.layerOpacities[2] = BEAM_LAYER_OPACITIES[2];
    this.dirty = true;
    return true;
  }

  /**
   * Advance all active beams and pack visible layers into `this.buffer`.
   * @param {number} time
   * @returns {number} Number of active GPU layer instances written.
   */
  tick(time) {
    let written = 0;
    const b = this.buffer;
    for (const item of this.items) {
      if (!item.active) continue;
      const age = (time - item.t) / item.life;
      item.visible = age >= 0 && age < 1;
      if (!item.visible) {
        if (age >= 1) item.active = false;
        continue;
      }
      const k = (1 - age) * (1 - age);
      for (let i = 0; i < 3; i++) {
        const op = BEAM_LAYER_OPACITIES[i] * k;
        item.layerOpacities[i] = op;
        const off = written * BEAM_INSTANCE_STRIDE;
        b[off + 0] = item.from.x;
        b[off + 1] = item.from.y;
        b[off + 2] = item.from.z;
        b[off + 3] = item.life;
        b[off + 4] = item.to.x;
        b[off + 5] = item.to.y;
        b[off + 6] = item.to.z;
        b[off + 7] = item.t;
        const c = i === 0 ? [1, 1, 1] : item.color;
        b[off + 8] = c[0];
        b[off + 9] = c[1];
        b[off + 10] = c[2];
        b[off + 11] = item.width * BEAM_LAYER_SCALES[i];
        b[off + 12] = op;
        b[off + 13] = 1;
        b[off + 14] = BEAM_LAYER_SCALES[i];
        b[off + 15] = item.length;
        written++;
      }
    }
    this.activeCount = written;
    this.dirty = true;
    return written;
  }

  clear() {
    for (const item of this.items) {
      item.active = false;
      item.visible = false;
      item.layerOpacities[0] = item.layerOpacities[1] = item.layerOpacities[2] = 0;
    }
    this.buffer.fill(0);
    this.activeCount = 0;
    this.dirty = true;
  }

  dispose() {
    this.clear();
  }
}

/**
 * Emit a radial spark/ring burst into a particle pool implementing `add(...)`.
 * Preserves the exact distribution and palette math from the reference combat FX.
 */
export function burst(pool, point, time, { amount = 32, seed = 44, scale = 1, hot = false } = {}) {
  const random = rng(seed).next;
  const { x, y, z } = point;
  const palette = hot
    ? [[1, 0.22, 0.04], [1, 0.77, 0.11], [1, 0.96, 0.63]]
    : [[0.07, 0.69, 1], [0.07, 0.99, 0.96], [0.7, 1, 1]];
  for (let i = 0; i < amount; i++) {
    const theta = TAU * random();
    const speed = (1.1 + random() * 5.5) * scale;
    const q = random() * 2 - 1;
    const d = Math.sqrt(Math.max(0, 1 - q * q)) * speed;
    const type = i % 7 === 0 ? 3 : i % 5 < 2 ? 0 : i % 3 ? 1 : 2;
    const w = (type === 0 ? 0.145 : type === 3 ? 0.126 : 0.045) * (0.55 + random()) * scale;
    pool.add(
      time + random() * 0.032,
      type,
      x, y, z,
      d * Math.sin(theta), q * speed + 0.75, d * Math.cos(theta),
      0.18 + 0.45 * random(),
      w,
      type === 0 ? 0.013 : type === 1 ? w * 0.5 : w,
      theta,
      palette[i % 3],
      5.61
    );
  }
  pool.add(time, 7, x, y, z, 0, 0, 0, 0.32, 1.32 * scale, 1.32 * scale, 0, palette[0]);
  pool.add(time, 2, x, y, z, 0, 0, 0, 0.18, 0.83 * scale, 0.83 * scale, 0, palette[1]);
}
