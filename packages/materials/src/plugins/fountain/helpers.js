import * as T from 'three'

export const PI = Math.PI
export const TAU = PI * 2
const Y_AXIS = new T.Vector3(0, 1, 0)

export function seeded(seed) {
  let state = (seed ?? 1) >>> 0
  const rng = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)]
  return rng
}

function copyInput(value) {
  if (!value || typeof value !== 'object' || value.isTexture) return value
  if (typeof value.clone === 'function') return value.clone()
  if (Array.isArray(value)) return value.map(copyInput)
  if (ArrayBuffer.isView(value) && value.slice) return value.slice()
  return value
}

export class NativeSurface extends T.Material {
  constructor(options = {}) {
    super()
    this.nativeSurface = true
    this.forceSinglePass = true
    this.uniforms = {}
    Object.assign(this, options)
  }
  copy(source) {
    super.copy(source)
    this.uniforms = {}
    for (const [key, entry] of Object.entries(source.uniforms)) {
      this.uniforms[key] = { ...entry, value: copyInput(entry.value) }
    }
    return this
  }
}

const tube = new T.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.223,
  metalness: 0.12,
  emissive: 0xffd9c3,
  emissiveIntensity: 0.42
})
tube.name = 'fountain.neon'
export const glowTube = () => tube

const defaultMaterials = new Map()
function stockMaterial(kind) {
  if (!defaultMaterials.has(kind)) {
    const isBrass = kind === 'brass'
    const isMetal = kind === 'metal'
    const isGlass = kind === 'glass'
    const isLit = kind === 'lit'
    const isCeramic = kind === 'ceramic'
    const m = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: isGlass ? 0.12 : isBrass ? 0.28 : isMetal ? 0.34 : isCeramic ? 0.26 : 0.65,
      metalness: isBrass ? 0.9 : isMetal ? 0.8 : 0.05,
      transparent: isGlass,
      opacity: isGlass ? 0.45 : 1,
      emissive: isLit ? 0xffffff : 0x000000,
      emissiveIntensity: isLit ? 0.75 : 0
    })
    m.name = 'fountain.' + kind
    defaultMaterials.set(kind, m)
  }
  return defaultMaterials.get(kind)
}

const defaultGeos = {
  box: new T.BoxGeometry(1, 1, 1),
  plane: new T.PlaneGeometry(1, 1),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 24)
}

const _v = new T.Vector3()
const _s = new T.Vector3()
const _q = new T.Quaternion()
const _e = new T.Euler()
const xform = (x, y, z, a = 0) => new T.Matrix4().makeRotationY(a).setPosition(x, y, z)

