import { subdivision } from './subdivision.js'

// Compiled levels never borrow WebAssembly memory. Returned TypedArrays are
// detached and transferable so the same compiler can immediately process the
// next asset or run inside a Worker.
const F = Float32Array
const U = Uint32Array
const fail = message => {
  throw new RangeError('Mesh compiler: ' + message)
}
const cos = degrees => Math.cos(degrees * Math.PI / 180)

function finite(value, name, max = Infinity) {
  if (!Number.isFinite(value) || value < 0 || value > max) fail('invalid ' + name)
  return value
}

function sequence(length) {
  const ids = new U(length)
  for (let i = 0; i < length; i++) ids[i] = i
  return ids
}

function copyFiniteFloat32(input, length, name) {
  if (!(input instanceof F) || input.length !== length) fail('invalid ' + name)
  for (let i = 0; i < length; i++) {
    if (!Number.isFinite(input[i])) fail('nonfinite ' + name)
  }
  return new F(input)
}

function normalizeSourceMesh(mesh) {
  if (!mesh || typeof mesh !== 'object') fail('expected mesh object')
  const n = mesh.positions?.length / 3
  const m = (mesh.indices?.length ?? n) / 3
  if (!Number.isInteger(n) || n < 3 || !Number.isInteger(m) || m < 1 || n * 200 + m * 216 > 0x74000000) {
    fail('invalid mesh size')
  }
  const positions = copyFiniteFloat32(mesh.positions, n * 3, 'positions')
  const normals = mesh.normals == null ? new F(3 * n) : copyFiniteFloat32(mesh.normals, n * 3, 'normals')
  const uv = mesh.uv == null ? new F(2 * n) : copyFiniteFloat32(mesh.uv, n * 2, 'uv')
  if (mesh.indices != null && !(mesh.indices instanceof U || mesh.indices instanceof Uint16Array)) {
    fail('invalid indices')
  }
  const indices = mesh.indices == null ? sequence(n) : new U(mesh.indices)
  for (let i = 0; i < indices.length; i++) {
    if (indices[i] >= n) fail('index out of bounds')
  }
  const mat = mesh.materials
  if (mat != null && (!(mat instanceof U || mat instanceof Uint16Array || mat instanceof Uint8Array) || mat.length !== m)) {
    fail('invalid materials')
  }
  const locks = new Uint8Array(n)
  if (mesh.locks != null) {
    if (!ArrayBuffer.isView(mesh.locks) || mesh.locks.length !== n) fail('invalid locks')
    for (let i = 0; i < n; i++) locks[i] = mesh.locks[i] ? 1 : 0
  }
  return {
    positions,
    indices,
    normals,
    uv,
    hasUV: mesh.uv != null && mesh.hasUV !== false,
    materials: mat ? new U(mat) : new U(m),
    sourceVertices: sequence(n),
    sourceFaces: sequence(m),
    remap: sequence(n),
    locks,
    triangles: m,
    ratio: 1,
    error: 0,
    maxOffset: 0,
  }
}

function allocateArena(exports, sizes) {
  let cursor = exports.base()
  const addresses = sizes.map(size => {
    const at = cursor
    cursor += Math.ceil(size / 16) * 16
    return at
  })
  if (cursor > 0x7fffffff) fail('workspace too large')
  const delta = cursor - exports.memory.buffer.byteLength
  if (delta > 0) exports.memory.grow(Math.ceil(delta / 65536))
  return { addresses, buffer: exports.memory.buffer, bytes: cursor }
}

// Retain topology and source face ordering from the kernel. A forward remap
// allows transferring arbitrary attributes in either direction.
function compactLevel(base, count, ids, index, error, maxOffset) {
  const remap = new U(ids.length)
  let n = 0
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === i) remap[i] = n++
  }
  const positions = new F(n * 3)
  const normals = new F(n * 3)
  const uv = new F(n * 2)
  const locks = new Uint8Array(n)
  const sourceVertices = new U(n)
  const sourceFaces = new U(count)
  const materials = new U(count)
  const indices = new U(count * 3)

  for (let i = 0; i < ids.length; i++) {
    if (ids[i] !== i) {
      remap[i] = remap[ids[i]]
      continue
    }
    const j = remap[i]
    sourceVertices[j] = i
    locks[j] = base.locks[i]
    for (let d = 0; d < 3; d++) {
      positions[3 * j + d] = base.positions[3 * i + d]
      normals[3 * j + d] = base.normals[3 * i + d]
    }
    uv[2 * j] = base.uv[2 * i]
    uv[2 * j + 1] = base.uv[2 * i + 1]
  }

  for (let i = 0, j = 0; i < base.triangles; i++) {
    if (index[i * 3] !== 0xffffffff) {
      sourceFaces[j] = i
      materials[j] = base.materials[i]
      for (let d = 0; d < 3; d++) indices[3 * j + d] = remap[index[3 * i + d]]
      j++
    }
  }

  return {
    positions,
    indices,
    normals,
    uv,
    hasUV: base.hasUV,
    materials,
    locks,
    sourceVertices,
    sourceFaces,
    remap,
    triangles: count,
    ratio: count / base.triangles,
    error,
    maxOffset,
  }
}

