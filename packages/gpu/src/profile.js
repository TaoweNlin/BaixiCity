/**
 * Hardware-negotiated WebGPU render profiles for desktop and mobile devices.
 * Strictly WebGPU-only (zero WebGL2 fallback).
 */

const MiB = 1 << 20;

export const PROFILE_IDS = Object.freeze([
  'desktop-high',
  'desktop-medium',
  'mobile-high',
  'mobile-low',
]);

const PROFILE_SET = new Set(PROFILE_IDS);

function freezeProfile(obj) {
  return Object.freeze({
    ...obj,
    post: Object.freeze({ ...obj.post }),
    water: Object.freeze({ ...obj.water }),
  });
}

export const RENDER_PROFILES = Object.freeze({
  'desktop-high': freezeProfile({
    id: 'desktop-high',
    isMobile: false,
    quality: 'high',
    maxDpr: 2.0,
    renderScale: 1.0,
    maxCanvasPixels: 3840 * 2160,
    vramBudgetBytes: 1024 * MiB,
    shadowMapSize: 2048,
    shadowCascades: 3,
    surfaceLibrarySize: 512,
    surfacePagePoolLayers: 16,
    bakerSize: 512,
    bakerBudget: 32768,
    skyWidth: 2048,
    solarMapSize: 4096,
    maxAnisotropy: 8,
    instanceDensityScale: 1.0,
    post: {
      taa: true,
      bloom: true,
      motionBlur: true,
      dof: true,
      ssgi: true,
      gtao: true,
      halfResEffects: false,
    },
    water: {
      reflections: 'ssr',
      caustics: true,
      foam: true,
    },
  }),
  'desktop-medium': freezeProfile({
    id: 'desktop-medium',
    isMobile: false,
    quality: 'medium',
    maxDpr: 1.75,
    renderScale: 1.0,
    maxCanvasPixels: 2560 * 1440,
    vramBudgetBytes: 512 * MiB,
    shadowMapSize: 1024,
    shadowCascades: 3,
    surfaceLibrarySize: 256,
    surfacePagePoolLayers: 12,
    bakerSize: 512,
    bakerBudget: 16384,
    skyWidth: 1024,
    solarMapSize: 2048,
    maxAnisotropy: 4,
    instanceDensityScale: 0.85,
    post: {
      taa: true,
      bloom: true,
      motionBlur: true,
      dof: false,
      ssgi: false,
      gtao: true,
      halfResEffects: true,
    },
    water: {
      reflections: 'ssr',
      caustics: true,
      foam: true,
    },
  }),
  'mobile-high': freezeProfile({
    id: 'mobile-high',
    isMobile: true,
    quality: 'medium',
    maxDpr: 1.5,
    renderScale: 0.85,
    maxCanvasPixels: 1600 * 900,
    vramBudgetBytes: 384 * MiB,
    shadowMapSize: 1024,
    shadowCascades: 2,
    surfaceLibrarySize: 256,
    surfacePagePoolLayers: 8,
    bakerSize: 256,
    bakerBudget: 8192,
    skyWidth: 512,
    solarMapSize: 1024,
    maxAnisotropy: 4,
    instanceDensityScale: 0.55,
    post: {
      taa: false,
      bloom: true,
      motionBlur: false,
      dof: false,
      ssgi: false,
      gtao: false,
      halfResEffects: true,
    },
    water: {
      reflections: 'planar-half',
      caustics: true,
      foam: true,
    },
  }),
  'mobile-low': freezeProfile({
    id: 'mobile-low',
    isMobile: true,
    quality: 'low',
    maxDpr: 1.0,
    renderScale: 0.75,
    maxCanvasPixels: 1280 * 720,
    vramBudgetBytes: 256 * MiB,
    shadowMapSize: 512,
    shadowCascades: 1,
    surfaceLibrarySize: 128,
    surfacePagePoolLayers: 4,
    bakerSize: 128,
    bakerBudget: 4096,
    skyWidth: 512,
    solarMapSize: 512,
    maxAnisotropy: 1,
    instanceDensityScale: 0.3,
    post: {
      taa: false,
      bloom: false,
      motionBlur: false,
      dof: false,
      ssgi: false,
      gtao: false,
      halfResEffects: true,
    },
    water: {
      reflections: 'sky-only',
      caustics: false,
      foam: true,
    },
  }),
});

const MOBILE_UA_RE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i;
const MOBILE_GPU_RE = /adreno|mali|immortalis|powervr|xclipse/i;

