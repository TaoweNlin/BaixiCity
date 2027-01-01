import * as T from 'three'
import { TAU, hash, noise, limit, ramp, random } from './field.js'

const colours = [
  [0x1a523e, 0x236345, 0x355e39, 0x31774b, 0x326344],
  [0x3e7048, 0x4d8557, 0x74994f, 0x628d4c, 0x4b774c, 0x8ba45c, 0x4b8660],
  [0x205139, 0x336d42, 0x294f3b, 0x286944, 0x41642c],
  [0x587f2c, 0x717e29, 0x4b8135, 0x4c7342]
].map((row) => row.map((hex) => new T.Color(hex)))
const bark = new T.Color(0x654634)

function branch(mesh, x, y, z, w, h, yaw, tilt, slot, c, shade, t = 0) {
  const cs = Math.cos(yaw)
  const sn = Math.sin(yaw)
  const pitch = Math.cos(tilt)
  const rise = Math.sin(tilt)
  const i = mesh.vertices
  const u = slot % 4
  const v = slot >> 2
  const cx = cs * w * 0.5
  const cz = -sn * w * 0.5
  const dx = sn * h * rise
  const dz = cs * h * rise
  const nx = sn * pitch
  const ny = -rise
  const nz = cs * pitch
  const U0 = (u + 0.008) * 0.25
  const U1 = (u + 0.992) * 0.25
  const V0 = (v + 0.008) * 0.25
  const V1 = (v + 0.992) * 0.25
  mesh.add(x - cx, y, z - cz, nx, ny, nz, U0, V0, c, t, shade, 0, 0)
  mesh.add(x + cx, y, z + cz, nx, ny, nz, U1, V0, c, t, shade, 0, 0)
  mesh.add(x + cx + dx, y + h * pitch, z + cz + dz, nx, ny, nz, U1, V1, c, 1.0, shade, 0, 0)
  mesh.add(x - cx + dx, y + h * pitch, z - cz + dz, nx, ny, nz, U0, V1, c, 1.0, shade, 0, 0)
  mesh.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
}

function stem(mesh, x, y, z, h, radius, yaw) {
  const i = mesh.vertices
  for (let j = 0; j < 5; j++) {
    const a = yaw + (TAU * j) / 5
    const cs = Math.cos(a)
    const sn = Math.sin(a)
    mesh.add(x + cs * radius, y - 0.063, z + sn * radius, cs, 0, sn, 0.0, 0.0, bark, 0.79, 0, 2, 0)
    mesh.add(x + cs * radius * 0.436, y + h, z + sn * radius * 0.436, cs, 0, sn, 0.0, 1.0, bark, 0.934, 0, 2, 1)
  }
  for (let j = 0; j < 5; j++) {
    const a = i + j * 2
    const b = i + ((j + 1) % 5) * 2
    mesh.index.push(a, a + 1, b + 1, a, b + 1, b)
  }
}

function volume(mesh, x, y, z, rx, ry, rz, yaw, c, r, n, shape = 0) {
  const a = mesh.vertices
  const topShift = rx * (r() - 0.5) * 0.39
  mesh.add(x, y, z, 0.0, -0.396, 0.919, 0.0, 0.0, c, 0.509, 0.04, 3, r())
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < n; i++) {
      const angle = yaw + (TAU * (i + (r() - 0.5) * 0.331)) / n
      const ca = Math.cos(angle)
      const sa = Math.sin(angle)
      const scale = (0.71 + 0.374 * r()) * (ring ? (shape === 1 ? 0.457 : 0.829) : 1.0)
      const height = (ring ? 0.681 : 0.247) + 0.23 * (r() - 0.5)
      const bent = ring ? 0.736 + 0.216 * r() : 0.177 + 0.223 * r()
      const normal = Math.sqrt(1.0 - bent * bent)
      const u = ca * scale
      const v = sa * scale
      mesh.add(x + rx * u + topShift * height, y + ry * height, z + rz * v, ca * normal, bent, sa * normal, u, v, c, ring ? 0.98 : 0.723, height, 3, r())
    }
  }
  const top = mesh.add(x + topShift, y + ry, z, 0, 1, 0, 0.0, 0.0, c, 1.0, 1.0, 3, r())
  for (let i = 0; i < n; i++) {
    const b = a + 1 + i
    const d = a + 1 + ((i + 1) % n)
    mesh.index.push(a, b, d, b, b + n, d + n, b, d + n, d, top, d + n, b + n)
  }
}