function generateFrames(exports, level, distance) {
  const { positions, indices, uv, normals, triangles, hasUV } = level
  const n = positions.length / 3
  const { addresses: [p, i, t, a, b, c, w], buffer, bytes } = allocateArena(exports, [
    n * 12,
    indices.byteLength,
    hasUV ? n * 8 : 0,
    n * 12,
    n * 16,
    n * 12,
    n * 48,
  ])
  new F(buffer, p, n * 3).set(positions)
  new U(buffer, i, indices.length).set(indices)
  if (hasUV) new F(buffer, t, n * 2).set(uv)
  const basis = new F(buffer, a, n * 3)
  basis.set(normals)
  exports.frames(n, triangles, p, i, hasUV ? t : 0, a, b, c, distance, w)
  normals.set(basis)
  level.tangents = new F(buffer, b, n * 4).slice()
  level.cage = new F(buffer, c, n * 3).slice()
  return bytes
}

function compileMesh(exports, mesh, options) {
  const start = performance.now()
  const {
    ratios = [1, 0.76, 0.48],
    error = 0.01,
    cage = 0.003,
    maxOffset = Math.max(error * 8, 0.05),
    hardAngle = 46,
    maxTurn = 42,
    subdivide = 0,
    maxBulge = cage * 0.75,
  } = options

  finite(error, 'error')
  finite(cage, 'cage')
  finite(maxOffset, 'maxOffset')
  finite(hardAngle, 'hardAngle', 180)
  finite(maxTurn, 'maxTurn', 89.99)
  finite(maxBulge, 'maxBulge')
  if (subdivide !== 1 && subdivide !== 0) fail('subdivide must be 0 or 1')

  const targets = [1]
  for (const f of ratios) {
    if (f === 1 && targets.length === 1) continue
    if (!Number.isFinite(f) || f <= 0 || f >= targets[targets.length - 1]) {
      fail('ratios must decrease from 1')
    }
    targets.push(f)
  }

  const top = normalizeSourceMesh(mesh)
  const levels = [top]
  const n = top.positions.length / 3
  const m = top.triangles
  const { addresses: [p, i, v, t, h, k, r, s, w], buffer, bytes } = allocateArena(exports, [
    12 * n,
    12 * m,
    mesh.normals ? 12 * n : 0,
    top.hasUV ? 8 * n : 0,
    mesh.materials ? 4 * m : 0,
    4 * n,
    4 * n,
    7 * 8,
    exports.required(n, m),
  ])

  const index = new U(buffer, i, m * 3)
  const locks = new U(buffer, k, n)
  const ids = new U(buffer, r, n)
  const info = new Float64Array(buffer, s, 7)

  new F(buffer, p, n * 3).set(top.positions)
  if (mesh.normals) new F(buffer, v, n * 3).set(top.normals)
  if (top.hasUV) new F(buffer, t, n * 2).set(top.uv)
  if (mesh.materials) new U(buffer, h, m).set(top.materials)
  index.set(top.indices)
  locks.set(top.locks)

  exports.begin(
    n,
    m,
    p,
    mesh.normals ? v : 0,
    top.hasUV ? t : 0,
    i,
    mesh.materials ? h : 0,
    k,
    w,
    cos(hardAngle),
    cos(maxTurn),
    +(mesh.indices == null),
  )
  exports.snapshot(r, s)

  let protectedCount = 0
  let stopped = false
  for (let j = 0; j < n; j++) {
    top.locks[j] = locks[ids[j]]
    if (top.locks[j]) protectedCount++
  }

  const init = performance.now()
  let last = m
  for (let j = 1; j < targets.length; j++) {
    const target = Math.ceil(m * targets[j])
    if (!stopped && last >= target + 2) {
      last = exports.reduce(target, error, maxOffset)
      stopped = last >= target + 2
      exports.snapshot(r, s)
    }
    levels.push(compactLevel(top, last, ids, index, info[0], info[1]))
  }

  const reduced = performance.now()
  const maxError = info[0]
  const achievedOffset = info[1]
  const rounds = info[2]
  const collapses = info[3]
  const welded = info[4]
  const attempts = info[5]
  const rejected = info[6]

  let workspaceBytes = bytes
  for (const level of levels) {
    workspaceBytes = Math.max(workspaceBytes, generateFrames(exports, level, cage))
  }

  const high = subdivide ? subdivision(top, maxBulge) : top
  if (high !== top) {
    workspaceBytes = Math.max(workspaceBytes, generateFrames(exports, high, cage))
  }

  const outputTriangles = levels[levels.length - 1].triangles
  const stats = {
    simd: exports.lanes() === 4,
    vertices: n,
    triangles: m,
    inputTriangles: m,
    outputTriangles,
    maxError,
    maxOffset: achievedOffset,
    protected: protectedCount,
    rounds,
    collapses,
    welded,
    attempts,
    rejected,
    workspaceBytes,
    memoryBytes: exports.memory.buffer.byteLength,
    setupMs: init - start,
    qemMs: reduced - init,
    elapsedMs: performance.now() - start,
  }
  return { levels, high, stats }
}

