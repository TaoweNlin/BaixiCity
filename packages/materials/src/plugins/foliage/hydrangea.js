import { Vector3 } from 'three'

const V = (...a) => new Vector3(...a)
const tau = Math.PI * 2
const up = V(0, 1, 0)
const east = V(1, 0, 0)

// Four rounded sepals, faint radiating veins, and a tiny fertile centre.
// This occupies the fourth cell of the shared 4 x 4 foliage atlas.
export function hydrangeaMask(g, r) {
  g.save()
  g.translate(128, 128)
  g.rotate(-Math.PI / 2)
  for (let k = 0; k < 4; k++) {
    g.save()
    g.rotate(k * Math.PI * 0.5)
    const length = 106 + r() * 4
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-32, -13, -55, -62, -38, -87)
    g.bezierCurveTo(-29, -102, -11, -length, 1, -length + 3)
    g.bezierCurveTo(31, -length - 1, 44, -83, 42, -67)
    g.bezierCurveTo(44, -40, 21, -12, 0, 0)
    const tint = g.createLinearGradient(-4, 7, 9, -length)
    tint.addColorStop(0, '#d6c8c4')
    tint.addColorStop(0.227, '#d6c6d3')
    tint.addColorStop(0.721, '#fcf3ef')
    tint.addColorStop(0.97, k % 2 ? '#fffdf9' : '#fff5f8')
    g.fillStyle = tint
    g.fill()
    g.save()
    g.clip()
    for (let i = -6; i <= 6; i++) {
      const x = i * 7.52
      g.lineWidth = i === 0 ? 1.57 : 0.612 + 0.471 * r()
      g.strokeStyle = i === 0 ? '#fefbeee1' : '#9a668151'
      g.beginPath()
      g.moveTo(0, -2)
      g.bezierCurveTo(1 + x * 0.263, -19, x * 1.17, -51, x * 0.75, -102)
      g.stroke()
      if (i === 0) continue
      g.strokeStyle = '#fffde898'
      g.lineWidth = 0.85
      g.beginPath()
      g.moveTo(0, -5)
      g.quadraticCurveTo(x * 0.714, -46, x * 0.89 - 2, -95)
      g.stroke()
    }
    const glare = g.createRadialGradient(-17, -77, 8, -19, -76, 64)
    glare.addColorStop(0, '#fff8efaf')
    glare.addColorStop(0.88, '#f8fbff07')
    g.fillStyle = glare
    g.fillRect(-56, -112, 112, 112)
    g.restore()
    g.restore()
  }
  g.fillStyle = '#fef7de'
  g.beginPath()
  g.arc(0, 0, 12.1, 0, tau)
  g.fill()
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    g.strokeStyle = '#cab378'
    g.lineWidth = 0.91
    g.beginPath()
    g.moveTo(dx * 5, dy * 5)
    g.lineTo(dx * 16, dy * 16)
    g.stroke()
    g.fillStyle = i % 2 ? '#fff8b4' : '#ebd991'
    g.beginPath()
    g.arc(dx * 16, dy * 16, 2.7, 0, tau)
    g.fill()
  }
  g.restore()
}

const n = V(), u = V(), v = V(), normal = V(), q = V(), m = V(), hub = V()
const rims = [
  [[-0.486, 0.46, 0.145], [-0.503, 0.817, 0.256], [-0.291, 1.06, 0.38], [0.034, 1.075, 0.287], [0.339, 0.992, 0.421], [0.479, 0.796, 0.357]],
  [[0, 1.161, 0.32], [0.761, 0.756, 0.507]],
  [[-0.89, 0.87, 0.247]]
].map((shape) => {
  const list = []
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5
    const c = Math.cos(a)
    const s = Math.sin(a)
    for (const [x, y, h] of shape) list.push([y * c - x * s, y * s + x * c, h, i])
  }
  return list
})