export class DefaultBuild {
  constructor(root = new T.Group(), parent = null, xf = new T.Matrix4()) {
    this.root = root
    this.xf = xf
    this.batches = parent?.batches || new Map()
    this.boxes = parent?.boxes || []
    this.points = parent?.points || []
    this.yaw = 0
  }
  at(x = 0, y = 0, z = 0, a = 0) {
    const b = new DefaultBuild(this.root, this, this.xf.clone().multiply(xform(x, y, z, a)))
    b.yaw = this.yaw + a
    return b
  }
  put(shape, x, y, z, w, h, d, tint, kind = 'solid', rx = 0, ry = 0, rz = 0) {
    const mat = typeof kind === 'string' ? stockMaterial(kind) : kind
    const geo = typeof shape === 'string' ? defaultGeos[shape] : shape
    const k = geo.id + ':' + mat.id
    let b = this.batches.get(k)
    if (!b) {
      b = { geo, mat, m: [], c: [] }
      this.batches.set(k, b)
    }
    const rotate = rx?.isQuaternion ? rx : _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ'))
    const mx = new T.Matrix4().compose(_v.set(x, y, z), rotate, _s.set(w, h, d)).premultiply(this.xf)
    b.m.push(mx)
    b.c.push(tint ?? 0xffffff)
    return this
  }
  box(x, y, z, w, h, d, tint, kind, ry = 0, rz = 0, rx = 0) {
    return this.put('box', x, y, z, w, h, d, tint, kind, rx, ry, rz)
  }
  rod(x, y, z, r, h, c, mat = 'coat', rx = 0, rz = 0, round = false) {
    return this.put(round ? 'drum' : 'rod', x, y, z, 2 * r, h, 2 * r, c, mat, rx, 0, rz)
  }
  line(a, b, r, c, kind = 'coat', square = false) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a))
    const l = d.length()
    if (l < 0.001) return this
    const q = new T.Quaternion().setFromUnitVectors(Y_AXIS, d.normalize())
    return this.put(square ? 'box' : 'rod', (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5, 2 * r, l, 2 * r, c, kind, q)
  }
  solid(x, z, w, d, h = 3, y = 0, id = 'body', yaw = 0) {
    const p = _v.set(x, y, z).applyMatrix4(this.xf)
    this.boxes.push({ x: p.x, y: p.y, z: p.z, w, h, d, yaw: yaw + this.yaw, id })
    return this
  }
  anchor(name, x, y, z, yaw = 0, extra = {}) {
    const p = _v.set(x, y, z).applyMatrix4(this.xf)
    this.points.push({ name, x: p.x, y: p.y, z: p.z, yaw: this.yaw + yaw, ...extra })
    return this
  }
  finish({ shadows = true, name = '' } = {}) {
    if (name) this.root.name = name
    const cc = new T.Color()
    for (const b of this.batches.values()) {
      const mesh = new T.InstancedMesh(b.geo, b.mat, b.m.length)
      const fast = b.mat.isMeshBasicMaterial || b.mat.nativeSurface
      mesh.receiveShadow = shadows && !fast
      mesh.castShadow = shadows && !fast && b.mat.name !== 'fountain.glass'
      mesh.name = 'batch/' + (b.mat.name || b.mat.type)
      for (let i = 0; i < b.m.length; i++) {
        mesh.setMatrixAt(i, b.m[i])
        mesh.setColorAt(i, cc.set(b.c[i]))
      }
      mesh.computeBoundingSphere()
      this.root.add(mesh)
    }
    this.batches.clear()
    this.root.userData.colliders = this.boxes
    this.root.userData.anchors = this.points
    return { root: this.root, colliders: this.boxes, anchors: this.points }
  }
}

export function disposeBuilt(group) {
  group.traverse((m) => {
    if (m.isInstancedMesh) m.dispose()
  })
  group.removeFromParent()
}

export function block(b, id, x, y, z, w, h, d, mask = 7, color = 0x263758, yaw = 0) {
  b.solid(x, z, w, d, h, y, id, yaw)
  const c = b.boxes.at(-1)
  c.mask = mask
  c.albedo = color
}

const formLibrary = new Map()
function model(key, draw) {
  if (formLibrary.has(key)) return formLibrary.get(key)
  const positions = []
  const normals = []
  const uv = []
  const ix = []
  const first = new T.Vector3()
  const second = new T.Vector3()
  const n = new T.Vector3()
  function face(points, direction, tex, smoothed) {
    first.set(...points[1]).sub(n.set(...points[0]))
    second.set(...points[2]).sub(n)
    n.crossVectors(first, second).normalize()
    const reverse = n.x * direction[0] + n.y * direction[1] + n.z * direction[2] < 0
    if (reverse) n.negate()
    const base = positions.length / 3
    for (let j = 0; j < points.length; j++) {
      positions.push(...points[j])
      if (smoothed) normals.push(...smoothed[j])
      else normals.push(n.x, n.y, n.z)
      uv.push(...(tex?.[j] ?? [[0, 0], [1, 0], [1, 1], [0, 1]][j]))
      if (j > 1) {
        if (reverse) ix.push(base, base + j, base + j - 1)
        else ix.push(base, base + j - 1, base + j)
      }
    }
  }
  draw(face)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.name = 'fountain.form.' + key
  g.computeBoundingBox()
  g.computeBoundingSphere()
  formLibrary.set(key, g)
  return g
}

