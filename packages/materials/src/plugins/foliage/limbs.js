import { Vector3 } from 'three'

const V = (...a) => new Vector3(...a)
const up = V(0, 1, 0)
const east = V(1, 0, 0)
const tau = Math.PI * 2
const sat = (v) => Math.min(1, Math.max(0, v))
const smooth = (x) => {
  x = sat(x)
  return x * x * (3 - 2 * x)
}

function radiusAt(o, t) {
  const { rank, r0, r1, swelling } = o
  const power = rank === 0 ? 1.18 : rank === 4 ? 0.83 : 0.805
  const fade = rank === 0 ? 1 + 0.352 * Math.exp(-34 * t) : 1 + 0.082 * Math.exp(-12 * t)
  return (r1 + (r0 - r1) * (1 - t ** power)) * fade * (1 + swelling * Math.sin(t * 18 + 0.461) * Math.exp(-t * 2.4))
}

// Each socket is shared by the parent trunk and its offshoot. Both sides
// use the same tangent and radial distance to generate the branch collar.
export function limbBuilder(wood) {
  const stems = new WeakMap()
  return function add(path, r0, r1, rank, swelling = 0, parent = null, t = 0) {
    const item = { path, r0, r1, rank, swelling, children: [], socket: null, phase: wood.length * 0.723 }
    wood.push(item)
    stems.set(path, item)
    if (parent) {
      const anchor = parent.getPoint(t)
      const axis = parent.getTangent(t)
      const dir = path.getTangent(0.041)
      const tangent = dir.clone().addScaledVector(axis, -dir.dot(axis))
      const opening = Math.max(0.284, tangent.length())
      tangent.normalize()
      const root = stems.get(parent)
      const R = radiusAt(root, t)
      const s = { t, anchor, axis, dir, tangent, opening, R, r: r0, root: rank === 4 }
      root.children.push(s)
      item.socket = s
    }
    return path
  }
}

const p = V(), q = V(), delta = V(), radial = V(), normal = V(), surface = V(), sideNormal = V(), parentN = V()

function samples(item, level) {
  const { rank, path, children } = item
  const segments = [[52, 13, 5, 2, 9], [25, 7, 3, 2, 5], [13, 4, 2, 2, 3]][level][rank]
  const t = Array.from({ length: segments + 1 }, (_, i) => i / segments)
  if (rank === 0 && item.flares) {
    t.push(0.025, 0.045, 0.063, 0.089)
    if (level === 0) t.push(0.037, 0.056, 0.079, 0.11, 0.13, 0.145)
  }
  if (level > 1 || rank > 1) return t.sort((a, b) => a - b)
  if (item.socket) {
    const a = item.socket
    // Additional loops where a limb exits the parent circumference.
    const h = Math.max(0.08, path.getLength()) * a.opening
    for (const k of [-0.82, -0.14, 0.52, 1.26, 2.23]) {
      const f = (a.R + k * a.r) / h
      if (f > 0.018 && f < 0.74) t.push(f)
    }
  }
  if (!level && rank === 0) {
    for (const a of children) {
      const k = a.t + (a.root ? -0.019 : 0.017)
      for (const d of [-0.024, -0.009, 0, 0.014, 0.03]) if (k + d >= 0.0 && k + d <= 1.0) t.push(k + d)
    }
    t.push(0.013, 0.021, 0.028, 0.031, 0.04, 0.057, 0.071, 0.092)
  }
  return t.sort((a, b) => a - b).filter((v, i, arr) => i === 0 || i === arr.length - 1 || v - arr[i - 1] > 0.0027)
}

function grainRing(t, a, rank) {
  const folds = 0.052 * Math.cos(a * 3 + 0.47 * t * tau) + 0.036 * Math.sin(a * 5 + 4.18 * t)
  if (rank !== 0) return folds
  return folds + 0.041 * Math.sin(a * 8 + t * 6.76 + 0.896 * Math.cos(t * 9.01)) + 0.017 * Math.cos(a * 13 - 8.1 * t) + 0.037 * Math.sin(a * 3 - t * 3.49)
}

