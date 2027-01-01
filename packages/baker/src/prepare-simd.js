import { assembleBake } from './prepare.js'

const REQUIRED_EXPORTS = ['base', 'lanes', 'construct']

function extractBakeTreeExports(source) {
  const exports = source?.exports ?? source?.instance?.exports ?? source
  if (!exports || !(exports.memory instanceof WebAssembly.Memory)) return null
  for (const name of REQUIRED_EXPORTS) {
    if (typeof exports[name] !== 'function') return null
  }
  return exports
}

function isWasmBytes(value) {
  return value instanceof ArrayBuffer || ArrayBuffer.isView(value)
}

async function resolveBakeTreeKernel(wasmSource) {
  const direct = extractBakeTreeExports(wasmSource)
  if (direct) return direct

  if (wasmSource && typeof wasmSource.get === 'function') {
    const handle = wasmSource.get('bake-tree')
    const fromRuntime = extractBakeTreeExports(handle)
    if (fromRuntime) return fromRuntime
    throw new Error('Asset bake preparer: WasmRuntime does not have the "bake-tree" kernel loaded')
  }

  if (wasmSource instanceof WebAssembly.Module) {
    const imports = WebAssembly.Module.imports(wasmSource)
    if (imports.length !== 0) {
      throw new Error(`Asset bake preparer: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(wasmSource)
    const exports = extractBakeTreeExports(instance)
    if (!exports) throw new Error('Asset bake preparer: Wasm module is missing required exports')
    return exports
  }

  if (isWasmBytes(wasmSource)) {
    const bytes = wasmSource instanceof ArrayBuffer
      ? wasmSource
      : new Uint8Array(wasmSource.buffer, wasmSource.byteOffset, wasmSource.byteLength)
    const mod = await WebAssembly.compile(bytes)
    const imports = WebAssembly.Module.imports(mod)
    if (imports.length !== 0) {
      throw new Error(`Asset bake preparer: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(mod)
    const exports = extractBakeTreeExports(instance)
    if (!exports) throw new Error('Asset bake preparer: Wasm module is missing required exports')
    return exports
  }

  throw new TypeError('Asset bake preparer: expected a WasmRuntime, WasmKernelHandle, WebAssembly.Module, or Wasm bytes')
}

// One preparer owns one Wasm memory. Packet buffers are copied out of this
// arena and can be transferred while the next mesh is being processed.
export async function createBakePreparer(wasmSource) {
  let e = await resolveBakeTreeKernel(wasmSource)
  if (e.lanes() !== 4) {
    throw new Error('Asset bake preparer: expected the 4-lane SIMD bake-tree kernel')
  }
  let peak = 0
  let count = 0

  function hierarchy({ verts, ix, count: triangles }) {
    let cursor = e.base()
    const reserve = bytes => {
      const start = cursor
      cursor += Math.ceil(bytes / 16) * 16
      return start
    }
    const positions = reserve(verts.byteLength)
    const indices = reserve(ix.length * 4)
    const bounds = reserve(triangles * 32)
    const order = reserve(triangles * 4)
    const nodes = reserve((triangles * 2 - 1) * 32)
    if (cursor > 0x7fffffff) throw new RangeError('Asset bake hierarchy exceeds SIMD workspace')
    const extra = cursor - e.memory.buffer.byteLength
    if (extra > 0) e.memory.grow(Math.ceil(extra / 65536))
    const memory = e.memory.buffer
    new Float32Array(memory, positions, verts.length).set(verts)
    new Uint32Array(memory, indices, ix.length).set(ix)
    const depth = e.construct(positions, indices, triangles, bounds, order, nodes)
    const nodeCount = new Uint32Array(memory, nodes, 4)[3]
    peak = Math.max(peak, cursor)
    count++
    return {
      depth,
      nodes: new Uint32Array(memory, nodes, nodeCount * 8).slice(),
      order: new Uint32Array(memory, order, triangles).slice(),
    }
  }

  function prepareBake(low, high = low, options = {}) {
    if (!e) throw new Error('Asset bake preparer disposed')
    return assembleBake(low, high, options, hierarchy)
  }

  return {
    prepareBake,
    stats: () => ({
      simd: true,
      count,
      workspaceBytes: peak,
      memoryBytes: e?.memory.buffer.byteLength ?? 0,
    }),
    dispose() {
      e = null
    },
  }
}
