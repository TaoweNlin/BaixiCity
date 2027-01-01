/**
 * WebGPU-only EngineDevice abstraction.
 * Handles capability negotiation, fallback adapter rejection, error capture,
 * generation-guarded device.lost recovery, and idempotent resource disposal.
 */

import { ResourceTracker } from './resources.js';
import { FrameTimer } from './timer.js';
import { PipelineCache } from './pipeline-cache.js';
import { shader as compileShader } from './shader.js';
import { estimateTextureBytes } from './buffers.js';
import { negotiateProfile, computeCanvasSize } from './profile.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  RENDER_ATTACHMENT: 0x10,
};

const KNOWN_OPTIONAL_FEATURES = Object.freeze([
  'shader-f16',
  'rg11b10ufloat-renderable',
  'texture-compression-astc',
  'texture-compression-etc2',
  'texture-compression-bc',
  'float32-filterable',
]);

function readAdapterInfo(adapter) {
  return adapter?.info ?? {};
}

function getFeatureSet(adapter) {
  return adapter?.features ?? new Set();
}

function hasFeature(features, name) {
  if (!features) return false;
  if (typeof features.has === 'function') return features.has(name);
  return false;
}

/**
 * Negotiate adapter + device strictly for WebGPU (no WebGL2 fallback).
 */
async function acquireGpu(canvas, opts, gpu) {
  if (opts.checkSecureContext !== false && typeof globalThis.isSecureContext === 'boolean' && !globalThis.isSecureContext) {
    throw new Error('WebGPU requires a secure context (HTTPS or localhost).');
  }
  if (!gpu) {
    throw new Error('WebGPU is not available in this environment. Enable hardware acceleration or use a WebGPU-capable browser.');
  }

  const powerPreference = opts.powerPreference ?? 'high-performance';
  let adapter = await gpu.requestAdapter({ powerPreference });
  if (!adapter && powerPreference) {
    adapter = await gpu.requestAdapter();
  }
  if (!adapter) {
    throw new Error('No suitable WebGPU adapter found. Check graphics drivers and browser hardware acceleration.');
  }

  const info = readAdapterInfo(adapter);
  if (info.isFallbackAdapter && !opts.allowFallbackAdapter) {
    throw new Error('Only a software fallback WebGPU adapter was detected. Hardware acceleration is required.');
  }

  const profile = negotiateProfile(adapter, {
    profile: opts.profile,
    readUrlProfile: opts.readUrlProfile,
    env: opts.env,
  });

  const features = getFeatureSet(adapter);
  // Default false so mobile GPUs lacking indirect-first-instance still boot cleanly.
  const requireIndirect = Boolean(opts.requireIndirectFirstInstance);
  const hasIndirect = hasFeature(features, 'indirect-first-instance');
  if (requireIndirect && !hasIndirect) {
    throw new Error('WebGPU adapter does not support required feature "indirect-first-instance".');
  }

  const requiredFeatures = [];
  if (hasIndirect) requiredFeatures.push('indirect-first-instance');

  const hasTimestamp = Boolean(opts.measure) && hasFeature(features, 'timestamp-query');
  if (hasTimestamp) requiredFeatures.push('timestamp-query');

  const extraRequested = Array.isArray(opts.optionalFeatures) ? opts.optionalFeatures : [];
  for (const feat of extraRequested) {
    if (typeof feat === 'string' && !requiredFeatures.includes(feat) && hasFeature(features, feat)) {
      requiredFeatures.push(feat);
    }
  }

  const limits = adapter.limits ?? {};
  const maxStorageBuffersInVertexStage = limits.maxStorageBuffersInVertexStage ?? 0;
  const maxTextureDimension2D = limits.maxTextureDimension2D ?? 8192;
  const maxTextureArrayLayers = limits.maxTextureArrayLayers ?? 0;
  const maxBufferSize = limits.maxBufferSize ?? 0;
  const maxStorageBufferBindingSize = limits.maxStorageBufferBindingSize ?? 0;
  const maxColorAttachments = limits.maxColorAttachments ?? 0;
  const maxColorAttachmentBytesPerSample = limits.maxColorAttachmentBytesPerSample ?? 0;
  const maxComputeInvocationsPerWorkgroup = limits.maxComputeInvocationsPerWorkgroup ?? 0;

  const minStorageBuffers = opts.minStorageBuffersInVertexStage ?? 4;
  if (maxStorageBuffersInVertexStage < minStorageBuffers) {
    const warnMsg = `WebGPU adapter reports maxStorageBuffersInVertexStage=${maxStorageBuffersInVertexStage} (< ${minStorageBuffers}).`;
    if (opts.requireMinStorageBuffers) {
      throw new Error(warnMsg);
    }
    opts.onWarning?.(warnMsg);
  }

  const format = typeof gpu.getPreferredCanvasFormat === 'function'
    ? gpu.getPreferredCanvasFormat()
    : 'bgra8unorm';

  const device = await adapter.requestDevice({
    label: opts.label ?? 'arcforge2/gpu-device',
    requiredFeatures,
  });

  const context = canvas?.getContext?.('webgpu') ?? null;
  if (canvas && !context) {
    device.destroy();
    throw new Error('Failed to create a WebGPU canvas context.');
  }

  let canvasCopySrc = opts.canvasCopySrc ?? !profile.isMobile;
  if (context) {
    const alphaMode = opts.alpha ? 'premultiplied' : 'opaque';
    if (canvasCopySrc) {
      try {
        context.configure({
          device,
          format,
          alphaMode,
          usage: USAGE_TEX.RENDER_ATTACHMENT | USAGE_TEX.COPY_SRC,
        });
      } catch {
        canvasCopySrc = false;
        context.configure({
          device,
          format,
          alphaMode,
          usage: USAGE_TEX.RENDER_ATTACHMENT,
        });
      }
    } else {
      context.configure({
        device,
        format,
        alphaMode,
        usage: USAGE_TEX.RENDER_ATTACHMENT,
      });
    }
  }

  const capabilities = Object.freeze({
    vendor: info.vendor ?? '',
    architecture: info.architecture ?? '',
    device: info.device ?? '',
    description: info.description ?? '',
    isMobile: profile.isMobile,
    tier: profile.id,
    vertexStorageMode: profile.vertexStorageMode,
    supportsFullMaterialPipeline: maxStorageBuffersInVertexStage >= 4,
    preferredFormat: format,
    enabledFeatures: Object.freeze([...requiredFeatures]),
    hasTimestampQuery: hasTimestamp,
    hasIndirectFirstInstance: hasIndirect,
    hasShaderF16: hasFeature(features, KNOWN_OPTIONAL_FEATURES[0]),
    hasRg11b10ufloatRenderable: hasFeature(features, KNOWN_OPTIONAL_FEATURES[1]),
    hasAstc: hasFeature(features, KNOWN_OPTIONAL_FEATURES[2]),
    hasEtc2: hasFeature(features, KNOWN_OPTIONAL_FEATURES[3]),
    hasBc: hasFeature(features, KNOWN_OPTIONAL_FEATURES[4]),
    hasFloat32Filterable: hasFeature(features, KNOWN_OPTIONAL_FEATURES[5]),
    canvasCopySrc,
    maxStorageBuffersInVertexStage,
    maxTextureDimension2D,
    maxTextureArrayLayers,
    maxBufferSize,
    maxStorageBufferBindingSize,
    maxColorAttachments,
    maxColorAttachmentBytesPerSample,
    maxComputeInvocationsPerWorkgroup,
    storageBuffersWarning: maxStorageBuffersInVertexStage < minStorageBuffers,
  });

  return { device, context, format, capabilities, profile };
}

