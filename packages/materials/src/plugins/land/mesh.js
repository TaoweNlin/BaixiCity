import * as T from 'three'
import { limit, noise, ramp } from './field.js'

export class LandMesh {
  constructor() {
    this.positions = []
    this.normals = []
    this.colors = []
    this.uv = []
    this.finish = []
    this.index = []
  }
  get vertices() {
    return this.positions.length / 3
  }
  get triangles() {
    return this.index.length / 3
  }
  add(x, y, z, nx, ny, nz, u, v, c, a = 1, b = 0, k = 0, f = 0.5) {
    const i = this.vertices
    this.positions.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.uv.push(u, v)
    this.colors.push(c.r, c.g, c.b)
    this.finish.push(a, b, k, f)
    return i
  }
  geometry(name) {
    const g = new T.BufferGeometry()
    g.name = name
    for (const [tag, data, channels] of [
      ['position', this.positions, 3],
      ['normal', this.normals, 3],
      ['color', this.colors, 3],
      ['uv', this.uv, 2],
      ['finish', this.finish, 4]
    ]) {
      g.setAttribute(tag, new T.Float32BufferAttribute(data, channels))
    }
    g.setIndex(this.index)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

// Quadtree leaves use a shared integer lattice. Every coarse edge gathers
// the finer neighbour's breakpoints, including explicit tile boundaries.
// No skirts, vertical walls, or T-junctions along mixed-LOD tile seams.
export function triangulate(field, options = {}) {
  const { w, d, seed } = field
  const { lod = 0, tile = [0, 0, 1, 1] } = options
  const [tx, tz, col, row] = tile
  if (!tile.every(Number.isInteger) || tx < 0 || tx >= col || tz < 0 || tz >= row || col > 32 || row > 32) {
    throw Error('Invalid island tile')
  }
  const base = Math.max(0.937, Math.max(w, d) / 164)
  const sx = 8 * Math.ceil(w / (col * 8 * base))
  const sz = 8 * Math.ceil(d / (row * 8 * base))
  const startX = tx * sx
  const startZ = tz * sz
  const fullX = sx * col
  const fullZ = sz * row
  const dx = w / fullX
  const dz = d / fullZ
  const left = w * (tx / col - 0.5)
  const right = w * ((tx + 1) / col - 0.5)
  const front = d * (tz / row - 0.5)
  const end = d * ((tz + 1) / row - 0.5)
  const X = (i) => w * ((i + startX) / fullX - 0.5)
  const Z = (j) => d * ((j + startZ) / fullZ - 0.5)
  const table = new Float32Array((sx + 1) * (sz + 1))
  table.fill(NaN)
  const addr = (i, j) => i + (sx + 1) * j

  function value(i, j) {
    if (i < 0 || j < 0 || i > sx || j > sz) return Math.fround(field.height(X(i), Z(j)))
    const k = addr(i, j)
    if (!Number.isFinite(table[k])) table[k] = field.height(X(i), Z(j))
    return table[k]
  }

  const marked = new Uint8Array(table.length)
  const cells = []
  const minStep = [1, 2, 2][lod]
  const tolerance = [0.251, 0.506, 0.81][lod]

  function visit(x, z, size) {
    const a = value(x, z)
    const b = value(x + size, z)
    const c = value(x + size, z + size)
    const e = value(x, z + size)
    const half = size >> 1
    const m = size > 1 ? value(x + half, z + half) : (a + b + c + e) * 0.25
    const hi = Math.max(a, b, c, e, m)
    const lo = Math.min(a, b, c, e, m)
    const boundary = (x === 0 && tx > 0) || (x + size === sx && tx < col - 1) || (z === 0 && tz > 0) || (z + size === sz && tz < row - 1)
    if (hi < -0.577 && !boundary) return
    const err = Math.abs(m - (a + b + c + e) * 0.25)
    const coast = hi > -0.57 && lo < 1.57
    const refine = size > minStep && (size >= 4 * minStep || boundary || coast || err > tolerance || hi - lo > size * dx * 0.913)
    if (refine) {
      visit(x, z, half)
      visit(x + half, z, half)
      visit(x, z + half, half)
      visit(x + half, z + half, half)
      return
    }
    for (const k of [addr(x, z), addr(x + size, z), addr(x + size, z + size), addr(x, z + size)]) marked[k] = 1
    cells.push({ x, z, size, a, b, c, e, start: 0, count: 0 })
  }

  for (let z = 0; z < sz; z += 8) for (let x = 0; x < sx; x += 8) visit(x, z, 8)
  if (tx > 0) for (let j = 0; j <= sz; j++) marked[addr(0, j)] = 1
  if (tx < col - 1) for (let j = 0; j <= sz; j++) marked[addr(sx, j)] = 1
  if (tz > 0) for (let i = 0; i <= sx; i++) marked[addr(i, 0)] = 1
  if (tz < row - 1) for (let i = 0; i <= sx; i++) marked[addr(i, sz)] = 1

  const source = new LandMesh()
  const mapped = new Int32Array(table.length).fill(-1)
  const lookup = new Int32Array(sx * sz).fill(-1)
  const tint = new T.Color()
  const rock = new T.Color(0x808081)
  const grass = new T.Color(0x6f9947)
  const woodland = new T.Color(0x23533d)
  let peak = -Infinity

  function corner(i, j) {
    const k = addr(i, j)
    if (mapped[k] !== -1) return mapped[k]
    const x = X(i)
    const z = Z(j)
    const y = value(i, j)
    const a = value(i - 1, j)
    const b = value(i + 1, j)
    const c = value(i, j - 1)
    const e = value(i, j + 1)
    const sw = value(i - 1, j + 1)
    const nw = value(i - 1, j - 1)
    const se = value(i + 1, j + 1)
    const ne = value(i + 1, j - 1)
    const blend = ramp(0.53, 4.25, y) * 0.36
    const ux = ((0.5 * (a - b) + 0.25 * (sw + nw - se - ne)) * (1 - blend) + (value(i - 2, j) - value(i + 2, j)) * blend * 0.5) / (2 * dx)
    const uz = ((0.5 * (c - e) + 0.25 * (nw + ne - sw - se)) * (1 - blend) + (value(i, j - 2) - value(i, j + 2)) * blend * 0.5) / (2 * dz)
    const scale = 1 / Math.sqrt(ux * ux + uz * uz + 1.0)
    const concavity = Math.max(0.0, 0.25 * (a + b + c + e) - y)
    const ridge = 0.25 * (value(i - 3, j) + value(i + 3, j) + value(i, j - 3) + value(i, j + 3)) - y
    const ao = limit(0.981 - 0.19 * concavity - 0.093 * Math.max(0.0, ridge), 0.457, 0.996)
    const canopy = field.canopy(x, z, y, scale)
    const variation = noise(x * 0.061, z * 0.061, seed + 88)
    tint.copy(rock).lerp(grass, limit((scale - 0.482) * 2.91)).lerp(woodland, canopy * 0.743)
    if (y < 0.81) tint.copy(rock).multiplyScalar(0.746)
    peak = Math.max(peak, y)
    return (mapped[k] = source.add(x, y, z, ux * scale, scale, uz * scale, x, z, tint, ao, canopy, 0, variation))
  }

  let index = source.index
  const perimeter = []
  for (let id = 0; id < cells.length; id++) {
    const cell = cells[id]
    const { x, z, size, a, b, c, e } = cell
    cell.start = index.length
    perimeter.length = 0
    for (let j = 0; j < size; j++) if (marked[addr(x, z + j)]) perimeter.push(corner(x, z + j))
    for (let j = 0; j < size; j++) if (marked[addr(x + j, z + size)]) perimeter.push(corner(x + j, z + size))
    for (let j = 0; j < size; j++) if (marked[addr(x + size, z + size - j)]) perimeter.push(corner(x + size, z + size - j))
    for (let j = 0; j < size; j++) if (marked[addr(x + size - j, z)]) perimeter.push(corner(x + size - j, z))
    const n = perimeter.length
    if (n === 4) {
      const [p, q, r, s] = perimeter
      if (Math.abs(a - c) < Math.abs(e - b)) index.push(p, q, r, p, r, s)
      else index.push(p, q, s, q, r, s)
    } else {
      const middle = corner(x + (size >> 1), z + (size >> 1))
      for (let j = 0; j < n; j++) index.push(middle, perimeter[j], perimeter[(j + 1) % n])
    }
    cell.count = index.length - cell.start
    for (let j = 0; j < size; j++) lookup.fill(id, (z + j) * sx + x, (z + j) * sx + x + size)
  }

  let p = source.positions
  let n = source.normals
  function query(x, z, out) {
    const i = limit(Math.floor((x - left) / dx), 0, sx - 1)
    const j = limit(Math.floor((z - front) / dz), 0, sz - 1)
    const cell = cells[lookup[j * sx + i]]
    if (cell) {
      for (let t = cell.start; t < cell.start + cell.count; t += 3) {
        const a = index[t] * 3
        const b = index[t + 1] * 3
        const c = index[t + 2] * 3
        const ax = p[a] - p[c]
        const az = p[a + 2] - p[c + 2]
        const bx = p[b] - p[c]
        const bz = p[b + 2] - p[c + 2]
        const ox = x - p[c]
        const oz = z - p[c + 2]
        const det = ax * bz - az * bx
        const u = (ox * bz - oz * bx) / det
        const v = (ax * oz - az * ox) / det
        const w = 1.0 - u - v
        if (Math.min(u, v, w) < -0.00001) continue
        if (out) {
          out.set(
            n[a] * u + n[b] * v + n[c] * w,
            n[a + 1] * u + n[b + 1] * v + n[c + 1] * w,
            n[a + 2] * u + n[b + 2] * v + n[c + 2] * w
          ).normalize()
        }
        return p[a + 1] * u + p[b + 1] * v + p[c + 1] * w
      }
    }
    if (out) {
      const u = (field.height(x - dx, z) - field.height(x + dx, z)) / (2 * dx)
      const v = (field.height(x, z - dz) - field.height(x, z + dz)) / (2 * dz)
      out.set(u, 1, v).normalize()
    }
    return field.height(x, z)
  }

  function commit(geometry) {
    p = geometry.attributes.position.array
    n = geometry.attributes.normal.array
    index = geometry.index.array
    for (const key of ['positions', 'normals', 'colors', 'uv', 'finish', 'index']) source[key].length = 0
  }

  return {
    source, query, commit, peak, field, triangles: source.triangles, vertices: source.vertices,
    tile, bounds: { left, right, front, end }, step: [dx, dz], lod,
    owns(x, z) {
      return x >= left && x < right && z >= front && z < end
    }
  }
}
