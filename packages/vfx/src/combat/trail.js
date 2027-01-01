import { Matrix4, Quaternion, Vector3 } from 'three';
import { shader, fixed, upload, set, passColor } from '@arcforge2/gpu';
import { pointAt } from '../fx/arc.js';
import { slashTrailWGSL, slashMotesWGSL } from './trail.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

export const DEFAULT_ARC_SEGMENTS = 176;
export const DEFAULT_ARC_MOTE_COUNT = 129;

const premultBlend = {
  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
};
const additiveBlend = {
  color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
};

/**
 * Build the dual-layer angular strip mesh for an analytical slash arc.
 * Layer 0 = sweep-plane broad band, Layer 1 = camera-facing filament strip.
 * @param {number} [segments=176]
 */
export function buildArcSectorGeometry(segments = DEFAULT_ARC_SEGMENTS) {
  const n = Math.max(8, segments | 0);
  const verts = [];
  const indices = [];
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i <= n; i++) {
      const k = verts.length / 3;
      verts.push(i / n, -1, layer, i / n, 1, layer);
      if (i > 0) {
        indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
  }
  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(indices),
    indexCount: indices.length,
    layers: 2,
    segments: n,
  };
}

/**
 * Build deterministic golden-ratio spark mote seeds for an analytical slash trail.
 * @param {number} [count=129]
 */
export function buildArcMoteSeeds(count = DEFAULT_ARC_MOTE_COUNT) {
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    out[o + 0] = (i * 0.61803 + 0.1) % 1;
    out[o + 1] = (i * 0.36143 + 0.7) % 1;
    out[o + 2] = (i * 0.73327 + 0.3) % 1;
    out[o + 3] = (i * 0.22516 + 0.2) % 1;
  }
  return out;
}

/**
 * WebGPU dual-layer analytical slash trail + instanced spark motes.
 * ArcUniform layout: 5 vec4f + mat4x4f = 36 floats (144 bytes).
 */
export const ARC_UNIFORM_FLOATS = 36;

export class SlashTrail {
  /**
   * @param {GPUDevice} device
   * @param {object} [opts]
   * @param {number} [opts.segments=176]
   * @param {number} [opts.maxArcs=4]
   * @param {number} [opts.moteCount=129]
   * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
   * @param {string} [opts.scope='vfx']
   */
  constructor(device, opts = {}) {
    this.segments = opts.segments ?? DEFAULT_ARC_SEGMENTS;
    this.maxArcs = Math.max(1, (opts.maxArcs ?? 4) | 0);
    this.moteCount = Math.max(1, (opts.moteCount ?? DEFAULT_ARC_MOTE_COUNT) | 0);
    this.tracker = opts.tracker ?? null;
    this.scope = opts.scope ?? 'vfx';
    this.density = 1;
    this.active = [];
    this.focus = new Vector3();
    this.power = 0;
    this.tint = 0;
    this.disposed = false;
    this.uniformData = Array.from({ length: this.maxArcs }, () => new Float32Array(ARC_UNIFORM_FLOATS));
    this.moteInstanceCounts = new Int32Array(this.maxArcs);
    this._mat = new Matrix4();
    this._quat = new Quaternion();
    this._pos = new Vector3();
    this._scale = new Vector3(1, 1, 1);
    this._tmp = new Vector3();
    this.uniformBuffers = [];
    this.bandBinds = [];
    this.moteBinds = [];
    this.sector = buildArcSectorGeometry(this.segments);
    this.moteSeeds = buildArcMoteSeeds(this.moteCount);
    this.batches = 0;
    this._init(device);
  }

