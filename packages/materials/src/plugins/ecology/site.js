// Shared spatial fields, in metres. A clump belongs to the half-open
// world tile that contains its root, independent of build order or LOD.
import { seeded } from './helpers.js'

export const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
export const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const tint = (a, r, g = r, b = r) => [a[0] * r, a[1] * g, a[2] * b]
export const smooth = (t) => t * t * (3.0 - 2.0 * t)
export const ramp = (a, b, x) => smooth(clamp((x - a) / (b - a)))
export const rand = (r, a, b) => a + (b - a) * r()
export const wrap = (u, n) => u - n * Math.floor(u / n)

export function cell(i, j, seed) {
  let key = Math.imul(i, 0x1b873593) ^ Math.imul(j, 0x85ebca77) ^ Math.imul(seed, 0x9e3779b1)
  key = Math.imul((key >>> 16) ^ key, 0x7feb352d)
  key = Math.imul((key >>> 15) ^ key, 0x846ca68b)
  return ((key >>> 16) ^ key) >>> 0
}

export function noise(x, z, id, wrapPeriod = 0) {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = smooth(x - i)
  const v = smooth(z - j)
  const i0 = wrapPeriod ? wrap(i, wrapPeriod) : i
  const j0 = wrapPeriod ? wrap(j, wrapPeriod) : j
  const i1 = wrapPeriod ? wrap(i + 1, wrapPeriod) : i + 1
  const j1 = wrapPeriod ? wrap(j + 1, wrapPeriod) : j + 1
  return mix(
    mix(cell(i0, j0, id), cell(i1, j0, id), u),
    mix(cell(i0, j1, id), cell(i1, j1, id), u),
    v
  ) / 4294967296
}

function number(x, fallback) {
  return Number.isFinite(x) ? x : fallback
}

const flat = () => 0
const allowed = () => 1

export function makeSite(input = {}) {
  const x = number(input.x, 0)
  const z = number(input.z, 0)
  const w = Math.max(0.1, number(input.w, 56))
  const d = Math.max(0.1, number(input.d, 56))
  const kind = input.kind ?? 'meadow'
  const seed = number(input.seed, 7) | 0
  if (!['wood', 'meadow', 'paddy'].includes(kind)) {
    throw new RangeError('Unknown ecological zone ' + kind)
  }
  const lod = clamp(input.lod | 0, 0, 2)
  const density = clamp(number(input.density, 1), 0, 3)
  const x0 = x - w * 0.5
  const x1 = x + w * 0.5
  const z0 = z - d * 0.5
  const z1 = z + d * 0.5
  const grade = typeof input.grade === 'function' ? input.grade : flat
  const mask = typeof input.mask === 'function' ? input.mask : allowed
  const y = (px, pz) => {
    const v = grade(px, pz)
    return Number.isFinite(v) ? v : 0
  }
  const weight = mask === allowed ? allowed : (px, pz) => clamp(+mask(px, pz) || 0)
  const within = (px, pz) => px >= x0 && px < x1 && pz >= z0 && pz < z1

  function walk(pitch, channel, jitter, emit, margin = 0) {
    if (!density) return
    const i0 = Math.floor((x0 - margin) / pitch)
    const j0 = Math.floor((z0 - margin) / pitch)
    const i1 = Math.ceil((x1 + margin) / pitch)
    const j1 = Math.ceil((z1 + margin) / pitch)
    const id = seed ^ channel
    for (let i = i0; i < i1; i++) {
      for (let j = j0; j < j1; j++) {
        const key = cell(i, j, id)
        const r = seeded(key)
        const s = (i + 0.5 + (r() - 0.5) * jitter) * pitch
        const t = (j + 0.5 + (r() - 0.5) * jitter) * pitch
        if (s < x0 - margin || s >= x1 + margin || t < z0 - margin || t >= z1 + margin) continue
        const m = weight(s, t)
        if (m > 0.001) emit(s, t, r, key, m)
      }
    }
  }

  const yaw = number(input.rowYaw, 0)
  const cs = Math.cos(yaw)
  const sn = Math.sin(yaw)
  const tilt = seed * 0.0321
  const contour = (v) => 0.657 * Math.sin(v * 0.116 + tilt) + 0.255 * Math.sin(v * 0.296 - tilt)
  const cross = (u) => 0.294 * Math.sin(u * 0.188 + tilt)

  // Eleven planting packets sit between two paths. The field bends as a
  // whole, so its embankment, ripening stripes and plant rows stay aligned.
  function field(px, pz) {
    const a = px * cs - pz * sn
    const h = px * sn + pz * cs
    const u = a + contour(h)
    const v = h + cross(u)
    const width = 12.48
    const depth = 18.24
    const i = Math.floor(u / width)
    const j = Math.floor(v / depth)
    const xx = u - i * width
    const zz = v - j * depth
    const du = Math.min(xx, width - xx)
    const dv = Math.min(zz, depth - zz)
    const distance = Math.min(du, dv)
    const raised = ramp(0.811, 0.274, distance)
    const walkAmt = ramp(0.397, 0.218, distance)
    const crest = 0.137 + 0.024 * Math.sin(u * 0.367 + v * 0.278)
    const dy = raised * crest + 0.013 * walkAmt
    const age = 0.5 + 0.5 * Math.sin(i * 2.97 + j * 4.739 + 0.471 * seed)
    return { i, j, u, v, distance, dy, raised, walk: walkAmt, age }
  }

  function fromRows(u, v) {
    const h = v - cross(u)
    const a = u - contour(h)
    return [cs * a + sn * h, cs * h - sn * a]
  }

  const surface = kind === 'paddy' ? (px, pz) => y(px, pz) + field(px, pz).dy * weight(px, pz) : y

  function patch(px, pz) {
    const stream = px + 0.768 * Math.sin(pz * 0.153 + seed * 0.006)
    const mass = noise(stream * 0.058, pz * 0.086, seed + 238)
    const fall = noise(px * 0.186 + pz * 0.071, pz * 0.169, seed + 231)
    const leaf = noise(stream * 0.412 - pz * 0.17, pz * 0.581, seed + 27)
    const local = mass * 0.43 + fall * 0.36 + leaf * 0.21
    const wav = 0.5 + 0.5 * Math.sin(0.541 * stream + 0.266 * pz + 3.791 * fall)
    const strong = ramp(0.246, 0.742, local)
    const warm = noise(px * 0.105 + pz * 0.058, pz * 0.133, seed + 138)
    const dew = noise(px * 0.267, pz * 0.224, seed + 112)
    const bloom = ramp(0.555, 0.823, 0.707 * noise(px * 0.237, pz * 0.283, seed + 388) + 0.293 * mass)
    return { mass, fall, leaf, local, strong, wav, warm, dew, bloom }
  }

  return {
    x, z, w, d, x0, x1, z0, z1, kind, seed, lod, density, grade: y, weight, walk, within, field, fromRows,
    ground: !!input.ground, collision: !!input.collision, patch, surface, yaw, masked: mask !== allowed
  }
}
