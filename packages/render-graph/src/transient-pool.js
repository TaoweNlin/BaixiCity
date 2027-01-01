/**
 * Transient texture pool with lifetime interval analysis and aliasing/reuse.
 * Compatible textures whose [firstPass, lastPass] intervals do not overlap share
 * the same physical GPUTexture allocation. All physical textures are tracked in
 * ResourceTracker under the 'transient' scope for zero-leak resize/dispose.
 */

import { estimateTextureBytes, tex } from '@arcforge2/gpu';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

function resolveDimension(dim, size) {
  if (typeof dim === 'function') return Math.max(1, Math.round(dim(size)));
  return Math.max(1, Math.round(dim));
}

function makeCompatibilityKey(spec) {
  return `${spec.width}x${spec.height}:${spec.format}:${spec.layers}:${spec.mips}:${spec.usage}`;
}

export class TransientPool {
  /**
   * @param {GPUDevice} device
   * @param {{ resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [opts]
   */
  constructor(device, opts = {}) {
    this.device = device;
    this.resources = opts.resources ?? null;
    this.scope = opts.scope ?? 'transient';
    /** @type {Array<{ id: number, key: string, spec: object, texture: GPUTexture, view: GPUTextureView, bytes: number }>} */
    this._physical = [];
    /** @type {Map<string, { slot: object, first: number, last: number, bytes: number, spec: object }>} */
    this._assignments = new Map();
    this._stats = {
      logicalCount: 0,
      physicalCount: 0,
      reusedCount: 0,
      logicalBytes: 0,
      physicalBytes: 0,
      savedBytes: 0,
    };
  }

  /**
   * Resolve descriptors, compute non-overlapping lifetimes, alias compatible physical textures,
   * and allocate missing GPUTextures into the 'transient' scope.
   *
   * @param {Array<{ id: string, desc: object, first: number, last: number }>} lifetimes
   * @param {{ width: number, height: number }} size
   */
  plan(lifetimes, size) {
    this.release();

    const sorted = lifetimes
      .map((item) => {
        const width = resolveDimension(item.desc.width ?? size.width, size);
        const height = resolveDimension(item.desc.height ?? size.height, size);
        const format = item.desc.format ?? 'rgba16float';
        const layers = Math.max(1, item.desc.layers ?? 1);
        const mips = Math.max(1, item.desc.mips ?? 1);
        const usage =
          item.desc.usage ??
          (USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_SRC);
        const bytes = estimateTextureBytes(width, height, format, layers, mips);
        return {
          id: item.id,
          first: item.first,
          last: item.last,
          spec: { width, height, format, layers, mips, usage },
          key: makeCompatibilityKey({ width, height, format, layers, mips, usage }),
          bytes,
        };
      })
      .sort((a, b) => a.first - b.first || a.last - b.last || a.id.localeCompare(b.id));

    /** @type {Array<{ id: number, key: string, spec: object, bytes: number, lastUsed: number, texture: GPUTexture | null, view: GPUTextureView | null, aliases: string[] }>} */
    const slots = [];
    let reusedCount = 0;
    let logicalBytes = 0;
    let physicalBytes = 0;

    for (const item of sorted) {
      logicalBytes += item.bytes;

      // Find an existing compatible physical slot whose lifetime strictly ended before this pass starts.
      let slot = slots.find((candidate) => candidate.key === item.key && candidate.lastUsed < item.first);
      if (slot) {
        slot.lastUsed = item.last;
        slot.aliases.push(item.id);
        reusedCount += 1;
      } else {
        slot = {
          id: slots.length,
          key: item.key,
          spec: item.spec,
          bytes: item.bytes,
          lastUsed: item.last,
          texture: null,
          view: null,
          aliases: [item.id],
        };
        slots.push(slot);
        physicalBytes += item.bytes;
      }

      this._assignments.set(item.id, {
        slot,
        first: item.first,
        last: item.last,
        bytes: item.bytes,
        spec: item.spec,
      });
    }

    // Materialize physical GPU textures once per slot.
    for (const slot of slots) {
      const label = `transient/slot-${slot.id}[${slot.aliases.join('|')}]`;
      const texture = this.device
        ? this.device.createTexture({
            label,
            size: {
              width: slot.spec.width,
              height: slot.spec.height,
              depthOrArrayLayers: slot.spec.layers,
            },
            format: slot.spec.format,
            mipLevelCount: slot.spec.mips,
            usage: slot.spec.usage,
          })
        : tex(this.device, label, slot.spec.width, slot.spec.height, slot.spec.format);
      if (this.resources) {
        this.resources.track('target', texture, slot.bytes, this.scope, label);
      }
      slot.texture = texture;
      slot.view = texture.createView();
      this._physical.push(slot);
    }

    this._stats = {
      logicalCount: sorted.length,
      physicalCount: slots.length,
      reusedCount,
      logicalBytes,
      physicalBytes,
      savedBytes: Math.max(0, logicalBytes - physicalBytes),
    };

    return this._stats;
  }

  /**
   * Look up the backing GPUTexture for a logical resource ID.
   */
  getTexture(id) {
    return this._assignments.get(id)?.slot?.texture ?? null;
  }

  /**
   * Look up a GPUTextureView for a logical resource ID.
   */
  getView(id, desc) {
    const entry = this._assignments.get(id);
    if (!entry?.slot?.texture) return null;
    if (!desc) return entry.slot.view;
    return entry.slot.texture.createView(desc);
  }

  /**
   * Return planning metadata for a logical resource ID.
   */
  getAllocation(id) {
    const entry = this._assignments.get(id);
    if (!entry) return null;
    return {
      logicalId: id,
      physicalSlot: entry.slot.id,
      aliases: [...entry.slot.aliases],
      firstPass: entry.first,
      lastPass: entry.last,
      bytes: entry.bytes,
      spec: { ...entry.spec },
    };
  }

  stats() {
    return { ...this._stats };
  }

  release() {
    for (const slot of this._physical) {
      if (!slot.texture) continue;
      if (this.resources) {
        this.resources.release(slot.texture);
      } else {
        slot.texture.destroy?.();
      }
      slot.texture = null;
      slot.view = null;
    }
    this._physical.length = 0;
    this._assignments.clear();
    this._stats = {
      logicalCount: 0,
      physicalCount: 0,
      reusedCount: 0,
      logicalBytes: 0,
      physicalBytes: 0,
      savedBytes: 0,
    };
  }

  dispose() {
    this.release();
  }
}
