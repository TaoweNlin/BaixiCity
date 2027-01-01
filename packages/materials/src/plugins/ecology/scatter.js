import * as T from 'three'
import { seeded } from './helpers.js'
import { cell, noise, clamp, blend, ramp, TAU, rand } from './site.js'
import { packedPacket } from './packed.js'
import { bladeSurface } from './materials.js'

// Structural unit tests bake without a DOM. Canvas maps are initialized
// only by a browser that can display the material.
let geometryOnly
function stock() {
  return geometryOnly ?? (geometryOnly = new T.MeshLambertMaterial({ vertexColors: true }))
}

const dye = (r = 1, g = 1, b = 1) => new T.Color().setRGB(r, g, b)
const V = (...a) => new T.Vector3(...a)
const up = V(0, 1, 0)
const normal = V()
const pitch = new T.Quaternion()
const spin = new T.Quaternion()

// Slope follows the local ground plane, not the normal of a distant tile.
// Query the supplied grade at the actual root before sampling its tangent.
function incline(y, s, t, h, a, span = 0.224) {
  const x = (y(s + span, t) - h) / span
  const z = (y(s, t + span) - h) / span
  if (Math.abs(x) + Math.abs(z) > 1.11) return null
  normal.set(-x, 1, -z).normalize()
  return pitch.setFromUnitVectors(up, normal).multiply(spin.setFromAxisAngle(up, a))
}

function meadowColour(p, forest) {
  const grass = blend([0.532, 0.778, 0.953], [1.056, 0.992, 0.876], p.strong)
  const g = blend(grass, [0.617, 0.957, 1.191], p.dew * 0.756)
  const span = 0.803 + 0.153 * p.local + 0.192 * p.wav
  const cold = forest ? 1.0 - p.mass : 0
  return dye(
    g[0] * span * (0.754 + 0.568 * p.warm) * (1.0 - cold * 0.311),
    g[1] * span * (1.0 - cold * 0.152),
    g[2] * span * (1.174 - 0.452 * p.warm) * (1.0 + cold * 0.213)
  )
}

function grass(b, area, stat, s, t, key, yaw, w, h, kind, tone, d = w, deps = {}) {
  const get = kind === 'rice' ? area.grade : area.surface
  const y = get(s, t)
  const q = incline(get, s, t, y, yaw, kind === 'rice' ? 0.29 : 0.224)
  if (!q) return
  const packet = kind === 'rice' || (kind === 'grass' && area.kind !== 'paddy')
  const g = packedPacket(kind, key, area.lod, packet ? area.lod : 0, deps.plantMeshClass)
  b.put(g, s, y, t, w, h, d, tone, bladeSurface(), q)
  stat.add(kind, g, s, y, t, w, h)
}

function turf(b, area, stat, deps) {
  const forest = area.kind === 'wood'
  const rice = area.kind === 'paddy'
  const stride = rice ? [1, 1.268, 1.81][area.lod] : [1, 1.709, 2.918][area.lod]
  area.walk(0.722 * stride, 0x6392, 0.891, (x, z, r, key, m) => {
    const bank = rice ? area.field(x, z) : null
    if (bank && (bank.distance > 1.032 || bank.distance < 0.32)) return
    const p = area.patch(x, z)
    const green = 0.784 + 0.231 * p.strong + 0.079 * p.wav
    const count = (forest ? 0.876 : rice ? 0.917 : 1.0) * area.density
    if (r() > count * green * m) return
    const height = bank ? 0.517 : 0.478 + 0.482 * p.strong + 0.218 * p.leaf
    const span = 0.926 + 0.224 * r()
    const scale = span * (0.589 + 0.411 * m)
    const shade = forest ? 0.743 : 0.961
    const W = scale * (forest ? 1.3 : rice ? 0.613 : 1.412) * stride
    const H = scale * height * shade * rand(r, 0.794, 1.22) * (1.0 + 0.042 * area.lod)
    grass(b, area, stat, x, z, key, r() * TAU, W, H, 'grass', meadowColour(p, forest), W, deps)
  })
}