// Each blossom is a short cup with a separate normal from the corymb.
// The major tints are vertex colours, so all cultivars share a material.
function floret(dst, o, axis, proxy, radius, strong, roll, color, light, lod) {
  n.copy(axis)
  u.crossVectors(Math.abs(n.y) > 0.873 ? east : up, n).normalize().applyAxisAngle(n, roll)
  v.crossVectors(n, u)
  normal.copy(proxy).multiplyScalar(0.69).addScaledVector(n, 0.52).normalize()
  const k = dst.P.length / 3
  const outline = rims[lod]
  const cusp = (strong ? 0.609 : 1.036) + 0.182 * Math.cos(roll * 2.583)
  const base = 0.875
  const red = color[0] * light
  const green = color[1] * light
  const blue = color[2] * light
  dst.point(o, normal, base, base, red * 0.853, green * 0.83, blue * 0.891)
  for (let i = 0; i < outline.length; i++) {
    const [x, y, h, j] = outline[i]
    const s = 0.982 + 0.096 * Math.sin(j * 2.447 + roll)
    const w = h * cusp + 0.094 * Math.sin(roll + 3.221 * j)
    q.copy(o).addScaledVector(u, x * radius * s).addScaledVector(v, y * radius * s).addScaledVector(n, radius * w)
    m.copy(normal).addScaledVector(u, x * 0.322).addScaledVector(v, y * 0.322).normalize()
    const f = 1.033 + 0.056 * Math.cos(1.927 * j + roll)
    dst.point(q, m, base + x * 0.102, base + y * 0.102, red * f, green * f, blue * f)
    dst.F.push(k, k + i + 1, k + ((i + 1) % outline.length) + 1)
  }
  if (lod || !strong) return
  // Raised central bud. A low rim shades the cream pearl.
  const bud = dst.P.length / 3
  hub.copy(o).addScaledVector(n, radius * 0.137)
  dst.point(hub, n, 0.875, 0.875, 0.969, 0.933, 0.553)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const x = Math.cos(a)
    const y = Math.sin(a)
    q.copy(o).addScaledVector(u, x * 0.138 * radius).addScaledVector(v, y * 0.138 * radius).addScaledVector(n, 0.032 * radius)
    m.copy(n).addScaledVector(u, x * 0.694).addScaledVector(v, y * 0.694).normalize()
    dst.point(q, m, 0.875 + 0.008 * x, 0.875 + 0.008 * y, 0.804, 0.679, 0.24)
    dst.F.push(bud, bud + i + 1, bud + ((i + 1) % 6) + 1)
  }
}

const coast = [
  [[0.408, 0.541, 0.921], [0.583, 0.561, 0.973], [0.613, 0.706, 0.993], [0.551, 0.649, 0.921], [0.831, 0.815, 0.98]],
  [[0.976, 0.421, 0.516], [1, 0.591, 0.682], [0.911, 0.527, 0.661], [1, 0.685, 0.718], [1, 0.774, 0.757]],
  [[0.901, 0.883, 0.711], [0.806, 0.891, 0.669], [0.972, 0.938, 0.832], [1, 0.944, 0.868], [0.789, 0.905, 0.734]],
  [[0.762, 0.601, 0.842], [0.906, 0.673, 0.818], [0.972, 0.769, 0.851], [0.736, 0.686, 0.944], [0.88, 0.762, 0.93]]
]

export function corymb(dst, origin, R, angle, seed, lod, swatch, support, stemTip) {
  const a = V(), b = V(), axis = V(), offset = V(), calyx = V(), base = V(), at = V()
  const r = seed
  const colors = coast[swatch % 4]
  const tilt = 0.14 + 0.471 * r()
  const phase = tau * r()
  axis.set(Math.cos(angle) * tilt, 1, Math.sin(angle) * tilt).normalize()
  a.crossVectors(axis, east).normalize()
  b.crossVectors(axis, a)
  const amount = lod === 2 ? 8 : lod === 1 ? 22 : R > 0.1 ? 57 : 38
  const size = R * (lod === 2 ? 0.691 : lod === 1 ? 0.384 : R > 0.1 ? 0.244 : 0.301)
  const fill = 0.731 + r() * 0.279
  base.copy(stemTip)
  const pedicels = []
  for (let i = 0; i < 5; i++) {
    const t = (i * tau) / 5 + phase
    const junction = origin.clone()
      .addScaledVector(a, 0.411 * R * Math.cos(t))
      .addScaledVector(b, 0.407 * R * Math.sin(t))
      .addScaledVector(axis, -0.044 * R)
    if (lod < 2) support(dst, base, junction, 0.0033, 0.615, lod)
    pedicels.push(junction)
  }
  for (let j = 0; j < amount; j++) {
    const y = 1.0 - ((j + 0.32 + r() * 0.361) * 1.348) / amount
    const turn = phase + 2.39996323 * j + 0.246 * r()
    const l = Math.sqrt(Math.max(0, 1.0 - y * y))
    const x = l * Math.cos(turn)
    const z = l * Math.sin(turn)
    const radial = R * (0.864 + 0.197 * r() + 0.091 * Math.sin(3 * turn + phase))
    offset.copy(a).multiplyScalar(x * radial).addScaledVector(b, z * radial * 0.932)
    offset.addScaledVector(axis, y * radial * fill)
    at.copy(origin).add(offset)
    offset.normalize()
    const pedicel = Math.round(((turn - phase) * 5) / tau) % 5
    if (lod < 2) support(dst, pedicels[pedicel], at, 0.00113 + 0.00068 * r(), 0.74, lod)
    calyx.copy(offset).addScaledVector(axis, 0.457 + r() * 0.337)
      .addScaledVector(a, (r() - 0.5) * 0.442).addScaledVector(b, (r() - 0.5) * 0.449).normalize()
    const tone = (0.707 + 0.172 * y) * (0.845 + 0.212 * r())
    const open = r() > 0.284
    floret(dst, at, calyx, offset, size * (0.816 + 0.341 * r()) * (open ? 1.118 : 0.881), open, turn + 1.316 * r(), r.pick(colors), tone, lod)
  }
}
