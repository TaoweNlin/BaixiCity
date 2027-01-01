// Point-normal triangle midpoint refinement and creased Catmull-Clark
// tensor-grid subdivision backed by the freestanding `stream` Wasm SIMD kernel.

const fail = message => {
  throw new RangeError('Subdivision: ' + message)
}

function validateWeight(value) {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    fail('crease weight must be within [0, 1]')
  }
  return value
}

/**
 * One point-normal refinement pass keeping the control mesh intact.
 * Every midpoint is shared by its two incident faces. A per-edge altitude
 * bound protects slivers, and locked rims / split charts remain exactly linear.
 */
export function subdivision(mesh, bulge) {
  if (!mesh || !mesh.positions || !mesh.normals || !mesh.uv || !mesh.indices || !mesh.locks || !mesh.materials) {
    fail('mesh is missing required attribute streams')
  }
  if (!Number.isFinite(bulge) || bulge < 0) {
    fail('invalid bulge limit')
  }
  const { positions: p, normals: ns, uv: st, indices: ix, hasUV, locks: fixed, triangles: m } = mesh
  const n = p.length / 3
  if (!Number.isInteger(n) || n < 3 || !Number.isInteger(m) || m < 1) {
    fail('invalid mesh dimensions')
  }

  const edges = new Map()
  const mid = new Uint32Array(ix.length)
  const limits = new Float32Array(ix.length).fill(bulge)
  const sourceFaces = new Uint32Array(m * 4)
  const materials = new Uint32Array(m * 4)
  const indices = new Uint32Array(m * 12)
  const distance = (a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])

  for (let f = 0; f < m; f++) {
    const j = f * 3
    const k = f * 12
    const a = ix[j]
    const b = ix[j + 1]
    const c = ix[j + 2]
    const x = a * 3
    const y = b * 3
    const z = c * 3
    const u = p[y] - p[x]
    const v = p[y + 1] - p[x + 1]
    const w = p[y + 2] - p[x + 2]
    const r = p[z] - p[x]
    const s = p[z + 1] - p[x + 1]
    const t = p[z + 2] - p[x + 2]
    const h = 0.09 * Math.hypot(v * t - w * s, w * r - u * t, u * s - v * r) /
      Math.max(1e-20, distance(x, y), distance(y, z), distance(z, x))

    for (let d = 0; d < 3; d++) {
      const i = ix[j + d]
      const l = ix[j + ((d + 1) % 3)]
      const key = Math.min(i, l) * n + Math.max(i, l)
      let id = edges.get(key)
      if (id === undefined) {
        id = edges.size
        edges.set(key, id)
      }
      mid[j + d] = n + id
      limits[id] = Math.min(limits[id], h)
    }

    const ab = mid[j]
    const bc = mid[j + 1]
    const ca = mid[j + 2]
    indices[k] = a; indices[k + 1] = ab; indices[k + 2] = ca
    indices[k + 3] = ab; indices[k + 4] = b; indices[k + 5] = bc
    indices[k + 6] = ca; indices[k + 7] = bc; indices[k + 8] = c
    indices[k + 9] = ab; indices[k + 10] = bc; indices[k + 11] = ca
    sourceFaces.fill(f, f * 4, f * 4 + 4)
    materials.fill(mesh.materials[f], f * 4, f * 4 + 4)
  }

  const count = n + edges.size
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  const sourceVertices = new Uint32Array(count)
  const sourcePairs = new Uint32Array(count * 2)
  const locks = new Uint8Array(count)

  positions.set(p)
  normals.set(ns)
  uv.set(st)
  locks.set(fixed)
  for (let i = 0; i < n; i++) {
    sourceVertices[i] = sourcePairs[2 * i] = sourcePairs[2 * i + 1] = i
  }

  let maxDisplacement = 0
  for (const [key, id] of edges) {
    const a = Math.floor(key / n)
    const b = key - a * n
    const k = n + id
    const i = 3 * a
    const j = 3 * b
    sourceVertices[k] = sourcePairs[k * 2] = a
    sourcePairs[k * 2 + 1] = b
    locks[k] = fixed[a] | fixed[b]

    const ax = ns[i], ay = ns[i + 1], az = ns[i + 2]
    const bx = ns[j], by = ns[j + 1], bz = ns[j + 2]
    const u = p[j] - p[i], v = p[j + 1] - p[i + 1], w = p[j + 2] - p[i + 2]
    const da = (u * ax + v * ay + w * az) / Math.max(1e-20, ax * ax + ay * ay + az * az)
    const db = (u * bx + v * by + w * bz) / Math.max(1e-20, bx * bx + by * by + bz * bz)
    const x = db * bx - da * ax
    const y = db * by - da * ay
    const z = db * bz - da * az
    const len = Math.hypot(x, y, z)
    const gain = locks[k] ? 0 : Math.min(0.125, limits[id] / Math.max(len, 1e-20))
    maxDisplacement = Math.max(maxDisplacement, gain * len)

    positions[k * 3] = (p[i] + p[j]) * 0.5 + x * gain
    positions[k * 3 + 1] = (p[i + 1] + p[j + 1]) * 0.5 + y * gain
    positions[k * 3 + 2] = (p[i + 2] + p[j + 2]) * 0.5 + z * gain

    const l = Math.hypot(ax + bx, ay + by, az + bz) || 1
    normals[k * 3] = (ax + bx) / l
    normals[k * 3 + 1] = (ay + by) / l
    normals[k * 3 + 2] = (az + bz) / l
    for (let d = 0; d < 2; d++) {
      uv[2 * k + d] = (st[2 * a + d] + st[2 * b + d]) * 0.5
    }
  }

  return {
    positions,
    normals,
    uv,
    hasUV,
    indices,
    materials,
    locks,
    sourceVertices,
    sourcePairs,
    sourceFaces,
    triangles: 4 * m,
    ratio: 4,
    maxOffset: maxDisplacement,
    error: maxDisplacement,
    remap: mesh.remap ? mesh.remap.slice() : Uint32Array.from({ length: n }, (_, idx) => idx),
  }
}

