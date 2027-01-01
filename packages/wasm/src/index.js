/**
 * @arcforge2/wasm — Browser- and Node-safe zero-import Wasm SIMD runtime.
 * Level 0 package: depends only on @arcforge2/types.
 *
 * Strictly zero `node:*` imports so this package can be bundled directly into
 * offline single-HTML WebGPU builds.
 */

import { validateWasmKernelSpec } from '@arcforge2/types';

const WASM_PAGE_BYTES = 65536;
const COMPONENT_GETTERS = ['getX', 'getY', 'getZ', 'getW'];

/**
 * Normalize a BufferSource into a Uint8Array view without copying when possible.
 * @param {BufferSource} source
 * @returns {Uint8Array}
 */
export function toUint8Array(source) {
  if (source instanceof Uint8Array) return source;
  if (ArrayBuffer.isView(source)) {
    return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
  }
  if (source instanceof ArrayBuffer) {
    return new Uint8Array(source);
  }
  throw new TypeError('Wasm kernel bytes must be an ArrayBuffer or ArrayBufferView');
}

/**
 * Compute lowercase hex SHA-256 via Web Crypto (available in Node >= 22 and browsers).
 * @param {BufferSource} source
 * @returns {Promise<string>}
 */
export async function sha256Hex(source) {
  const bytes = toUint8Array(source);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i++) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Assert that a compiled WebAssembly.Module has zero external imports.
 * @param {WebAssembly.Module} module
 * @param {string} [id]
 */
export function assertZeroImports(module, id = 'kernel') {
  const imports = WebAssembly.Module.imports(module);
  if (imports.length > 0) {
    const names = imports.map((entry) => `${entry.module}.${entry.name}`).join(', ');
    throw new Error(`Wasm kernel "${id}" must have zero imports, found: ${names}`);
  }
}

/**
 * Build synchronized typed-array views over a WebAssembly.Memory buffer.
 * @param {ArrayBuffer} buffer
 */
function createViews(buffer) {
  return {
    buffer,
    f32: new Float32Array(buffer),
    u32: new Uint32Array(buffer),
    i32: new Int32Array(buffer),
    u8: new Uint8Array(buffer),
    i16: new Int16Array(buffer),
    u16: new Uint16Array(buffer),
  };
}

/**
 * Create a safe handle wrapping a single instantiated freestanding Wasm kernel.
 * Automatically rebinds typed-array views whenever `memory.grow()` detaches the old buffer.
 *
 * @param {string} id
 * @param {WebAssembly.Module} module
 * @param {WebAssembly.Instance} instance
 * @param {number} byteLength
 * @param {string} sha256
 * @returns {import('@arcforge2/types').WasmKernelHandle}
 */
function createKernelHandle(id, module, instance, byteLength, sha256) {
  const exports = /** @type {WebAssembly.Exports & { memory?: WebAssembly.Memory; base?: () => number }} */ (
    instance.exports
  );
  const memory = exports.memory;
  const baseOffset = typeof exports.base === 'function' ? Number(exports.base()) : 0;

  let disposed = false;
  let cachedViews = memory ? createViews(memory.buffer) : null;

  function assertAlive() {
    if (disposed) throw new Error(`Wasm kernel "${id}" has been disposed`);
  }

  function refreshViews() {
    assertAlive();
    if (!memory) {
      throw new Error(`Wasm kernel "${id}" does not export linear memory`);
    }
    if (!cachedViews || cachedViews.buffer !== memory.buffer) {
      cachedViews = createViews(memory.buffer);
    }
    return cachedViews;
  }

  return {
    id,
    sha256,
    byteLength,
    module,
    instance,
    exports,
    baseOffset,

    memoryByteLength() {
      if (disposed || !memory) return 0;
      return memory.buffer.byteLength;
    },

    ensureCapacity(requiredBytes) {
      assertAlive();
      if (!memory) {
        throw new Error(`Wasm kernel "${id}" does not export linear memory`);
      }
      if (!Number.isFinite(requiredBytes) || requiredBytes < 0) {
        throw new RangeError(`Invalid requiredBytes for kernel "${id}": ${requiredBytes}`);
      }
      const totalNeeded = Math.ceil(requiredBytes);
      const deficit = totalNeeded - memory.buffer.byteLength;
      let grew = false;
      if (deficit > 0) {
        const pages = Math.ceil(deficit / WASM_PAGE_BYTES);
        memory.grow(pages);
        grew = true;
      }
      const views = refreshViews();
      return { ...views, grew };
    },

    views() {
      return refreshViews();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      cachedViews = null;
    },
  };
}

/**
 * Create a WasmRuntime managing zero-import freestanding C++17 SIMD kernels.
 *
 * @param {{ verifySha256?: boolean }} [options]
 * @returns {import('@arcforge2/types').WasmRuntime}
 */