function collar(item, c, n, dir, t, nominal, level) {
  const joint = item.socket
  if (!joint || level === 2) return 0
  const { R, r, axis, anchor } = joint
  delta.subVectors(c, anchor)
  const height = delta.dot(axis)
  parentN.copy(delta).addScaledVector(axis, -height)
  const gap = parentN.length() - R
  if (gap > 3.7 * r || gap < -R * 0.97) return 0
  parentN.normalize()
  const under = Math.max(0, -n.dot(axis))
  const span = r * (1.38 + 0.847 * under)
  const join = 1.0 - smooth(gap / span)
  const flange = join * (0.128 + 0.289 * under + 0.113 * Math.abs(n.dot(joint.tangent)))
  const spread = Math.min(nominal, r) * flange
  c.addScaledVector(n, spread)
  c.addScaledVector(axis, -under * spread * 1.29)
  n.lerp(parentN, join * 0.88).normalize()
  const crease = 1.0 - smooth(Math.abs(gap + 0.03 * r) / (0.48 * r))
  return Math.max(0, Math.min(0.44, 0.16 * join + 0.213 * crease * (0.63 + 0.37 * n.dot(up))))
}

function shoulders(item, c, n, center, at) {
  let ao = 0
  for (const socket of item.children) {
    if (Math.abs(socket.t - at) > (item.rank === 0 ? 0.159 : 0.338)) continue
    const { anchor, dir, tangent, axis, r, R, root } = socket
    const facing = Math.max(0, n.dot(tangent))
    if (facing < 0.073) continue
    delta.subVectors(c, anchor)
    const along = delta.dot(dir)
    if (along < -0.53 * r || along > R * 2.4 + r * 1.77) continue
    surface.copy(delta).addScaledVector(dir, -along)
    const d = surface.length() / Math.max(0.002, r)
    const h = delta.dot(axis)
    const below = Math.max(0, -h) / (R + r)
    const breadth = 1.47 + 0.421 * below
    const swelling = (1.0 - smooth(d / breadth)) * (root ? 0.86 : 0.617)
    const saddle = (1.0 - smooth(d / (2.157 + below))) * facing
    if (saddle <= 0.0 && swelling <= 0.0) continue
    const ridge = (1.0 - smooth(Math.abs(d - 1.07) / 0.537)) * saddle
    c.addScaledVector(n, r * (0.371 * saddle + 0.228 * swelling + 0.116 * ridge))
    if (!root) c.addScaledVector(axis, -0.129 * r * below * saddle)
    if (d > 0.0004) n.lerp(surface.normalize(), 0.487 * saddle).normalize()
    ao = Math.max(ao, 0.183 * ridge + 0.227 * saddle)
  }
  return ao
}

// Buttresses are cross-section displacements of the living stem. A few
// broad flutes wind down and narrow as they dive into the soil. The shape
// and the normals are continuous across the whole circumference.
function flare(item, point, center, ray, radius) {
  const y = Math.max(0, center.y - 0.018)
  const angle = Math.atan2(ray.z, ray.x)
  let lift = 0
  let shade = 0
  for (const root of item.flares) {
    const x = y / root.height
    const turn = root.a + root.twist * (1.0 - Math.exp(-x)) + 0.04 * Math.cos(19 * y + root.phase)
    const arc = 1.0 - Math.cos(angle - turn)
    const w = root.width * (1.0 + 0.423 * Math.sin(Math.min(x, 1.9)))
    const height = root.haul * Math.exp(-arc / (w * w) - x * 1.29)
    lift += height
    shade = Math.max(shade, height / root.haul)
  }
  const fade = 1.0 - smooth((y - 0.093) / 0.487)
  const norm = Math.hypot(ray.x, ray.z)
  const scale = (radius + lift * fade) / norm
  let x = center.x + scale * ray.x
  let z = center.z + scale * ray.z
  // A root returns underground before the retaining ring of the grate.
  const d = Math.hypot(x, z)
  const b = Math.max(0, d - 0.321)
  const cap = (d - b + 0.058 * Math.tanh(b / 0.058)) / d
  x *= cap
  z *= cap
  point.x += (x - point.x) * fade
  point.z += (z - point.z) * fade
  point.y += (center.y - point.y) * fade
  return 0.113 * (1.0 - shade) * Math.exp(-8.0 * y)
}

