// Worker-friendly packet assembly and reference binned SAH BVH builder.
// No renderer imports, live object references, or shared buffers appear in
// returned packets. All four typed arrays can be transferred directly.
const BINS = 12
const LEAF_SIZE = 5
const length3 = Math.hypot

function fail(message) {
  throw new RangeError('Asset baker: ' + message)
}

function validateNumeric(a, n, key, isIndex = false) {
  if (!a || !ArrayBuffer.isView(a) || a.length !== n) fail(key + ' has the wrong length')
  for (let i = 0; i < n; i++) {
    const v = a[i]
    if (isIndex ? (!Number.isInteger(v) || v < 0 || v > 4294967295) : !Number.isFinite(Math.fround(v))) {
      fail(key + ' contains an invalid value')
    }
  }
  return a
}

function normalizeTriangleMesh(input, low) {
  const p = input?.positions
  const n = p?.length / 3
  if (!Number.isSafeInteger(n) || n < 3) fail('expected finite XYZ positions')
  validateNumeric(p, n * 3, 'positions')
  const ix = input.indices ?? Uint32Array.from({ length: n }, (_, i) => i)
  const count = ix.length / 3
  if (!Number.isSafeInteger(count) || count < 1 || count >= 0x10000000) fail('expected whole triangles')
  validateNumeric(ix, 3 * count, 'indices', true)
  for (const i of ix) {
    if (i >= n) fail('index out of range')
  }
  if (input.materials) validateNumeric(input.materials, count, 'materials', true)
  if (input.normals) validateNumeric(input.normals, n * 3, 'normals')
  if (input.colors) validateNumeric(input.colors, n * 3, 'colors')
  if (low) {
    if (input.uv) validateNumeric(input.uv, n * 2, 'uv')
    if (input.cage) validateNumeric(input.cage, n * 3, 'cage')
    if (input.tangents) validateNumeric(input.tangents, n * 4, 'tangents')
  }

  const verts = new Float32Array(n * 8)
  let ax = Infinity, ay = Infinity, az = Infinity
  let bx = -Infinity, by = -Infinity, bz = -Infinity
  for (let v = 0; v < n; v++) {
    const k = v * 8
    const j = v * 3
    const x = (verts[k] = p[j])
    const y = (verts[k + 1] = p[j + 1])
    const z = (verts[k + 2] = p[j + 2])
    ax = Math.min(ax, x); ay = Math.min(ay, y); az = Math.min(az, z)
    bx = Math.max(bx, x); by = Math.max(by, y); bz = Math.max(bz, z)
  }

  // Missing normals use area-weighted faces. Imported hard edges remain
  // separate because the basis is accumulated by vertex index.
  if (!input.normals) {
    for (let j = 0; j < ix.length; j += 3) {
      const a = ix[j] * 8
      const b = ix[j + 1] * 8
      const c = ix[j + 2] * 8
      const u = verts[b] - verts[a], v = verts[b + 1] - verts[a + 1], w = verts[b + 2] - verts[a + 2]
      const x = verts[c] - verts[a], y = verts[c + 1] - verts[a + 1], z = verts[c + 2] - verts[a + 2]
      const nx = v * z - w * y
      const ny = w * x - u * z
      const nz = u * y - v * x
      for (let i = j; i < j + 3; i++) {
        const at = ix[i] * 8
        verts[at + 4] += nx
        verts[at + 5] += ny
        verts[at + 6] += nz
      }
    }
  }

  for (let v = 0; v < n; v++) {
    const k = v * 8 + 4
    const j = v * 3
    const x = input.normals?.[j] ?? verts[k]
    const y = input.normals?.[j + 1] ?? verts[k + 1]
    const z = input.normals?.[j + 2] ?? verts[k + 2]
    const len = length3(x, y, z)
    if (len > 1e-20) {
      verts[k] = x / len
      verts[k + 1] = y / len
      verts[k + 2] = z / len
    } else {
      // Preserve degenerate faces with a finite fallback basis.
      verts[k] = 0
      verts[k + 1] = 1
      verts[k + 2] = 0
    }
  }

  return {
    verts,
    ix,
    count,
    extent: length3(bx - ax, by - ay, bz - az),
    magnitude: Math.max(Math.abs(ax), Math.abs(bx), Math.abs(ay), Math.abs(by), Math.abs(az), Math.abs(bz)),
  }
}

