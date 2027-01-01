import { PI, TAU, ring, drum, glowTube, patch, block } from './helpers.js'
import { corner, cx, cz, contour, desk, seats, surfaceY, jetPoints } from './site.js'

const pearl = 0xece3d2
const sand = 0xd5b886
const tide = 0x286271
const brass = 0xd99d54
const iron = 0x324858
const ice = 0x94fbf0
const foam = 0xb3d4cf
const amber = 0xffd69a
const slate = 0x495865

function profile(b, l, id, section, color, material) {
  const sides = [12, 7, 4][l] * 8
  const N = section.length - 1
  const geo = patch(
    'fountain.rim.' + id,
    N,
    sides,
    (u, v) => {
      const [inset, h] = section[Math.round(v * N)]
      const p = contour(u, inset)
      return [p.x, h, p.z]
    },
    (u, v) => {
      const j = Math.max(1, Math.round(v * N))
      const n = contour(u).n
      const d = section[j][0] - section[j - 1][0]
      const h = section[j][1] - section[j - 1][1]
      return [h * n[0], d, h * n[1]]
    }
  )
  b.put(geo, 0, 0, 0, 1, 1, 1, color, material)
}

function hull(b) {
  // Two crossed rectangles and tangent caps, all below the seated root.
  // The upper camera hull stays inside the sculpture footprint.
  block(b, 'fountain.pool', 0, 0, 0, 2 * cx, desk, 12.8, 7, 0x648d8b)
  block(b, 'fountain.pool', 0, 0, 0, 19.6, desk, 2 * cz, 7, 0x648d8b)
  const width = 2 * corner * Math.tan(PI / 20)
  const depth = corner * 0.816
  for (let n = 0; n < 4; n++) {
    for (let j = 0; j < 5; j++) {
      const p = contour((2 * n + (j + 0.5) / 5) / 8, depth * 0.5)
      block(b, 'fountain.pool', p.x, 0, p.z, width + 0.019, desk, depth, 7, 0x57838a, p.a)
    }
  }
  block(b, 'fountain.sun', 0, 0.351, 0, 4.948, 6.681, 1.661, 6, 0xd8b781, -0.178)
  for (const k of [-1, 1]) {
    block(b, 'fountain.sail', 3.318 * k, 0.349, 0.016, 5.787, 3.044, 1.695, 6, 0xdddace, 0.224)
    block(b, 'fountain.centre', k * 0.672, 0.243, 0, 1.739, 1.591, 2.371, 7, 0x97a3a5)
  }
  for (const [x, z, yaw] of seats) {
    b.anchor('bench', x, 0, z, yaw, { action: 'sit', title: 'Sit by the fountain', seatHeight: desk })
  }
}

function inlay(b, l) {
  const count = l ? 16 : 32
  for (let j = 0; j < count; j++) {
    const q = contour((j + 0.5) / count, 0.342)
    const p = b.at(q.x, 0, q.z, q.a)
    p.box(0, 0.462, 0, 0.017, 0.003, 0.498, j % 4 ? slate : sand, 'metal')
    if (!l) {
      p.box(0, 0.385, 0.331, 0.019, 0.097, 0.016, slate, 'metal')
      if (j % 2 === 0) {
        p.box(0, 0.462, -0.151, 0.119, 0.005, 0.038, brass, 'brass')
        p.box(0, 0.451, 0.294, 0.033, 0.046, 0.024, brass, 'brass')
      }
    }
  }
  if (!l) {
    for (let j = 0; j < 8; j++) {
      const q = contour((j + 0.521) / 8, 0.387)
      const p = b.at(q.x, 0, q.z, q.a)
      for (let i = -2; i <= 2; i++) {
        p.box(i * 0.074, 0.464, -0.045, 0.031, 0.003, 0.251 - 0.067 * Math.abs(i), brass, 'brass', 0, 0.182)
      }
    }
  }
}

function nozzle(b, l, J) {
  const p = b.at(J.x, surfaceY, J.z)
  p.rod(0, -0.106, 0, 0.128, 0.22, iron, 'metal')
  if (l === 2) return
  p.rod(0, 0.011, 0, 0.137, 0.031, brass, 'brass')
  p.rod(0, 0.036, 0, 0.096, 0.029, tide, 'metal')
  p.rod(0, 0.052, 0, 0.071, 0.013, ice, 'lit')
  if (!l) {
    for (let i = 0; i < 3; i++) {
      p.rod(0.113 * Math.sin((i * TAU) / 3), 0.033, 0.113 * Math.cos((i * TAU) / 3), 0.012, 0.016, iron, 'metal')
    }
  }
}

function sublights(b, l) {
  for (const s of [-1, 1]) {
    for (const x of [-4.12, 4.12]) {
      const z = 2.494 * s
      b.rod(x, 0.163, z, 0.267, 0.121, iron, 'metal')
      b.rod(x, 0.231, z, 0.227, 0.036, ice, 'lit')
      b.anchor('light', x, 0.611, z, 0, { color: 0x6cc8da, power: 2.172, reach: 3.946, fixture: 'neon' })
    }
    for (const x of [-6.887, 6.887]) {
      const z = 2.001 * s
      b.rod(x, 0.161, z, 0.151, 0.096, iron, 'metal')
      b.rod(x, 0.211, z, 0.124, 0.046, amber, 'lit')
    }
  }
  if (!l) {
    for (let j = 0; j < 12; j++) {
      const q = contour(j / 12, 0.961)
      const p = b.at(q.x, 0, q.z, q.a)
      p.box(0, 0.19, 0, 0.566, 0.062, 0.148, iron, 'metal')
      p.box(0, 0.232, 0, 0.463, 0.026, 0.112, foam, 'lit')
    }
  }
}

export function basin(b, l) {
  profile(b, l, 'plinth', [[0.213, 0], [0.09, 0.026], [0.09, 0.196], [0.146, 0.223]], slate, 'ribs')
  profile(b, l, 'glaze', [[0.089, 0.116], [0.08, 0.253], [0.131, 0.293]], tide, 'ceramic')
  profile(b, l, 'trim', [[0.137, 0.241], [0.029, 0.296], [0.012, 0.336]], brass, 'brass')
  profile(b, l, 'coping', [[0.012, 0.321], [0.013, 0.409], [0.039, 0.45], [0.087, 0.463], [0.602, 0.463], [0.656, 0.439], [0.698, 0.39], [0.698, 0.324]], pearl, 'paint')
  profile(b, l, 'waterline', [[0.699, 0.33], [0.704, 0.297], [0.719, 0.161], [0.811, 0.039]], tide, 'ceramic')
  profile(b, l, 'underglow', [[0.076, 0.172], [0.069, 0.233], [0.069, 0.251]], amber, glowTube())
  if (l < 2) {
    profile(b, l, 'bead', [[0.008, 0.337], [0.006, 0.351], [0.009, 0.365]], sand, 'brass')
    profile(b, l, 'inlay', [[0.518, 0.464], [0.564, 0.464]], brass, 'brass')
    profile(b, l, 'inner-light', [[0.702, 0.375], [0.687, 0.334]], ice, 'lit')
    inlay(b, l)
    sublights(b, l)
  }
  if (l === 0) {
    profile(b, l, 'edge', [[0.466, 0.464], [0.481, 0.464]], 0x455a66, 'metal')
    profile(b, l, 'shadow', [[0.099, 0.464], [0.107, 0.464]], 0x657477, 'metal')
  }
  for (const p of jetPoints()) nozzle(b, l, p)
  hull(b)
}