function isWasmBytes(value) {
  return value instanceof ArrayBuffer || ArrayBuffer.isView(value)
}

function extractSubdExports(source) {
  const exports = source?.exports ?? source?.instance?.exports ?? source
  if (exports && typeof exports.subd === 'function' && typeof exports.base === 'function' && exports.memory instanceof WebAssembly.Memory) {
    return exports
  }
  return null
}

async function resolveSubdKernel(source) {
  const direct = extractSubdExports(source)
  if (direct) return direct

  if (source && typeof source.get === 'function') {
    const handle = source.get('stream')
    const fromRuntime = extractSubdExports(handle)
    if (fromRuntime) return fromRuntime
    throw new Error('Subdivision: WasmRuntime does not have the "stream" kernel loaded')
  }

  if (source instanceof WebAssembly.Module) {
    const imports = WebAssembly.Module.imports(source)
    if (imports.length !== 0) {
      throw new Error(`Subdivision: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(source)
    const exports = extractSubdExports(instance)
    if (!exports) throw new Error('Subdivision: Wasm module is missing required subd/base/memory exports')
    return exports
  }

  if (isWasmBytes(source)) {
    const bytes = source instanceof ArrayBuffer
      ? source
      : new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
    const mod = await WebAssembly.compile(bytes)
    const imports = WebAssembly.Module.imports(mod)
    if (imports.length !== 0) {
      throw new Error(`Subdivision: Wasm module must have zero imports (got ${imports.length})`)
    }
    const instance = await WebAssembly.instantiate(mod)
    const exports = extractSubdExports(instance)
    if (!exports) throw new Error('Subdivision: Wasm module is missing required subd/base/memory exports')
    return exports
  }

  throw new TypeError('Subdivision: expected a WasmRuntime, WasmKernelHandle, WebAssembly.Module, or Wasm bytes')
}

/**
 * Create an instance-scoped Creased Catmull-Clark tensor-grid subdivider backed
 * by the `stream.wasm` `subd` SIMD kernel. Never mutates global singletons.
 */
export async function createCreasedSubdivider(wasmSource) {
  let kernel = await resolveSubdKernel(wasmSource)
  const counters = {
    cages: 0,
    vertices: 0,
    controls: 0,
    secondPass: 0,
    elapsedMs: 0,
    workspaceBytes: 0,
  }

  function ensureLive() {
    if (!kernel) throw new Error('Creased subdivider disposed')
  }

  function subdivide(rows, { columns = [], bands = [], loop = false, levels = 2 } = {}) {
    ensureLive()
    const start = performance.now()
    const h = rows?.length || 0
    const w = rows?.[0]?.length || 0
    if (!Number.isInteger(levels) || levels < 1 || levels > 3 || w < 3 || h < 3 || w * h > 16384 || rows.some(r => !r || r.length !== w)) {
      fail('invalid control cage dimensions')
    }
    if (columns.length > w || bands.length > h) {
      fail('crease array exceeds control cage dimensions')
    }

    const closed = loop ? 1 : 0
    const stride = 1 << levels
    const W = (w - 1 + closed) * stride + 1 - closed
    const H = (h - 1) * stride + 1
    const base = kernel.base()
    const size = W * H * 16
    const meta = base + 16 * w * h
    const bufA = meta + ((4 * (w + h) + 15) & ~15)
    const bufB = bufA + size
    const required = bufB + size

    if (required > 0x7fffffff) fail('subdivision workspace too large')
    const delta = required - kernel.memory.buffer.byteLength
    if (delta > 0) kernel.memory.grow(Math.ceil(delta / 65536))

    // Always acquire a fresh view after potential memory.grow().
    const dst = new Float32Array(kernel.memory.buffer)
    let p = base / 4
    for (const row of rows) {
      for (const v of row) {
        if (!v || !Number.isFinite(v[0] + v[1] + v[2])) {
          throw new TypeError('Subdivision: invalid control point coordinate')
        }
        dst[p++] = v[0]
        dst[p++] = v[1]
        dst[p++] = v[2]
        dst[p++] = 1.0
      }
    }
    for (let i = 0; i < w; i++) dst[p++] = validateWeight(columns[i] ?? 0)
    for (let i = 0; i < h; i++) dst[p++] = validateWeight(bands[i] ?? 0)

    const resultPtr = kernel.subd(base, bufA, bufB, meta, meta + 4 * w, w, h, levels, closed)
    if (resultPtr !== bufA && resultPtr !== bufB) {
      throw new Error('Subdivision: Wasm kernel execution failed')
    }

    // Read out detached JS arrays so callers never retain Wasm memory views.
    const out = new Float32Array(kernel.memory.buffer)
    const grid = new Array(H)
    p = resultPtr / 4
    for (let j = 0; j < H; j++) {
      const row = new Array(closed ? W + 1 : W)
      for (let i = 0; i < W; i++, p += 4) {
        row[i] = [out[p], out[p + 1], out[p + 2]]
      }
      if (closed) row[W] = row[0].slice()
      grid[j] = row
    }

    const elapsed = performance.now() - start
    counters.cages++
    counters.controls += w * h
    counters.vertices += W * H
    if (levels === 2) counters.secondPass++
    counters.elapsedMs += elapsed
    counters.workspaceBytes = Math.max(counters.workspaceBytes, required)
    return grid
  }

  /**
   * Generate a closed rounded rectangular prism cage around the Y axis and
   * subdivide it using creased Catmull-Clark rings.
   */
  function buildRoundedCage(width, depth, height, {
    round = 0.15,
    levels = 2,
    columnCrease = 0.21,
    bandCreases = [1, 0.659, 0.443, 1],
  } = {}) {
    ensureLive()
    const x = width * 0.5
    const z = depth * 0.5
    const r = Math.min(x * 0.92, z * 0.92, round)
    const s = Math.min(height * 0.34, r * 0.76)
    const contour = (y, k) => {
      const X = x - r * (1 - k)
      const Z = z - r * (1 - k)
      return [
        [-x + r, y, Z], [x - r, y, Z], [X, y, z - r], [X, y, -z + r],
        [x - r, y, -Z], [-x + r, y, -Z], [-X, y, -z + r], [-X, y, z - r],
      ]
    }
    const rows = [contour(0, 0.88), contour(s, 1), contour(height - s, 1), contour(height, 0.878)]
    const columns = new Array(8).fill(columnCrease)
    return subdivide(rows, { loop: true, levels, columns, bands: bandCreases })
  }

  return {
    subdivide,
    buildRoundedCage,
    stats: () => ({ ...counters, memoryBytes: kernel?.memory.buffer.byteLength ?? 0 }),
    dispose() {
      kernel = null
    },
  }
}
