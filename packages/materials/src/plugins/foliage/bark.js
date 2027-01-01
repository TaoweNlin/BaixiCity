import * as T from 'three'
import { seeded, drawOnce } from './kit.js'

const bank = []
const clamp = (x) => Math.max(0, Math.min(255, x))

function noiseGrid(random, n, m) {
  const data = Float32Array.from({ length: n * m }, () => random() - 0.5)
  return (u, v) => {
    u = (u + 4) * n
    v = (v + 4) * m
    const x = u | 0
    const y = v | 0
    const s = u - x
    const t = v - y
    const h = s * s * (3 - 2 * s)
    const k = t * t * (3 - 2 * t)
    const i = x % n
    const j = y % m
    const a = (i + 1) % n
    const b = (j + 1) % m
    return (data[j * n + i] * (1 - h) + data[j * n + a] * h) * (1 - k) +
      (data[b * n + i] * (1 - h) + data[b * n + a] * h) * k
  }
}

// Long furrows and interrupted bark scales are two different frequencies.
// Short pale lenticels cross the grain on cherries. Do not reuse raw RGB
// as the height field: pale lichen is mostly a change of colour.
function bake(ctx, width, height, pink) {
  const random = seeded(357731 + Number(pink))
  const primary = noiseGrid(random, 11, 8)
  const mid = noiseGrid(random, 24, 13)
  const flecks = noiseGrid(random, 81, 57)
  const stain = noiseGrid(random, 27, 24)
  const canal = noiseGrid(random, 72, 20)
  const splinters = noiseGrid(random, 173, 87)
  const crag = noiseGrid(random, 41, 19)
  const ash = noiseGrid(random, 11, 18)
  const h = new Float32Array(width * height)
  const rma = new Uint8Array(width * height * 4)
  const image = ctx.createImageData(width, height)
  const data = image.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = y * width + x
      const u = x / width
      const v = y / height
      const land = primary(u, v)
      const tone = mid(u, v)
      const blur = stain(u, v)
      const tiny = flecks(u, v)
      const s = u + 0.019 * land + 0.0124 * tone + 0.00185 * tiny
      const fiss = canal(s, v)
      const rib = crag(s, v)
      const fissure = Math.max(0, 0.693 - 4.66 * Math.abs(fiss - 0.037)) * Math.max(0.21, 0.741 + rib)
      const breakage = Math.max(0, 0.83 - 7.38 * Math.abs(rib - 0.084)) * (0.81 - 0.611 * tiny)
      const fiber = splinters(s + 0.003 * fiss, v)
      const glint = Math.max(0, 0.41 - 4.391 * Math.abs(fiss + 0.147))
      const surface = land * 0.242 + tone * 0.177 + tiny * 0.147 + fiber * 0.23 + rib * 0.174 + glint * 0.219
      const depth = fissure * (pink ? 0.291 : 0.409) + breakage * 0.339
      const mold = Math.max(0, ash(u, v) + blur * 0.284 + tiny * 0.357 - 0.142)
      const flake = (random() - 0.5) * 0.153
      h[k] = 0.598 + surface - depth + 0.056 * (random() - 0.5)
      const brightness = surface * 0.883 + flake + blur * 0.109 - depth * 0.969
      const p = k * 4
      const hue = pink ? 6 : -2
      data[p] = clamp(173 + hue + brightness * 151 + mold * 26)
      data[p + 1] = clamp(158 - hue * 0.47 + brightness * 149 + mold * 49)
      data[p + 2] = clamp(143 + hue * 0.61 + brightness * 135 + mold * 43)
      data[p + 3] = 255
      rma[p] = clamp(248 - depth * 115)
      rma[p + 1] = clamp(228 + tiny * 32 + depth * 53 + fiber * 24)
      rma[p + 2] = 0
      rma[p + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  ctx.lineCap = 'round'
  const line = (x, y, w, d, skew, kink, alpha) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + w * 0.47 + kink, y + skew * 0.35, x + w, y + skew)
    ctx.strokeStyle = alpha
    ctx.lineWidth = d
    ctx.stroke()
  }
  for (let j = 0; j < (pink ? 1505 : 711); j++) {
    const x = random() * width
    const y = random() * height
    const w = (1.784 + random() ** 2.69 * (pink ? 22 : 12)) * (j % 8 ? 0.91 : 1.64)
    const d = random() * 0.85 + w * 0.085 + 0.28
    const slope = (random() - 0.5) * w * 0.237
    for (const dx of [0, -width]) {
      if (x + dx + w < 0) continue
      line(x + dx, y, w, d * 1.31, slope, -1, '#593e3876')
      line(x + dx + 0.76, y + d * 0.39, w * 0.87, d * 0.604, slope, 0.73, '#ffe1b79e')
      if (j % 4 === 0) line(x + dx + w * 0.15, y - d * 0.491, w * 0.27, d * 0.46, slope * 0.2, 0, '#fff0d58e')
    }
  }
  const final = ctx.getImageData(0, 0, width, height).data
  const normal = new Uint8Array(width * height * 4)
  for (let i = 0; i < h.length; i++) h[i] += (final[i * 4] - data[i * 4]) * 0.00114
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x
      const p = 4 * at
      const w = (i, j) => h[((j + height) % height) * width + (i + width) % width]
      const dx = (w(x - 1, y) - w(x + 1, y)) * 0.791 + (w(x - 3, y) - w(x + 3, y)) * 0.352
      const dy = (w(x, y + 1) - w(x, y - 1)) * 0.882 + (w(x, y + 3) - w(x, y - 3)) * 0.307
      const n = 127.49 / Math.hypot(1, dx, dy)
      normal[p] = 127.5 + dx * n
      normal[p + 1] = 127.5 + dy * n
      normal[p + 2] = 127.5 + n
      normal[p + 3] = 255
    }
  }
  return { normal, rma }
}

