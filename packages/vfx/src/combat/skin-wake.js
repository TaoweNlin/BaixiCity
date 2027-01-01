import { Matrix4, Vector3 } from 'three';
import { clamp, lerp, smooth } from '@arcforge2/core';
import { shader, upload, set, passColor, estimateTextureBytes } from '@arcforge2/gpu';
import { skinWakeCaptureWGSL, skinWakeCompositeWGSL } from './skin-wake.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
};

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  TEXTURE_BINDING: 0x04,
  RENDER_ATTACHMENT: 0x10,
};

const UNIT_SCALE = new Vector3(1, 1, 1);
const _model = new Matrix4();
const _bone = new Matrix4();
const _xyz = new Vector3();

const DEFAULT_HISTORY_SAMPLES = 32;
const DEFAULT_MAX_COLUMNS = 3;

const wakeBlend = {
  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
};

/**
 * Ring buffer of model-to-world skinning bone transforms keyed by action time.
 * Re-renders, pausing, or time-scaling never corrupt previously captured silhouettes.
 */
export class SkinHistory {
  constructor(jointCount, maxSamples = DEFAULT_HISTORY_SAMPLES) {
    this.count = Math.max(1, jointCount | 0);
    this.maxSamples = Math.max(2, maxSamples | 0);
    this.frames = Array.from({ length: this.maxSamples }, () => ({
      t: -1,
      data: new Float32Array(this.count * 16),
      center: new Vector3(),
    }));
    this.reset();
  }

  reset() {
    this.end = -1;
    this.length = 0;
    this.last = -1;
  }

  capture(avatar, t) {
    const { rig, root } = avatar;
    if (!rig?.world || !root) return;
    if (t < this.last - 0.01 || t - this.last > 14) this.reset();
    const prior = this.frames[(this.end + this.maxSamples - 1) % this.maxSamples];
    if (this.length === 0 || (t > this.last + 0.0001 && (this.length === 1 || t - prior.t > 0.83))) {
      this.end = (this.end + 1) % this.maxSamples;
      this.length = Math.min(this.length + 1, this.maxSamples);
    }
    this.last = t;
    const output = this.frames[this.end];
    output.t = t;
    _model.compose(root.position, root.quaternion, root.scale ?? UNIT_SCALE);
    const base = avatar.pose?.base;
    if (base) {
      output.center.copy(base).applyMatrix4(_model);
      output.center.y += 0.067;
    } else {
      output.center.copy(root.position);
      output.center.y += 0.9;
    }
    const n = Math.min(this.count, rig.world.length);
    const inv = rig.skeleton?.boneInverses;
    for (let i = 0; i < n; i++) {
      _bone.multiplyMatrices(_model, rig.world[i]);
      if (inv?.[i]) _bone.multiply(inv[i]);
      _bone.toArray(output.data, 16 * i);
    }
  }

  sample(at, stream, offset, centerOut) {
    if (!this.length) return false;
    let hi = this.frames[this.end];
    let lo = hi;
    for (let i = 1; i < this.length && lo.t > at; i++) {
      hi = lo;
      lo = this.frames[(this.end + this.maxSamples - i) % this.maxSamples];
    }
    const f = hi.t > lo.t ? clamp((at - lo.t) / (hi.t - lo.t), 0, 1) : 1;
    if (f <= 0.001 || f >= 0.999) {
      stream.set(f >= 0.999 ? hi.data : lo.data, offset);
    } else {
      for (let j = 0; j < lo.data.length; j++) {
        stream[offset + j] = lerp(lo.data[j], hi.data[j], f);
      }
    }
    if (centerOut) centerOut.lerpVectors(lo.center, hi.center, f);
    return true;
  }
}

/**
 * WebGPU SkinWake silhouette afterimage renderer.
 * Tracks all GPU allocations (bone storage buffer, uniforms, silhouette atlas texture)
 * in ResourceTracker and supports device.lost restore().
 */
export class SkinWake {
  /**
   * @param {GPUDevice} device
   * @param {object} [opts]
   * @param {number} [opts.jointCount=64]
   * @param {number} [opts.atlasSize=448]
   * @param {number} [opts.maxColumns=3]
   * @param {ReadonlyArray<number>} [opts.tint=[0.24, 0.72, 1.35]]
   * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
   * @param {string} [opts.scope='vfx']
   */
  constructor(device, opts = {}) {
    this.jointCount = Math.max(1, (opts.jointCount ?? 64) | 0);
    this.atlasSize = Math.max(64, (opts.atlasSize ?? 448) | 0);
    this.maxColumns = Math.max(1, Math.min(DEFAULT_MAX_COLUMNS, (opts.maxColumns ?? DEFAULT_MAX_COLUMNS) | 0));
    this.tint = opts.tint ?? [0.24, 0.72, 1.35];
    this.tracker = opts.tracker ?? null;
    this.scope = opts.scope ?? 'vfx';
    this.history = new SkinHistory(this.jointCount);
    this.boneData = new Float32Array(this.jointCount * 16 * this.maxColumns);
    // WakeCaptureUniform: meta vec4 + 3 views vec4 = 16 floats
    this.captureUniformData = new Float32Array(16);
    // WakeCompositeUniform: rect + eyeAndTime + params + tint + 3 views = 28 floats
    this.compositeUniformData = new Float32Array(28);
    this.disposed = false;
    this.active = false;
    this.batches = 0;
    this.captureBind = null;
    this.compositeBind = null;
    this._init(device);
  }

