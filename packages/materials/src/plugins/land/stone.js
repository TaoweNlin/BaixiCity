import * as T from 'three'
import { TAU, hash, limit, noise, random } from './field.js'

const hue = new T.Color(0x848582)

function facet(mesh, a, b, c, d, tint, channel, ao, variation) {
  const u = b[0] - a[0]
  const v = b[1] - a[1]
  const w = b[2] - a[2]
  const i = c[0] - a[0]
  const j = c[1] - a[1]
  const k = c[2] - a[2]
  const nx = v * k - w * j
  const ny = w * i - u * k
  const nz = u * j - v * i
  const l = Math.hypot(nx, ny, nz)
  if (l < 1.0e-7) return
  const add = (p) => mesh.add(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[0], p[2], tint, ao * (0.661 + 0.339 * p[3]), 0, channel, variation)
  const first = add(a)
  add(b)
  add(c)
  mesh.index.push(first, first + 1, first + 2)
  if (d) {
    add(d)
    mesh.index.push(first, first + 2, first + 3)
  }
}

export function outcrop(mesh, x, y, z, r, b, h, yaw, variation, key, lod = 0) {
  const rnd = random(key)
  const n = lod === 0 ? 6 + Math.floor(rnd() * 3) : lod === 1 ? 6 : 5
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const drag = (rnd() - 0.5) * 0.51
  const roll = (rnd() - 0.5) * 0.44
  const slant = 0.112 + rnd() * 0.137
  const shear = 0.18 * (rnd() - 0.5)
  const cut = lod < 2 && r > 0.53
  const inner = 0.647 + 0.21 * rnd()
  const low = []
  const keel = []
  const mid = []
  const lid = []
  const top = []
  function point(u, v, t, shade) {
    const a = r * (u + t * drag)
    const e = b * (v + t * roll)
    return [x + c * a + s * e, y + t * h, z + c * e - s * a, shade]
  }
  const pivot = point(drag * 0.07, roll * 0.061, 1.006 + 0.042 * rnd(), 1.0)
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.377 + rnd() * 0.34) * TAU) / n
    const scale = 0.814 + 0.326 * rnd()
    const u = scale * Math.cos(a)
    const v = scale * Math.sin(a)
    const slope = 1.0 - v * slant + u * shear
    const split = 0.622 + 0.164 * rnd()
    const toe = 0.203 + 0.216 * rnd()
    const wear = (0.5 - rnd()) * 0.146
    const upper = 0.861 + 0.093 * rnd()
    const cap = inner * 0.839 + wear
    low.push(point(u * 1.208, v * 1.187, -0.374, 0.0))
    keel.push(point(u * (1.037 + wear), v * (1.072 + wear), slope * toe, 0.471))
    mid.push(point(u, v, slope * split, 0.747))
    lid.push(point(u * (0.831 + 0.541 * wear), v * (0.814 + 0.562 * wear), slope * upper, 0.894))
    top.push(point(u * cap, v * cap, slope + 0.04 * (rnd() - 0.5), 1.0))
  }
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n
    if (cut) {
      facet(mesh, low[k], keel[k], keel[j], low[j], hue, 1, 0.799, variation)
      facet(mesh, keel[k], mid[k], mid[j], keel[j], hue, 1, 0.909, variation)
      facet(mesh, mid[k], lid[k], lid[j], mid[j], hue, 1, 0.949, variation)
      facet(mesh, lid[k], top[k], top[j], lid[j], hue, 1, 0.971, variation)
    } else {
      facet(mesh, low[k], top[k], top[j], low[j], hue, 1, 0.907, variation)
    }
    facet(mesh, pivot, top[j], top[k], null, hue, 1, 0.991, variation)
  }
}