export function createWasmRuntime(options = {}) {
  const verifySha256 = options.verifySha256 !== false;
  /** @type {Map<string, import('@arcforge2/types').WasmKernelHandle>} */
  const kernels = new Map();
  let disposed = false;

  return {
    async load(spec) {
      if (disposed) throw new Error('WasmRuntime has been disposed');
      const check = validateWasmKernelSpec(spec);
      if (!check.valid) {
        throw new Error(`Invalid WasmKernelSpec: ${check.errors.join('; ')}`);
      }

      const bytes = toUint8Array(spec.bytes);
      const actualSha256 = (verifySha256 || spec.expectedSha256)
        ? await sha256Hex(bytes)
        : '';

      if (spec.expectedSha256 && actualSha256 !== spec.expectedSha256.toLowerCase()) {
        throw new Error(
          `Wasm kernel "${spec.id}" SHA-256 mismatch: expected ${spec.expectedSha256}, got ${actualSha256}`,
        );
      }

      const module = await WebAssembly.compile(bytes);
      assertZeroImports(module, spec.id);

      const instance = await WebAssembly.instantiate(module, {});
      const prev = kernels.get(spec.id);
      if (prev) prev.dispose();

      const handle = createKernelHandle(spec.id, module, instance, bytes.byteLength, actualSha256);
      kernels.set(spec.id, handle);
      return handle;
    },

    get(id) {
      if (disposed) return undefined;
      return kernels.get(id);
    },

    totalMemoryBytes() {
      if (disposed) return 0;
      let total = 0;
      for (const handle of kernels.values()) {
        total += handle.memoryByteLength();
      }
      return total;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      for (const handle of kernels.values()) {
        handle.dispose();
      }
      kernels.clear();
    },
  };
}

/**
 * Create a decoupled adapter around `stream.wasm` exports.
 * Replaces legacy hardcoded `installFusion`, `installSubdivision`,
 * `mirrorCoordinates`, and `stampVehicle` coupling with caller-supplied hooks.
 *
 * @param {import('@arcforge2/types').WasmKernelHandle} handle
 * @param {{
 *   packPostProcessors?: Array<(heap: Float32Array, headFloatOffset: number, geometry: any, strideFloats: number) => void>;
 *   onBindExports?: (exports: Record<string, unknown>) => void;
 * }} [options]
 */
