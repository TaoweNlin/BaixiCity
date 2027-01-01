// A deterministic, metric field shared by meshing, placement and gameplay.
// The landform is built from an asymmetric chain of spurs, not a radial cone.
export const TAU = Math.PI * 2
export const limit = (n, l = 0, h = 1) => Math.min(h, Math.max(l, n))
export const mix = (a, b, t) => a + (b - a) * t

export function ramp(a, b, x) {
  const t = limit((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export function hash(x, z, seed = 0) {
  let h = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ Math.imul(seed, 1103515245)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function random(seed) {
  let i = 0
  return () => hash(i++, seed, 401)
}

export function noise(x, z, seed = 0) {
  const i = Math.floor(x)
  const j = Math.floor(z)
  let a = x - i
  let b = z - j
  a *= a * (3.0 - 2.0 * a)
  b *= b * (3.0 - 2.0 * b)
  return mix(
    mix(hash(i, j, seed), hash(i + 1, j, seed), a),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), a),
    b
  )
}

const ranges = {
  // [centre X, centre Z, span X, span Z, elevation, shear, edge falloff]
  ridge: [
    [-0.442, 0.061, 0.436, 0.581, 0.769, -0.36, 0.786],
    [-0.084, -0.21, 0.609, 0.427, 0.516, 0.36, 0.76],
    [0.213, -0.114, 0.514, 0.61, 1.0, -0.16, 0.843],
    [0.506, 0.039, 0.386, 0.439, 0.643, 0.32, 0.772],
    [-0.287, 0.347, 0.253, 0.28, 0.356, 0.27, 0.736],
    [0.061, 0.295, 0.22, 0.31, 0.439, -0.62, 0.71]
  ],
  headland: [
    [0.367, -0.093, 0.574, 0.678, 1.0, -0.42, 0.623],
    [0.034, -0.243, 0.444, 0.41, 0.689, -0.31, 0.692],
    [-0.477, 0.129, 0.383, 0.542, 0.364, 0.41, 0.841],
    [-0.176, 0.306, 0.363, 0.347, 0.339, 0.51, 0.71],
    [0.571, 0.322, 0.293, 0.246, 0.565, -0.53, 0.715]
  ],
  terrace: [
    [-0.431, -0.356, 0.393, 0.521, 0.731, -0.29, 0.891],
    [0.135, -0.337, 0.633, 0.62, 1.0, 0.14, 0.85],
    [0.564, -0.151, 0.38, 0.58, 0.73, -0.12, 0.871],
    [-0.394, 0.169, 0.412, 0.348, 0.382, 0.27, 0.947],
    [0.074, 0.277, 0.513, 0.269, 0.298, -0.28, 0.813]
  ],
  crag: [
    [-0.596, -0.129, 0.27, 0.53, 0.588, 0.45, 0.569],
    [-0.177, 0.112, 0.41, 0.538, 1.0, -0.227, 0.595],
    [0.217, -0.199, 0.291, 0.475, 0.747, 0.46, 0.617],
    [0.48, 0.08, 0.265, 0.449, 0.881, 0.287, 0.572],
    [0.717, -0.082, 0.176, 0.322, 0.574, -0.49, 0.518]
  ]
}

export const landProfiles = Object.freeze(Object.keys(ranges))

export function landField(options = {}) {
  const { seed = 1, w = 144, d = 106, h = 32, profile = 'ridge', pads = [] } = options
  if (![w, d, h].every((t) => Number.isFinite(t) && t > 0) || !Number.isFinite(seed)) {
    throw Error('Invalid terrain dimensions')
  }
  if (!Object.hasOwn(ranges, profile)) throw Error('Unknown land profile ' + profile)
  const key = seed | 0
  const r = random(key + 472)
  const flip = r() < 0.47 ? -1 : 1
  const chain = ranges[profile].map((row) => {
    const [x, z, u, v, y, k, curve] = row
    return [
      (x + (r() - 0.5) * 0.084) * flip,
      z + (r() - 0.5) * 0.091,
      1 / (u * (0.93 + 0.17 * r())),
      1 / (v * (0.92 + 0.18 * r())),
      y * (0.927 + 0.14 * r()),
      flip * (k + (r() - 0.5) * 0.297),
      curve
    ]
  })
  const wall = profile === 'crag'
  const quiet = profile === 'terrace'
  const coastShift = r() * 0.197
  const fine = Math.min(w, d) * 0.0083
  const edge = Math.min(1, Math.min(w, d) / 66)
  const base = Math.min(2.68, h * 0.081)
  const bottom = -Math.min(5.5, 2.52 + h * 0.055)
  const padsPrepared = pads.map((p) => ({ ...p, c: Math.cos(p.yaw || 0), s: Math.sin(p.yaw || 0) }))

  function shape(x, z) {
    const u = (x * 2) / w
    const v = (z * 2) / d
    if (Math.abs(u) >= 1 || Math.abs(v) >= 1) return bottom
    const warp = noise(u * 2.16 + 0.141, v * 2.372 + 0.684, key + 7) - 0.5
    const fold = noise(u * 3.314 - 0.271, v * 2.56 - 0.38, key + 173) - 0.5
    const block = noise(u * 7.14 + 0.76, v * 6.84 - 0.849, key + 17) - 0.5
    const pebble = noise(x * 0.296 + z * 0.084, z * 0.229 - x * 0.092, key + 71) - 0.5
    const centerline = 0.095 * Math.sin(3.81 * u + coastShift * 11)
    const border = Math.max(Math.abs(u), Math.abs(v))
    const bound = 1.0 - ramp(0.791, 0.999, border)
    const U = u + (0.173 * warp + 0.067 * block) * bound
    const V = v + (0.251 * fold + 0.084 * block + centerline) * bound
    const cut = Math.sqrt(U * U + V * V * 1.113)
    const fjord = 0.127 * Math.max(0.0, 1.0 - Math.abs(3.51 * (U + 0.169) + 1.24 * (V - 0.639))) * ramp(0.26, 0.817, V)
    const island = 0.882 - cut + 0.091 * warp + 0.071 * block + 0.019 * pebble - fjord
    const shore = Math.min(island, 0.953 - border)
    if (shore < -0.148) return bottom
    const high = ramp(0.017, 0.184, shore)
    const flat = mix(bottom, 0.144, ramp(-0.124, 0.017, shore))
    const pocket = 1 - ramp(0.016, 0.099, Math.abs(0.031 + block + 0.298 * pebble))
    const beach = flat + high * base + (0.413 * block + 0.438 * pebble - 0.62 * pocket) * ramp(-0.05, 0.035, shore)
    if (shore < -0.012) return beach
    let peak = 0
    for (let j = 0; j < chain.length; j++) {
      const a = chain[j]
      const dx = U - a[0]
      const dz = V - a[1]
      const cx = (dx + a[5] * dz) * a[2]
      const cz = dz * a[3]
      const r2 = cx * cx + cz * cz
      if (r2 >= 1) continue
      const body = 1.0 - Math.sqrt(0.012 + 0.988 * r2)
      const y = a[4] * Math.pow(Math.max(0, body), a[6])
      const bridge = Math.min(peak, y, Math.max(0, 0.167 - Math.abs(y - peak)))
      peak = Math.max(peak, y) + bridge * bridge * 1.164
    }
    const ledge = ramp(0.041, 0.21, shore)
    const drop = ramp(0.451, 0.79, V + 0.39 * block)
    const band = ramp(-0.29, 0.186, warp - 0.436 * fold + 0.277 * block)
    const slope = quiet ? 0.047 : wall ? 0.157 : 0.102
    const cliff = slope * (0.33 + 0.413 * band + 0.73 * drop) * ramp(0.104 + 0.053 * fold, 0.204 + 0.053 * fold, shore)
    const run = noise(U * 11.4 + V * 3.8 + fold, V * 5.71, key + 121) - 0.5
    const scarp = 1.0 - Math.abs(2.0 * run)
    const erosion = (0.117 * fold + 0.136 * block + 0.065 * (scarp - 0.5) + 0.048 * pebble) * ledge
    const spine = peak * (0.892 + 0.29 * warp + 0.126 * fold + 0.084 * block) * ramp(0.032, 0.327, shore)
    const body = Math.max(0, cliff + 0.057 * ledge + erosion + spine)
    const raw = beach + h * body
    const fan = noise(0.049 * x + 0.018 * z + fold, 0.029 * z - 0.021 * x + warp, key + 617) - 0.5
    const face = ledge * (0.249 + 0.714 * band) * ramp(1, 8, raw)
    const shelf = (fan * 1.47 + block * 0.61 - 0.247 * fold) * face
    const channel = ramp(0.83, 0.988, scarp) * face * (0.422 + 0.988 * drop) * fine
    return Math.max(bottom, raw + shelf - channel)
  }

  let top = 0
  let cx = 0
  let cz = 0
  for (let i = 1; i < 27; i++) {
    for (let j = 1; j < 19; j++) {
      const x = w * (i / 27 - 0.5)
      const z = d * (j / 19 - 0.5)
      const y = shape(x, z)
      if (y > top) {
        top = y
        cx = x
        cz = z
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const x0 = cx
    const z0 = cz
    const R = Math.max(w / 26, d / 19) * Math.pow(0.51, j)
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const x = x0 + R * a
        const z = z0 + R * b
        const y = shape(x, z)
        if (y > top) {
          top = y
          cx = x
          cz = z
        }
      }
    }
  }
  const scale = h / Math.max(1.0, top)

  function height(x, z) {
    const raw = shape(x, z)
    let y = raw <= 0 ? raw : raw * scale
    if (y > 0.978 * h) y = h * (0.978 + 0.022 * Math.tanh((y / h - 0.978) / 0.022))
    for (const p of padsPrepared) {
      const dx = x - p.x
      const dz = z - p.z
      const qx = Math.abs(p.c * dx - p.s * dz) - p.w * 0.5
      const qz = Math.abs(p.s * dx + p.c * dz) - p.d * 0.5
      const dist = Math.hypot(Math.max(0, qx), Math.max(0, qz))
      y = mix(p.y, y, ramp(0, Math.max(0.01, p.blend ?? 3.5), dist))
    }
    return y
  }

  function canopy(x, z, y, up) {
    if (y < 0.37 || up < 0.482) return 0
    for (const p of padsPrepared) {
      const dx = x - p.x
      const dz = z - p.z
      if (Math.abs(p.c * dx - p.s * dz) < p.w * 0.5 + 1.3 && Math.abs(p.s * dx + p.c * dz) < p.d * 0.5 + 1.3) return 0
    }
    const stand = noise(x * 0.034 - z * 0.038, z * 0.06 + x * 0.016, key + 509)
    const light = noise(x * 0.078, z * 0.089, key + 277)
    const stand2 = noise(x * 0.012 + z * 0.009, z * 0.021 - x * 0.011, key + 785)
    const p = ramp(0.232, 0.701, 0.504 * stand + 0.158 * light + 0.422 * stand2)
    const sand = ramp(0.45, 2.619 * edge, y)
    const slope = ramp(0.5, 0.79, up)
    const cover = (wall ? 0.792 : 1.0) * (0.173 + 0.845 * p)
    return limit(sand * cover * (0.18 + 0.82 * slope))
  }

  return { seed: key, w, d, h, profile, height, canopy, summit: { x: cx, y: h, z: cz }, bottom }
}