function footNormals(dst, ring, B, origin) {
  const { P, N } = dst
  const row = B + 1
  const d = V()
  const h = V()
  const actual = V()
  const span = (out, i, j) => out.set(P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2])
  for (let j = 0; j < ring.length - 1; j++) {
    const head = origin + j * row
    if (P[head * 3 + 1] > 0.64) break
    for (let i = 0; i <= B; i++) {
      const at = (head + i) * 3
      const a = (head + ((i + B - 1) % B)) * 3
      const b = (head + ((i + 1) % B)) * 3
      span(d, a, b)
      span(h, j ? at - row * 3 : at, at + row * 3)
      actual.crossVectors(d, h).normalize()
      const w = 0.868 * (1.0 - smooth((P[at + 1] - 0.234) / 0.408))
      h.set(N[at], N[at + 1], N[at + 2]).normalize().lerp(actual, w).normalize()
      N[at] = 127 * h.x
      N[at + 1] = 127 * h.y
      N[at + 2] = 127 * h.z
    }
  }
}

export function buildLimb(dst, item, lod) {
  const { path, r0, rank, phase = 0 } = item
  const ring = samples(item, lod)
  const B = [[42, 11, 5, 3, 10], [22, 7, 4, 3, 6], [12, 5, 3, 3, 4]][lod][rank]
  const origin = dst.P.length / 3
  const vertical = rank === 0
  if (vertical && lod === 0) item.surface = { ring, B, origin }
  const orient = V()
  const side = V()
  const dir = V()
  const last = V()
  let total = 0
  for (let j = 0; j < ring.length; j++) {
    const t = ring[j]
    const center = path.getPoint(t, p)
    const length = last.distanceTo(center)
    dir.copy(path.getTangent(t))
    if (j === 0) side.crossVectors(dir, Math.abs(dir.x) > 0.92 ? up : east).normalize()
    else {
      side.addScaledVector(dir, -side.dot(dir)).normalize()
      total += length
    }
    orient.crossVectors(dir, side).normalize()
    const rad = radiusAt(item, t)
    const rootWave = vertical && !item.flares ? 0.136 * Math.exp(-Math.max(0, center.y) * 4.07) : 0
    const taper = vertical ? 0.031 : rank === 4 ? 0.157 : rank === 1 ? 0.037 : 0.022
    for (let i = 0; i <= B; i++) {
      const a = (i / B) * tau
      const co = Math.cos(a)
      const si = Math.sin(a)
      radial.copy(side).multiplyScalar(co).addScaledVector(orient, si)
      sideNormal.copy(orient).multiplyScalar(co).addScaledVector(side, -si)
      const bark = grainRing(t, a + phase, rank)
      const rootLip = rootWave * Math.pow(0.5 + 0.5 * Math.cos(a * 7 + 0.714 + t * 21.0), 2.3)
      q.copy(center).addScaledVector(radial, rad * (1 + bark + rootLip))
      if (rank === 4) q.y = center.y + (q.y - center.y) * 0.729
      const flute = vertical ? 0.087 * Math.cos(a * 5 + 4.18 * t) - 0.113 * Math.sin(a * 8 + t * 5.2) : 0.079 * Math.cos(a * 5 + t)
      normal.copy(radial).addScaledVector(sideNormal, flute).addScaledVector(dir, taper).normalize()
      let ao = collar(item, q, normal, dir, t, rad, lod)
      if (item.flares && center.y < 0.595) ao += flare(item, q, center, radial, rad * (1 + bark))
      if (rank <= 1 && item.children?.length && lod < 2) ao = Math.max(ao, shoulders(item, q, normal, center, t))
      const atFoot = Math.exp(-Math.max(0, q.y) * 4.78)
      const streak = 0.034 * Math.sin(a * 9 + 4.719 * t + phase) + 0.041 * Math.cos(a * 3 - t * 7)
      const tint = Math.max(0.256, Math.min(0.995, (vertical ? 0.886 + 0.057 * t : rank === 3 ? 0.612 : 0.849) + bark * 0.557 + streak - 0.301 * atFoot - ao))
      const width = vertical ? 1 : Math.max(0.035, r0 * 6.27)
      const twist = vertical ? 0.016 * Math.sin(total * 3.34) : 0.003
      const uvU = (i / B) * width + twist + phase * 0.037
      const uvV = total * (vertical ? 0.667 : 0.881) + 0.008 * Math.sin(a * 2 + phase)
      dst.point(q, normal, uvU, uvV, tint, tint * (0.991 + 0.047 * atFoot), tint * 0.973)
      if (i && j) {
        const h = origin + j * (B + 1) + i
        dst.F.push(h - B - 2, h - B - 1, h - 1, h - 1, h - B - 1, h)
      }
    }
    last.copy(center)
  }
  if (item.flares) footNormals(dst, ring, B, origin)
  // Seal terminal cuts. The main stem tapers out under the upper crown.
  if (rank === 1 || rank === 2) {
    const base = origin + (ring.length - 1) * (B + 1)
    for (let k = 1; k < B - 1; k++) dst.F.push(base, base + k, base + k + 1)
  }
}