function buildCharts(input, mesh) {
  const { verts, ix } = mesh
  const chart = new Float32Array(ix.length * 16)
  const ids = new Uint32Array(chart.buffer)
  const { tangents, cage, materials, uv } = input
  for (let j = 0; j < ix.length; j += 3) {
    // When a tangent stream is omitted, compute the triangle UV gradient
    // and Gram-Schmidt project it against each corner normal.
    let tx = 0, ty = 0, tz = 0
    let hx = 0, hy = 0, hz = 0
    if (!tangents && uv) {
      const p = ix[j], q = ix[j + 1], r = ix[j + 2]
      const u = uv[q * 2] - uv[p * 2], v = uv[q * 2 + 1] - uv[p * 2 + 1]
      const s = uv[r * 2] - uv[p * 2], t = uv[r * 2 + 1] - uv[p * 2 + 1]
      const det = u * t - v * s
      if (Math.abs(det) > 1e-16) {
        const a = p * 8, b = q * 8, c = r * 8
        const x = verts[b] - verts[a], y = verts[b + 1] - verts[a + 1], z = verts[b + 2] - verts[a + 2]
        const dx = verts[c] - verts[a], dy = verts[c + 1] - verts[a + 1], dz = verts[c + 2] - verts[a + 2]
        tx = (x * t - dx * v) / det; ty = (y * t - dy * v) / det; tz = (z * t - dz * v) / det
        hx = (dx * u - x * s) / det; hy = (dy * u - y * s) / det; hz = (dz * u - z * s) / det
      }
    }
    for (let i = j; i < j + 3; i++) {
      const v = ix[i]
      const k = 16 * i
      const a = v * 8
      const nx = verts[a + 4], ny = verts[a + 5], nz = verts[a + 6]
      for (let c = 0; c < 3; c++) {
        chart[k + c] = verts[a + c]
        chart[k + 4 + c] = verts[a + 4 + c]
        chart[k + 12 + c] = cage ? cage[3 * v + c] : verts[a + c]
      }
      ids[k + 3] = materials?.[j / 3] ?? 0
      chart[k + 15] = +!!cage
      let x = tangents?.[v * 4] ?? tx
      let y = tangents?.[v * 4 + 1] ?? ty
      let z = tangents?.[v * 4 + 2] ?? tz
      const d = x * nx + y * ny + z * nz
      x -= nx * d; y -= ny * d; z -= nz * d
      let len = length3(x, y, z)
      if (!(len > 1e-12)) {
        if (Math.abs(ny) < 0.9) { x = nz; y = 0; z = -nx } else { x = 0; y = -nz; z = ny }
        len = length3(x, y, z)
      }
      const sign = tangents?.[v * 4 + 3] ?? ((ny * z - nz * y) * hx + (nz * x - nx * z) * hy + (nx * y - ny * x) * hz)
      chart[k + 7] = sign < 0 ? -1 : 1
      // Keep the serialized tangent canonical for mirrored UVs as well.
      chart[k + 8] = x === 0 ? 0 : x / len
      chart[k + 9] = y === 0 ? 0 : y / len
      chart[k + 10] = z === 0 ? 0 : z / len
    }
  }
  return chart
}

function mergeBox(box, at, src, k) {
  box[at] = Math.min(box[at], src[k]); box[at + 3] = Math.max(box[at + 3], src[k + 3])
  box[at + 1] = Math.min(box[at + 1], src[k + 1]); box[at + 4] = Math.max(box[at + 4], src[k + 4])
  box[at + 2] = Math.min(box[at + 2], src[k + 2]); box[at + 5] = Math.max(box[at + 5], src[k + 5])
}

function surfaceArea(p, i) {
  const x = p[i + 3] - p[i]
  const y = p[i + 4] - p[i + 1]
  const z = p[i + 5] - p[i + 2]
  return x * y + y * z + z * x
}

function resetBoxes(p, n) {
  for (let i = 0; i < 6 * n; i += 6) {
    p[i] = p[i + 1] = p[i + 2] = Infinity
    p[i + 3] = p[i + 4] = p[i + 5] = -Infinity
  }
}