function boughs(mesh, x, y, z, w, h, yaw, id, tint, shade, needle, rnd, fine) {
  const count = needle ? 5 : 6
  const spread = needle ? 0.841 : 1.0
  const overhang = needle ? 0.763 : 1.0
  for (let tier = 0; tier < 2; tier++) {
    for (let k = 0; k < count; k++) {
      const a = yaw + (TAU * (k + (tier ? 0.49 : 0.0) + 0.17 * (rnd() - 0.5))) / count
      const height = h * (tier ? 0.54 : 0.571) * (0.798 + 0.357 * rnd()) * overhang
      const width = w * (1.157 + 0.315 * rnd()) * spread
      const level = (tier ? 0.367 : -0.018) + 0.186 * (rnd() - 0.5)
      const reach = w * (tier ? 0.578 : 0.733) * (0.844 + 0.258 * rnd())
      const tilt = -(0.329 + 0.383 * rnd())
      const roll = a + 0.491 * (rnd() - 0.5)
      const centerX = x + Math.sin(a) * reach
      const centerZ = z + Math.cos(a) * reach
      const push = -height * Math.sin(tilt) * 0.465
      branch(mesh, centerX + push * Math.sin(roll), y + level * h, centerZ + push * Math.cos(roll), width, height, roll, tilt, 12 + ((k + tier + id) & 3), tint, shade, 0.226 + 0.41 * level)
    }
  }
  for (let k = 0; k < 3; k++) {
    const a = yaw + (TAU * k) / 3 + 0.72 * rnd()
    const r = w * (0.187 + 0.155 * rnd())
    const height = h * (0.51 + 0.156 * rnd())
    branch(mesh, x + r * Math.sin(a), y + h * (0.606 + 0.079 * rnd()), z + r * Math.cos(a), w * (1.034 + 0.23 * rnd()), height, a, -0.781 - 0.31 * rnd(), 12 + ((id + k) & 3), tint, shade, 0.596)
  }
  if (fine) {
    for (let k = 0; k < 5; k++) {
      const a = yaw + (TAU * (k + 0.617)) / 5
      const r = w * (0.742 + 0.177 * rnd())
      branch(mesh, x + r * Math.sin(a), y + h * (0.217 + 0.169 * rnd()), z + r * Math.cos(a), w * 0.846, h * 0.544, a, -1.094, 12 + ((id + k) & 3), tint, shade, 0.429)
    }
  }
}

function fork(mesh, x, y, z, a, reach, up, radius) {
  const start = mesh.vertices
  const c = Math.cos(a)
  const s = Math.sin(a)
  const height = Math.hypot(up, reach)
  const flat = reach / height
  const rise = up / height
  for (let j = 0; j < 3; j++) {
    const t = (TAU * j) / 3
    const cs = Math.cos(t)
    const sn = Math.sin(t)
    const nx = c * cs - s * sn * rise
    const ny = flat * sn
    const nz = -s * cs - c * sn * rise
    mesh.add(x + nx * radius, y + ny * radius, z + nz * radius, nx, ny, nz, 0, 0, bark, 0.713, 0, 2, 0.4)
    mesh.add(x + s * reach + nx * radius * 0.37, y + up + ny * radius * 0.37, z + c * reach + nz * radius * 0.37, nx, ny, nz, 0, 1, bark, 0.893, 0, 2, 0.7)
  }
  for (let j = 0; j < 3; j++) {
    const q = start + 2 * j
    const b = start + 2 * ((j + 1) % 3)
    mesh.index.push(q, b, b + 1, q, b + 1, q + 1)
  }
}

