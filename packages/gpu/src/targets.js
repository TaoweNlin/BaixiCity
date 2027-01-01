/**
 * Screen-sized G-buffer and HDR render targets.
 * All allocations are registered under the ResourceTracker 'transient' scope
 * so resize() destroys previous targets with zero leaks.
 */

import { tex, estimateTextureBytes } from './buffers.js';

export const GFORMATS = Object.freeze([
  'rgba8unorm',   // base: albedo RGB + AO/alpha
  'rgba8unorm',   // normal: octahedral normal XY + roughness + metalness
  'rgba16float',  // emission: linear HDR emission RGB + packed kind
  'rg16float',    // flow: screen-space UV velocity
]);

export const COMPACT_GFORMATS = Object.freeze([
  'rgba8unorm',   // base: albedo RGB + AO/alpha
  'rgba8unorm',   // normal: octahedral normal XY + roughness + metalness
  'rgba8unorm',   // emission (compact mobile LDR/packed)
]);

export const GBUFFER_CHANNELS = Object.freeze(['base', 'normal', 'emission', 'flow']);

export class Targets {
  /**
   * @param {GPUDevice} device
   * @param {number} width
   * @param {number} height
   * @param {{ resources?: import('./resources.js').ResourceTracker | null, scope?: string, profile?: object | null, compact?: boolean, halfResIndirect?: boolean }} [opts]
   */
  constructor(device, width, height, opts = {}) {
    this.device = device;
    this.d = device;
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.scope = opts.scope ?? 'transient';
    this.resources = opts.resources ?? null;
    this.live = new Set();
    this.bytes = 0;

    const profile = opts.profile ?? null;
    const compact = Boolean(opts.compact ?? profile?.compactGBuffer);
    const halfResIndirect = Boolean(opts.halfResIndirect ?? profile?.isMobile ?? compact);
    this.compact = compact;
    this.halfResIndirect = halfResIndirect;

    const formats = compact ? COMPACT_GFORMATS : GFORMATS;
    this.gbuf = formats.map((fmt, idx) =>
      this.add(GBUFFER_CHANNELS[idx], fmt, { copy: true })
    );
    if (compact) {
      this.flow = null;
      this.flowTex = null;
    }

    const iw = halfResIndirect ? Math.max(1, this.w >> 1) : this.w;
    const ih = halfResIndirect ? Math.max(1, this.h >> 1) : this.h;

    this.add('depth', 'depth32float', { copy: true });
    this.add('direct', 'rgba16float', { store: true, copy: true });
    this.add('indirect', 'rgba16float', { store: true, render: false }, iw, ih);
    this.add('main', 'rgba16float', { store: true, copy: true, upload: true });
  }

  /**
   * Create and register an additional target surface.
   */
  add(name, format, opts = {}, width = this.w, height = this.h) {
    const texture = tex(this.device, `target/${name}`, width, height, format, opts);
    const bytes = estimateTextureBytes(
      width,
      height,
      format,
      opts.layers || 1,
      opts.levels || 1
    );
    this.bytes += bytes;
    this.live.add(texture);
    if (this.resources) {
      this.resources.track('target', texture, bytes, this.scope, `target/${name}`);
    }
    this[`${name}Tex`] = texture;
    const view = texture.createView();
    this[name] = view;
    return view;
  }

  dispose() {
    for (const texture of this.live) {
      if (this.resources) {
        this.resources.release(texture);
      } else {
        texture.destroy();
      }
    }
    this.live.clear();
    this.bytes = 0;
  }
}
