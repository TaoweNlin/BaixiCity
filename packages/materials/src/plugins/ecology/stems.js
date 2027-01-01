// Authored in metres. A packet is one small patch of cut or wild turf,
// a tuft of seed grass, a flower patch, or three full rows of young rice.
// Vertices use the same UV height in all three representations. This is
// important for stems and inflorescences to stay attached in a gust.
import { Vector3 } from 'three'
import { PlantMesh, seeded } from './helpers.js'
import { mix, clamp, rand, TAU, blend, tint } from './site.js'

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const radial = (a, len, h = 0) => V(Math.sin(a) * len, h, Math.cos(a) * len)
const table = new Map()
export const packetKinds = ['grass', 'feather', 'bloom', 'rice', 'fern']
const counts = { grass: 6, feather: 3, bloom: 4, rice: 4, fern: 3 }
const baseU = 0.0625
const UP = V(0, 1, 0)

function add(dst, P, N, u, v, C) {
  dst.point(P, N, u, clamp(v), C[0], C[1], C[2])
}
function pair(dst, i) {
  dst.F.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
}

function ribbon(dst, origin, angle, h, spread, width, base, tip, quality = 0, bend = 0.14, turn = 0.34, offset = 0) {
  const dir = radial(angle, 1)
  const side = radial(angle + Math.PI * 0.5, 1)
  const n = quality === 0 ? 3 : quality === 1 ? 2 : 1
  const start = dst.P.length / 3
  const lateral = turn * h * 0.279
  for (let j = 0; j <= n; j++) {
    const t = j === n ? 1 : n === 3 ? (j ? 0.247 + j * 0.216 : 0.0) : j * 0.567
    const out = spread * (0.227 + 0.773 * t) * t
    const mid = origin.clone().addScaledVector(dir, out).addScaledVector(side, lateral * t * t)
    mid.y += h * t * (1.0 - bend * t * t)
    const w = width * (0.76 + 0.67 * Math.sin(t * Math.PI)) * (1.0 - 0.48 * t)
    const N = dir.clone().multiplyScalar(0.72 - 0.36 * t).addScaledVector(side, 0.336 * turn)
    N.y = 0.539 + 0.51 * t
    N.normalize()
    const col = blend(base, tip, 0.191 * t + 0.809 * Math.sqrt(t))
    const v = offset + (1.0 - offset) * t
    if (j === n) {
      add(dst, mid, N, baseU, v, col)
      const i = start + 2 * j
      dst.F.push(i - 2, i - 1, i)
    } else {
      const B = side.clone().addScaledVector(dir, 0.419 * t * turn).normalize()
      add(dst, mid.clone().addScaledVector(B, -w), N.clone().addScaledVector(B, -0.272).normalize(), 0.009, v, col)
      add(dst, mid.clone().addScaledVector(B, w), N.clone().addScaledVector(B, 0.254).normalize(), 0.115, v, tint(col, 0.973, 1.0, 0.976))
      if (j) pair(dst, start + 2 * j - 2)
    }
  }
}

function shoot(dst, O, A, B, width, colour, bright, ratio = 1, angle = 0) {
  const side = radial(angle + 1.57, width)
  const N = radial(angle, 0.54, 0.846).normalize()
  const j = dst.P.length / 3
  for (const [k, v, c, w] of [[O, 0.0, colour, 0.87], [A, ratio * 0.55, blend(colour, bright, 0.646), 1], [B, ratio, bright, 0.811]]) {
    add(dst, k.clone().addScaledVector(side, -w), N, 0.024, v, c)
    add(dst, k.clone().addScaledVector(side, w), N, 0.095, v, c)
  }
  pair(dst, j)
  pair(dst, j + 2)
}

function spray(dst, pos, yaw, w, h, slot, base, tip, bent = false, tilt = 0.0, fan = 0.0) {
  const side = radial(yaw + Math.PI * 0.5, 0.5 * w)
  const front = radial(yaw, 1)
  const k = dst.P.length / 3
  const rows = bent ? [0, 0.529, 1] : [0, 1]
  for (const t of rows) {
    const widen = 1.0 - 0.131 * (1 - t)
    const p = pos.clone().addScaledVector(front, (t * t * 0.109 + 0.051 * t) * h + fan * t * (0.454 + 0.546 * t))
    p.y += h * t
    p.addScaledVector(side, tilt * t * t)
    const col = blend(base, tip, t ** 0.716)
    for (const s of [-1, 1]) {
      const n = front.clone().multiplyScalar(0.331).addScaledVector(side, s * 0.761)
      n.y = 0.77 + t * 0.154
      n.normalize()
      add(dst, p.clone().addScaledVector(side, s * widen), n, (slot + (s > 0 ? 0.987 : 0.013)) / 8, t, col)
    }
  }
  pair(dst, k)
  if (bent) pair(dst, k + 2)
}

