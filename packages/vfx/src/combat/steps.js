import { Vector3 } from 'three';
import { clamp } from '@arcforge2/core';
import { shader, upload, set, passColor } from '@arcforge2/gpu';
import { footfallsWGSL } from './steps.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

export const DEFAULT_FOOTFALL_CAPACITY = 18;
export const FOOTFALL_STRIDE = 8; // start vec4 + velocity vec4

const UP = new Vector3(0, 1, 0);
const dustBlend = {
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
};

/**
 * WebGPU instanced footfall contact dust bursts.
 * Generates 4 expanding soft puffs per newly loaded foot contact.
 */
export class Footfalls {
  /**
   * @param {GPUDevice} device
   * @param {object} [opts]
   * @param {number} [opts.capacity=18]
   * @param {number} [opts.softFade=0.04]
   * @param {ReadonlyArray<number>} [opts.tint=[0.92, 0.90, 0.85]]
   * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
   * @param {string} [opts.scope='vfx']
   */
  constructor(device, opts = {}) {
    this.capacity = Math.max(4, (opts.capacity ?? DEFAULT_FOOTFALL_CAPACITY) | 0);
    this.softFade = Number.isFinite(opts.softFade) ? opts.softFade : 0.04;
    this.tint = opts.tint ?? [0.92, 0.9, 0.85];
    this.tracker = opts.tracker ?? null;
    this.scope = opts.scope ?? 'vfx';
    this.data = new Float32Array(this.capacity * FOOTFALL_STRIDE);
    this.paramsData = new Float32Array(8);
    this.next = 0;
    this.end = -1;
    this.support = [false, false];
    this.last = -1;
    this.dirty = false;
    this.disposed = false;
    this.batches = 0;
    this.bind = null;
    this._foot = new Vector3();
    this._init(device);
  }

  _init(d) {
    this.d = d;
    const byteSize = this.capacity * FOOTFALL_STRIDE * 4;
    this.buffer = upload(d, 'Footfalls / records', byteSize, USAGE_BUF.STORAGE);
    this.paramsBuffer = upload(d, 'Footfalls / params', 32, USAGE_BUF.UNIFORM);

    const mod = shader(d, 'Footfalls / dust', footfallsWGSL);
    this.pipe = d.createRenderPipeline({
      label: 'Footfalls / dust puffs',
      layout: 'auto',
      vertex: { module: mod, entryPoint: 'vsFootfall' },
      fragment: {
        module: mod,
        entryPoint: 'fsFootfall',
        targets: [{ format: 'rgba16float', blend: dustBlend }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater-equal' },
    });

    if (this.tracker) {
      this.tracker.track('buffer', this.buffer, byteSize, this.scope, 'Footfalls / records');
      this.tracker.track('buffer', this.paramsBuffer, 32, this.scope, 'Footfalls / params');
    }
  }

  resize(t, frame) {
    if (this.disposed || !this.pipe) return;
    const uniform = frame.uniform ?? frame;
    this.bind = set(
      this.d,
      this.pipe.getBindGroupLayout(0),
      [uniform, this.buffer, this.paramsBuffer, t.depth],
      'Footfalls / bind'
    );
  }

  restore(newDevice, targetsObj = null, frame = null) {
    this._releaseBuffers();
    this.disposed = false;
    this.bind = null;
    this.dirty = this.end > 0;
    this._init(newDevice);
    if (targetsObj && frame) this.resize(targetsObj, frame);
  }

  /**
   * Emit a manual 4-puff footfall burst at world coordinates (x, y, z) heading `yaw`.
   */
  emitStep(x, y, z, yaw, speed, time, brake = false) {
    const strength = clamp((speed - 2.4) / 3.3, 0.21, 1) * (brake ? 1.16 : 0.84);
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    for (let j = 0; j < 4; j++) {
      const k = this.next++ % this.capacity;
      const sway = Math.sin(k * 37.91) * 0.125;
      const back = (0.14 + 0.092 * j) * strength;
      const off = k * FOOTFALL_STRIDE;
      this.data[off + 0] = x - 0.06 * dx;
      this.data[off + 1] = y;
      this.data[off + 2] = z - 0.06 * dz;
      this.data[off + 3] = time + 0.007 * j;
      this.data[off + 4] = -dx * back + dz * sway;
      this.data[off + 5] = 0.041 + 0.013 * j;
      this.data[off + 6] = -dz * back - dx * sway;
      this.data[off + 7] = (0.22 + 0.038 * j) * strength;
    }
    this.dirty = true;
    this.end = time + 0.31;
  }

  /**
   * Detect new foot-plant transitions from actor pose and spawn world-space dust puffs.
   */
  tick(actor, state, pose, time, enabled = true, quality = 2) {
    if (!enabled) {
      this.end = -1;
      this.support[0] = false;
      this.support[1] = false;
      return undefined;
    }
    const mark = state?.travel && pose?.stride;
    let step;
    for (let i = 0; i < 2; i++) {
      const leg = i ? pose?.left : pose?.right;
      const pin = actor?.pose?.contacts?.pins?.[i];
      const contact = Boolean(mark?.feet?.[i]?.contact && pin && !pin.lift);
      const touch = contact && !this.support[i];
      this.support[i] = contact;
      if (!touch || time - this.last < 0.094 || state?.freeze) continue;
      const brake = Boolean(mark?.brake || mark?.redirect);
      const speed = state.travel.speed;
      this.last = time;
      step = { speed, side: i ? 1 : -1, brake };
      if (speed < 2.65 || quality < 2 || !leg?.ankle || !leg?.q) continue;
      this._foot
        .set(0, -0.082, 0.157)
        .applyQuaternion(leg.q)
        .add(leg.ankle)
        .multiplyScalar(state.size ?? 1)
        .applyAxisAngle(UP, state.yaw ?? 0)
        .add(actor.pos);
      this.emitStep(this._foot.x, 0.04, this._foot.z, state.travel.yaw, speed, time, brake);
    }
    return step;
  }

  encode(encoder, targets, frame, timer, time = frame?.time ?? 0) {
    if (this.disposed || !this.bind || frame?.settings?.debug || this.end <= time) return;
    if (this.dirty) {
      this.d.queue.writeBuffer(this.buffer, 0, this.data);
      this.dirty = false;
    }
    this.paramsData[0] = time;
    this.paramsData[1] = this.capacity;
    this.paramsData[2] = this.softFade;
    this.paramsData[3] = 0;
    this.paramsData[4] = this.tint[0];
    this.paramsData[5] = this.tint[1];
    this.paramsData[6] = this.tint[2];
    this.paramsData[7] = 1;
    this.d.queue.writeBuffer(this.paramsBuffer, 0, this.paramsData);

    const pass = encoder.beginRenderPass({
      label: 'Footfalls / dust draw',
      colorAttachments: [passColor(targets.main, null)],
      depthStencilAttachment: { view: targets.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('footfalls'),
    });
    pass.setPipeline(this.pipe);
    pass.setBindGroup(0, this.bind);
    pass.draw(6, this.capacity);
    pass.end();
    this.batches++;
  }

  stats() {
    return {
      capacity: this.capacity,
      end: this.end,
      batches: this.batches,
      bytes: this.disposed ? 0 : this.capacity * FOOTFALL_STRIDE * 4 + 32,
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
    this.bind = null;
    this.pipe = null;
    this._releaseBuffers();
  }
}

export function createFootfalls(device, opts = {}) {
  return new Footfalls(device, opts);
}
