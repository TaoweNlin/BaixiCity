/**
 * Screen-space lighting pass: DepthRange pyramid + GTAO + SSGI diffuse bounce
 * + bilateral upsample + contact shadows + optional injected reflections hook
 * (e.g. Gloss from @arcforge2/water, injected without a cross-L3 import).
 */

import { kernel, set, dispatch } from '@arcforge2/gpu';
import { DepthRange } from './hierarchy.js';
import { createHorizonShaders } from './horizon.wgsl.js';

export class ScreenLight {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ regular: GPUSampler }} bank
   * @param {{ gloss?: { resize: Function, encode: Function, dispose?: Function }, wgslChunks?: object }} [options]
   */
  constructor(engineOrDevice, bank, options = {}) {
    this._options = options;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.bank = bank;
    this.gloss = options.gloss ?? null;
    this.range = new DepthRange(engineOrDevice);
    this.w = 1;
    this.h = 1;
    this.bg = null;
    this.mix = null;
    this._disposed = false;
    this._buildPipelines();
  }

  _buildPipelines() {
    const shaders = createHorizonShaders(this._options.wgslChunks);
    this.gather = kernel(this.d, 'ScreenLight · horizon GTAO/SSGI', shaders.integrate);
    this.compose = kernel(this.d, 'ScreenLight · bilateral contact', shaders.combine);
  }

  restore(nextEngineOrDevice) {
    if (nextEngineOrDevice) this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
    this._disposed = false;
    this.range.restore(nextEngineOrDevice);
    this.gloss?.restore?.(nextEngineOrDevice);
    this.bg = null;
    this.mix = null;
    this._buildPipelines();
  }

  resize(t, f, sky, probe, enclosure) {
    const w = Math.max(1, Math.ceil(t.w / 2));
    const h = Math.max(1, Math.ceil(t.h / 2));
    this.w = w;
    this.h = h;
    this.range.resize(t);
    if (this.gloss) {
      this.gloss.resize(t, f, sky, enclosure);
    }
    const indirect = t.add('localLight', 'rgba16float', { store: true, render: false }, w, h);
    const common = [f.uniform, t.depth, t.normal, t.range, t.direct, t.emission, indirect];
    this.bg = set(this.d, this.gather.getBindGroupLayout(0), [...common, probe.worldControl]);
    common[3] = null;
    this.mix = set(this.d, this.compose.getBindGroupLayout(0), [
      ...common,
      t.indirect,
      t.base,
      t.surface,
      probe.view,
      probe.worldControl,
    ]);
  }

  encode(e, t, frame, timer) {
    if (this._disposed) return;
    t.validPyramid = false;
    const settings = frame?.settings ?? {};
    if (!settings.gi && !settings.ao && !settings.reflections) {
      e.copyTextureToTexture({ texture: t.directTex }, { texture: t.mainTex }, [t.w, t.h]);
      return;
    }
    this.range.encode(e, t, timer);
    t.validPyramid = true;
    const a = e.beginComputePass({ label: 'Horizon', timestampWrites: timer?.stamp?.('horizon') });
    a.setPipeline(this.gather);
    a.setBindGroup(0, this.bg);
    dispatch(a, this.w, this.h);
    a.end();
    const b = e.beginComputePass({ label: 'Spatial reconstruction', timestampWrites: timer?.stamp?.('contact') });
    b.setPipeline(this.compose);
    b.setBindGroup(0, this.mix);
    dispatch(b, t.w, t.h);
    b.end();
    this.gloss?.encode?.(e, t, frame, timer);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.range.dispose();
    if (this._options.ownGloss !== false) this.gloss?.dispose?.();
    this.bg = null;
    this.mix = null;
    this.gather = null;
    this.compose = null;
  }
}
