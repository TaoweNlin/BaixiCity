import * as T from 'three'
import { seeded } from './helpers.js'
import { mix, rand, clamp, TAU, noise } from './site.js'

const cache = {}
const rgb = (v) => 'rgb(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v) + ')'

function line(g, x, y, cx, cy, u, v, w, ink) {
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(cx, cy, u, v)
  g.strokeStyle = ink
  g.lineWidth = w
  g.stroke()
}

// Each spray combines narrow standing blades, bowed seed stems and low
// leaves. The same cross-section is modelled as individual blades nearby.
function sweep(g, r, x, y, dx, l, w, c) {
  const bx = x + 0.281 * dx + rand(r, -9, 9)
  const by = y - l * (0.627 + 0.234 * r())
  const base = w * (0.513 + 0.24 * r())
  g.beginPath()
  g.moveTo(x - base, y)
  g.quadraticCurveTo(bx - w, by, x + dx, y - l)
  g.quadraticCurveTo(bx + w, by, x + base, y)
  g.fillStyle = rgb(c)
  g.fill()
  if (w < 2.91) return
  line(g, x, y, bx, by, x + dx, y - l, 0.6, '#ffffff77')
}

function head(g, r, x, y, a, scale, lit) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(scale, scale)
  const bow = rand(r, -3, 3)
  line(g, 0, 0, bow, -21, bow, -49, 1.4, rgb(lit))
  for (let i = 0; i < 17; i++) {
    const t = i / 17
    const s = i % 2 ? -1 : 1
    const length = (1.0 - t * 0.49) * (5 + 6 * r())
    const ax = bow * (1 - (1 - t) ** 2)
    const ay = t * -47
    const x1 = ax + length * s * 0.382
    const y1 = ay - length
    line(g, ax, ay, ax + length * s * 0.219, ay - length * 0.488, x1, y1, 2.13 + 1.41 * r(), rgb(Math.min(255, lit - 5 + 18 * r())))
    line(g, x1, y1, x1 + 0.11 * length * s, y1 - length * 0.32, x1 + 0.33 * length * s, y1 - length * 0.733, 0.91, '#fff7ca')
  }
  g.restore()
}

function petals(g, r, x, y, radius) {
  g.save()
  g.translate(x, y)
  g.rotate(r() * TAU)
  g.scale(1, 0.57 + 0.3 * r())
  for (let i = 0; i < 7; i++) {
    g.rotate(TAU / 7)
    g.beginPath()
    g.moveTo(-radius * 0.117, 0)
    g.bezierCurveTo(-radius * 0.474, -radius * 0.756, -radius * 0.143, -radius, 0, -radius)
    g.bezierCurveTo(radius * 0.314, -radius, radius * 0.432, -radius * 0.533, radius * 0.127, 0)
    g.fillStyle = '#fff4db'
    g.fill()
  }
  g.beginPath()
  g.arc(0, 0, radius * 0.362, 0, TAU)
  g.fillStyle = '#e9aa4d'
  g.fill()
  g.restore()
}