const REQUIRED_EXPORTS = ['lanes', 'base', 'required', 'begin', 'reduce', 'snapshot', 'frames']

function extractKernelExports(source) {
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

async function resolveCompilerKernel(wasmSource) {
  const direct = extractKernelExports(wasmSource)
  if (direct) return direct

  if (wasmSource && typeof wasmSource.get === 'function') {
    const handle = wasmSource.get('mesh-compiler')
    const fromRuntime = extractKernelExports(handle)
    if (fromRuntime) return fromRuntime
    throw new Error('Mesh compiler: WasmRuntime does not have the "mesh-compiler" kernel loaded')
  }

  if (wasmSource instanceof WebAssembly.Module) {
    const imports = WebAssembly.Module.imports(wasmSource)
    if (imports.length !== 0) {
      throw new Error(`Mesh compiler: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(wasmSource)
    const exports = extractKernelExports(instance)
    if (!exports) throw new Error('Mesh compiler: Wasm module is missing required exports')
    return exports
  }

  if (isWasmBytes(wasmSource)) {
    const bytes = wasmSource instanceof ArrayBuffer
      ? wasmSource
      : new Uint8Array(wasmSource.buffer, wasmSource.byteOffset, wasmSource.byteLength)
    const mod = await WebAssembly.compile(bytes)
    const imports = WebAssembly.Module.imports(mod)
    if (imports.length !== 0) {
      throw new Error(`Mesh compiler: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(mod)
    const exports = extractKernelExports(instance)
    if (!exports) throw new Error('Mesh compiler: Wasm module is missing required exports')
    return exports
  }

  throw new TypeError('Mesh compiler: expected a WasmRuntime, WasmKernelHandle, WebAssembly.Module, or Wasm bytes')
}

/**
 * Create a QEM mesh compiler + TBN/cage generator backed by `mesh-compiler.wasm`.
 * Accepts a `WasmRuntime` (with `'mesh-compiler'` loaded), a `WasmKernelHandle`,
 * a compiled `WebAssembly.Module`, or raw `.wasm` bytes.
 */
export async function createMeshCompiler(wasmSource) {
  let kernel = await resolveCompilerKernel(wasmSource)

  function compile(mesh, options = {}) {
    if (!kernel) throw new Error('Mesh compiler disposed')
    return compileMesh(kernel, mesh, options)
  }

  function highSurface(mesh, options = {}) {
    return compile(mesh, { ...options, ratios: [1], subdivide: 1 }).high
  }

  function computeFrames(mesh, distance = 0.003) {
    if (!kernel) throw new Error('Mesh compiler disposed')
    finite(distance, 'cage')
    const level = normalizeSourceMesh(mesh)
    const bytes = generateFrames(kernel, level, distance)
    return {
      normals: level.normals,
      tangents: level.tangents,
      cage: level.cage,
      workspaceBytes: bytes,
    }
  }

  return {
    compile,
    highSurface,
    computeFrames,
    dispose() {
      kernel = null
    },
  }
}