function drifts(b, area, stat, deps) {
  const forest = area.kind === 'wood'
  const rice = area.kind === 'paddy'
  area.walk(rice ? 2.14 : 2.383, 0x701a, 0.842, (x, z, r, key, m) => {
    const p = area.patch(x, z)
    if (rice) {
      const f = area.field(x, z)
      if (f.distance > 1.063 || f.distance < 0.353) return
    }
    const tone = meadowColour(p, forest)
    const flower = r() < (p.bloom + 0.089) * (rice ? 0.678 : forest ? 0.61 : 1.383)
    const kind = flower ? 'bloom' : forest && r() > 0.108 ? 'fern' : 'feather'
    const family = flower ? (p.warm > 0.681 ? 3 : p.fall > 0.62 ? 1 : p.warm < 0.357 ? 2 : 0) : key % 3
    const chance = flower ? 0.917 : 0.164 + 0.237 * p.mass + 0.292 * ramp(0.298, 0.694, p.fall)
    if (r() > m * chance * area.density) return
    const count = flower ? 2 + Math.floor(r() * 5) : 1 + Math.floor(r() * 3)
    const n = Math.max(1, Math.floor(count * [1, 0.741, 0.361][area.lod]))
    const a = r() * TAU
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) * 0.5) * (0.381 + r() * 0.21)
      const v = (r() - 0.5) * 0.586
      const s = x + Math.cos(a) * u - Math.sin(a) * v
      const t = z + Math.sin(a) * u + Math.cos(a) * v
      if (area.weight(s, t) < 0.51) continue
      if (rice && area.field(s, t).distance > 0.953) continue
      const spread = rand(r, 0.719, 1.162) * (1.0 + 0.297 * area.lod)
      const scale = (rice ? 0.701 : forest ? 0.911 : 1) * (1.0 - 0.437 * Math.abs(j / n - 0.473))
      const h = scale * (flower ? rand(r, 1.049, 1.352) : rand(r, 0.794, 1.157))
      const color = flower ? dye(1.021, 0.981, 1.016) : tone
      const choice = j && r() < 0.16 ? family + 1 : family
      const rotation = r() * TAU
      if (area.within(s, t)) grass(b, area, stat, s, t, choice, rotation, spread, h, kind, color, spread, deps)
    }
  }, 1.943)
}

function paddies(b, area, stat, deps) {
  if (!area.density) return
  const corners = [[area.x0, area.z0], [area.x1, area.z0], [area.x0, area.z1], [area.x1, area.z1]].map(([x, z]) => area.field(x, z))
  const pitchAmt = 0.96
  const W = 12.48
  const D = 18.24
  const u0 = Math.floor((Math.min(...corners.map((c) => c.u)) - 1.9) / W)
  const u1 = Math.ceil((Math.max(...corners.map((c) => c.u)) + 1.9) / W)
  const v0 = Math.floor((Math.min(...corners.map((c) => c.v)) - 0.71) / D)
  const v1 = Math.ceil((Math.max(...corners.map((c) => c.v)) + 0.71) / D)
  const nx = [11, 6, 4][area.lod]
  const nz = [17, 9, 6][area.lod]
  const dx = 11 / nx
  const dz = 17 / nz
  for (let i = u0; i < u1; i++) {
    for (let j = v0; j < v1; j++) {
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const u = i * W + (1 + (ix + 0.5) * dx) * pitchAmt
          const v = j * D + (1 + (iz + 0.5) * dz) * pitchAmt
          const [x, z] = area.fromRows(u, v)
          if (!area.within(x, z)) continue
          const f = area.field(x, z)
          const m = area.weight(x, z)
          if (m < 0.52) continue
          const seed = cell(i * 13 + 1 + Math.floor(ix * dx), j * 19 + 1 + Math.floor(iz * dz), area.seed + 8627)
          const r = seeded(seed)
          const extent = clamp((area.density - 0.79) * 0.276, 0.0, 0.191)
          if (r() > area.density * m * 1.071) continue
          const nutrient = noise(x * 0.121, z * 0.188, area.seed + 641)
          const sunlight = noise(x * 0.279, z * 0.311, area.seed + 93)
          const ripe = clamp(0.138 + f.age * 0.613 + 0.277 * nutrient)
          const angle = area.yaw - 0.076 * Math.cos(v * 0.116) - 0.064 * Math.cos(v * 0.296) + rand(r, -0.027, 0.027)
          const scale = rand(r, 0.95, 1.04) * (0.914 + 0.124 * sunlight + 0.038 * nutrient)
          const pigment = dye(0.656 + 0.507 * ripe, 0.859 + 0.123 * sunlight + 0.077 * (1.0 - ripe), 0.971 - 0.137 * ripe)
          grass(b, area, stat, x, z, seed, angle, (1.0 + extent * 0.53) * dx, scale + extent, 'rice', pigment, (1.0 + extent * 0.53) * dz, deps)
        }
      }
    }
  }
}

function bush(b, area, stat, x, z, r, key, cultivar, scale, deps) {
  if (typeof deps.cookUnderstory !== 'function') return
  const tint = dye(0.821 + 0.221 * r(), 0.924 + r() * 0.149, 0.873 + 0.181 * r())
  const spinAngle = TAU * r()
  if (!area.within(x, z) || area.weight(x, z) < 0.587) return
  const root = area.surface(x, z)
  const g = deps.cookUnderstory(cultivar, key, area.lod)
  const q = incline(area.surface, x, z, root, spinAngle, 0.291)
  if (!q) return
  const leafMat = typeof document === 'undefined' || !deps.leafSurface ? stock() : deps.leafSurface()
  b.put(g, x, root - 0.042 * scale, z, scale, scale, scale, tint, leafMat, q)
  stat.add('shrubs', g, x, root, z, scale, scale)
}