function grass(dst, lod, variant, r) {
  const high = variant % 3 === 0
  const wet = variant === 1 || variant === 5
  const n = 10 + (variant % 2) * 3
  const low = wet ? [0.037, 0.112, 0.069] : [0.058, 0.149, 0.057]
  const middle = wet ? [0.067, 0.213, 0.102] : [0.132, 0.294, 0.117]
  const peak = wet ? [0.223, 0.441, 0.167] : [0.353, 0.511, 0.161]
  const H = high ? 0.398 : 0.333
  const yaw = r() * TAU
  const patch = seeded(4621 + variant * 513)
  const cards = lod === 2 ? 3 : lod === 1 ? 6 : 5
  for (let i = 0; i < cards; i++) {
    const outer = i > 1
    const a = yaw + i * 2.127 + patch() * 0.628
    const x = lod === 2 ? 0.139 : outer ? 0.327 : 0.173
    const o = radial(a, x * rand(patch, 0.62, 1.07), -0.027)
    const h = H * (lod === 2 ? 1.199 : lod === 1 ? 1.089 : 0.712) * rand(patch, 0.786, 1.083)
    const slot = lod === 2 && i !== 1 ? 7 : outer && i % 3 ? (wet ? 3 : 1) : 7
    const reach = lod === 2 ? 0.315 + 0.074 * Math.sin(i * 2.54 + variant) : lod === 1 ? 0.188 : 0.079
    spray(
      dst, o, a + 1.86, lod === 2 ? 0.974 : outer ? 0.722 : 0.942, h, slot,
      tint(low, lod === 2 ? 1.27 : 1.4),
      blend(middle, peak, lod === 2 ? 0.394 : lod === 1 ? 0.436 : 0.51),
      lod === 1, (patch() - 0.5) * 0.49, reach
    )
  }
  if (lod === 2) return
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + yaw
    const rad = Math.sqrt((i + 0.23) / n) * 0.519
    const origin = radial(a, rad, -0.031)
    const h = H * rand(r, 0.616, 1.182)
    const c = blend(middle, peak, r() * 0.91)
    const B = rand(r, -0.49, 0.51)
    const quantity = lod ? 1 : 8 + ((i + variant) % 4)
    for (let j = 0; j < quantity; j++) {
      const angle = a + j * 2.391 + rand(r, -0.23, 0.23)
      const q = radial(angle, r() * 0.086).add(origin)
      const gap = r()
      const d = h * (0.105 + 0.274 * gap)
      const m = rand(r, 0.74, 0.979)
      const red = tint(c, m + 0.046, m, m - 0.072)
      ribbon(dst, q, angle, h * (1.04 - 0.287 * gap), d, rand(r, 0.00418, 0.00988), low, red, lod ? 2 : 0, 0.031 + 0.117 * gap, rand(r, -0.47, 0.45) + B)
    }
    if (!lod) {
      for (let j = 0; j < 4; j++) {
        const azimuth = a + j * 1.761
        const v = radial(azimuth, rand(r, 0.074, 0.131)).add(origin)
        ribbon(dst, v, azimuth - 0.324, rand(r, 0.124, 0.217), rand(r, 0.061, 0.149), rand(r, 0.0052, 0.0121), low, blend(middle, c, 0.3), 1, 0.141, rand(r, -0.54, 0.62))
      }
    }
  }
}

function kernel(dst, origin, angle, w, h, tip, swing, v, detail) {
  const axis = radial(angle, swing, h)
  const end = origin.clone().add(axis)
  const mid = origin.clone().addScaledVector(axis, 0.47)
  const side = radial(angle + Math.PI * 0.49, w)
  const normal = radial(angle, 0.45, 0.817).normalize()
  const j = dst.P.length / 3
  add(dst, origin, normal, 0.024, v, tint(tip, 0.814, 0.85, 0.7))
  add(dst, mid.clone().sub(side), normal, 0.031, v, tip)
  add(dst, mid.clone().add(side), normal, 0.098, v, tint(tip, 0.879, 0.951, 0.897))
  add(dst, end, normal, 0.067, v, tip)
  dst.F.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
  if (detail) {
    const edge = end.clone().addScaledVector(axis, 0.564)
    add(dst, edge, normal, 0.079, v, tip)
    dst.F.push(j + 2, j + 3, j + 4)
  }
}

