import * as T from 'three'

export const PI = Math.PI
export const TAU = PI * 2

export function seeded(seed) {
  let state = (seed ?? 1) >>> 0
  const rng = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)]
  return rng
}

export function canvasMap(w, h, paint, { transparent = false, bright = 1, unlit = true, name = 'foliage.map', readback = false } = {}) {
  if (typeof document === 'undefined') {
    const fallback = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat)
    fallback.name = name
    fallback.needsUpdate = true
    const opt = { map: fallback, transparent, depthWrite: !transparent, color: new T.Color().setScalar(bright) }
    const mat = unlit ? new T.MeshBasicMaterial(opt) : new T.MeshStandardMaterial(opt)
    mat.name = name
    return mat
  }
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d', readback ? { willReadFrequently: true } : undefined), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const opt = { map, transparent, depthWrite: !transparent, color: new T.Color().setScalar(bright) }
  const mat = unlit ? new T.MeshBasicMaterial(opt) : new T.MeshStandardMaterial(opt)
  mat.name = name
  return mat
}

const cache = new Map()
export function drawOnce(name, w, h, fn, opt = {}) {
  if (!cache.has(name)) cache.set(name, canvasMap(w, h, fn, { ...opt, name }))
  return cache.get(name)
}

export function disposeCachedMaps() {
  for (const mat of cache.values()) {
    mat.map?.dispose?.()
    mat.normalMap?.dispose?.()
    mat.roughnessMap?.dispose?.()
    mat.dispose?.()
  }
  cache.clear()
}
