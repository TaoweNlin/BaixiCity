/**
 * GPU texture upload & mip generation bank.
 * Supports both Three.js-style Texture objects ({ id, version, image, colorSpace, flipY, addEventListener })
 * and raw image descriptors ({ id, width, height, data, srgb, flipY, generateMipmaps }) or ImageBitmap.
 */

import { tex, set, triangle, passColor, estimateTextureBytes } from './buffers.js';

const SRGB_COLOR_SPACE = 'srgb';

function createMipPipeline(device, format) {
  const program = triangle(
    device,
    `texture-bank/mip-${format}`,
    /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var fp: sampler;
@fragment fn pixel(i: Quad) -> @location(0) vec4f {
  return textureSampleLevel(src, fp, i.uv, 0.);
}
`,
    format
  );
  return { program, layout: program.getBindGroupLayout(0) };
}

function normalizeInput(input, nextAutoId) {
  // Raw { width, height, data } descriptor without .image wrapper
  if (input && input.image === undefined && typeof input.width === 'number' && typeof input.height === 'number') {
    const id = input.id ?? input;
    return {
      key: id,
      name: input.name ?? (typeof id === 'string' ? id : `raw/${nextAutoId()}`),
      version: input.version ?? 0,
      image: input,
      data: input.data ?? null,
      width: input.width,
      height: input.height,
      flipY: Boolean(input.flipY),
      srgb: Boolean(input.srgb || input.colorSpace === SRGB_COLOR_SPACE),
      generateMipmaps: input.generateMipmaps !== false,
      source: input,
      isThreeLike: typeof input.addEventListener === 'function',
    };
  }

  // Three.js-style Texture object with .image
  const im = input?.image;
  if (!im) return null;
  const key = input.id ?? input;
  return {
    key,
    name: input.name || `map/${String(input.id ?? nextAutoId())}`,
    version: input.version ?? 0,
    image: im,
    data: im.data ?? null,
    width: im.width ?? 0,
    height: im.height ?? 0,
    flipY: Boolean(input.flipY),
    srgb: input.colorSpace === SRGB_COLOR_SPACE,
    generateMipmaps: input.generateMipmaps !== false,
    source: input,
    isThreeLike: typeof input.addEventListener === 'function',
  };
}

export class TextureBank {
  /**
   * @param {GPUDevice} device
   * @param {{ resources?: import('./resources.js').ResourceTracker | null, maxAnisotropy?: number, maxTextureDimension?: number, profile?: object | null }} [opts]
   */
  constructor(device, opts = {}) {
    this.device = device;
    this.d = device;
    this.resources = opts.resources ?? null;
    this.items = new Map();
    this.bytes = 0;
    this.pending = [];
    this.program = new Map();
    this._autoId = 1;

    const profile = opts.profile ?? null;
    const maxAniso = Math.max(1, Math.floor(opts.maxAnisotropy ?? profile?.maxAnisotropy ?? 8));
    this.maxAnisotropy = maxAniso;
    this.maxTextureDimension = Number.isFinite(opts.maxTextureDimension)
      ? opts.maxTextureDimension
      : (Number.isFinite(profile?.maxTextureDimension2D) ? profile.maxTextureDimension2D : Infinity);

    const makeSampler = (label, repeat = true, maxAnisotropy = 8) =>
      device.createSampler({
        label,
        magFilter: 'linear',
        minFilter: 'linear',
        mipmapFilter: 'linear',
        maxAnisotropy,
        addressModeU: repeat ? 'repeat' : 'clamp-to-edge',
        addressModeV: repeat ? 'repeat' : 'clamp-to-edge',
      });

    this.rep = makeSampler(`texture-bank/repeat-${Math.min(8, maxAniso)}x`, true, Math.min(8, maxAniso));
    this.edge = makeSampler(`texture-bank/clamp-${Math.min(4, maxAniso)}x`, false, Math.min(4, maxAniso));
    this.regular = makeSampler('texture-bank/linear-clamp', false, 1);

    this.white = tex(device, 'texture-bank/white-fallback', 1, 1, 'rgba8unorm', { upload: true });
    if (this.resources) {
      this.resources.track('texture', this.white, 4, 'persistent', 'texture-bank/white-fallback');
    }
    device.queue.writeTexture(
      { texture: this.white },
      new Uint8Array([255, 255, 255, 255]),
      { bytesPerRow: 4 },
      [1, 1]
    );
    this.fallback = this.white.createView();
  }

  /**
   * Upload or retrieve a GPU texture view for a Three.js Texture, raw { width, height, data },
   * or ImageBitmap descriptor.
   */
  get(map) {
    if (!map) return this.fallback;
    const desc = normalizeInput(map, () => this._autoId++);
    if (!desc || !desc.width || !desc.height) return this.fallback;

    const { key, name, version, image, data, width, height, flipY, srgb, generateMipmaps, source, isThreeLike } = desc;
    let entry = this.items.get(key);
    if (entry && entry.version === version) return entry.view;

    const format = srgb ? 'rgba8unorm-srgb' : 'rgba8unorm';
    const levels = generateMipmaps ? 1 + Math.floor(Math.log2(Math.max(width, height))) : 1;

    if (!entry || entry.tex.width !== width || entry.tex.height !== height || entry.tex.format !== format) {
      if (entry) this.release(source);
      const texture = tex(this.device, name, width, height, format, { upload: true, levels });
      const bytes = estimateTextureBytes(width, height, format, 1, levels);
      if (this.resources) {
        this.resources.track('texture', texture, bytes, 'persistent', name);
      }
      entry = {
        tex: texture,
        view: texture.createView(),
        bytes,
        version: -1,
        source,
        disposed: null,
      };
      this.bytes += bytes;
      this.items.set(key, entry);
      if (isThreeLike) {
        entry.disposed = () => this.release(source);
        source.addEventListener('dispose', entry.disposed);
      }
    }

    if (data) {
      const channels = data.length / (width * height);
      let rgba = data;
      if (channels === 4 && data.BYTES_PER_ELEMENT === 1 && flipY) {
        const stride = width * 4;
        rgba = new Uint8Array(stride * height);
        for (let y = 0; y < height; y += 1) {
          rgba.set(data.subarray(y * stride, (y + 1) * stride), (height - y - 1) * stride);
        }
      } else if (channels !== 4 || data.BYTES_PER_ELEMENT !== 1) {
        rgba = new Uint8Array(width * height * 4);
        const toByte = (idx) =>
          data.BYTES_PER_ELEMENT === 1
            ? data[idx]
            : Math.min(255, Math.max(0, Math.round(data[idx] * 255)));
        for (let y = 0; y < height; y += 1) {
          const srcY = flipY ? height - 1 - y : y;
          for (let x = 0; x < width; x += 1) {
            const dstIdx = (y * width + x) * 4;
            const srcIdx = (srcY * width + x) * channels;
            rgba[dstIdx] = toByte(srcIdx);
            rgba[dstIdx + 1] = channels > 1 ? toByte(srcIdx + 1) : rgba[dstIdx];
            rgba[dstIdx + 2] = channels > 2 ? toByte(srcIdx + 2) : rgba[dstIdx];
            rgba[dstIdx + 3] = channels > 3 ? toByte(srcIdx + 3) : 255;
          }
        }
      }
      this.device.queue.writeTexture(
        { texture: entry.tex },
        rgba,
        { bytesPerRow: width * 4 },
        [width, height]
      );
    } else {
      this.device.queue.copyExternalImageToTexture(
        { source: image, flipY },
        { texture: entry.tex, premultipliedAlpha: false },
        [width, height]
      );
      if (typeof source.dropPrint === 'function') {
        this.printBytes = (this.printBytes || 0) + source.dropPrint();
      }
    }

    entry.version = version;
    if (levels > 1) this.pending.push(entry.tex);
    return entry.view;
  }

  /**
   * Generate mipmaps for all textures uploaded since the last prepare() call.
   */
  prepare(encoder) {
    for (const texture of this.pending) {
      if (!this.program.has(texture.format)) {
        this.program.set(texture.format, createMipPipeline(this.device, texture.format));
      }
      const { program, layout } = this.program.get(texture.format);
      let prevView = texture.createView({ baseMipLevel: 0, mipLevelCount: 1 });
      for (let level = 1; level < texture.mipLevelCount; level += 1) {
        const nextView = texture.createView({ baseMipLevel: level, mipLevelCount: 1 });
        const pass = encoder.beginRenderPass({
          label: `texture-bank/mip-${level}`,
          colorAttachments: [passColor(nextView)],
        });
        pass.setPipeline(program);
        pass.setBindGroup(0, set(this.device, layout, [prevView, this.regular]));
        pass.draw(3);
        pass.end();
        prevView = nextView;
      }
    }
    this.pending.length = 0;
  }

  release(map) {
    if (!map) return;
    const key = map.id !== undefined ? map.id : map;
    const entry = this.items.get(key);
    if (!entry) return;
    this.bytes = Math.max(0, this.bytes - entry.bytes);
    if (entry.disposed && typeof map.removeEventListener === 'function') {
      map.removeEventListener('dispose', entry.disposed);
    }
    if (this.resources) {
      this.resources.release(entry.tex);
    } else {
      entry.tex.destroy();
    }
    this.items.delete(key);
  }

  dispose() {
    for (const entry of this.items.values()) {
      if (entry.disposed && typeof entry.source?.removeEventListener === 'function') {
        entry.source.removeEventListener('dispose', entry.disposed);
      }
      if (this.resources) {
        this.resources.release(entry.tex);
      } else {
        entry.tex.destroy();
      }
    }
    this.items.clear();
    this.bytes = 0;
    this.pending.length = 0;
    if (this.resources) {
      this.resources.release(this.white);
    } else {
      this.white.destroy();
    }
  }
}