function bushes(b, area, stat, deps) {
  const wood = area.kind === 'wood'
  area.walk(wood ? 4.821 : 7.813, 0x6557, 0.889, (x, z, r, key, m) => {
    const p = area.patch(x, z)
    const mass = wood ? 0.285 + 0.632 * p.strong : 0.354 * ramp(0.372, 0.61, p.local)
    if (r() > mass * m * area.density) return
    const count = Math.max(1, 2 + Math.floor(r() * 4) - area.lod)
    const yaw = r() * TAU
    for (let j = 0; j < count; j++) {
      const a = yaw + j * 1.313
      const offset = 0.463 * j
      const s = x + Math.sin(a) * offset
      const t = z + Math.cos(a) * offset
      bush(b, area, stat, s, t, r, key + j, j % 3 === 1 ? 'sedge' : 'wild', (wood ? 1.35 : 1.121) * rand(r, 0.73, 1.141) * (1.0 - 0.089 * j) * (1.0 + 0.061 * area.lod), deps)
    }
  }, 1.986)
}

// Use a local priority comparison to enforce minimum spacing even if an
// adjacent cell is streamed independently. No list of previous cells needed.
function thicket(b, area, stat, deps) {
  if (typeof deps.cookTree !== 'function') return
  const patch = 5.657
  const channel = 0x7131
  const keyOf = area.seed ^ channel
  const place = (i, j) => {
    const key = cell(i, j, keyOf)
    const r = seeded(key)
    return { s: (i + 0.5 + (r() - 0.5) * 0.936) * patch, t: (j + 0.5 + (r() - 0.5) * 0.936) * patch, key }
  }
  area.walk(patch, channel, 0.936, (x, z, r, key, m) => {
    const u = Math.floor(x / patch)
    const v = Math.floor(z / patch)
    const p = area.patch(x, z)
    const keep = (0.286 + 0.583 * ramp(0.252, 0.713, p.mass * 0.644 + p.local * 0.356)) * area.density
    if (m < 0.754 || r() > keep) return
    for (let i = u - 1; i <= u + 1; i++) {
      for (let j = v - 1; j <= v + 1; j++) {
        const nb = place(i, j)
        if (nb.key < key && (nb.s - x) ** 2 + (nb.t - z) ** 2 < 3.272 ** 2) return
      }
    }
    const belongs = area.within(x, z)
    const category = r()
    const kind = category < 0.059 ? 'cherry' : category < 0.158 ? 'golden' : category < 0.577 ? 'elm' : 'camphor'
    const model = (key >>> 8) % (kind === 'elm' || kind === 'camphor' ? 2 : 1)
    const size = rand(r, 0.781, 1.296) * (0.814 + 0.319 * p.strong)
    const a = r() * TAU
    const tint = dye(0.862 + 0.254 * p.warm, 0.884 + r() * 0.143, 0.956 + 0.114 * p.dew)
    if (belongs) {
      const { bark, leaves, spec } = deps.cookTree(kind, model, area.lod)
      const h = area.grade(x, z)
      const floor = h - 0.062 * size
      const barkMat = typeof document === 'undefined' || !deps.sapwood ? stock() : deps.sapwood(spec.pink)
      const leafMat = typeof document === 'undefined' || !deps.leafSurface ? stock() : deps.leafSurface()
      b.put(bark, x, floor, z, size, size, size, spec.pink ? 0xd5b8a5 : 0xbaa995, barkMat, 0, a)
      b.put(leaves, x, floor, z, size, size, size, tint, leafMat, 0, a)
      stat.add('trees', leaves, x, h, z, size, size)
      stat.submit(bark)
      stat.high(h + size * spec.height)
      if (area.collision) b.solid(x, z, spec.dbh * 1.29 * size, spec.dbh * 1.29 * size, 2.921 * size, floor, 'tree')
    }
    if (r() < 0.647 && area.lod !== 2) {
      const n = 1 + Math.floor(3 * r())
      for (let j = 0; j < n; j++) {
        const yaw = a + j * 1.961
        const rad = rand(r, 0.737, 1.746)
        bush(b, area, stat, x + Math.sin(yaw) * rad, z + Math.cos(yaw) * rad, r, key + j, 'wild', rand(r, 0.839, 1.711), deps)
      }
    }
  }, 1.754)
}

export function scatter(b, area, stat, deps = {}) {
  if (!area.density) return
  turf(b, area, stat, deps)
  drifts(b, area, stat, deps)
  if (area.kind === 'paddy') paddies(b, area, stat, deps)
  else bushes(b, area, stat, deps)
  if (area.kind === 'wood') thicket(b, area, stat, deps)
}