function floorPow2(value, minVal = 1) {
  const v = Math.max(minVal, Math.floor(Number(value) || 0));
  return 1 << (31 - Math.clz32(v));
}

function readUrlProfile(env) {
  const search = env?.search ?? globalThis.location?.search ?? '';
  if (!search || typeof search !== 'string') return null;
  try {
    const params = new URLSearchParams(search);
    const candidate = (params.get('profile') || params.get('tier') || '').trim().toLowerCase();
    return PROFILE_SET.has(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Inspect host browser/OS environment signals safely (Node and browser).
 * @param {object} [env]
 */
export function detectEnvironment(env = {}) {
  const nav = env.navigator ?? globalThis.navigator ?? {};
  const win = env.window ?? globalThis.window ?? {};
  const userAgent = String(env.userAgent ?? nav.userAgent ?? '');
  const uaMobile = Boolean(env.userAgentDataMobile ?? nav.userAgentData?.mobile);
  const uaRegexMobile = MOBILE_UA_RE.test(userAgent);

  let coarsePointer = false;
  if (typeof env.coarsePointer === 'boolean') {
    coarsePointer = env.coarsePointer;
  } else if (typeof win.matchMedia === 'function') {
    try {
      coarsePointer = Boolean(win.matchMedia('(pointer: coarse)').matches);
    } catch {
      coarsePointer = false;
    }
  }

  const innerWidth = Number(env.innerWidth ?? win.innerWidth ?? 0);
  const innerHeight = Number(env.innerHeight ?? win.innerHeight ?? 0);
  const maxTouchPoints = Number(env.maxTouchPoints ?? nav.maxTouchPoints ?? 0);
  const rawDeviceMemory = env.deviceMemory ?? nav.deviceMemory;
  const deviceMemory = Number.isFinite(Number(rawDeviceMemory)) && Number(rawDeviceMemory) > 0
    ? Number(rawDeviceMemory)
    : null;

  const narrowViewport = innerWidth > 0 && innerWidth <= 1024;
  const coarseNarrow = coarsePointer && narrowViewport;
  const isMobileEnv = uaMobile || uaRegexMobile || coarseNarrow;

  return Object.freeze({
    userAgent,
    uaMobile,
    uaRegexMobile,
    coarsePointer,
    narrowViewport,
    innerWidth,
    innerHeight,
    maxTouchPoints,
    deviceMemory,
    isMobileEnv,
  });
}

function hasAdapterFeature(adapter, name) {
  const features = adapter?.features;
  if (!features) return false;
  return typeof features.has === 'function' ? features.has(name) : false;
}

/**
 * Negotiate a frozen, hardware-clamped RenderProfile for the supplied GPUAdapter.
 *
 * @param {GPUAdapter | null | undefined} adapter
 * @param {{
 *   profile?: string,
 *   readUrlProfile?: boolean,
 *   env?: object,
 * }} [opts]
 */
export function negotiateProfile(adapter, opts = {}) {
  const info = adapter?.info ?? {};
  const limits = adapter?.limits ?? {};
  const env = detectEnvironment(opts.env);
  const reasons = [];

  const vendor = String(info.vendor ?? '').toLowerCase();
  const arch = String(info.architecture ?? '').toLowerCase();
  const desc = String(info.description ?? '').toLowerCase();
  const gpuText = `${vendor} ${arch} ${desc}`;
  const isMobileGpu = MOBILE_GPU_RE.test(gpuText) || (vendor.includes('apple') && env.isMobileEnv);
  const isMobileDetected = env.isMobileEnv || isMobileGpu;

  const hasIndirectFirstInstance = hasAdapterFeature(adapter, 'indirect-first-instance');
  const maxStorageBuffersInVertexStage = Number.isFinite(limits.maxStorageBuffersInVertexStage)
    ? limits.maxStorageBuffersInVertexStage
    : 0;
  const maxTextureDimension2D = Number.isFinite(limits.maxTextureDimension2D) && limits.maxTextureDimension2D > 0
    ? limits.maxTextureDimension2D
    : 8192;
  const maxTextureArrayLayers = Number.isFinite(limits.maxTextureArrayLayers) && limits.maxTextureArrayLayers > 0
    ? limits.maxTextureArrayLayers
    : 256;
  const maxBufferSize = Number.isFinite(limits.maxBufferSize) && limits.maxBufferSize > 0
    ? limits.maxBufferSize
    : 256 * MiB;
  const maxColorAttachmentBytesPerSample = Number.isFinite(limits.maxColorAttachmentBytesPerSample)
    ? limits.maxColorAttachmentBytesPerSample
    : 0;

  let selectedId = null;

  if (typeof opts.profile === 'string' && PROFILE_SET.has(opts.profile.trim().toLowerCase())) {
    selectedId = opts.profile.trim().toLowerCase();
    reasons.push(`explicit opts.profile=${selectedId}`);
  } else if (opts.readUrlProfile !== false) {
    const urlId = readUrlProfile(opts.env);
    if (urlId) {
      selectedId = urlId;
      reasons.push(`url query profile=${urlId}`);
    }
  }

  if (!selectedId) {
    if (isMobileDetected) {
      const lowReasons = [];
      if (env.deviceMemory !== null && env.deviceMemory <= 4) lowReasons.push(`deviceMemory=${env.deviceMemory}GiB`);
      if (maxBufferSize < 256 * MiB) lowReasons.push(`maxBufferSize=${Math.round(maxBufferSize / MiB)}MiB`);
      if (maxStorageBuffersInVertexStage < 4) lowReasons.push(`maxVSStorage=${maxStorageBuffersInVertexStage}`);
      if (maxTextureDimension2D < 8192) lowReasons.push(`maxTex2D=${maxTextureDimension2D}`);
      if (lowReasons.length > 0) {
        selectedId = 'mobile-low';
        reasons.push(`mobile auto-downgrade (${lowReasons.join(', ')})`);
      } else {
        selectedId = 'mobile-high';
        reasons.push(isMobileGpu ? 'mobile GPU detected' : 'mobile environment detected');
      }
    } else {
      const medReasons = [];
      if (maxBufferSize < 256 * MiB) medReasons.push(`maxBufferSize=${Math.round(maxBufferSize / MiB)}MiB`);
      if (maxStorageBuffersInVertexStage < 4) medReasons.push(`maxVSStorage=${maxStorageBuffersInVertexStage}`);
      if (!hasIndirectFirstInstance) medReasons.push('no indirect-first-instance');
      if (medReasons.length > 0) {
        selectedId = 'desktop-medium';
        reasons.push(`desktop auto-downgrade (${medReasons.join(', ')})`);
      } else {
        selectedId = 'desktop-high';
        reasons.push('desktop GPU meets full limits');
      }
    }
  }

  const base = RENDER_PROFILES[selectedId];
  const clampPow2 = (desired, minVal = 64) => {
    const capped = Math.min(desired, maxTextureDimension2D);
    return floorPow2(capped, Math.min(minVal, maxTextureDimension2D));
  };

  const shadowMapSize = clampPow2(base.shadowMapSize, 128);
  const solarMapSize = clampPow2(base.solarMapSize, 128);
  const skyWidth = clampPow2(base.skyWidth, 128);
  const surfaceLibrarySize = clampPow2(base.surfaceLibrarySize, 32);
  const bakerSize = clampPow2(base.bakerSize, 64);
  const shadowCascades = Math.max(1, Math.min(base.shadowCascades, maxTextureArrayLayers));
  const surfacePagePoolLayers = Math.max(1, Math.min(base.surfacePagePoolLayers, maxTextureArrayLayers));

  let vramBudgetBytes = base.vramBudgetBytes;
  if (maxBufferSize > 0) {
    vramBudgetBytes = Math.min(vramBudgetBytes, Math.max(128 * MiB, maxBufferSize));
  }
  if (base.id === 'mobile-high') vramBudgetBytes = Math.min(vramBudgetBytes, 384 * MiB);
  if (base.id === 'mobile-low') vramBudgetBytes = Math.min(vramBudgetBytes, 256 * MiB);

  const vertexStorageMode =
    maxStorageBuffersInVertexStage >= 4
      ? 'full'
      : maxStorageBuffersInVertexStage >= 1
        ? 'single'
        : 'none';

  const useIndirectDraw = Boolean(hasIndirectFirstInstance && base.id !== 'mobile-low');
  const compactGBuffer = Boolean(
    base.id === 'mobile-low' ||
      (maxColorAttachmentBytesPerSample > 0 && maxColorAttachmentBytesPerSample < 20)
  );

  if (shadowMapSize < base.shadowMapSize) reasons.push(`clamped shadowMapSize=${shadowMapSize}`);
  if (surfaceLibrarySize < base.surfaceLibrarySize) reasons.push(`clamped surfaceLibrarySize=${surfaceLibrarySize}`);
  if (bakerSize < base.bakerSize) reasons.push(`clamped bakerSize=${bakerSize}`);
  if (compactGBuffer && base.id !== 'mobile-low') reasons.push(`compactGBuffer (maxColorAttachmentBytesPerSample=${maxColorAttachmentBytesPerSample})`);

  return Object.freeze({
    ...base,
    shadowMapSize,
    solarMapSize,
    skyWidth,
    surfaceLibrarySize,
    bakerSize,
    shadowCascades,
    surfacePagePoolLayers,
    vramBudgetBytes,
    maxTextureDimension2D,
    maxTextureArrayLayers,
    maxBufferSize,
    maxStorageBuffersInVertexStage,
    maxColorAttachmentBytesPerSample,
    vertexStorageMode,
    useIndirectDraw,
    compactGBuffer,
    post: base.post,
    water: base.water,
    reasons: Object.freeze(reasons),
  });
}

/**
 * Compute backing canvas pixel dimensions honoring profile DPR cap, renderScale,
 * total pixel budget, and hardware maxTextureDimension2D.
 *
 * @param {object} profile
 * @param {number} cssWidth
 * @param {number} cssHeight
 * @param {number} [rawDpr=1]
 * @param {number} [maxTextureDimension2D]
 * @returns {{ width: number, height: number, effectiveDpr: number, scaleFactor: number }}
 */
export function computeCanvasSize(profile, cssWidth, cssHeight, rawDpr = 1, maxTextureDimension2D) {
  const cw = Math.max(1, Number(cssWidth) || 1);
  const ch = Math.max(1, Number(cssHeight) || 1);
  const maxDpr = Number.isFinite(profile?.maxDpr) && profile.maxDpr > 0 ? profile.maxDpr : 2;
  const renderScale = Number.isFinite(profile?.renderScale) && profile.renderScale > 0 ? profile.renderScale : 1;
  const maxPixels = Number.isFinite(profile?.maxCanvasPixels) && profile.maxCanvasPixels > 0
    ? profile.maxCanvasPixels
    : 3840 * 2160;
  const texLimit = Number.isFinite(maxTextureDimension2D) && maxTextureDimension2D > 0
    ? maxTextureDimension2D
    : Number.isFinite(profile?.maxTextureDimension2D) && profile.maxTextureDimension2D > 0
      ? profile.maxTextureDimension2D
      : 8192;

  const dprClamped = Math.min(Math.max(0.5, Number(rawDpr) || 1), maxDpr);
  const effectiveDpr = dprClamped * renderScale;
  let width = Math.max(1, Math.floor(cw * effectiveDpr));
  let height = Math.max(1, Math.floor(ch * effectiveDpr));

  let scaleFactor = 1;
  const area = width * height;
  if (area > maxPixels) {
    scaleFactor = Math.min(scaleFactor, Math.sqrt(maxPixels / area));
  }
  const maxDim = Math.max(width, height);
  if (maxDim > texLimit) {
    scaleFactor = Math.min(scaleFactor, texLimit / maxDim);
  }
  if (scaleFactor < 1) {
    width = Math.max(1, Math.floor(width * scaleFactor));
    height = Math.max(1, Math.floor(height * scaleFactor));
  }

  return { width, height, effectiveDpr: effectiveDpr * scaleFactor, scaleFactor };
}

/**
 * Return true if the supplied device or EngineDevice supports at least
 * `requiredSlots` storage buffers in the vertex stage.
 * @param {object | null | undefined} deviceOrEngine
 * @param {number} [requiredSlots=1]
 */
export function canUseVertexStorage(deviceOrEngine, requiredSlots = 1) {
  if (!deviceOrEngine) return false;
  const needed = Math.max(0, Number(requiredSlots) || 0);
  if (typeof deviceOrEngine.capabilities?.maxStorageBuffersInVertexStage === 'number') {
    return deviceOrEngine.capabilities.maxStorageBuffersInVertexStage >= needed;
  }
  if (typeof deviceOrEngine.limits?.maxStorageBuffersInVertexStage === 'number') {
    return deviceOrEngine.limits.maxStorageBuffersInVertexStage >= needed;
  }
  if (typeof deviceOrEngine.device?.limits?.maxStorageBuffersInVertexStage === 'number') {
    return deviceOrEngine.device.limits.maxStorageBuffersInVertexStage >= needed;
  }
  return false;
}