function spike(dst, r, o, angle, H, tan, rice = false, lod = 0) {
  const along = radial(angle, 1)
  const fall = rice ? rand(r, 0.214, 0.347) : rand(r, 0.026, 0.118)
  const outward = rice ? H * rand(r, 0.148, 0.212) : H * rand(r, 0.035, 0.092)
  const choose = (f) => {
    const extension = H * 0.067 * f + outward * f * f
    const p = o.clone().addScaledVector(along, extension)
    p.y += H * f * (1.0 - fall * f * f)
    return p
  }
  const low = rice ? [0.093, 0.178, 0.036] : [0.088, 0.184, 0.054]
  const blade = blend(tan, [0.291, 0.461, 0.089], 0.737)
  const shoulder = choose(0.743)
  shoot(dst, o, choose(0.389), shoulder, rice ? 0.0041 : 0.0036, low, blade, 0.754, angle)
  const color = blend(tan, [0.919, 0.729, 0.176], rice ? 0.358 : 0.062)
  const j = dst.P.length / 3
  const n = rice ? 9 : 7
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1)
    const p = choose(0.743 + 0.257 * q)
    const v = 0.754 + 0.246 * q
    const side = radial(angle + 1.57, 0.00293)
    const bright = tint(color, 0.873 + 0.12 * q)
    add(dst, p.clone().sub(side), UP, 0.041, v, bright)
    add(dst, p.clone().add(side), UP, 0.074, v, bright)
    if (i) pair(dst, j + 2 * i - 2)
  }
  if (lod) return
  for (let i = 0; i < (rice ? 19 : 14); i++) {
    const q = (i + 0.51) / (rice ? 19 : 14)
    const p = choose(0.743 + 0.244 * q)
    const a = angle + (i % 2 ? 1.51 : -1.46) + rand(r, -0.39, 0.39)
    const width = (rice ? 0.00538 : 0.00428) * (1 - 0.422 * q)
    const length = (rice ? 0.021 : 0.028) * rand(r, 0.814, 1.263)
    const drop = rice ? mix(-0.82, -0.39, q) : mix(0.51, 0.704, q)
    kernel(dst, p, a, width, drop * length, tint(color, rand(r, 0.858, 1.149)), 0.529 * length, 0.754 + 0.246 * q, i % 3 !== 0)
  }
}

function feather(dst, lod, variant, r) {
  const tan = variant === 0 ? [0.821, 0.693, 0.382] : variant === 1 ? [0.868, 0.803, 0.611] : [0.793, 0.55, 0.276]
  const low = [0.068, 0.129, 0.046]
  const end = [0.347, 0.434, 0.087]
  const a = r() * TAU
  const h = rand(r, 0.508, 0.783)
  for (let i = 0; i < (lod === 0 ? 0 : lod === 1 ? 3 : 2); i++) {
    const yaw = a + i * 2.156
    spray(dst, radial(yaw, 0.057, -0.018), yaw, 0.687, h * 1.092, 2, low, tan, lod === 1, 0.221)
  }
  if (lod) return
  for (let i = 0; i < 9; i++) {
    const t = a + 2.399 * i
    const sample = radial(t, rand(r, 0.039, 0.19), -0.027)
    spike(dst, r, sample, t, h * rand(r, 0.788, 1.179), tan)
    for (let j = 0; j < 3; j++) {
      ribbon(dst, sample, t + j * 1.867, rand(r, 0.231, 0.473), rand(r, 0.068, 0.231), rand(r, 0.0086, 0.0131), low, tint(end, rand(r, 0.84, 1.27)), 0, 0.241, rand(r, -0.715, 0.715))
    }
  }
}