export class EngineDevice {
  /**
   * Use `EngineDevice.create(canvas, opts)` for async construction.
   */
  constructor(canvas, opts, initial, gpu) {
    this._canvas = canvas;
    this._opts = { ...opts };
    this._gpu = gpu;
    this._retired = false;
    this._generation = 1;
    this._errors = [];
    this._errorLimit = opts.errorLimit ?? 10;
    this._errorListener = null;

    this.resources = new ResourceTracker();
    this.scene = opts.scene ?? null;
    this.camera = opts.camera ?? null;
    this.options = opts.options ?? opts;

    this._install(initial);
  }

  /**
   * Create and initialize a new WebGPU-only EngineDevice.
   * @param {HTMLCanvasElement | null} canvas
   * @param {object} [opts]
   * @returns {Promise<EngineDevice>}
   */
  static async create(canvas, opts = {}) {
    const gpu = opts.gpu ?? globalThis.navigator?.gpu;
    const initial = await acquireGpu(canvas, opts, gpu);
    try {
      return new EngineDevice(canvas, opts, initial, gpu);
    } catch (err) {
      try {
        initial.context?.unconfigure?.();
      } finally {
        initial.device?.destroy?.();
      }
      throw err;
    }
  }

  _install({ device, context, format, capabilities, profile }) {
    const generation = this._generation;
    this.device = device;
    this.context = context;
    this.format = format;
    this.capabilities = capabilities;
    this.profile = profile;
    this.vramBudgetBytes = profile?.vramBudgetBytes ?? 0;
    this.resources.setBudget(this.vramBudgetBytes, this._opts.onVramBudgetExceeded);
    this.timer = new FrameTimer(device, this._opts.timerQueryCount ?? 128, {
      resources: this.resources,
    });
    this.pipelines = new PipelineCache(device, this.resources);

    this._errorListener = (event) => {
      if (this._retired || generation !== this._generation) return;
      const message = event?.error?.message ?? String(event?.error ?? 'Unknown WebGPU error');
      if (this._errors.length < this._errorLimit) {
        this._errors.push(message);
      }
      this._opts.onError?.(message);
      event?.preventDefault?.();
    };
    device.addEventListener?.('uncapturederror', this._errorListener);

    if (device.lost && typeof device.lost.then === 'function') {
      device.lost.then((info) => {
        // Generation guard: ignore stale losses from replaced or disposed devices.
        if (this._retired || generation !== this._generation) return;
        if (info?.reason === 'destroyed') return;
        this._opts.onLost?.(info, generation);
      });
    }
  }