// Keep the distant silhouette of rice arched over its stalk. Its glumes
// alternate on short hanging branchlets, just as in the solid geometry.
function riceCard(g, r) {
  const roots = [51, 129, 205]
  for (const root of roots) {
    const n = 12 + r() * 3
    for (let i = 0; i < n; i++) {
      const x = root + rand(r, -9, 9)
      const dx = clamp(x + rand(r, -57, 62), 9, 247) - x
      sweep(g, r, x, 325, dx, rand(r, 141, 239), rand(r, 1.73, 3.58), rand(r, 188, 248))
    }
    for (let k = 0; k < 3; k++) {
      const x = root + rand(r, -7, 7)
      const s = k % 2 ? -1 : 1
      const X = x + s * rand(r, 9, 23)
      const Y = rand(r, 49, 93)
      const bend = s * rand(r, 31, 57)
      const shade = rgb(rand(r, 198, 233))
      line(g, x, 324, x + 6 * s, 146, X, Y, 1.81, shade)
      const px = (u) => X + bend * u
      const py = (u) => Y - 36 * Math.sin(u * 2.587) + 41 * u * u
      g.beginPath()
      g.moveTo(X, Y)
      g.strokeStyle = '#f7eacb'
      g.lineWidth = 1.48
      for (let j = 0; j <= 11; j++) g.lineTo(px(j / 11), py(j / 11))
      g.stroke()
      for (let j = 0; j < 8; j++) {
        const t = (j + 0.31) / 8
        const a = px(t)
        const b = py(t)
        const dx = (j % 2 ? -1 : 1) * rand(r, 3, 7)
        const dy = rand(r, 5, 13)
        line(g, a, b, a + dx, b + dy * 0.52, a + dx, b + dy, 1.31, shade)
        for (let i = 1; i <= 2; i++) {
          const ex = a + (dx * i) / 2
          const ey = b + (dy * i) / 2
          g.beginPath()
          g.ellipse(ex, ey, 1.21, 2.99, -0.321 * dx * 0.38, 0, TAU)
          g.fillStyle = rgb(rand(r, 221, 255))
          g.fill()
        }
      }
    }
  }
}

function sprite(g, r, k) {
  if (k === 6) {
    riceCard(g, r)
    return
  }
  if (k === 0) {
    g.fillStyle = '#f4f5ee'
    g.fillRect(0, 0, 256, 320)
    const l = g.createLinearGradient(0, 0, 256, 0)
    const marks = [
      [0, '#f8f9ee'], [0.128, '#e8efd9'], [0.446, '#eef1e4'], [0.491, '#fbfbf3'],
      [0.509, '#fffdf5'], [0.534, '#d3decb'], [0.644, '#e8e9db'], [0.927, '#f9ead6'], [1, '#fff7e3']
    ]
    for (const [x, col] of marks) l.addColorStop(x, col)
    g.fillStyle = l
    g.fillRect(0, 0, 256, 320)
    for (let j = 0; j < 81; j++) {
      const x = r() * 236 + 10
      g.fillStyle = r() > 0.56 ? '#ffffff25' : '#769e7a15'
      g.fillRect(x, r() * 98, rand(r, 0.46, 1.75), 147 + r() * 172)
    }
    return
  }
  const grain = k === 6
  const flower = k === 4
  const spear = k === 2
  const reeds = k === 3 || k === 5
  const dense = k === 7
  const plumes = grain ? 8 : spear ? 4 : flower ? 6 : 0
  if (plumes) {
    for (let i = 0; i < plumes; i++) {
      const x = 128 + (r() - 0.5) * (flower ? 143 : 68)
      const u = 42 + ((i + r() * 0.91) * 167) / plumes
      const v = rand(r, 47, flower ? 136 : 89)
      const c = rand(r, 169, 239)
      line(g, x, 324, x - 12, v + 41, u, v, grain ? 2.63 : 2.08, flower ? '#669550' : rgb(c))
      if (flower) petals(g, r, u, v, rand(r, 13, 24))
      else head(g, r, u, v, (u - 123) * 0.004, rand(r, 0.719, 1.087), rand(r, 222, 255))
    }
  }
  const N = flower ? 16 : dense ? 72 : reeds ? 38 : grain ? 37 : 48
  const height = flower ? 153 : grain ? 236 : reeds ? 289 : 274
  const lean = reeds ? 32 * (k === 3 ? -1 : 1) : 17
  const roots = Array.from({ length: reeds || grain ? 3 : 6 }, (_, i) => 43 + i * (reeds || grain ? 81 : 33) + r() * 14)
  for (let i = 0; i < N; i++) {
    const root = r.pick(roots)
    const x = root + rand(r, -12, 12)
    const center = Math.max(0.0, 1.0 - ((x - 128) / 132) ** 2)
    const span = height * (0.35 + 0.63 * r()) * (0.79 + 0.231 * center)
    const w = rand(r, 2.1, grain ? 5.74 : dense ? 6.92 : 5.39)
    const dx = clamp(x + lean * 0.6 + rand(r, -51, 56), 8, 246) - x
    const c = rand(r, 172, 254)
    sweep(g, r, x, 324, dx, span, w, c)
  }
}

