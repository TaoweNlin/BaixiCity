import * as T from 'three'
import { PI, TAU, drum, ring, annulus, lantern, glowTube, patch } from './helpers.js'
import { stellarEnamel } from './material.js'
import { lipPoint } from './site.js'

const chalk = 0xf3f3e9
const porcelain = 0xe3e9df
const metal = 0xa8c2c6
const blue = 0x1b4c5c
const teal = 0x31787a
const light = 0x8dede7
const gold = 0xe0ad6a
const copper = 0x9e6143
const pearl = 0xffdfa1
const ink = 0x193349

export const centre = 4.283

function wing(b, l, sign) {
  const n = [28, 16, 9][l]
  const m = [8, 4, 2][l]
  const layer = (name, N, M, fn, direction, c, mat) => {
    const shape = patch('fountain.wing.' + name + '.' + sign, N, M, fn, direction)
    b.put(shape, 0, 0, 0, 1, 1, 1, c, mat)
  }
  layer('top', m, n, (u, v) => lipPoint(sign, u, v * 2 - 1), [0, 1, 0], porcelain, 'paint')
  layer('soffit', m, n, (u, v) => lipPoint(sign, u, v * 2 - 1, 1), [0, -1, 0], teal, 'metal')
  for (const face of [-1, 1]) {
    const side = (name, a, z, c, mat, out = 0) => {
      layer(name + '.' + face, 1, n, (u, v) => {
        const q = lipPoint(sign, u, face, a + (z - a) * v)
        q[2] += out * face
        return q
      }, [0, 0, face], c, mat)
    }
    side('shell', 0, 0.753, chalk, 'paint')
    side('trim', 0.751, 0.858, gold, 'brass')
    side('fin', 0.856, 1, blue, 'metal')
    if (l < 2) {
      side('light', 0.819, 0.853, pearl, glowTube(), 0.013)
      side('flange', 0.003, 0.087, metal, 'metal', 0.019)
      layer('slot.' + face, 1, n, (u, v) => {
        const q = lipPoint(sign, u, face * (0.813 + 0.161 * v))
        q[1] += 0.014
        return q
      }, [0, 1, 0], 0x449b9f, 'glass')
    }
  }
  for (const k of [0, 1]) {
    layer('cap.' + k, m, 2, (u, v) => lipPoint(sign, k, v * 2 - 1, u), [sign * (2 * k - 1), 0, 0], k ? gold : blue, 'brass')
  }
  if (!l) {
    for (const k of [-1, 1]) {
      layer('chord.' + k, 1, n, (u, v) => {
        const p = lipPoint(sign, u, k * (0.491 + 0.034 * v))
        p[1] += 0.019
        return p
      }, [0, 1, 0], gold, 'brass')
      for (const t of [0.168, 0.442, 0.746, 0.971]) {
        const a = lipPoint(sign, t, k, 0.281)
        b.rod(a[0], a[1], a[2] + k * 0.009, 0.041, 0.071, gold, 'brass', PI / 2)
      }
    }
  }
  const rib = (u, v, depth) => {
    const top = lipPoint(sign, 0.506, 0, 1)
    const lift = u * u
    const x = sign * (0.529 + 1.214 * u + 1.389 * lift + (0.488 + 0.227 * u) * v)
    const y = 0.314 + (top[1] - 0.211) * u
    const z = sign * (0.151 + 0.316 * Math.sin(PI * u)) + depth * (0.546 - 0.201 * u)
    return [x, y, z]
  }
  for (const k of [-1, 1]) {
    layer('rib-outer.' + k, 1, l ? 6 : 12, (u, v) => rib(u, v - 0.5, k), [0, 0, k], chalk, 'paint')
    layer('rib-beam.' + k, 1, l ? 6 : 12, (u, v) => rib(u, k * 0.5, v * 2 - 1), [k * sign, -k * 0.22, 0], gold, 'brass')
  }
}

const globes = new Map()
function globe(b, l, x, y, z, r, c, mat) {
  const n = r > 0.511 ? [40, 24, 13][l] : [15, 10, 7][l]
  if (!globes.has(n)) globes.set(n, new T.SphereGeometry(0.5, n, Math.max(6, (n * 0.63) | 0)))
  b.put(globes.get(n), x, y, z, r * 2, r * 2, r * 2, c, mat)
}