function grain(dst, r, start, angle, h, fade, gold, awn) {
  const tip = start.clone().add(radial(angle, 0.011 * fade, -h))
  const n = radial(angle, 0.68, 0.732)
  const B = radial(angle + 1.571, 0.00426 * fade)
  const a = start.clone().lerp(tip, 0.338)
  const b = start.clone().lerp(tip, 0.729)
  const mid = dst.P.length / 3
  const base = tint(gold, 0.791, 0.716, 0.714)
  const lit = blend(gold, [1.0, 0.854, 0.519], 0.322)
  add(dst, start, n, 0.042, 1, base)
  add(dst, a.clone().add(B), n, 0.017, 1, gold)
  add(dst, a.clone().addScaledVector(B, -0.84), n, 0.101, 1, lit)
  add(dst, b.clone().addScaledVector(B, 0.831), n, 0.028, 1, gold)
  add(dst, b.clone().addScaledVector(B, -0.917), n, 0.087, 1, lit)
  add(dst, tip, n, 0.076, 1, base)
  dst.F.push(mid, mid + 1, mid + 2, mid + 1, mid + 2, mid + 3, mid + 2, mid + 3, mid + 4, mid + 3, mid + 4, mid + 5)
  if (awn) {
    const p = tip.clone().add(radial(angle, 0.008, -h * 0.831))
    add(dst, p, n, 0.0625, 1, lit)
    dst.F.push(mid + 3, mid + 5, mid + 6)
  }
}

function panicle(dst, r, o, angle, H, tan, lod = 0) {
  const along = radial(angle, 1)
  const side = radial(angle + 1.57, 1)
  const bow = rand(r, 0.14, 0.229)
  const sway = rand(r, -0.048, 0.066)
  const seed = rand(r, 0.87, 1.056)
  const anchor = o.clone().addScaledVector(along, rand(r, 0.058, 0.126))
  anchor.y += H * 0.819
  const low = [0.114, 0.171, 0.051]
  const straw = [0.424, 0.366, 0.084]
  const a = o.clone().lerp(anchor, 0.5).addScaledVector(along, -0.027)
  shoot(dst, o, a, anchor, 0.0031, low, straw, 1, angle)
  const ear = (u) => {
    const p = anchor.clone().addScaledVector(along, bow * u * (0.718 + 0.282 * u))
    p.addScaledVector(side, sway * u * u)
    p.y += seed * (0.102 * Math.sin(u * 2.529) - 0.126 * u * u)
    return p
  }
  const n = lod ? 4 : 7
  const first = dst.P.length / 3
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const q = ear(t)
    const s = radial(angle + 1.57, 0.00271 - 0.00123 * t)
    const dye = blend(straw, tan, t)
    add(dst, q.clone().sub(s), UP, 0.019, 1, dye)
    add(dst, q.clone().add(s), UP, 0.091, 1, tint(dye, 0.857))
    if (i) pair(dst, first + 2 * i - 2)
  }
  if (lod) return
  for (let i = 0; i < 8; i++) {
    const u = i / 8 + 0.067
    const p = ear(u)
    const s = i % 2 ? -1 : 1
    const w = rand(r, 0.014, 0.041) * (1.0 - 0.5 * u)
    const lateral = angle + s * rand(r, 0.648, 1.73)
    const end = p.clone().add(radial(lateral, w, -0.014 - 0.014 * r()))
    const mid = p.clone().lerp(end, 0.5).addScaledVector(UP, 0.004)
    const j = dst.P.length / 3
    add(dst, p, UP, 0.031, 1, tan)
    add(dst, end, UP, 0.081, 1, tan)
    add(dst, p.clone().addScaledVector(UP, -0.0027), UP, 0.069, 1, straw)
    dst.F.push(j, j + 1, j + 2)
    const k = 1.0 - 0.264 * u
    const dye = tint(tan, rand(r, 0.881, 1.06))
    grain(dst, r, end, lateral + 0.186 * s, 0.018 * seed, k, dye, r() > 0.35)
    grain(dst, r, mid, lateral - 0.954 * s, 0.016 * seed, k * 0.92, tint(dye, 0.974, 0.836, 0.787), false)
    if (i % 2 === 0) grain(dst, r, p, lateral + 0.732 * s, 0.019 * seed, k * 0.836, dye, true)
  }
}