function circle(n) {
  return Array.from({ length: n }, (_, j) => {
    const t = (j * TAU) / n
    const x = Math.sin(t)
    const z = Math.cos(t)
    return [x * 0.5, z * 0.5, x, z]
  })
}

function shell(face, path, inner = 0, cap = true) {
  const n = path.length
  const s = [0]
  for (let j = 0; j < n; j++) {
    const a = path[j]
    const b = path[(j + 1) % n]
    s.push(s[j] + Math.hypot(a[0] - b[0], a[1] - b[1]))
  }
  const point = (a, y, r) => [a[0] * r, y, a[1] * r]
  const unit = (a, k) => [a[2] * k, 0, a[3] * k]
  const tex = (a, r) => [0.5 + r * a[0], 0.5 + r * a[1]]
  for (let j = 0; j < n; j++) {
    const a = path[j]
    const b = path[(j + 1) % n]
    const u = s[j] / s[n]
    const v = s[j + 1] / s[n]
    for (const k of inner ? [1, -1] : [1]) {
      const r = k === 1 ? 1 : inner
      face(
        [point(a, -0.5, r), point(b, -0.5, r), point(b, 0.5, r), point(a, 0.5, r)],
        unit(a, k),
        [[u, 0], [v, 0], [v, 1], [u, 1]],
        [unit(a, k), unit(b, k), unit(b, k), unit(a, k)]
      )
    }
    if (cap) {
      for (const k of [-1, 1]) {
        const y = k * 0.5
        if (inner) {
          face(
            [point(a, y, 1), point(b, y, 1), point(b, y, inner), point(a, y, inner)],
            [0, k, 0],
            [tex(a, 1), tex(b, 1), tex(b, inner), tex(a, inner)]
          )
        } else {
          face([[0, y, 0], point(a, y, 1), point(b, y, 1)], [0, k, 0], [[0.5, 0.5], tex(a, 1), tex(b, 1)])
        }
      }
    }
  }
}

export function annulus(lod, ratio = 0.813, cap = true) {
  const steps = [48, 24, 16][lod]
  return model('annulus.' + [steps, ratio, +cap], (f) => shell(f, circle(steps), ratio, cap))
}

export function disc(lod, cap = true) {
  const steps = [36, 20, 12][lod]
  return model('disc.' + [steps, +cap], (f) => shell(f, circle(steps), 0, cap))
}

export function lantern(key, rows, sides = 8) {
  return model('lantern.' + [key, sides], (face) => {
    const path = Array.from({ length: sides }, (_, i) => {
      const angle = ((i + 0.5) * TAU) / sides
      const half = 0.5 / Math.cos(PI / sides)
      return [Math.sin(angle) * half, Math.cos(angle) * half]
    })
    const at = (p, row) => [p[0] * row[1], row[0] - 0.5, p[1] * row[1]]
    for (let t = 1; t < rows.length; t++) {
      for (let j = 0; j < sides; j++) {
        const a = path[j]
        const b = path[(j + 1) % sides]
        const lo = rows[t - 1]
        const hi = rows[t]
        face(
          [at(a, lo), at(b, lo), at(b, hi), at(a, hi)],
          [a[0] + b[0], 0, a[1] + b[1]],
          [[j / sides, lo[0]], [(j + 1) / sides, lo[0]], [(j + 1) / sides, hi[0]], [j / sides, hi[0]]]
        )
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < sides; i++) {
        const line = sign > 0 ? rows.at(-1) : rows[0]
        const a = path[i]
        const b = path[(i + 1) % sides]
        face([[0, line[0] - 0.5, 0], at(a, line), at(b, line)], [0, sign, 0])
      }
    }
  })
}

export const ring = (b, l, x, y, z, w, h, d, t, m = 'metal', ratio = 0.813, cap = true) =>
  b.put(annulus(l, ratio, cap), x, y, z, w, h, d, t, m)