function details(bytes, w, h, name) {
  const t = new T.DataTexture(bytes, w, h, T.RGBAFormat)
  t.name = name
  t.flipY = true
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipMapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 6
  t.needsUpdate = true
  return t
}

export function sapwood(pink = false) {
  const key = +!!pink
  if (bank[key]) return bank[key]
  const w = 512
  const h = 1024
  let layers
  const m = drawOnce('foliage.bark-' + key, w, h, (g) => {
    layers = bake(g, w, h, pink)
  }, { unlit: false, readback: true })
  m.name = 'foliage.bark'
  m.userData.foliage = 'bark'
  m.roughness = 0.962
  m.metalness = 0.0
  m.vertexColors = true
  m.map.wrapS = m.map.wrapT = T.RepeatWrapping
  m.map.needsUpdate = true
  if (layers) {
    m.normalMap = details(layers.normal, w, h, 'foliage.ridges-' + key)
    m.normalScale.set(0.912, 0.863)
    m.roughnessMap = details(layers.rma, w, h, 'foliage.flake-' + key)
  }
  return (bank[key] = m)
}

let patch
export function loam() {
  if (patch) return patch
  const side = 384
  const random = seeded(432890)
  const humus = noiseGrid(random, 26, 29)
  const gravel = noiseGrid(random, 91, 117)
  const chip = noiseGrid(random, 114, 151)
  const stains = noiseGrid(random, 7, 6)
  let norm
  patch = drawOnce('foliage.soil', side, side, (g, w, h) => {
    const bmp = g.createImageData(w, h)
    const c = bmp.data
    const H = new Float32Array(w * h)
    norm = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w
        const v = y / h
        const i = w * y + x
        const fine = (random() - 0.5) * 0.44
        const a = humus(u, v)
        const wet = stains(u, v)
        const b = gravel(u, v)
        const s = chip(u, v)
        const moss = Math.max(0, wet * 0.835 + a * 0.331 - 0.123) * 1.378
        const fleck = Math.max(0, s - 0.216) * 2.0
        const fissure = Math.max(0, 0.227 - 3.34 * Math.abs(b + 0.037)) * (0.65 - a)
        const surface = a * 0.38 + b * 0.6 + fine + fleck * 0.55 - fissure
        H[i] = surface
        const base = 173 + surface * 132 - wet * 24
        c[i * 4] = clamp(base + 11.0 - moss * 124)
        c[i * 4 + 1] = clamp(base + moss * 77.0)
        c[i * 4 + 2] = clamp(base - 14.0 - moss * 37.0 + fleck * 32.0)
        c[i * 4 + 3] = 255
      }
    }
    g.putImageData(bmp, 0, 0)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = 4 * (w * y + x)
        const f = (s, t) => H[((h + t) % h) * w + (w + s) % w]
        const a = (f(x - 1, y) - f(x + 1, y)) * 0.782 + (f(x - 2, y) - f(x + 2, y)) * 0.314
        const b = (f(x, y + 1) - f(x, y - 1)) * 0.772 + (f(x, y + 2) - f(x, y - 2)) * 0.319
        const k = 127.49 / Math.hypot(a, b, 1)
        norm[p] = 127.5 + a * k
        norm[p + 1] = 127.5 + b * k
        norm[p + 2] = 127.5 + k
        norm[p + 3] = 255
      }
    }
  }, { unlit: false })
  patch.name = 'foliage.soil'
  patch.userData.foliage = 'soil'
  patch.vertexColors = true
  patch.roughness = 0.94
  if (norm) patch.normalMap = details(norm, side, side, 'foliage.grit')
  return patch
}