  _init(d) {
    this.d = d;
    this.vertexBuffer = fixed(d, 'SlashTrail / sector vertices', this.sector.vertices, USAGE_BUF.VERTEX);
    this.indexBuffer = fixed(d, 'SlashTrail / sector indices', this.sector.indices, USAGE_BUF.INDEX);
    this.seedBuffer = fixed(d, 'SlashTrail / mote seeds', this.moteSeeds, USAGE_BUF.STORAGE);

    this.uniformBuffers = [];
    for (let i = 0; i < this.maxArcs; i++) {
      const buf = upload(d, `SlashTrail / uniform ${i}`, ARC_UNIFORM_FLOATS * 4, USAGE_BUF.UNIFORM);
      this.uniformBuffers.push(buf);
      if (this.tracker) {
        this.tracker.track('buffer', buf, ARC_UNIFORM_FLOATS * 4, this.scope, `SlashTrail / uniform ${i}`);
      }
    }

    const bandMod = shader(d, 'SlashTrail / dual-layer band', slashTrailWGSL);
    this.bandPipe = d.createRenderPipeline({
      label: 'SlashTrail / dual-layer band',
      layout: 'auto',
      vertex: {
        module: bandMod,
        entryPoint: 'vsSlashTrail',
        buffers: [{
          arrayStride: 12,
          attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }],
        }],
      },
      fragment: {
        module: bandMod,
        entryPoint: 'fsSlashTrail',
        targets: [{ format: 'rgba16float', blend: premultBlend }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater-equal' },
    });

    const moteMod = shader(d, 'SlashTrail / motes', slashMotesWGSL);
    this.motePipe = d.createRenderPipeline({
      label: 'SlashTrail / motes',
      layout: 'auto',
      vertex: { module: moteMod, entryPoint: 'vsArcMote' },
      fragment: {
        module: moteMod,
        entryPoint: 'fsArcMote',
        targets: [{ format: 'rgba16float', blend: additiveBlend }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater-equal' },
    });

    if (this.tracker) {
      this.tracker.track('buffer', this.vertexBuffer, this.sector.vertices.byteLength, this.scope, 'SlashTrail / sector vertices');
      this.tracker.track('buffer', this.indexBuffer, this.sector.indices.byteLength, this.scope, 'SlashTrail / sector indices');
      this.tracker.track('buffer', this.seedBuffer, this.moteSeeds.byteLength, this.scope, 'SlashTrail / mote seeds');
    }
  }

  resize(_t, frame) {
    if (this.disposed || !this.bandPipe || !this.motePipe) return;
    const uniform = frame.uniform ?? frame;
    this.bandBinds = [];
    this.moteBinds = [];
    for (let i = 0; i < this.maxArcs; i++) {
      this.bandBinds.push(set(this.d, this.bandPipe.getBindGroupLayout(0), [uniform, this.uniformBuffers[i]], `SlashTrail / band bind ${i}`));
      this.moteBinds.push(set(this.d, this.motePipe.getBindGroupLayout(0), [uniform, this.uniformBuffers[i], this.seedBuffer], `SlashTrail / mote bind ${i}`));
    }
  }

  restore(newDevice, targetsObj = null, frame = null) {
    this._releaseBuffers();
    this.disposed = false;
    this.bandBinds = [];
    this.moteBinds = [];
    this._init(newDevice);
    if (targetsObj && frame) this.resize(targetsObj, frame);
  }

  /**
   * Sample active arc descriptors for an actor at time `k` and pack GPU uniform arrays.
   */
  sample(actor, defs, k, arcAt, on = true, quality = 2) {
    this.active.length = 0;
    this.power = 0;
    this.moteInstanceCounts.fill(0);
    if (on && defs) {
      for (const d of defs) {
        const arc = arcAt(d, k);
        if (arc) this.active.push(arc);
      }
    }
    if (!this.active.length) return 0;

    const size = actor.size ?? 1;
    this._pos.set(actor.x ?? 0, actor.y ?? 0, actor.z ?? 0);
    this._quat.setFromAxisAngle(this._tmp.set(0, 1, 0), actor.yaw ?? 0);
    this._scale.set(size, size, size);
    this._mat.compose(this._pos, this._quat, this._scale);

    const drawCount = Math.min(this.active.length, this.maxArcs);
    for (let i = 0; i < drawCount; i++) {
      const arc = this.active[i];
      const { plane: p, tail, head, width, phase, tint } = arc;
      const power = arc.power * (actor.player ? 1 : 0.71);
      const u = this.uniformData[i];
      u[0] = p.A.x; u[1] = p.A.y; u[2] = p.A.z; u[3] = p.radius;
      u[4] = p.B.x; u[5] = p.B.y; u[6] = p.B.z; u[7] = width;
      u[8] = p.C.x; u[9] = p.C.y; u[10] = p.C.z; u[11] = size;
      u[12] = tail; u[13] = head; u[14] = p.from; u[15] = p.to;
      u[16] = tint; u[17] = power; u[18] = phase; u[19] = arc.refraction ?? 0;
      u.set(this._mat.elements, 20);

      const moteActive = this.density > 0 && (actor.player || quality > 1);
      this.moteInstanceCounts[i] = moteActive
        ? Math.min(this.moteCount, Math.round((actor.player ? (quality > 1 ? 86 : 34) : 18) * this.density))
        : 0;

      if (power >= this.power) {
        this.tint = tint;
        this.power = power;
        pointAt(arc, 0.82, this.focus, p.radius * 0.88).multiplyScalar(size).applyQuaternion(this._quat).add(this._pos);
      }
    }
    return drawCount;
  }

  encode(encoder, targets, frame, timer) {
    if (this.disposed || !this.active.length || !this.bandBinds.length || frame?.settings?.debug) return;
    const drawCount = Math.min(this.active.length, this.maxArcs);
    for (let i = 0; i < drawCount; i++) {
      this.d.queue.writeBuffer(this.uniformBuffers[i], 0, this.uniformData[i]);
    }
    const pass = encoder.beginRenderPass({
      label: 'SlashTrail / dual-layer and motes',
      colorAttachments: [passColor(targets.main, null)],
      depthStencilAttachment: { view: targets.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('slashTrail'),
    });
    for (let i = 0; i < drawCount; i++) {
      pass.setPipeline(this.bandPipe);
      pass.setBindGroup(0, this.bandBinds[i]);
      pass.setVertexBuffer(0, this.vertexBuffer);
      pass.setIndexBuffer(this.indexBuffer, 'uint16');
      pass.drawIndexed(this.sector.indexCount);

      const motes = this.moteInstanceCounts[i];
      if (motes > 0) {
        pass.setPipeline(this.motePipe);
        pass.setBindGroup(0, this.moteBinds[i]);
        pass.draw(6, motes);
      }
    }
    pass.end();
    this.batches++;
  }

  stats() {
    const bytes = this.disposed
      ? 0
      : this.sector.vertices.byteLength +
        this.sector.indices.byteLength +
        this.moteSeeds.byteLength +
        this.maxArcs * ARC_UNIFORM_FLOATS * 4;
    return {
      activeArcs: this.active.length,
      maxArcs: this.maxArcs,
      segments: this.segments,
      moteCapacity: this.moteCount,
      batches: this.batches,
      bytes,
      disposed: this.disposed,
    };
  }

  _releaseBuffers() {
    const all = [this.vertexBuffer, this.indexBuffer, this.seedBuffer, ...this.uniformBuffers];
    for (const b of all) {
      if (!b) continue;
      if (this.tracker) this.tracker.release(b);
      else b.destroy?.();
    }
    this.vertexBuffer = null;
    this.indexBuffer = null;
    this.seedBuffer = null;
    this.uniformBuffers = [];
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.bandBinds = [];
    this.moteBinds = [];
    this.bandPipe = null;
    this.motePipe = null;
    this.active.length = 0;
    this._releaseBuffers();
  }
}

export function createSlashTrail(device, opts = {}) {
  return new SlashTrail(device, opts);
}
