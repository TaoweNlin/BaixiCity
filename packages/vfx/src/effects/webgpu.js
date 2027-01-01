import { viewHeader, shader, upload, set, passColor } from '@arcforge2/gpu';
import { limits, stride, particleStride } from './runtime.js';
import { base, integrate, output, surface, sprites } from './particle.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

const add = { srcFactor: 'one', dstFactor: 'one', operation: 'add' };
const alpha = { srcFactor: 'zero', dstFactor: 'one', operation: 'add' };
const mist = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' };
const targets = [
  { format: 'rgba16float', blend: { color: mist, alpha } },
  { format: 'rg16float', blend: { color: add, alpha } },
];

function raster(d, label, src, vertex, fragment, buffers = []) {
  const module = shader(d, label, viewHeader + base + output + src);
  return d.createRenderPipeline({
    label,
    layout: 'auto',
    vertex: { module, entryPoint: vertex, buffers },
    fragment: { module, entryPoint: fragment, targets },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
  });
}

/**
 * Preallocated world-space particle ring and dynamic surface ribbon stream.
 * Only birth records and new vertices cross the bus. Zero readback in a frame.
 * All GPU allocations are tracked in the supplied ResourceTracker for zero-leak dispose/restore.
 */
export class NativeEffects {
  /**
   * @param {GPUDevice} device
   * @param {object} [opts]
   * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
   * @param {string} [opts.scope='vfx']
   */
  constructor(device, opts = {}) {
    this.tracker = opts.tracker ?? null;
    this.scope = opts.scope ?? 'vfx';
    this.zeros = new Float32Array(limits.high.particles * particleStride);
    this.field = new Float32Array(4);
    this.disposed = false;
    this.epoch = -1;
    this.count = 0;
    this.last = -1;
    this.tick = -1;
    this.off = 0;
    this.batches = 0;
    this.source = null;
    this.strips = null;
    this.sprites = null;
    this.motion = null;
    this._init(device);
  }

  _init(d) {
    this.d = d;
    this.vertices = upload(d, 'VFX / ribbons', limits.high.sections * 3 * stride * 4, USAGE_BUF.VERTEX);
    this.indices = upload(d, 'VFX / ribbon strips', limits.high.sections * 24, USAGE_BUF.INDEX);
    this.params = upload(d, 'VFX / velocity', 16);
    this.buffer = upload(d, 'VFX / particles', limits.high.particles * particleStride * 4, USAGE_BUF.STORAGE | USAGE_BUF.COPY_SRC);
    this.ribbon = raster(d, 'VFX / continuous membrane', surface, 'strip', 'ribbon', [
      {
        arrayStride: stride * 4,
        attributes: [0, 1, 2, 3].map((k) => ({ shaderLocation: k, offset: k * 16, format: 'float32x4' })),
      },
    ]);
    this.points = raster(d, 'VFX / soft particles', sprites, 'sprite', 'mote');
    this.step = d.createComputePipeline({
      label: 'VFX / wind and contacts',
      layout: 'auto',
      compute: { module: shader(d, 'VFX / integrate', viewHeader + base + integrate), entryPoint: 'evolve' },
    });
    this.bytes = (this.buffer.size ?? limits.high.particles * particleStride * 4) +
      (this.vertices.size ?? limits.high.sections * 3 * stride * 4) +
      (this.indices.size ?? limits.high.sections * 24) + 16;

    if (this.tracker) {
      this.tracker.track('buffer', this.vertices, limits.high.sections * 3 * stride * 4, this.scope, 'VFX / ribbons');
      this.tracker.track('buffer', this.indices, limits.high.sections * 24, this.scope, 'VFX / ribbon strips');
      this.tracker.track('buffer', this.params, 16, this.scope, 'VFX / velocity');
      this.tracker.track('buffer', this.buffer, limits.high.particles * particleStride * 4, this.scope, 'VFX / particles');
    }
  }

  /**
   * Rebuild all GPU buffers and pipelines after a `device.lost` event.
   * Preserves simulation stats/settings references cleanly.
   * @param {GPUDevice} newDevice
   * @param {object} [targets]
   * @param {object} [frame]
   */
  restore(newDevice, targetsObj = null, frame = null) {
    this._releaseBuffers();
    this.disposed = false;
    this.epoch = -1;
    this.tick = -1;
    this.strips = null;
    this.sprites = null;
    this.motion = null;
    this._init(newDevice);
    if (targetsObj && frame) this.resize(targetsObj, frame);
  }