function rice(dst, lod, variant, r) {
  const h = 0.851 + (variant % 3) * 0.039
  const low = [0.117, 0.168, 0.051]
  const top = [0.471, 0.364, 0.093]
  const tan = [0.877, 0.519, 0.136]
  const crown = [0.682, 0.391, 0.079]
  for (let j = -1; j <= 1; j++) {
    const row = 0.316 * j
    if (lod) {
      const w = lod === 1 ? 1.056 : 1.116
      const middle = blend(crown, top, 0.731)
      const m = rand(r, 0.937, 1.136)
      spray(dst, V(row, -0.027, 0), 1.541 + (j % 2) * 0.226, w, h * 1.039, 6, low, tint(middle, m), lod === 1, 0.11 * j)
      if (j || lod === 1) spray(dst, V(0, -0.032, row), -0.126 + 0.187 * j, w, h * (j ? 1.058 : 1.014), 6, low, j ? middle : top, lod === 1, -0.072 * j)
      if (lod === 1) panicle(dst, r, V(row, -0.024, rand(r, -0.239, 0.251)), TAU * r(), h * 0.953, tan, 1)
      continue
    }
    for (let i = -1; i <= 1; i++) {
      const p = V(row + rand(r, -0.022, 0.021), -0.032, i * 0.319 + rand(r, -0.033, 0.033))
      const a = r() * TAU
      const height = rand(r, 0.918, 1.061) * h
      for (let k = 0; k < 11; k++) {
        const d = k * 2.392 + a
        const t = r()
        const start = radial(d, rand(r, 0.0, 0.036)).add(p)
        const hue = blend(top, [0.276, 0.352, 0.081], r() * 0.826)
        ribbon(dst, start, d, height * (0.719 + 0.297 * t), 0.114 + 0.236 * t, 0.007 + r() * 0.0051, low, tint(hue, rand(r, 0.774, 1.129)), 0, 0.082 + t * 0.31, rand(r, -0.58, 0.59))
      }
      for (let k = 0; k < (i === 0 && j === 0 ? 3 : 2); k++) {
        const angle = k * 2.786 + a
        const base = radial(angle, 0.029).add(p)
        panicle(dst, r, base, angle, height * rand(r, 0.889, 1.048), tint(tan, rand(r, 0.794, 1.13)))
      }
    }
  }
}

function corolla(dst, r, pos, R, yaw, angle, kind, petals = 8) {
  const top = radial(yaw, Math.sin(angle), Math.cos(angle))
  const across = radial(yaw + Math.PI * 0.5, 1)
  const forward = V().crossVectors(top, across).normalize()
  const mid = [0.957, 0.649, 0.131]
  const hub = [0.735, 0.331, 0.044]
  const C = [[0.999, 0.971, 0.873], [0.984, 0.641, 0.216], [0.491, 0.524, 0.953], [0.978, 0.543, 0.554]][kind]
  const tint0 = blend(C, kind === 2 ? [0.522, 0.283, 0.561] : [0.818, 0.418, 0.221], 0.414)
  const d = dst.P.length / 3
  add(dst, pos.clone().addScaledVector(top, R * 0.237), top, 0.06, 1, mid)
  for (let j = 0; j < petals; j++) {
    const a = ((j + 0.4) * TAU) / petals
    const p = pos.clone().addScaledVector(across, Math.cos(a) * 0.349 * R).addScaledVector(forward, Math.sin(a) * 0.349 * R).addScaledVector(top, R * 0.064)
    add(dst, p, top, 0.032, 1, tint(hub, 0.847 + r() * 0.263))
    dst.F.push(d, d + 1 + j, d + 1 + ((j + 1) % petals))
  }
  for (let i = 0; i < petals; i++) {
    const a = ((i + r() * 0.063) * TAU) / petals
    const axis = across.clone().multiplyScalar(Math.sin(a)).addScaledVector(forward, Math.cos(a))
    const side = V().crossVectors(top, axis)
    const length = R * (0.881 + 0.256 * r())
    const width = R * (kind === 2 ? 0.422 : 0.271)
    const height = R * (0.157 + r() * 0.176)
    const j = dst.P.length / 3
    const normal = top.clone().addScaledVector(axis, -0.219).normalize()
    const P = (t, s, h) => pos.clone().addScaledVector(axis, length * t).addScaledVector(top, height * h).addScaledVector(side, width * s)
    add(dst, P(0.132, 0, 0.253), top, 0.061, 1, tint0)
    add(dst, P(0.641, -1, 0.543), normal, 0.037, 1, tint(C, 0.947))
    add(dst, P(0.667, 1, 0.558), normal, 0.099, 1, C)
    add(dst, P(0.922, -0.724, 1), normal, 0.045, 1, C)
    add(dst, P(0.979, 0.576, 0.893), normal, 0.074, 1, C)
    add(dst, P(1.021, -0.121, 0.841), normal, 0.062, 1, C)
    dst.F.push(j, j + 1, j + 2, j + 1, j + 2, j + 3, j + 2, j + 3, j + 4, j + 3, j + 4, j + 5)
  }
}

