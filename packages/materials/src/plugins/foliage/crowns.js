import { Vector3 } from 'three'

const V = (...p) => new Vector3(...p)
const tau = Math.PI * 2
const a = V(), b = V(), c = V(), small = V(), q = V(), axis = V(), normal = V(), face = V()

class Envelope {
  constructor() {
    this.lo = V(Infinity, Infinity, Infinity)
    this.hi = V(-Infinity, -Infinity, -Infinity)
    this.c = V()
    this.stretch = V()
  }
  add(p) {
    this.lo.min(p)
    this.hi.max(p)
  }
  bake(radius) {
    this.c.addVectors(this.lo, this.hi).multiplyScalar(0.5)
    this.stretch.subVectors(this.hi, this.lo).multiplyScalar(0.5).addScaledVector(radius, 1)
    this.stretch.multiply(this.stretch)
  }
  sample(p, v) {
    v.subVectors(p, this.c).divide(this.stretch)
    return v.normalize()
  }
}

// A rest-space hierarchy, shared by all three detail levels. Each primary
// fork owns one envelope. Every terminal branch has a second, tighter one.
// The final prolate normal is constructed along the individual shoot axis.
export function crownField(tips) {
  const tree = new Envelope()
  const arms = new Map()
  const fans = new Map()
  const group = (map, id) => {
    if (!map.has(id)) map.set(id, new Envelope())
    return map.get(id)
  }
  for (const shoot of tips) {
    const crown = group(arms, shoot.arm)
    const fan = group(fans, shoot.center)
    const root = shoot.path.getPoint(0.15)
    const p = shoot.path.getPoint(0.64)
    const dir = shoot.t.clone().sub(root).normalize()
    for (const v of [root, p, shoot.t]) {
      tree.add(v)
      crown.add(v)
      fan.add(v)
    }
    shoot.proxy = { tree, crown, fan, p, axis: dir }
  }
  tree.bake(V(0.312, 0.507, 0.312))
  for (const arm of arms.values()) arm.bake(V(0.273, 0.367, 0.273))
  for (const g of fans.values()) g.bake(V(0.198, 0.264, 0.198))
}

export function proxyNormal(shoot, p, n, lod, out) {
  const group = shoot.proxy
  group.tree.sample(p, a)
  group.crown.sample(p, b)
  group.fan.sample(p, c)
  small.subVectors(p, group.p)
  small.addScaledVector(group.axis, -0.713 * small.dot(group.axis)).normalize()
  // Preserve small folds in silhouette but group the broad key cut on the
  // branch volume. Do not unconditionally flip an underside to the sky.
  out.copy(a).multiplyScalar(0.137)
    .addScaledVector(b, 0.267).addScaledVector(c, 0.335)
    .addScaledVector(small, 0.149).addScaledVector(n, 0.257)
  out.y += 0.189
  // Opposite normals can cancel in the interior. Normalize the common
  // basis first so a small LOD-dependent correction can never reverse it.
  if (out.lengthSq() < 0.00001) out.set(0, 1, 0)
  out.normalize()
  if (lod) {
    out.addScaledVector(a, 0.075 * lod).addScaledVector(b, 0.031 * lod)
      .addScaledVector(c, -0.022 * lod).addScaledVector(small, -0.046 * lod)
      .addScaledVector(n, -0.047 * lod).normalize()
  }
  return out
}

export function shootCard(dst, shoot, start, dir, side, n, bend, cell, len, width, color, gain, lod) {
  const off = dst.P.length / 3
  const u = ((cell & 3) + 0.013) * 0.25
  const t = (3 - (cell >> 2) + 0.014) * 0.25
  const m = 0.243
  const nx = lod === 2 ? 1 : 2
  const ny = lod === 0 ? 3 : 2
  const row = nx + 1
  const r = color[0] * gain
  const g = color[1] * gain
  const blue = color[2] * gain
  const twist = Math.sin(shoot.phase + cell * 2.745) * 0.078
  for (let j = 0; j <= ny; j++) {
    const along = j / ny
    const upper = 0.816 + 0.184 * Math.sin(Math.PI * along)
    for (let i = 0; i <= nx; i++) {
      const cross = (i / nx) * 2 - 1
      const arch = along * along * bend + 0.113 * (1 - cross * cross) + twist * cross * along
      q.copy(start).addScaledVector(dir, len * along).addScaledVector(side, width * 0.5 * cross * upper).addScaledVector(n, len * arch)
      face.copy(n).addScaledVector(side, 0.255 * cross - twist * along).addScaledVector(dir, -1.86 * bend * along)
      face.y += 0.167
      face.normalize()
      proxyNormal(shoot, q, face, lod, normal)
      const tint = 0.902 + 0.098 * along
      dst.point(q, normal, u + (m * i) / nx, t + m * along, r * tint, g * tint, blue * tint)
      if (i && j) {
        const k = off + j * row + i
        dst.F.push(k - row - 1, k - row, k - 1, k - 1, k - row, k)
      }
    }
  }
}

