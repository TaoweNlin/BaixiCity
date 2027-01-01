// Larger streaming cells contain several real clumps under one transform.
// Repeating the source UV coordinates rather than stretching an alpha card
// prevents blade-sized shadows becoming metre-wide strips at a distance.
import { Vector3 } from 'three'
import { PlantMesh, seeded } from './helpers.js'
import { cookPacket } from './stems.js'
import { rand, TAU } from './site.js'

const cache = new Map()
const point = new Vector3()
const normal = new Vector3()

function merge(data, g, x, z, yaw, sx, sy, sz, c) {
  const start = data.P.length / 3
  const { position: p, normal: n, uv, color } = g.attributes
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i)
    const v = p.getZ(i)
    const ox = n.getX(i)
    const oz = n.getZ(i)
    point.set(x + sx * (cos * u + sin * v), p.getY(i) * sy, z + sz * (cos * v - sin * u))
    normal.set((ox * cos + oz * sin) / sx, n.getY(i) / sy, (oz * cos - ox * sin) / sz).normalize()
    data.point(point, normal, uv.getX(i), uv.getY(i), color.getX(i) * c, color.getY(i) * c, color.getZ(i) * c)
  }
  const index = g.index.array
  for (let i = 0; i < index.length; i++) data.F.push(start + index[i])
}

export function packedPacket(kind, seed, lod, footprint = lod, MeshClass = PlantMesh) {
  if (!footprint || (kind !== 'rice' && kind !== 'grass')) return cookPacket(kind, seed, lod, MeshClass)
  const rice = kind === 'rice'
  const variant = Math.abs(seed | 0) % (rice ? 4 : 6)
  const group = footprint === 1 ? 1 : 2
  const level = Math.max(group, Math.min(2, lod | 0))
  const name = 'ecology/' + kind + '.' + variant + '.' + level + '@' + group
  if (cache.has(name)) return cache.get(name)
  const data = new MeshClass()
  const r = seeded(variant * 83721 + group * 865331 + 16547)
  const n = group === 1 ? 2 : 3
  if (rice) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = (i + 0.5) / n - 0.5
        const z = (j + 0.5) / n - 0.5
        const quality = level === 1 && (i + j) % 2 ? 2 : level
        const g = cookPacket(kind, variant + i + 3 * j, quality, MeshClass)
        merge(data, g, x, z, rand(r, -0.049, 0.049), 1.008 / n, rand(r, 0.948, 1.086), 1.008 / n, rand(r, 0.944, 1.064))
      }
    }
  } else {
    const count = group === 1 ? 3 : 8
    const size = group === 1 ? 0.612 : 0.374
    const spin = r() * TAU
    for (let i = 0; i < count; i++) {
      const a = spin + 2.39996 * i
      const rad = 0.255 * Math.sqrt(i / count)
      const x = Math.cos(a) * rad
      const z = Math.sin(a) * rad
      const g = cookPacket(kind, variant + i, level === 1 && i === 1 ? 2 : level, MeshClass)
      merge(data, g, x, z, r() * TAU, size, rand(r, 0.827, 1.131), size, rand(r, 0.881, 1.097))
    }
  }
  const g = data.toGeo(name, true)
  const descriptor = {
    id: 'ecology/' + kind,
    seed: variant,
    part: 'leaves',
    lod: level,
    footprint: group,
    bounds: rice ? [0, 0.412, 0, 1.02] : [0, 0.191, 0, 0.991],
    resolve: (next) => packedPacket(kind, variant, next, group, MeshClass)
  }
  Object.defineProperty(g, 'growth', { value: descriptor })
  cache.set(name, g)
  return g
}

// A compact, stable wire identifier for a streamed batch. All geometries are
// shared with local builds. Terrain, tree crowns and bark use their own caches.
export function resolvePacket(name, MeshClass = PlantMesh) {
  const hit = /^ecology\/(grass|feather|bloom|rice|fern)\.(\d+)\.([012])(?:@([12]))?$/.exec(name)
  if (!hit) return null
  const [, kind, seed, lod, group] = hit
  return packedPacket(kind, +seed, +lod, group ? +group : 0, MeshClass)
}

export function disposePackedCache() {
  for (const g of cache.values()) g.dispose()
  cache.clear()
}