  _init(d) {
    this.d = d;
    const boneBytes = this.boneData.byteLength;
    this.boneBuffer = upload(d, 'SkinWake / bone palette', boneBytes, USAGE_BUF.STORAGE);
    this.captureUniform = upload(d, 'SkinWake / capture uniform', 64, USAGE_BUF.UNIFORM);
    this.compositeUniform = upload(d, 'SkinWake / composite uniform', 112, USAGE_BUF.UNIFORM);

    const atlasW = this.atlasSize * this.maxColumns;
    const atlasH = this.atlasSize;
    this.atlas = d.createTexture({
      label: 'SkinWake / silhouette atlas',
      size: [atlasW, atlasH, 1],
      format: 'rgba8unorm',
      usage: USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.RENDER_ATTACHMENT,
    });
    this.atlasView = this.atlas.createView();
    this.atlasBytes = estimateTextureBytes(atlasW, atlasH, 'rgba8unorm');
    this.sampler = d.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    });

    const capMod = shader(d, 'SkinWake / capture', skinWakeCaptureWGSL);
    this.capturePipe = d.createRenderPipeline({
      label: 'SkinWake / capture silhouette',
      layout: 'auto',
      vertex: {
        module: capMod,
        entryPoint: 'vsSkinCapture',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
          { arrayStride: 16, attributes: [{ shaderLocation: 2, offset: 0, format: 'uint32x4' }] },
          { arrayStride: 16, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32x4' }] },
        ],
      },
      fragment: {
        module: capMod,
        entryPoint: 'fsSkinCapture',
        targets: [{ format: 'rgba8unorm' }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
    });

    const compMod = shader(d, 'SkinWake / composite', skinWakeCompositeWGSL);
    this.compositePipe = d.createRenderPipeline({
      label: 'SkinWake / composite',
      layout: 'auto',
      vertex: { module: compMod, entryPoint: 'vsSkinWake' },
      fragment: {
        module: compMod,
        entryPoint: 'fsSkinWake',
        targets: [{ format: 'rgba16float', blend: wakeBlend }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater-equal' },
    });

    if (this.tracker) {
      this.tracker.track('buffer', this.boneBuffer, boneBytes, this.scope, 'SkinWake / bone palette');
      this.tracker.track('buffer', this.captureUniform, 64, this.scope, 'SkinWake / capture uniform');
      this.tracker.track('buffer', this.compositeUniform, 112, this.scope, 'SkinWake / composite uniform');
      this.tracker.track('texture', this.atlas, this.atlasBytes, this.scope, 'SkinWake / silhouette atlas');
    }
  }

  resize(_t, frame) {
    if (this.disposed || !this.capturePipe || !this.compositePipe) return;
    const uniform = frame.uniform ?? frame;
    this.captureBind = set(
      this.d,
      this.capturePipe.getBindGroupLayout(0),
      [uniform, this.captureUniform, this.boneBuffer],
      'SkinWake / capture bind'
    );
    this.compositeBind = set(
      this.d,
      this.compositePipe.getBindGroupLayout(0),
      [uniform, this.compositeUniform, this.atlasView, this.sampler],
      'SkinWake / composite bind'
    );
  }

  restore(newDevice, targetsObj = null, frame = null) {
    this._releaseResources();
    this.disposed = false;
    this.captureBind = null;
    this.compositeBind = null;
    this._init(newDevice);
    if (targetsObj && frame) this.resize(targetsObj, frame);
  }

  capture(avatar, t) {
    this.history.capture(avatar, t);
  }

  /**
   * Prepare time-shifted bone snapshots and screen-space chart uniforms for `t`.
   * Returns whether a wake composite should be drawn this frame.
   */
  prepare(camera, t, low = false, calm = false) {
    this.active = false;
    if (this.disposed || !this.history.length || !camera) return false;
    const weight = smooth(t / 4.1) * (1 - smooth((t - 13.7) / 13.6));
    if (weight < 0.001) return false;

    const count = Math.min(this.maxColumns, low ? 2 : 3);
    const len = (calm ? 6.45 : 8.65) * (1 - 0.46 * smooth((t - 15.7) / 10));
    const projEl = camera.projectionMatrix?.elements;
    const m0 = projEl ? projEl[0] : 1;
    const m5 = projEl ? projEl[5] : 1.73;

    let minX = 1;
    let minY = 1;
    let maxX = -1;
    let maxY = -1;
    const cap = this.captureUniformData;
    const comp = this.compositeUniformData;
    cap[0] = this.jointCount;
    cap[1] = count;
    cap[2] = 0;
    cap[3] = 0;

    for (let i = 0; i < count; i++) {
      this.history.sample(t - (i * len) / Math.max(1, count - 1), this.boneData, i * 16 * this.jointCount, _xyz);
      if (camera.matrixWorldInverse) _xyz.applyMatrix4(camera.matrixWorldInverse);
      const distance = -_xyz.z;
      if (distance < 0.41 || distance > 15.8) return false;
      if (camera.projectionMatrix) _xyz.applyMatrix4(camera.projectionMatrix);
      const reach = lerp(1.76, 1.47, smooth((distance - 1.9) / 1.35));
      const dx = (reach * m0) / distance;
      const dy = (reach * m5) / distance;
      const vo = 4 + i * 4;
      cap[vo + 0] = _xyz.x;
      cap[vo + 1] = _xyz.y;
      cap[vo + 2] = dx;
      cap[vo + 3] = dy;
      const co = 16 + i * 4;
      comp[co + 0] = _xyz.x;
      comp[co + 1] = _xyz.y;
      comp[co + 2] = dx;
      comp[co + 3] = dy;
      minX = Math.min(minX, _xyz.x - dx);
      maxX = Math.max(maxX, _xyz.x + dx);
      minY = Math.min(minY, _xyz.y - dy);
      maxY = Math.max(maxY, _xyz.y + dy);
    }
    if (minX >= maxX || minY >= maxY) return false;
    comp[0] = (minX + maxX) * 0.5;
    comp[1] = (minY + maxY) * 0.5;
    comp[2] = (maxX - minX) * 0.5;
    comp[3] = (maxY - minY) * 0.5;
    const eyePos = camera.position;
    comp[4] = eyePos?.x ?? 0;
    comp[5] = eyePos?.y ?? 0;
    comp[6] = eyePos?.z ?? 0;
    comp[7] = t;
    comp[8] = count;
    comp[9] = weight;
    comp[10] = calm ? 1 : 0;
    comp[11] = 1 / this.atlasSize;
    comp[12] = this.tint[0];
    comp[13] = this.tint[1];
    comp[14] = this.tint[2];
    comp[15] = 0.85;
    this.active = true;
    return true;
  }

  encode(encoder, targets, frame, timer, meshes = null) {
    if (this.disposed || !this.active || !this.compositeBind || frame?.settings?.debug) return;
    this.d.queue.writeBuffer(this.boneBuffer, 0, this.boneData);
    this.d.queue.writeBuffer(this.captureUniform, 0, this.captureUniformData);
    this.d.queue.writeBuffer(this.compositeUniform, 0, this.compositeUniformData);

    const cols = Math.max(1, this.captureUniformData[1] | 0);
    if (Array.isArray(meshes) && meshes.length > 0 && this.captureBind) {
      const capPass = encoder.beginRenderPass({
        label: 'SkinWake / capture atlas',
        colorAttachments: [passColor(this.atlasView, [0, 0, 0, 0])],
        timestampWrites: timer?.stamp?.('skinWakeCapture'),
      });
      capPass.setPipeline(this.capturePipe);
      capPass.setBindGroup(0, this.captureBind);
      for (const m of meshes) {
        if (!m?.pos || !m?.normal || !m?.skinIndex || !m?.skinWeight) continue;
        capPass.setVertexBuffer(0, m.pos);
        capPass.setVertexBuffer(1, m.normal);
        capPass.setVertexBuffer(2, m.skinIndex);
        capPass.setVertexBuffer(3, m.skinWeight);
        if (m.indexBuffer && m.indexCount) {
          capPass.setIndexBuffer(m.indexBuffer, m.indexFormat ?? 'uint16');
          capPass.drawIndexed(m.indexCount, cols);
        } else if (m.vertexCount) {
          capPass.draw(m.vertexCount, cols);
        }
      }
      capPass.end();
    }

    const compPass = encoder.beginRenderPass({
      label: 'SkinWake / composite',
      colorAttachments: [passColor(targets.main, null)],
      depthStencilAttachment: { view: targets.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('skinWakeDraw'),
    });
    compPass.setPipeline(this.compositePipe);
    compPass.setBindGroup(0, this.compositeBind);
    compPass.draw(6);
    compPass.end();
    this.batches++;
  }

  clear() {
    this.history.reset();
    this.active = false;
  }

  stats() {
    return {
      jointCount: this.jointCount,
      historyLength: this.history.length,
      atlasSize: this.atlasSize,
      maxColumns: this.maxColumns,
      active: this.active,
      batches: this.batches,
      bytes: this.disposed ? 0 : this.boneData.byteLength + 64 + 112 + this.atlasBytes,
      disposed: this.disposed,
    };
  }

  _releaseResources() {
    for (const r of [this.boneBuffer, this.captureUniform, this.compositeUniform, this.atlas]) {
      if (!r) continue;
      if (this.tracker) this.tracker.release(r);
      else r.destroy?.();
    }
    this.boneBuffer = null;
    this.captureUniform = null;
    this.compositeUniform = null;
    this.atlas = null;
    this.atlasView = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.active = false;
    this.captureBind = null;
    this.compositeBind = null;
    this.capturePipe = null;
    this.compositePipe = null;
    this.sampler = null;
    this._releaseResources();
  }
}

export function createSkinWake(device, opts = {}) {
  return new SkinWake(device, opts);
}