// Folded solid blade with a raised vein, tapered shoulders and swept tip.
// The broad side of a leaf uses a 3D crease and the actual serrate edge
// from one of the first three atlas cells.
export function solidBlade(dst, shoot, start, dir, side, n, bend, len, width, color, gain, lod = 0) {
  const first = dst.P.length / 3
  const tile = (shoot.seed + Math.trunc(len * 869)) % 3
  const v = (f, x, breadth, fold) => {
    const d = width * 0.5 * breadth
    q.copy(start).addScaledVector(dir, len * f).addScaledVector(side, d * x).addScaledVector(n, len * (f * f * bend + fold))
    face.copy(n).addScaledVector(side, 0.351 * x).addScaledVector(dir, -2 * f * bend).normalize()
    proxyNormal(shoot, q, face, lod, normal)
    const light = (0.87 + 0.15 * f) * (1.0 + fold * 0.97)
    dst.point(
      q, normal,
      (tile + 0.5) * 0.25 + 0.116 * x, 0.759 + 0.228 * f,
      color[0] * gain * light, color[1] * gain * light, color[2] * gain * light
    )
  }
  v(0, 0, 0.0, 0)
  if (lod) {
    for (const x of [-1, 1]) v(0.317, x, 1.217, 0.082 + x * 0.044)
    for (const x of [-1, 1]) v(0.697, x, 1.077, 0.041 - x * 0.036)
    v(1, 0, 0.0, -0.059)
    const i = first
    dst.F.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4, i + 3, i + 5, i + 4)
    return
  }
  for (const x of [-1, 0, 1]) v(0.316, x, 1.087, x ? 0.0 : 0.112)
  for (const x of [-1, 0, 1]) v(0.684, x, 0.972, x ? -0.019 : 0.091)
  v(1, 0, 0.0, -0.057)
  for (const [x, y, z] of [[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 5], [2, 5, 3], [3, 5, 6], [4, 7, 5], [5, 7, 6]]) {
    dst.F.push(first + x, first + y, first + z)
  }
}

const tangent = V(), cross = V(), opening = V(), petalNormal = V()
// Compact inner heads carry three contour samples per lobe. A blossom
// at a protruding tip carries six samples and a lifted notch. In either
// case the entire silhouette is a single indexed cup of actual petals.
const rim = [
  [[-0.536, 0.733, 0.063], [-0.362, 1.036, 0.465], [0.346, 1.048, 0.264]],
  [[-0.487, 0.67, 0.201], [-0.452, 0.876, 0.302], [-0.226, 1.069, 0.463], [0.008, 0.92, 0.297], [0.225, 1.063, 0.412], [0.456, 0.873, 0.262]],
  [[0, 1.139, 0.437]]
]
const petalForms = rim.map((outline) => {
  const list = []
  for (let j = 0; j < 5; j++) {
    const angle = (tau * j) / 5
    const cs = Math.cos(angle)
    const sn = Math.sin(angle)
    for (const [x, y, h] of outline) {
      list.push([cs * y - sn * x, sn * y + cs * x, h, Math.sin(angle * 2 + 0.2), Math.cos(angle * 3 + 0.36)])
    }
  }
  return list
})

export function rosette(dst, shoot, base, axisHint, openingHint, scale, color, gain, roll, variant = 0, high = false, lod = 0) {
  const center = dst.P.length / 3
  const chart = 4 + (variant & 3)
  const u = ((chart & 3) + 0.5) * 0.25
  const v = 0.625
  const cs = Math.cos(roll)
  const sn = Math.sin(roll)
  const cup = 0.873 + 0.336 * Math.sin(roll * 4.071)
  const R = color[0] * gain
  const G = color[1] * gain
  const B = color[2] * gain
  opening.copy(openingHint).normalize()
  if (Math.abs(axisHint.dot(opening)) > 0.96) tangent.set(0, 1, 0)
  else tangent.copy(axisHint)
  tangent.addScaledVector(opening, -tangent.dot(opening))
  if (tangent.lengthSq() < 0.0001) tangent.set(0, 0, 1)
  tangent.normalize()
  cross.crossVectors(opening, tangent).normalize()
  petalNormal.copy(opening)
  petalNormal.y = Math.abs(petalNormal.y) * 0.526 + 0.188
  proxyNormal(shoot, base, petalNormal, lod, normal)
  dst.point(base, normal, u, v, R * 0.932, G * 0.918, B * 0.91)
  const tips = petalForms[lod ? 2 : high ? 1 : 0]
  for (let j = 0; j < tips.length; j++) {
    const [x, y, h, curl, twist] = tips[j]
    const k = scale * (1.0 + 0.117 * (curl * cs + twist * sn))
    const along = x * cs - y * sn
    const off = y * cs + x * sn
    const rise = scale * (h * cup + 0.194 * curl * sn + 0.147 * twist * cs)
    q.copy(base).addScaledVector(tangent, k * along).addScaledVector(cross, k * off).addScaledVector(opening, rise)
    face.copy(petalNormal).addScaledVector(tangent, 0.484 * along).addScaledVector(cross, 0.484 * off).normalize()
    proxyNormal(shoot, q, face, lod, normal)
    const value = 0.987 + 0.041 * twist
    dst.point(q, normal, u + 0.106 * x, v + 0.106 * y, R * value, G * value, B * value)
    dst.F.push(center, center + 1 + j, center + 1 + ((j + 1) % tips.length))
  }
}