export function forest(terrain, crowns, stems, options = {}) {
  const { field, query, lod, owns } = terrain
  const { w, d, h, seed } = field
  const density = limit(options.density ?? 1.0, 0.04, 3.0)
  const stride = Math.max(2.083, Math.sqrt(w * d) / (lod === 2 ? 75 : 54)) / Math.sqrt(density)
  const maxAge = limit(Math.sqrt(h / 32), 0.721, 1.15)
  const normal = new T.Vector3()
  const tint = new T.Color()
  const counts = [0, 0, 0, 0]
  const shadeCells = new Map()
  const cellKey = (x, z) => Math.floor(x / 6) * 131072 + Math.floor(z / 6)
  for (let i = 0; i < Math.ceil(w / stride); i++) {
    for (let j = 0; j < Math.ceil(d / stride); j++) {
      const k = (hash(i, j, seed + 411) * 2147483647) | 0
      const r = random(k)
      const x = (i + 0.073 + r() * 0.867) * stride - w * 0.5
      const z = (j + 0.068 + r() * 0.853) * stride - d * 0.5
      if (!owns(x, z)) continue
      const y = query(x, z, normal)
      if (y < 0.38 || normal.y < 0.477) continue
      const cover = field.canopy(x, z, y, normal.y)
      if (cover < 0.018 || r() > 0.028 + cover * 1.34) continue
      const tuft = noise(x * 0.066, z * 0.053, seed + 97)
      const wind = noise(x * 0.028 + z * 0.018, z * 0.041, seed + 193)
      const exposed = ramp(0.57, 0.907, y / h) * (1.0 - cover * 0.55)
      const coast = 1.0 - ramp(0.68, 3.14, y)
      const age = (0.297 + 0.703 * Math.sqrt(r())) * maxAge * (1.0 - coast * 0.477) * (1.0 - 0.33 * exposed)
      const shrub = r() < 0.164 + 0.19 * coast || age < 0.393
      const species = shrub ? 3 : tuft + 0.291 * r() < 0.441 + 0.214 * exposed ? 0 : wind + 0.217 * r() > 0.788 ? 2 : 1
      const salt = r()
      if (lod === 2 && ((shrub || age < 0.563) && salt < 0.73 || salt > 0.632 + 0.416 * cover)) continue
      if (lod === 1 && shrub && salt < 0.53) continue
      const tall = (species === 3 ? 2.3 : species === 0 ? 10.1 : species === 1 ? 7.41 : 7.67) * age
      const radius = tall * (species === 0 ? 0.283 : species === 3 ? 0.692 : 0.468) * (0.82 + 0.31 * r())
      const key = cellKey(x, z)
      let bucket = shadeCells.get(key)
      if (!bucket) {
        bucket = []
        shadeCells.set(key, bucket)
      }
      bucket.push({ x, z, r: Math.max(1.81, radius * 1.423), value: 0.236 + 0.316 * age })
      const z0 = y - (shrub ? 0.251 : 0.247 + 0.118 * (1.0 - normal.y))
      const palette = colours[species]
      const pick = limit(Math.floor((0.56 * tuft + 0.44 * r()) * palette.length), 0, palette.length - 1)
      tint.copy(palette[pick]).multiplyScalar(0.694 + 0.367 * r() + 0.101 * exposed)
      tint.r *= 0.921
      tint.b *= 1.108
      const yaw = TAU * r()
      const id = 4 * species + Math.floor(4 * r())
      const shade = 0.572 + 0.318 * wind
      const picW = 2 * radius * (lod === 2 ? 1.19 : 1.0)
      if (lod === 2 || species === 0) {
        const planes = lod === 0 ? 3 : 2
        for (let m = 0; m < planes; m++) {
          const a = yaw + (m * Math.PI) / planes
          const tile = 4 * species + ((id + m) % 4)
          branch(crowns, x, z0, z, picW, tall * (1.0 - 0.032 * m), a, (r() - 0.5) * 0.174, tile, tint, shade)
        }
        if (lod === 2 && species !== 0 && salt < 0.85) {
          const rad = radius * (species === 2 ? 1.17 : 1.0)
          const a = yaw + 1.163
          branch(crowns, x - Math.sin(a) * rad * 0.681, z0 + tall * 0.64, z - Math.cos(a) * rad * 0.681, rad * 1.81, rad * 1.491, a, 1.369, 12 + (id % 4), tint, shade, 0.57)
        }
        if (!lod) {
          stem(stems, x, z0, z, tall * 0.394, tall * 0.0167, yaw)
          for (let g = 0; g < 4; g++) {
            const a = yaw + g * 2.137
            const reach = radius * (0.61 - 0.074 * g)
            branch(crowns, x + Math.sin(a) * reach, z0 + tall * (0.236 + 0.147 * g), z + Math.cos(a) * reach, reach * 1.38, reach * 0.636, a, -0.761, 12 + g, tint, shade, 0.29)
          }
        }
      } else if (shrub) {
        if (!lod) volume(stems, x, z0, z, radius * 0.89, tall * 0.92, radius * 0.691, yaw, tint, r, 5)
        for (let k = 0; k < 3; k++) branch(crowns, x, z0, z, picW, tall, yaw + k * 1.047, (r() - 0.72) * 0.81, 12 + ((id + k) % 4), tint, shade)
      } else {
        const base = species === 2 ? 0.485 : 0.341
        const w = radius * (species === 2 ? 1.17 : 1.0)
        const center = z0 + tall * base
        stem(stems, x, z0, z, tall * (base + 0.151), tall * 0.0182, yaw)
        const crownHeight = (0.977 - base) * tall
        const shell = tint.clone().multiplyScalar(0.847)
        volume(stems, x, center + crownHeight * 0.068, z, w * 0.708, crownHeight * 0.758, w * 0.681, yaw, shell, r, 8)
        for (let j = 0; j < 2; j++) {
          const a = yaw + Math.PI * j + (r() - 0.5) * 0.463
          fork(stems, x, z0 + tall * (0.187 + 0.082 * r()), z, a, w * (0.341 + 0.239 * r()), (base - 0.074 + 0.16 * r()) * tall, tall * (0.013 + 0.006 * r()))
        }
        if (!lod) {
          for (let j = 0; j < 3; j++) {
            const a = yaw + (TAU * j) / 3 + 0.249 * (r() - 0.5)
            const reach = w * (0.558 + 0.17 * r())
            const ax = x + Math.sin(a) * reach
            const az = z + Math.cos(a) * reach
            const low = base + tall * 0.005 * (r() - 0.5) + j * 0.054
            const width = w * (0.283 + 0.181 * r())
            const colour = tint.clone().multiplyScalar(0.727 + 0.271 * r())
            volume(stems, ax, z0 + low * tall, az, width, tall * (0.274 + 0.146 * r()), width * 0.839, a, colour, r, 5)
            fork(stems, x, z0 + tall * 0.219, z, a, reach, (low - 0.072) * tall, tall * 0.0147)
          }
        }
        boughs(crowns, x, center, z, w, crownHeight, yaw, id, tint, shade, species === 2, r, lod === 0)
      }
      counts[species]++
    }
  }
  const { source } = terrain
  for (let i = 0; i < terrain.vertices; i++) {
    const x = source.positions[i * 3]
    const z = source.positions[i * 3 + 2]
    if (source.positions[i * 3 + 1] < 0.231) continue
    let shadow = 0.0
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const list = shadeCells.get(cellKey(x + a * 6, z + b * 6))
        if (!list) continue
        for (const q of list) {
          const t = ((q.x - x) ** 2 + (q.z - z) ** 2) / (q.r * q.r)
          if (t < 1.0) shadow = Math.max(shadow, q.value * (1.0 - t) * (1.0 - t))
        }
      }
    }
    source.finish[i * 4] *= 1.0 - shadow
  }
  return { cedars: counts[0], broadleaf: counts[1], pines: counts[2], shrub: counts[3], plants: counts.reduce((a, b) => a + b, 0) }
}