function bloom(dst, lod, variant, r) {
  const warm = [[0.936, 0.917, 0.829], [1, 0.746, 0.232], [0.704, 0.632, 0.965], [0.926, 0.673, 0.664]][variant]
  const leaf = [0.138, 0.274, 0.079]
  const H = variant === 2 ? 0.426 : 0.368
  const a = TAU * r()
  if (lod) {
    for (let j = 0; j < (lod === 1 ? 3 : 2); j++) {
      const angle = a + j * 2.227
      spray(dst, radial(angle, 0.053, -0.023), angle, 0.518, H * 1.207, 4, leaf, warm, lod === 1, 0.071)
    }
    return
  }
  const n = variant === 2 ? 8 : 6
  for (let i = 0; i < n; i++) {
    const t = i * 2.39996 + a
    const rad = rand(r, 0.091, 0.247)
    const s = radial(t, rad, -0.03)
    const h = H * (0.83 + r() * 0.312) + 0.046 * (1.0 - Math.abs(i / n - 0.412))
    const mid = s.clone().add(radial(t + 0.61, 0.022, h * 0.463))
    const head = s.clone().add(radial(t, 0.059, h))
    shoot(dst, s, mid, head, 0.00295, leaf, [0.213, 0.402, 0.108], 1, t)
    for (let j = 0; j < 4; j++) {
      const point = mid.clone().lerp(s, j * 0.267)
      const angle = t + j * 2.713
      ribbon(dst, point, angle, 0.106, 0.086, 0.019, leaf, [0.269, 0.453, 0.091], 0, 0.493, 0.472, 0.43 * (1 - j * 0.223))
    }
    corolla(dst, r, head, 0.034 + rand(r, -0.006, 0.012), t + 0.361, rand(r, 0.317, 1.3), variant, variant === 2 ? 5 : 9)
  }
}

function fern(dst, lod, variant, r) {
  const base = [0.043, 0.129, 0.057]
  const leaf = [0.183, 0.384, 0.118]
  const tip = [0.343, 0.524, 0.179]
  const a = r() * TAU
  if (lod) {
    for (let i = 0; i < (lod === 1 ? 4 : 2); i++) {
      spray(dst, V(0, -0.031, 0), a + i * 1.918, 0.918, 0.491, 3, base, tip, lod === 1, 0.363)
    }
    return
  }
  for (let i = 0; i < 7; i++) {
    const t = i * 2.396 + a
    const root = radial(t, 0.031, -0.017)
    const length = rand(r, 0.211, 0.437)
    const h = rand(r, 0.333, 0.556)
    const on = (u) => root.clone().add(radial(t, length * u, h * u * (1.0 - 0.502 * u)))
    shoot(dst, root, on(0.5), on(1), 0.0036, base, tip, 1, t)
    for (let k = 0; k < 9; k++) {
      const u = 0.245 + 0.087 * k
      const b = blend(base, leaf, u)
      for (const sign of [-1, 1]) {
        const p = on(u + 0.021 * sign)
        ribbon(dst, p, t + sign * (0.876 + 0.471 * (1 - u)), 0.073, 0.117 * (1.0 - 0.641 * u), 0.0124 * (1.0 - 0.496 * u), b, blend(leaf, tip, u), 1, 0.18 + 0.531 * u, 0.153 * sign, u)
      }
    }
  }
}

const plant = { grass, feather, rice, bloom, fern }

export function cookPacket(kind = 'grass', seed = 0, lod = 0, MeshClass = PlantMesh) {
  const bake = plant[kind]
  if (!bake) throw new RangeError('Unrecognised plant ' + kind)
  const variant = Math.abs(seed | 0) % counts[kind]
  lod = clamp(lod | 0, 0, 2)
  const key = kind + '.' + variant + '.' + lod
  if (table.has(key)) return table.get(key)
  const dst = new MeshClass()
  bake(dst, lod, variant, seeded(7192 + 21397 * variant))
  const geo = dst.toGeo('ecology/' + key, true)
  const bounds = kind === 'rice' ? [0, 0.412, 0, 1.02] : kind === 'grass' ? [0, 0.191, 0, 0.991] :
    kind === 'feather' ? [0, 0.411, 0, 0.836] : kind === 'fern' ? [0, 0.223, 0, 0.849] : [0, 0.223, 0, 0.714]
  const desc = { id: 'ecology/' + kind, seed: variant, part: 'leaves', lod, bounds, resolve: (level) => cookPacket(kind, variant, level, MeshClass) }
  Object.defineProperty(geo, 'growth', { value: desc })
  table.set(key, geo)
  return geo
}

export function disposePacketCache() {
  for (const g of table.values()) g.dispose()
  table.clear()
}
