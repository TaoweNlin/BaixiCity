/**
 * Low-level WebGPU buffer, texture, bind group, pass attachment, and pipeline helpers.
 */

import { shader, screenVtx } from './shader.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  MAP_READ: 0x0001,
  MAP_WRITE: 0x0002,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100,
  QUERY_RESOLVE: 0x0200,
};

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
};

export const FORMAT_BYTES_PER_PIXEL = Object.freeze({
  r8unorm: 1,
  r8snorm: 1,
  r8uint: 1,
  r8sint: 1,
  r16float: 2,
  r16uint: 2,
  r16sint: 2,
  rg8unorm: 2,
  rg8snorm: 2,
  r32float: 4,
  r32uint: 4,
  r32sint: 4,
  rg16float: 4,
  rg16uint: 4,
  rg16sint: 4,
  rgba8unorm: 4,
  'rgba8unorm-srgb': 4,
  bgra8unorm: 4,
  'bgra8unorm-srgb': 4,
  rgb10a2unorm: 4,
  rg11b10ufloat: 4,
  depth24plus: 4,
  'depth24plus-stencil8': 4,
  depth32float: 4,
  'depth32float-stencil8': 8,
  rg32float: 8,
  rgba16float: 8,
  rgba16uint: 8,
  rgba16sint: 8,
  rgba32float: 16,
  rgba32uint: 16,
  rgba32sint: 16,
});

/**
 * Estimate byte size of a texture allocation (including mip chain and array layers).
 * @param {number} width
 * @param {number} height
 * @param {string} format
 * @param {number} [layers=1]
 * @param {number} [levels=1]
 * @returns {number}
 */
export function estimateTextureBytes(width, height, format, layers = 1, levels = 1) {
  const bpp = FORMAT_BYTES_PER_PIXEL[format] ?? 4;
  const mipFactor = levels > 1 ? 4 / 3 : 1;
  return Math.round(Math.max(1, width) * Math.max(1, height) * Math.max(1, layers) * bpp * mipFactor);
}

/**
 * Allocate an immutable buffer initialized via mappedAtCreation.
 * @param {GPUDevice} device
 * @param {string} label
 * @param {ArrayBufferView} data
 * @param {number} usage
 * @returns {GPUBuffer}
 */
export function fixed(device, label, data, usage) {
  const size = Math.max(4, (data.byteLength + 3) & ~3);
  const buffer = device.createBuffer({ label, size, usage, mappedAtCreation: true });
  new Uint8Array(buffer.getMappedRange()).set(
    new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  );
  buffer.unmap();
  return buffer;
}

/**
 * Allocate a COPY_DST buffer for dynamic host uploads.
 * @param {GPUDevice} device
 * @param {string} label
 * @param {number} size
 * @param {number} [type=GPUBufferUsage.UNIFORM]
 * @returns {GPUBuffer}
 */
export function upload(device, label, size, type = USAGE_BUF.UNIFORM) {
  return device.createBuffer({
    label,
    size: Math.max(4, (size + 3) & ~3),
    usage: type | USAGE_BUF.COPY_DST,
  });
}

/**
 * Check if a resource looks like a GPUBuffer (works with both native and mock objects).
 */
function isBufferResource(resource) {
  if (!resource) return false;
  if (typeof GPUBuffer !== 'undefined' && resource instanceof GPUBuffer) return true;
  return (
    typeof resource === 'object' &&
    typeof resource.getMappedRange === 'function' &&
    typeof resource.unmap === 'function'
  );
}

/**
 * Create a GPUBindGroup from positional resources; null/undefined entries are skipped.
 * @param {GPUDevice} device
 * @param {GPUBindGroupLayout} layout
 * @param {Array<GPUBindingResource | GPUBuffer | null | undefined>} values
 * @param {string} [label='']
 * @returns {GPUBindGroup}
 */
export function set(device, layout, values, label = '') {
  const entries = [];
  for (let binding = 0; binding < values.length; binding += 1) {
    const resource = values[binding];
    if (resource == null) continue;
    entries.push({
      binding,
      resource: isBufferResource(resource) ? { buffer: resource } : resource,
    });
  }
  return device.createBindGroup({ label, layout, entries });
}

/**
 * Build a render pass color attachment descriptor.
 * Pass clearValue=null to preserve existing contents (loadOp: 'load').
 */
export function passColor(view, clearValue = [0, 0, 0, 0]) {
  return {
    view,
    loadOp: clearValue ? 'clear' : 'load',
    clearValue: clearValue || undefined,
    storeOp: 'store',
  };
}

/**
 * Build a render pass depth attachment descriptor (Reverse-Z default clearValue=0).
 * Pass value=null to preserve existing depth contents (depthLoadOp: 'load').
 */
export function passDepth(view, value = 0) {
  return {
    view,
    depthLoadOp: value === null ? 'load' : 'clear',
    depthClearValue: value === null ? undefined : value,
    depthStoreOp: 'store',
  };
}

/**
 * Dispatch compute workgroups covering (w, h) with tile size (x, y).
 */
export function dispatch(pass, w, h = 1, x = 8, y = x, z = 1) {
  pass.dispatchWorkgroups(Math.ceil(w / x), Math.ceil(h / y), z);
}

/**
 * Create a fullscreen triangle render pipeline with vertex entry 'screen' and fragment entry 'pixel'.
 */
export function triangle(device, label, code, format, layout = 'auto', opts = {}) {
  const module = shader(device, label, screenVtx + code);
  return device.createRenderPipeline({
    label,
    layout,
    vertex: { module, entryPoint: 'screen' },
    fragment: { module, entryPoint: 'pixel', targets: [{ format }] },
    ...opts,
  });
}

/**
 * Create a compute pipeline from WGSL source.
 */
export function kernel(device, label, code, entryPoint = 'work', layout = 'auto') {
  const module = shader(device, label, code);
  return device.createComputePipeline({
    label,
    layout,
    compute: { module, entryPoint },
  });
}

/**
 * Create a 2D or 2D-array GPU texture with sensible usage defaults.
 */
export function tex(
  device,
  label,
  width,
  height,
  format = 'rgba16float',
  {
    levels = 1,
    layers = 1,
    store = false,
    render = true,
    upload: allowUpload = false,
    copy = false,
    sample = true,
  } = {}
) {
  const usage =
    (render ? USAGE_TEX.RENDER_ATTACHMENT : 0) |
    (store ? USAGE_TEX.STORAGE_BINDING : 0) |
    (sample ? USAGE_TEX.TEXTURE_BINDING : 0) |
    (allowUpload ? USAGE_TEX.COPY_DST : 0) |
    (copy ? USAGE_TEX.COPY_SRC : 0);

  return device.createTexture({
    label,
    size: { width, height, depthOrArrayLayers: layers },
    format,
    mipLevelCount: levels,
    usage,
  });
}