function scar(dst, stem, t, az, radius, stretch, rough) {
  const center = stem.path.getPoint(t)
  const axis = stem.path.getTangent(t)
  const dir = V(Math.cos(az), 0, Math.sin(az))
  dir.addScaledVector(axis, -dir.dot(axis)).normalize()
  const side = V().crossVectors(axis, dir).normalize()
  const wood = radiusAt(stem, t)
  const anchor = center.clone().addScaledVector(dir, wood * 0.974)
  const count = 12
  const offset = dst.P.length / 3
  // Raised cambium, recessed amber scar, torn lower edge. The outside skirt
  // penetrates the bole to keep small scars closed on lopsided flutes.
  const layers = [[1.32, -0.47, 0.594], [1.06, 0.163, 0.827], [0.862, 0.283, 0.979], [0.706, 0.227, 0.693], [0.646, 0.109, 0.457], [0.167, 0.142, 0.775]]
  for (let j = 0; j < layers.length; j++) {
    const [span, relief, tone] = layers[j]
    for (let i = 0; i <= count; i++) {
      const a = (i / count) * tau
      const x = Math.cos(a)
      const y = Math.sin(a)
      const irregular = 1 + 0.088 * Math.sin(a * 3 + az) + 0.046 * Math.cos(a * 5 - 4 * t)
      const sx = radius * span * x * irregular
      const sy = radius * span * y * irregular * (stretch + 0.22 * Math.max(0, -y))
      const h = radius * relief - (0.601 * sx * sx) / Math.max(0.021, wood) + rough * radius * 0.122 * Math.sin(4 * a + az)
      q.copy(anchor).addScaledVector(dir, h).addScaledVector(axis, sy).addScaledVector(side, sx)
      const lip = j < 2 ? 0.677 : j > 2 && j < 5 ? -0.403 : 0.13
      normal.copy(dir).addScaledVector(axis, y * lip).addScaledVector(side, x * lip).normalize()
      const v = tone * (0.929 + 0.053 * y)
      dst.point(q, normal, 0.127 + sx, 0.38 + sy, v, j < 4 ? v * 0.944 : v * 0.764, j < 4 ? v * 0.896 : v * 0.523)
      if (i && j) {
        const k = offset + j * (count + 1) + i
        dst.F.push(k - count - 2, k - count - 1, k - 1, k - 1, k - count - 1, k)
      }
    }
  }
  const from = offset + (layers.length - 1) * (count + 1)
  for (let j = 1; j < count - 1; j++) dst.F.push(from, from + j, from + j + 1)
}