export const drum = (b, l, x, y, z, w, h, d, t, m = 'metal') =>
  b.put(disc(l), x, y, z, w, h, d, t, m)

const patchCache = new Map()
export function patch(name, n, m, pos, direction) {
  const key = name + '.' + n + '.' + m
  if (patchCache.has(key)) return patchCache.get(key)
  const vertices = []
  const indices = []
  const uv = []
  const A = new T.Vector3()
  const B = new T.Vector3()
  const C = new T.Vector3()
  const normal = new T.Vector3()
  const along = new Float32Array(m + 1)
  for (let j = 0; j <= n; j++) {
    let cross = 0
    for (let k = 0; k <= m; k++) {
      const v = j / n
      const u = k / m
      const point = pos(u, v)
      const index = vertices.length / 3
      if (j) {
        A.fromArray(vertices, 3 * (index - m - 1))
        along[k] += A.distanceTo(B.set(...point))
      }
      if (k) {
        A.fromArray(vertices, 3 * (index - 1))
        cross += A.distanceTo(B.set(...point))
      }
      vertices.push(...point)
      uv.push(cross, along[k])
      if (j && k) {
        const a = index - m - 2
        const b = a + 1
        const c = index
        const d = index - 1
        A.fromArray(vertices, 3 * a)
        B.fromArray(vertices, 3 * b)
        C.fromArray(vertices, 3 * d)
        normal.crossVectors(B.sub(A), C.sub(A))
        const aim = typeof direction === 'function' ? direction(u, v) : direction
        if (normal.dot(B.set(...aim)) >= 0) indices.push(a, b, c, a, c, d)
        else indices.push(a, c, b, a, d, c)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  g.name = 'fountain.patch.' + key
  patchCache.set(key, g)
  return g
}

const cylinderCache = new Map()
export function defaultProfiles(draft, lod) {
  const list = Array.from(draft.batches.values())
  for (const row of list) {
    if (row.geo.type !== 'CylinderGeometry') continue
    const n = row.geo.parameters.radialSegments
    const count = row.m.length
    if (!lod && count < 12) continue
    let write = 0
    for (let j = 0; j < count; j++) {
      const m = row.m[j]
      const v = m.elements
      const diameter = Math.max(Math.hypot(v[0], v[1], v[2]), Math.hypot(v[8], v[9], v[10]))
      const sectors = lod === 2 ? (diameter < 0.9 ? 4 : 10) :
        lod === 1 ? (diameter < 0.461 ? 4 : diameter < 1 ? 6 : 12) :
          diameter < 0.128 ? 5 : diameter < 0.282 ? 6 : n
      if (sectors >= n) {
        row.m[write] = m
        row.c[write++] = row.c[j]
        continue
      }
      if (!cylinderCache.has(sectors)) {
        const g = new T.CylinderGeometry(0.5, 0.5, 1, sectors)
        g.name = 'fountain.cyl.' + sectors
        cylinderCache.set(sectors, g)
      }
      const g = cylinderCache.get(sectors)
      const key = g.id + ':' + row.mat.id
      let batch = draft.batches.get(key)
      if (!batch) {
        batch = { geo: g, mat: row.mat, c: [], m: [] }
        draft.batches.set(key, batch)
      }
      batch.m.push(m)
      batch.c.push(row.c[j])
    }
    row.m.length = write
    row.c.length = write
    if (write === 0) draft.batches.delete(row.geo.id + ':' + row.mat.id)
  }
}

export function disposeFountainHelpers() {
  for (const g of formLibrary.values()) g.dispose()
  formLibrary.clear()
  for (const g of patchCache.values()) g.dispose()
  patchCache.clear()
  for (const g of cylinderCache.values()) g.dispose()
  cylinderCache.clear()
  for (const m of defaultMaterials.values()) m.dispose()
  defaultMaterials.clear()
  for (const g of Object.values(defaultGeos)) g.dispose()
  tube.dispose()
}
