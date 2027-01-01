// World coordinates, metres. Pass an untranslated Build and a world-space
// height query. Nothing here modifies the camera, scene graph or game clock.
import { makeSite } from './site.js'
import { tileSurface, groundTint } from './ground.js'
import { scatter } from './scatter.js'
import { ecologyWind, ecologySurface, soilWGSL, defaultImprintWGSL, selectEcology } from './shader.js'
import { disposeEcologyMaterials } from './materials.js'
import { disposePacketCache } from './stems.js'
import { disposePackedCache } from './packed.js'

export { ecologyWind, ecologySurface, soilWGSL, defaultImprintWGSL, selectEcology }
export { makeSite, groundTint }
export { cookPacket, packetKinds } from './stems.js'
export { resolvePacket, packedPacket } from './packed.js'
export { PlantMesh } from './helpers.js'
export { ecologyKinds }
const ecologyKinds = Object.freeze(['meadow', 'wood', 'paddy'])

export function buildEcology(b, options = {}) {
  const area = makeSite(options)
  const kinds = { grass: 0, feather: 0, bloom: 0, fern: 0, rice: 0, shrubs: 0, trees: 0 }
  let instances = 0
  let triangles = 0
  const unique = new Set()
  const centre = area.surface(area.x, area.z)
  let low = centre
  let high = centre
  const stats = {
    submit(g) {
      unique.add(g)
      instances++
      triangles += (g.index?.count || g.attributes.position.count) / 3
    },
    add(kind, g, x, h, z, w, scale) {
      kinds[kind]++
      this.submit(g)
      low = Math.min(low, h - 0.147 * scale)
      high = Math.max(high, h + 1.117 * scale)
    },
    high(y) {
      high = Math.max(high, y)
    }
  }
  const ground = tileSurface(b, area)
  if (ground) {
    stats.submit(ground)
    const y = ground.attributes.position.array
    for (let j = 1; j < y.length; j += 3) {
      low = Math.min(low, y[j])
      high = Math.max(high, y[j])
    }
  }
  const deps = {
    plantMeshClass: options.plantMeshClass,
    cookTree: options.cookTree,
    cookUnderstory: options.cookUnderstory,
    leafSurface: options.leafSurface,
    sapwood: options.sapwood
  }
  scatter(b, area, stats, deps)
  const margin = area.kind === 'wood' ? 6.39 : 1.33
  const bounds = { min: [area.x0 - margin, low - 0.191, area.z0 - margin], max: [area.x1 + margin, high + 0.212, area.z1 + margin] }
  return {
    kind: area.kind,
    x: area.x,
    z: area.z,
    w: area.w,
    d: area.d,
    lod: area.lod,
    density: area.density,
    counts: kinds,
    instances,
    assets: unique.size,
    triangles,
    bounds,
    heightAt: area.surface,
    releaseGround() {
      ground?.dispose()
    }
  }
}

export function createEcologyPlugin(options = {}) {
  return {
    id: options.id ?? 'ecology',
    priority: options.priority ?? 55,
    wgslChunks: {
      'vertex.wind': ecologyWind,
      'surface.ecology.blade': ecologySurface,
      'surface.ecology.soil': soilWGSL
    },
    match(object, material) {
      return selectEcology(object, material ?? object?.material, options)
    },
    dispose() {
      disposeEcologyMaterials()
      disposePackedCache()
      disposePacketCache()
    }
  }
}