export function bladeAtlas() {
  if (cache.map) return cache.map
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 3072
  c.height = 480
  const g = c.getContext('2d')
  g.scale(1.5, 1.5)
  for (let i = 0; i < 8; i++) {
    g.save()
    g.translate(i * 256, 0)
    g.beginPath()
    g.rect(i ? 7 : 0, 0, i ? 242 : 256, 320)
    g.clip()
    sprite(g, seeded(183542 + i * 19871), i)
    g.restore()
  }
  const map = (cache.map = new T.CanvasTexture(c))
  map.name = 'ecology.blade-atlas'
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Both colour and shadow passes use the viewer, never the sun camera.
export function bladeSurface() {
  if (cache.grass) return cache.grass
  const map = bladeAtlas()
  const m = (cache.grass = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.301 }))
  m.name = 'ecology.grass'
  m.userData.skipTide = true
  m.userData.ecology = 'grass'
  m.shadowSide = T.DoubleSide
  return m
}

// One seamless tile for ribs of soil, pebbles and stubble. The material in
// shader.js reads a second octave in world space to break the repetition.
export function earthMap() {
  if (cache.earth) return cache.earth
  const n = 512
  const count = n * n
  const r = seeded(84913)
  const values = new Uint8Array(count * 4)
  for (let i = 0; i < count; i++) {
    const x = (i % n) / n
    const z = ((i / n) | 0) / n
    const grain = r()
    const dust = noise(x * 37, z * 37, 57, 37)
    const stone = noise(x * 81, z * 81, 178, 81)
    const dry = noise(x * 9, z * 9, 157, 9)
    const mottled = 0.391 * stone + 0.287 * dust + 0.179 * dry + 0.143 * grain
    const gray = clamp(0.448 + 0.552 * mottled)
    values[i * 4] = 255 * clamp(gray + 0.074 * (dry - 0.467))
    values[i * 4 + 1] = 255 * gray
    values[i * 4 + 2] = 255 * clamp(gray - 0.055 * (dry - 0.467))
    values[i * 4 + 3] = 255
  }
  // Stubble and worn chips. Both wrap at the tile seam. Visual interest
  // comes from clusters of short marks, rather than uniform pixel noise.
  function mark(x, z, energy) {
    const index = 4 * ((Math.floor(x) & (n - 1)) + n * (Math.floor(z) & (n - 1)))
    for (let j = 0; j < 3; j++) values[index + j] = clamp(values[index + j] + energy, 0, 255)
  }
  for (let i = 0; i < 861; i++) {
    const xc = r() * n
    const zc = r() * n
    const orient = TAU * r()
    const cool = r() > 0.38 ? 1 : -1
    const length = 3 + r() * 13
    for (let j = 0; j < 4 + r() * 7; j++) {
      const lx = xc + (r() - 0.5) * length * 2
      const lz = zc + (r() - 0.5) * length * 2
      const a = orient + rand(r, -1.361, 1.361)
      const span = length * (0.41 + 0.64 * r())
      for (let k = 0; k < span; k++) {
        const u = k / span
        const x = lx + k * Math.sin(a + 0.263 * u)
        const z = lz + k * Math.cos(a + 0.263 * u)
        mark(x, z, (18 + 31 * u) * cool)
        if (k < span * 0.61) mark(x, z + 1, -23 * cool)
      }
    }
  }
  const tex = (cache.earth = new T.DataTexture(values, n, n, T.RGBAFormat))
  tex.name = 'ecology.soil-map'
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function soilSurface() {
  if (cache.ground) return cache.ground
  const m = (cache.ground = new T.MeshStandardMaterial({ map: earthMap(), roughness: 0.913, vertexColors: true }))
  m.name = 'ecology.soil'
  m.userData.skipTide = true
  m.userData.ecology = 'soil'
  return m
}

export function disposeEcologyMaterials() {
  cache.grass?.dispose?.()
  cache.map?.dispose?.()
  cache.ground?.dispose?.()
  cache.earth?.dispose?.()
  for (const k of Object.keys(cache)) delete cache[k]
}
