import * as T from 'three'

export function seeded(seed) {
  let state = (seed ?? 1) >>> 0
  const rng = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)]
  return rng
}

export class PlantMesh {
  constructor() {
    this.P = []
    this.N = []
    this.U = []
    this.C = []
    this.F = []
  }
  point(pos, norm, u, v, r, g, b) {
    const id = this.P.length / 3
    this.P.push(pos.x, pos.y, pos.z)
    this.N.push(norm.x * 127, norm.y * 127, norm.z * 127)
    this.U.push(u, v)
    this.C.push(r, g, b)
    return id
  }
  toGeo(name = 'ecology.mesh', quantized = true) {
    const geo = new T.BufferGeometry()
    geo.name = name
    geo.setAttribute('position', new T.Float32BufferAttribute(this.P, 3))
    if (quantized) {
      const n = new Int8Array(this.N.length)
      for (let i = 0; i < this.N.length; i++) n[i] = Math.max(-127, Math.min(127, Math.round(this.N[i])))
      geo.setAttribute('normal', new T.BufferAttribute(n, 3, true))
    } else {
      const n = new Float32Array(this.N.length)
      for (let i = 0; i < this.N.length; i++) n[i] = this.N[i] / 127
      geo.setAttribute('normal', new T.BufferAttribute(n, 3))
    }
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.C, 3))
    geo.setIndex(this.F)
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    return geo
  }
}