function seam(terrain, mesh, x, z, width, depth, azimuth, variation, key, lod) {
  const r = random(key + 659)
  const c = Math.cos(azimuth)
  const s = Math.sin(azimuth)
  const n = lod === 0 ? 6 : lod === 1 ? 4 : 3
  const root = terrain.query(x, z)
  const a = (r() - 0.5) * 0.59
  const b = (r() - 0.5) * 0.362
  const high = 0.349 + 0.689 * r()
  const rows = lod === 2 ? [-1, -0.127, 0.31, 1] : [-1, -0.39, 0.091, 0.276, 0.764, 1]
  let previous
  for (let j = 0; j <= n; j++) {
    const u = j === 0 ? -1 : j === n ? 1 : (2 * (j + (r() - 0.5) * 0.366)) / n - 1
    const lens = Math.pow(Math.max(0, 1 - u * u), 0.572)
    const h = high * (0.849 + 0.283 * r()) * lens
    const along = u * width
    const shift = (r() - 0.5) * 0.287 + a * u
    const baseY = root + b * along
    const points = []
    for (let k = 0; k < rows.length; k++) {
      const v = rows[k]
      const downslope = depth * (v * (0.563 + 0.437 * lens) + shift)
      const ax = x + c * along + s * downslope
      const az = z - s * along + c * downslope
      const floor = terrain.query(ax, az)
      let y = floor - 0.394
      if (j > 0 && j < n && k > 0 && k < rows.length - 1) {
        const plateau = baseY + 0.826 * h - 0.089 * v
        const plateauGap = limit(plateau - floor, 0.018, 1.22 * h)
        const rise = v < 0.15 ? 0.88 * plateauGap + 0.273 * h : v < 0.45 ? 0.377 * h : 0.131 * h
        y = floor + rise + 0.041 * (r() - 0.5)
      }
      points.push([ax, y, az, limit(0.924 - 0.315 * v, 0.35, 1.0)])
    }
    if (previous) {
      for (let k = 0; k < rows.length - 1; k++) {
        const f = k === 2 ? 0.788 : k === 3 ? 0.857 : 0.978
        facet(mesh, previous[k], previous[k + 1], points[k + 1], points[k], hue, 1, f, variation)
      }
    }
    previous = points
  }
}

export function geology(terrain, mesh) {
  const { field, query, lod, owns } = terrain
  const { w, d, h, seed } = field
  const step = Math.max(2.38, Math.sqrt(w * d) / 61.0)
  const normal = new T.Vector3()
  let coast = 0
  let cliffs = 0
  let fragments = 0
  for (let i = 0; i < Math.ceil(w / step); i++) {
    for (let j = 0; j < Math.ceil(d / step); j++) {
      const key = (hash(i, j, seed + 101) * 2147483647) | 0
      const r = random(key)
      const x = -0.5 * w + step * (i + 0.09 + 0.83 * r())
      const z = -0.5 * d + step * (j + 0.054 + 0.929 * r())
      if (!owns(x, z)) continue
      const pick = r()
      if (pick > [1, 0.681, 0.29][lod]) continue
      const y = query(x, z, normal)
      if (y < -1.22 || y > h * 0.939) continue
      const shallow = y < 1.38
      const mass = noise(x * 0.071, z * 0.076, seed + 313)
      const steep = normal.y < 0.752 && normal.y > 0.065
      if (shallow) {
        if (r() > 0.197 + 0.732 * mass) continue
      } else if (!steep || r() > 0.175 + 0.336 * mass) continue
      const azimuth = Math.atan2(normal.x, normal.z) + 0.563 * (r() - 0.5)
      const size = (0.61 + 0.64 * mass) * Math.min(1.3, Math.max(0.7, w / 135.0))
      const radius = (shallow ? 0.838 + 1.65 * r() : 1.417 + 2.67 * r()) * size
      const width = radius * (0.448 + 0.447 * r())
      const extent = shallow ? (0.379 + 0.762 * r()) * radius : (0.74 + 0.937 * r()) * radius
      const root = y - (shallow ? 0.481 : 0.624) * extent
      if (shallow && root + extent < 0.068) continue
      const variation = noise(x * 0.056, z * 0.054, seed + 698)
      if (!shallow || normal.y < 0.692) {
        seam(terrain, mesh, x, z, radius * 1.237, width * 1.28, azimuth, variation, key, lod)
        cliffs++
        continue
      }
      outcrop(mesh, x, root, z, radius, width, extent, azimuth, variation, key, lod)
      coast++
      if (lod > 1) continue
      const count = shallow ? 2 + Math.floor((lod ? 4.36 : 6.04) * r()) : 1
      const pocket = azimuth + TAU * r()
      for (let m = 0; m < count; m++) {
        const a = pocket + (m < 3 ? (r() - 0.5) * 1.72 : TAU * r())
        const run = (m < 2 ? 1.08 : 1.26) + 0.358 * r()
        const dx = x + radius * run * Math.cos(a)
        const dz = z + radius * run * Math.sin(a)
        if (!owns(dx, dz)) continue
        const yf = query(dx, dz)
        const scale = radius * (m === 0 ? 0.247 + 0.221 * r() : 0.073 + 0.172 * r())
        if (yf < -scale * 0.536 || Math.abs(y - yf) > radius * 0.593 || yf > 1.71) continue
        outcrop(mesh, dx, yf - 0.384 * scale, dz, scale, scale * (0.463 + 0.346 * r()), scale * (0.777 + 0.38 * r()), azimuth + 0.648 * (r() - 0.5), variation, key + 17 + m, 2)
        fragments++
      }
    }
  }
  return { coast, cliffs, fragments }
}