function greatCircle(b, l) {
  const p = b.at(0, centre, 0, -0.181)
  const arc = (r, d, ratio, c, m, z = 0) => {
    p.put(annulus(Math.min(1, l), ratio), 0, 0, z, 2 * r, d, 2 * r, c, m, PI * 0.5)
  }
  arc(2.918, 0.347, 0.908, gold, 'brass')
  arc(2.663, 0.274, 0.965, blue, 'metal')
  if (l === 2) arc(2.925, 0.366, 0.978, pearl, glowTube())
  if (l < 2) {
    for (const k of [-1, 1]) {
      arc(2.901, 0.06, 0.983, pearl, glowTube(), k * 0.176)
      arc(2.753, 0.048, 0.986, copper, 'metal', k * 0.176)
      arc(2.638, 0.031, 0.986, light, 'lit', k * 0.141)
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24
      const major = i % 6 === 0
      p.box(Math.sin(a) * 2.761, Math.cos(a) * 2.761, 0, major ? 0.116 : 0.054, major ? 0.427 : 0.169, 0.419, major ? chalk : metal, major ? 'paint' : 'metal', 0, -a)
      if (!l && major) {
        for (const k of [-1, 1]) p.rod(2.757 * Math.sin(a), 2.757 * Math.cos(a), k * 0.234, 0.063, 0.041, gold, 'brass', PI / 2)
      }
    }
  }
  const angle = 0.381
  p.rod(0, 0, 0, 0.066, 5.441, gold, 'brass', 0, -angle)
  for (const k of [-1, 1]) {
    const x = k * Math.sin(angle)
    const y = k * Math.cos(angle)
    p.rod(1.591 * x, 1.591 * y, 0, 0.143, 0.893, teal, 'metal', 0, -angle)
    p.rod(0.972 * x, 0.972 * y, 0, 0.269, 0.062, gold, 'brass', 0, -angle)
    if (!l) {
      for (let j = 0; j < 3; j++) {
        const d = 1.773 + j * 0.127
        p.rod(d * x, d * y, 0, 0.159, 0.048, chalk, 'metal', 0, -angle)
      }
    }
  }
  globe(p, l, 0, 0, 0, 1.037, 0xffffff, stellarEnamel())
  if (l < 2) {
    p.anchor('light', 0, 0.019, 0.981, 0, { color: 0xffb362, power: 3.329, reach: 3.996, fixture: 'neon' })
    p.anchor('light', 0, 0.019, -0.981, PI, { color: 0xffb362, power: 2.112, reach: 3.959, fixture: 'neon' })
  }
}

export const tilt = new T.Quaternion().setFromEuler(new T.Euler(0, -0.181, -0.381, 'YXZ'))

export function angleAt(t, seed) {
  const phase = (seed % 379) * 0.183
  return 1.094 + 0.516 * Math.sin(0.204 * t + phase) + 0.098 * Math.sin(0.419 * t + 0.258 * phase)
}

export function armature(b, l) {
  const radius = 2.269
  b.put(annulus(l, 0.937), 0, 0, 0, 2 * radius, 0.118, 2 * radius, porcelain, 'paint', PI / 2)
  b.put(annulus(l, 0.982), 0, 0, 0, 2 * radius + 0.014, 0.154, 2 * radius + 0.014, gold, 'brass', PI / 2)
  for (const k of [-1, 1]) {
    b.rod(0, k * 2.193, 0, 0.192, 0.241, teal, 'metal')
    b.rod(0, k * 2.367, 0, 0.119, 0.187, gold, 'brass')
  }
  const inner = 1.761
  const bearing = 0.432
  b.put(annulus(l === 2 ? 2 : 1, 0.949), 0, 0, 0, 2 * inner, 0.081, 2 * inner, copper, 'brass', bearing)
  for (const k of [-1, 1]) {
    b.rod(1.942 * k, 0, 0, 0.062, 0.679, metal, 'metal', 0, PI / 2)
    b.rod(1.734 * k, 0, 0, 0.131, 0.211, teal, 'metal', 0, PI / 2)
    b.rod(2.147 * k, 0, 0, 0.123, 0.277, gold, 'brass', 0, PI / 2)
  }
  for (const [k, a] of [1.033, 3.842].entries()) {
    const pos = new T.Vector3(radius * 0.964 * Math.sin(a), -radius * 0.964 * Math.cos(a), 0)
    globe(b, l, pos.x, pos.y, pos.z, k ? 0.187 : 0.263, k ? gold : porcelain, k ? 'brass' : 'paint')
    if (!l) b.put(annulus(1, 0.896), pos.x, pos.y, pos.z, k ? 0.591 : 0.771, 0.049, k ? 0.591 : 0.771, gold, 'brass', 0.269, 0, -0.343)
  }
  if (l === 2) return
  const orbit = new T.Vector3(0, 0, inner * 0.969).applyAxisAngle(new T.Vector3(1, 0, 0), bearing)
  b.put(annulus(1, 0.977), 0, 0, 0, 2 * inner + 0.013, 0.092, 2 * inner + 0.013, pearl, 'lit', bearing)
  globe(b, 1, orbit.x, orbit.y, orbit.z, 0.134, pearl, 'lit')
}

export function monument(b, l) {
  drum(b, l, 0, 0.356, 0, 4.743, 0.306, 3.491, ink, 'ribs')
  ring(b, l, 0, 0.506, 0, 4.598, 0.19, 3.316, metal, 'metal', 0.824)
  drum(b, l, 0, 0.614, 0, 3.991, 0.189, 2.663, gold, 'brass')
  b.put(
    lantern('waist.' + l, [[0, 1], [0.21, 0.798], [0.681, 0.447], [0.837, 0.517], [1, 0.578]], l === 2 ? 9 : 22),
    0, 1.08, 0, 3.496, 0.988, 2.281, chalk, 'paint'
  )
  drum(b, l, 0, 1.546, 0, 1.947, 0.196, 1.329, blue, 'metal')
  if (l < 2) {
    ring(b, l, 0, 0.431, 0, 4.789, 0.061, 3.551, light, 'lit', 0.921)
    drum(b, l, 0, 1.679, 0, 1.683, 0.113, 1.287, gold, 'brass')
  }
  for (const k of [-1, 1]) {
    wing(b, l, k)
    if (l < 2) {
      b.anchor('light', k * 5.67, 0.391, 0.562 * k, k < 0 ? 0 : PI, { fixture: 'street', tilt: 2.874, power: 4.347, reach: 6.044, color: 0xffd3a0 })
    }
  }
  greatCircle(b, l)
}

export function disposeSculptureCache() {
  for (const g of globes.values()) g.dispose()
  globes.clear()
}