export function createStreamKernelAdapter(handle, options = {}) {
  if (!handle || handle.id !== 'stream' && !handle.exports?.streams) {
    throw new TypeError('createStreamKernelAdapter requires a valid stream WasmKernelHandle');
  }
  const e = /** @type {Record<string, any>} */ (handle.exports);
  const at = handle.baseOffset;
  const packPostProcessors = Array.isArray(options.packPostProcessors)
    ? [...options.packPostProcessors]
    : [];

  if (typeof options.onBindExports === 'function') {
    options.onBindExports(e);
  }

  let head = at;
  let views = handle.views();

  function reset(sizeBytes) {
    views = handle.ensureCapacity(at + sizeBytes);
    head = at;
  }

  /**
   * @param {ArrayLike<number>} arr
   */
  function copyF32(arr) {
    const aligned = (head + 3) & ~3;
    head = aligned;
    views.f32.set(arr, head >> 2);
    head += arr.length * 4;
    return aligned;
  }

  /**
   * @param {any} attr
   * @param {number} count
   * @param {number} [expectedSize]
   */
  function copyAttribute(attr, count, expectedSize = 0) {
    if (!attr || count !== attr.count) return 0;
    if (!expectedSize && attr.itemSize > 4) return 0;
    if (expectedSize && attr.itemSize !== expectedSize) return 0;

    if (!attr.isInterleavedBufferAttribute && !attr.normalized && !attr.isFloat16BufferAttribute) {
      return copyF32(attr.array);
    }

    const p = head;
    if (attr.normalized && !attr.isInterleavedBufferAttribute && !attr.isFloat16BufferAttribute) {
      const a = attr.array;
      const tag = a instanceof Uint8Array ? 1
        : a instanceof Int8Array ? 2
          : a instanceof Uint16Array ? 3
            : a instanceof Int16Array ? 4 : 0;
      if (tag) {
        head += a.length * 4;
        views.u8.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), head);
        e.expand(p, a.length, tag);
        return p;
      }
    }

    let k = head >> 2;
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < attr.itemSize; j++) {
        views.f32[k++] = attr[COMPONENT_GETTERS[j]](i);
      }
    }
    head = k << 2;
    return p;
  }

  return {
    handle,
    size: () => handle.memoryByteLength(),

    /**
     * Pack vertex attributes into the interleaved stream layout.
     * Callers MUST copy the returned Uint8Array view before the next adapter call.
     *
     * @param {{ name?: string; attributes: Record<string, any> }} geometry
     * @param {{ auxAttribute?: string; uvAttribute?: string; spanAttribute?: string }} [layout]
     */
    pack(geometry, layout = {}) {
      const a = geometry.attributes;
      if (!a?.position) {
        throw new Error(`Missing position attribute${geometry.name ? ` on "${geometry.name}"` : ''}`);
      }
      const n = a.position.count;
      const extraAttr = layout.auxAttribute ? a[layout.auxAttribute] : undefined;
      const uvAttr = layout.uvAttribute ? (a[layout.uvAttribute] ?? a.uv) : a.uv;
      const spanAttr = layout.spanAttribute ? a[layout.spanAttribute] : undefined;
      const bound = extraAttr ? (spanAttr ? 128 : 112) : 80;

      reset(n * bound + 256);

      const pos = copyAttribute(a.position, n, 3);
      const normal = copyAttribute(a.normal, n, 3);
      const uv = copyAttribute(uvAttr, n, 2);
      const color = copyAttribute(a.color, n);
      const aux = copyAttribute(extraAttr, n);
      const span = spanAttr ? copyAttribute(spanAttr, n, 4) : 0;
      if (!pos) throw new Error('Failed to pack 3D position attribute');

      const meta = e.streams(
        head,
        n,
        pos,
        normal,
        uv,
        color,
        a.color?.itemSize || 0,
        aux,
        extraAttr?.itemSize || 0,
        span,
      );

      for (const hook of packPostProcessors) {
        hook(views.f32, head >> 2, geometry, 8);
      }

      return new Uint8Array(views.buffer, head, n * (32 + meta * 4));
    },

    /**
     * Remap packed vertices to corner order via stream.wasm `corners()`.
     */
    corners(packed, n, channels, ids, preserve = false) {
      if (!ids.length || !(ids instanceof Uint32Array) || packed.buffer !== views.buffer ||
          packed.byteLength !== n * (32 + 4 * channels)) {
        throw new Error('Invalid source buffer for corner mapping');
      }
      const src = packed.byteOffset;
      const dst = src + packed.byteLength;
      const vertices = ids.length + (preserve ? n : 0);
      const length = vertices * (32 + 4 * channels);
      reset(dst + length + ids.byteLength - at);
      views.u8.set(new Uint8Array(ids.buffer, ids.byteOffset, ids.byteLength), dst + length);
      if (e.corners(dst, src, n, channels, dst + length, ids.length, +preserve) !== vertices) {
        throw new Error('Corner vertex map out of range');
      }
      return new Uint8Array(views.buffer, dst, length);
    },

    /**
     * Deduplicate packed vertices in place using stream.wasm `compact()`.
     */
    compact(packed, source, n, channels) {
      const slots = 2 ** Math.ceil(Math.log2(n * 1.56));
      if (n < 512 || packed.buffer !== views.buffer || at + 4 * (n + slots) > packed.byteOffset) {
        return undefined;
      }
      const unique = e.compact(packed.byteOffset, n, channels, at, slots);
      if (unique === n) return undefined;
      const table = new Uint32Array(views.buffer, at, n);
      const Index = unique > 65535 ? Uint32Array : Uint16Array;
      const index = new Index(source?.length ?? n);
      if (source) {
        for (let i = 0; i < index.length; i++) index[i] = table[source[i]];
      } else {
        index.set(table);
      }
      return { data: packed.subarray(0, unique * (32 + 4 * channels)), index, unique };
    },

    /**
     * Pack instance matrices, optional colors, and local bounds.
     */
    instances(matrices, colors, count, bound) {
      reset(count * (20 + 19) * 4 + 256);
      const m = copyF32(matrices.subarray(0, count * 16));
      const c = colors ? copyF32(colors.subarray(0, count * 3)) : 0;
      const p = copyF32(bound);
      e.instances(head, m, c, count, p);
      return new Float32Array(views.buffer, head, 20 * count);
    },

    /**
     * Frustum-cull bounding spheres/boxes via SIMD visibility kernel.
     */
    visibility(ranges, planes, out) {
      if (ranges.length % 16 || planes.length !== 24 || out.length < ranges.length / 16) {
        throw new Error('Invalid SIMD visibility input length');
      }
      const n = ranges.length / 16;
      reset(ranges.byteLength + planes.byteLength + n + 16);
      const r = copyF32(ranges);
      const p = copyF32(planes);
      const count = e.visibility(r, n, p, head);
      out.set(new Uint8Array(views.buffer, head, n));
      return count;
    },

    addPackPostProcessor(fn) {
      if (typeof fn !== 'function') throw new TypeError('packPostProcessor must be a function');
      packPostProcessors.push(fn);
      return () => {
        const idx = packPostProcessors.indexOf(fn);
        if (idx >= 0) packPostProcessors.splice(idx, 1);
      };
    },
  };
}