  resize(t, f) {
    if (this.disposed) return;
    if (typeof t.add === 'function' && !t.distortion) {
      t.add('distortion', 'rg16float');
    }
    const uniform = f.uniform ?? f;
    const depth = t.depth;
    const bind = (program, buffers) =>
      set(this.d, program.getBindGroupLayout(0), [uniform, depth, ...buffers]);
    this.strips = bind(this.ribbon, []);
    this.sprites = bind(this.points, [this.buffer]);
    this.motion = bind(this.step, [this.buffer, this.params]);
  }

  upload(fx) {
    const q = this.d.queue;
    const cap = fx.budget.particles;
    const k = particleStride;
    const fresh = fx.epoch !== this.epoch || fx !== this.source;
    if (fresh) {
      this.epoch = fx.epoch;
      this.count = 0;
      this.off = 0;
      this.tick = -1;
      this.last = fx.time;
      this.source = fx;
      q.writeBuffer(this.buffer, 0, this.zeros);
    }
    const size = fx.pending;
    const first = Math.min(cap - this.off, size);
    if (first) q.writeBuffer(this.buffer, this.off * k * 4, fx.queue, 0, first * k);
    if (first < size) q.writeBuffer(this.buffer, 0, fx.queue, first * k, (size - first) * k);
    this.count = Math.min(cap, this.count + size);
    this.off = (this.off + size) % cap;
    if (this.tick !== fx.serial && fx.surface.indexCount) {
      const s = fx.surface;
      q.writeBuffer(this.vertices, 0, s.vertices, 0, s.count * 3 * stride);
      q.writeBuffer(this.indices, 0, s.indices, 0, s.indexCount);
    }
    this.tick = fx.serial;
    fx.pending = 0;
    const dt = Math.min(0.12, Math.max(0, fx.time - this.last));
    this.last = fx.time;
    fx.wind.mean.toArray(this.field);
    this.field[3] = dt;
    if (dt > 0) q.writeBuffer(this.params, 0, this.field);
    return dt;
  }

  encode(e, t, frame, timer, fx) {
    if (this.disposed || !fx?.active || frame?.settings?.debug) return;
    if (!this.strips || !this.sprites || !this.motion) return;
    const dt = this.upload(fx);
    const hasParticles = this.count > 0 && fx.aliveUntil >= fx.time;
    if (hasParticles && dt > 0) {
      const compute = e.beginComputePass({
        label: 'Particle simulation',
        timestampWrites: timer?.stamp?.('fxSim'),
      });
      compute.setPipeline(this.step);
      compute.setBindGroup(0, this.motion);
      compute.dispatchWorkgroups(Math.ceil(this.count / 64));
      compute.end();
    }
    if (!fx.visible) return;
    const mainView = t.main;
    const distView = t.distortion;
    const pass = e.beginRenderPass({
      label: 'Effects and heat distortion',
      colorAttachments: [passColor(mainView, null), passColor(distView)],
      timestampWrites: timer?.stamp?.('fxDraw'),
    });
    if (fx.surface.indexCount) {
      pass.setPipeline(this.ribbon);
      pass.setBindGroup(0, this.strips);
      pass.setVertexBuffer(0, this.vertices);
      pass.setIndexBuffer(this.indices, 'uint16');
      pass.drawIndexed(fx.surface.indexCount);
    }
    if (hasParticles) {
      pass.setPipeline(this.points);
      pass.setBindGroup(0, this.sprites);
      pass.draw(6, this.count);
    }
    pass.end();
    this.batches++;
  }

  stats() {
    return {
      submitted: this.batches,
      tick: this.tick,
      slots: this.count,
      resources: this.disposed ? 0 : this.bytes,
      disposed: this.disposed,
    };
  }

  _releaseBuffers() {
    for (const b of [this.vertices, this.indices, this.params, this.buffer]) {
      if (!b) continue;
      if (this.tracker) this.tracker.release(b);
      else b.destroy?.();
    }
    this.vertices = null;
    this.indices = null;
    this.params = null;
    this.buffer = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.strips = null;
    this.sprites = null;
    this.motion = null;
    this.source = null;
    this._releaseBuffers();
  }
}