  get generation() {
    return this._generation;
  }

  get disposed() {
    return this._retired;
  }

  get errors() {
    return this._errors;
  }

  clearErrors() {
    this._errors.length = 0;
  }

  /**
   * Compute backing canvas pixel dimensions clamped to the active profile and GPU limits.
   */
  computeCanvasSize(cssWidth, cssHeight, rawDpr = 1) {
    return computeCanvasSize(
      this.profile,
      cssWidth,
      cssHeight,
      rawDpr,
      this.capabilities?.maxTextureDimension2D
    );
  }

  /**
   * Create a WGSL shader module with async compilation error logging.
   */
  createShaderModule(label, code, opts = {}) {
    return compileShader(this.device, label, code, {
      disableDerivativeUniformity: opts.disableDerivativeUniformity,
      onError: (msg) => {
        if (this._errors.length < this._errorLimit) this._errors.push(msg);
        this._opts.onError?.(msg);
      },
    });
  }

  /**
   * Create and track a GPU buffer.
   */
  createBuffer(label, desc, initialData, scope = 'persistent') {
    const size = desc.size ?? (initialData ? Math.max(4, (initialData.byteLength + 3) & ~3) : 4);
    const buffer = this.device.createBuffer({
      label,
      ...desc,
      size,
      mappedAtCreation: Boolean(initialData) || Boolean(desc.mappedAtCreation),
    });
    if (initialData) {
      new Uint8Array(buffer.getMappedRange()).set(
        new Uint8Array(initialData.buffer, initialData.byteOffset, initialData.byteLength)
      );
      buffer.unmap();
    }
    return this.resources.track('buffer', buffer, size, scope, label);
  }

  /**
   * Create and track a GPU texture.
   */
  createTexture(label, desc, scope = 'persistent') {
    const texture = this.device.createTexture({ label, ...desc });
    const size = desc.size ?? { width: 1, height: 1, depthOrArrayLayers: 1 };
    const w = Array.isArray(size) ? size[0] : size.width;
    const h = Array.isArray(size) ? size[1] : size.height;
    const layers = Array.isArray(size) ? (size[2] ?? 1) : (size.depthOrArrayLayers ?? 1);
    const bytes = estimateTextureBytes(w, h, desc.format ?? 'rgba8unorm', layers, desc.mipLevelCount ?? 1);
    return this.resources.track('texture', texture, bytes, scope, label);
  }

  /**
   * Get or compile a render pipeline through the deduplicating PipelineCache.
   */
  createRenderPipelineAsyncOrSync(key, desc, warm = false) {
    return this.pipelines.getOrCreateRender(key, desc, warm);
  }

  /**
   * Recover from a lost GPUDevice while preserving scene / camera / options object identities.
   * Advances the generation counter so any late events from the old device are ignored.
   */
  async restore() {
    if (this._retired) {
      throw new Error('Cannot restore a disposed EngineDevice.');
    }

    const oldDevice = this.device;
    const oldContext = this.context;
    const oldTimer = this.timer;
    const oldPipelines = this.pipelines;
    const oldListener = this._errorListener;

    // Advance generation immediately so pending old device.lost / error events become no-ops.
    this._generation += 1;

    try {
      oldDevice?.removeEventListener?.('uncapturederror', oldListener);
    } catch {
      // Ignore removal errors on dead devices.
    }
    oldTimer?.destroy();
    oldPipelines?.dispose();
    this.resources.disposeAll();
    try {
      oldContext?.unconfigure?.();
    } finally {
      oldDevice?.destroy?.();
    }

    const next = await acquireGpu(this._canvas, this._opts, this._gpu);
    this._errors.length = 0;
    this._install(next);
    this._opts.onRestore?.(this, this._generation);
  }

  /**
   * Idempotently release all tracked resources, timer, caches, context, and device.
   */
  dispose() {
    if (this._retired) return;
    this._retired = true;
    this._generation += 1;

    try {
      this.device?.removeEventListener?.('uncapturederror', this._errorListener);
    } catch {
      // Ignore removal errors on dead devices.
    }

    try {
      this.timer?.destroy();
      this.pipelines?.dispose();
      this.resources.disposeAll();
    } finally {
      try {
        this.context?.unconfigure?.();
      } finally {
        this.device?.destroy?.();
      }
    }
  }
}

/**
 * Convenience factory matching the functional signature of lab17-i18n's openDevice().
 */
export async function openDevice(canvas, opts = {}) {
  return EngineDevice.create(canvas, opts);
}