export function oldCuts(dst, stem, seed) {
  flaking(dst, stem, seed)
  const yaw = seed * 2.891
  for (let i = 0; i < 5; i++) {
    const u = 0.132 + i * 0.071 + 0.016 * Math.sin(i * 8 + seed)
    scar(dst, stem, u, yaw + i * 2.384, stem.r0 * (i % 2 ? 0.141 : 0.184), i === 3 ? 1.63 : 1.217, 0.761)
  }
}

// Resolve a point on the exact two-triangle cell of the swept trunk.
// Flakes grow from the actual mesh and follow uneven ridges at root height.
function rootPoint(dst, grid, t, u, out, n) {
  const { ring, B, origin } = grid
  let j = 1
  while (j < ring.length - 1 && ring[j] < t) j++
  const fy = sat((t - ring[j - 1]) / Math.max(0.000001, ring[j] - ring[j - 1]))
  const a = (u - Math.floor(u)) * B
  const col = Math.floor(a)
  const fx = a - col
  const id = origin + (j - 1) * (B + 1) + col
  const opposite = fx + fy > 1
  const i = (opposite ? id + B + 2 : id) * 3
  const k = (id + 1) * 3
  const l = (id + B + 1) * 3
  const y = opposite ? 1 - fx : fy
  const x = opposite ? 1 - fy : fx
  const z = 1 - x - y
  const P = dst.P
  const N = dst.N
  out.set(P[i] * z + P[k] * x + P[l] * y, P[i + 1] * z + P[k + 1] * x + P[l + 1] * y, P[i + 2] * z + P[k + 2] * x + P[l + 2] * y)
  n.set(N[i] * z + N[k] * x + N[l] * y, N[i + 1] * z + N[k + 1] * x + N[l + 1] * y, N[i + 2] * z + N[k + 2] * x + N[l + 2] * y).normalize()
}

function flaking(dst, stem, seed) {
  let state = (seed + 329) * 32417
  const r = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const spine = V()
  const n = V()
  const edge = V()
  const across = V()
  const dir = V()
  const length = stem.path.getLength()
  for (let j = 0; j < 86; j++) {
    const t = 0.041 + 0.674 * r()
    const u = r()
    const circum = Math.max(0.24, tau * radiusAt(stem, t))
    const horizontal = j % 5 !== 0
    const span = (0.024 + 0.096 * r()) * (horizontal ? 1.01 : 1.23)
    const width = (0.005 + 0.019 * r()) * (horizontal ? 0.63 : 1.13)
    const slip = r() - 0.5
    const lip = 0.0022 + 0.0057 * r()
    const tone = 0.697 + 0.179 * r()
    const from = dst.P.length / 3
    stem.path.getTangent(t, dir)
    for (let k = 0; k < 5; k++) {
      const s = k / 4
      const d = Math.sin(Math.PI * s)
      const shift = span * (s - 0.5)
      for (let i = 0; i < 3; i++) {
        const side = i - 1
        const off = side * width * (0.19 + 0.84 * d) + slip * shift * 0.371 + 0.004 * Math.sin(s * 6.7 + j)
        const v = t + (horizontal ? off : shift) / length
        const a = u + (horizontal ? shift : -off) / circum
        rootPoint(dst, stem.surface, v, a, spine, n)
        across.crossVectors(dir, n).normalize()
        const h = 0.0004 + d * lip * [0.11, 1, 0.24][i]
        const shade = tone * [0.716, 1.177, 0.897][i]
        edge.copy(spine).addScaledVector(n, h)
        n.addScaledVector(horizontal ? dir : across, (horizontal ? 1 : -1) * side * 0.508).normalize()
        dst.point(edge, n, a, v * length * 0.667, shade, shade * (horizontal ? 0.982 : 0.913), shade * 0.907)
        if (i && k) {
          const k0 = from + k * 3 + i
          dst.F.push(k0 - 4, k0 - 1, k0 - 3, k0 - 3, k0 - 1, k0)
        }
      }
    }
  }
}