// Binned surface area heuristic. Preorder layout includes an escape index
// so a ray never needs a stack and deep or coincident meshes cannot overflow.
function buildSAHBVH(mesh) {
  const { count, ix, verts } = mesh
  const bounds = new Float32Array(count * 6)
  const order = new Uint32Array(count)
  const raw = new Uint32Array((count * 2 - 1) * 8)
  const f32 = new Float32Array(raw.buffer)
  for (let i = 0; i < count; i++) {
    const a = ix[i * 3] * 8
    const b = ix[i * 3 + 1] * 8
    const c = ix[i * 3 + 2] * 8
    order[i] = i
    for (let k = 0; k < 3; k++) {
      bounds[6 * i + k] = Math.min(verts[a + k], verts[b + k], verts[c + k])
      bounds[6 * i + 3 + k] = Math.max(verts[a + k], verts[b + k], verts[c + k])
    }
  }
  const histogram = new Uint32Array(BINS)
  const bucket = new Float64Array(BINS * 6)
  const cost = new Float64Array(BINS)
  const acc = new Float64Array(6)
  const centres = new Float64Array(6)
  let used = 0
  let depth = 0

  function build(first, end, level) {
    const id = used++
    const at = id * 8
    const length = end - first
    depth = Math.max(depth, level)
    resetBoxes(acc, 1)
    resetBoxes(centres, 1)
    for (let i = first; i < end; i++) {
      const k = order[i] * 6
      mergeBox(acc, 0, bounds, k)
      for (let j = 0; j < 3; j++) {
        const mid = bounds[k + j] + bounds[k + 3 + j]
        centres[j] = Math.min(centres[j], mid)
        centres[j + 3] = Math.max(centres[j + 3], mid)
      }
    }
    for (let j = 0; j < 3; j++) {
      f32[at + j] = acc[j]
      f32[at + j + 4] = acc[j + 3]
    }
    if (length <= LEAF_SIZE) {
      raw[at + 7] = (length << 28) | first
    } else {
      let axis = -1
      let best = Infinity
      let split = 0
      let start = 0
      let scale = 0
      if (level < 32) {
        for (let j = 0; j < 3; j++) {
          const min = centres[j]
          const span = centres[j + 3] - min
          if (span <= 0) continue
          const mul = BINS / span
          resetBoxes(bucket, BINS)
          histogram.fill(0)
          for (let i = first; i < end; i++) {
            const k = order[i] * 6
            const b = Math.min(BINS - 1, Math.floor((bounds[k + j] + bounds[k + 3 + j] - min) * mul))
            histogram[b]++
            mergeBox(bucket, b * 6, bounds, k)
          }
          let n = 0
          resetBoxes(acc, 1)
          for (let i = BINS - 1; i > 0; i--) {
            mergeBox(acc, 0, bucket, i * 6)
            n += histogram[i]
            cost[i] = n ? surfaceArea(acc, 0) * n : Infinity
          }
          resetBoxes(acc, 1)
          n = 0
          for (let i = 0; i < BINS - 1; i++) {
            mergeBox(acc, 0, bucket, i * 6)
            n += histogram[i]
            const score = n ? surfaceArea(acc, 0) * n + cost[i + 1] : Infinity
            if (score < best) { best = score; axis = j; split = i + 1; start = min; scale = mul }
          }
        }
      }
      let middle = first
      if (axis >= 0) {
        for (let i = first; i < end; i++) {
          const k = order[i] * 6 + axis
          if ((bounds[k] + bounds[k + 3] - start) * scale >= split) continue
          const tmp = order[i]
          order[i] = order[middle]
          order[middle++] = tmp
        }
      }
      if (middle === first || middle === end) middle = first + (length >> 1)
      build(first, middle, level + 1)
      build(middle, end, level + 1)
    }
    raw[at + 3] = used
  }

  build(0, count, 1)
  return { nodes: raw.slice(0, used * 8), order, depth }
}

function orderedFaces(mesh, input, palette, order) {
  const { count, ix } = mesh
  const faces = new Uint32Array(count * 8)
  const rgb = new Float32Array(faces.buffer)
  const colors = input.colors
  for (let i = 0; i < count; i++) {
    const src = order[i]
    const k = i * 8
    const a = ix[3 * src]
    const b = ix[3 * src + 1]
    const c = ix[3 * src + 2]
    const mat = input.materials?.[src] ?? 0
    faces[k] = a; faces[k + 1] = b; faces[k + 2] = c; faces[k + 3] = mat; faces[k + 7] = src
    for (let j = 0; j < 3; j++) {
      const tone = palette?.[mat * 3 + j] ?? (colors ? 1 : 0.52)
      const tint = colors ? (colors[a * 3 + j] + colors[b * 3 + j] + colors[c * 3 + j]) / 3 : 1
      rgb[k + 4 + j] = Math.min(1, Math.max(0, tone * tint))
    }
  }
  return faces
}

// The SIMD worker imports only packet assembly. Its bundle carries no copy
// of the JS reference tree builder.
export function assembleBake(low, high, options, build) {
  const lod = normalizeTriangleMesh(low, true)
  const source = high === low ? lod : normalizeTriangleMesh(high, false)
  const { palette } = options
  if (palette) {
    if (palette.length % 3) fail('expected a linear RGB palette')
    validateNumeric(palette, palette.length, 'palette')
  }
  const extent = Math.max(lod.extent, source.extent, 1e-6)
  const value = (key, fallback) => {
    const v = options[key] ?? fallback
    if (!(v > 0 && Number.isFinite(Math.fround(v)))) fail('invalid ' + key)
    return v
  }
  const bias = value('bias', Math.max(1e-8, extent * 0.000006, source.magnitude * 3e-7))
  const projectionMax = value('projectionMax', Math.max(0.036 * extent, 8 * bias))
  const aoRadius = value('aoRadius', Math.max(0.142 * extent, 16 * bias))
  const thicknessMax = value('thicknessMax', Math.max(0.271 * extent, 16 * bias))
  const { nodes, order, depth } = build(source)
  const faces = orderedFaces(source, high, palette, order)
  return {
    nodes,
    faces,
    vertices: source.verts,
    low: buildCharts(low, lod),
    triangleCount: lod.count,
    highCount: source.count,
    depth,
    extent,
    projectionMax,
    aoRadius,
    thicknessMax,
    bias,
    matchMaterials: !!options.matchMaterials,
  }
}

export function prepareBake(low, high = low, options = {}) {
  return assembleBake(low, high, options, buildSAHBVH)
}
