import { PI } from './helpers.js'

export const fountainSpec = Object.freeze({
  title: 'fountain.plaza',
  w: 19.6,
  d: 12.8,
  h: 7.38,
  seatHeight: 0.463,
  water: 0.294,
  levels: 3,
  seats: 10
})

export const surfaceY = fountainSpec.water
export const corner = 4.86
export const cx = fountainSpec.w * 0.5 - corner
export const cz = fountainSpec.d * 0.5 - corner
export const desk = 0.463

export const seats = Object.freeze([
  ...[-3.39, -1.13, 1.13, 3.39].map((x) => [x, 6.108, 0]),
  ...[-3.39, -1.13, 1.13, 3.39].map((x) => [x, -6.108, PI]),
  [9.506, 0, PI * 0.5],
  [-9.506, 0, -PI * 0.5]
])

const centres = [[cx, cz], [cx, -cz], [-cx, -cz], [-cx, cz]]

export function contour(t, inset = 0) {
  const x = (((t % 1) + 1) % 1) * 8
  const j = Math.floor(x * 0.5)
  const v = x - j * 2
  const q = centres[j]
  const next = centres[(j + 1) % 4]
  const a = (j + Math.min(1, v)) * PI * 0.5
  const normal = [Math.sin(a), Math.cos(a)]
  const k = Math.max(v - 1, 0)
  const r = corner - inset
  return {
    x: q[0] + (next[0] - q[0]) * k + r * normal[0],
    z: q[1] + (next[1] - q[1]) * k + r * normal[1],
    a,
    n: normal
  }
}

export function lipPoint(side, u, v, depth = 0) {
  // The top, flutes, soffit and spill edge share one formula. The pressure
  // trough tapers from the central stem to the windward fin.
  const a = Math.sin(u * PI)
  const curl = u * u * u
  const y = 1.112 + (1.723 + 0.213 * side) * Math.pow(Math.sin(PI * 0.5 * u), 0.828) + 1.959 * curl * curl + 0.237 * a
  const thickness = 0.698 + 0.241 * a - 0.425 * curl * u
  const centre = side * (0.82 - 1.431 * u + 0.214 * Math.sin(1.223 * PI * u) - 0.371 * curl * u)
  const radius = (1.348 - 0.814 * u + 0.217 * a) * (1 - 0.773 * curl * curl)
  const X = side * (0.516 + 6.147 * u + 0.461 * a - 0.657 * curl * curl + 0.119 * a * v * v - 0.346 * depth * (1 - 0.611 * u))
  const Y = y + (0.158 + 0.176 * curl) * side * v + 0.148 * (1 - v * v) * a - depth * thickness
  const Z = centre + radius * (1 - 0.319 * depth) * v
  return [X, Y, Z]
}

export function spill(side, face, u) {
  const s = face === 1 ? 0.211 + 0.717 * u : 0.251 + 0.633 * u
  const P = lipPoint(side, s, face)
  const zSpeed = face * (1.143 + 0.527 * Math.sin(PI * u) + 0.209 * side * Math.cos(PI * u))
  const xSpeed = side * (0.113 + 0.459 * u)
  const T = Math.sqrt((2 * Math.max(0.01, P[1] - surfaceY)) / 9.81)
  return { source: P, velocity: [xSpeed, 0, zSpeed], T }
}

export function fall(record, v) {
  const p = record.source
  const a = record.velocity
  const t = record.T * v
  return [p[0] + a[0] * t, p[1] + a[1] * t - 4.905 * t * t, p[2] + a[2] * t]
}

export function jetPoints() {
  const arcs = []
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 1.391
      const k = 1 - Math.abs(j - 2) * 0.38
      arcs.push({ side: s, x, z: 4.543 * s, tx: x * 0.857, tz: 2.324 * s, height: 0.57 + 0.654 * k, group: Math.abs(j - 2) % 2 })
    }
    for (const offset of [-1.413, 0, 1.413]) {
      arcs.push({
        side: s,
        x: s * (8.319 - 0.159 * Math.abs(offset)),
        z: offset,
        tx: 5.811 * s,
        tz: offset * 0.691,
        height: offset === 0 ? 1.722 : 1.412,
        group: offset === 0 ? 1 : 0
      })
    }
  }
  return arcs
}

export function throwJet(q) {
  const rise = Math.sqrt(2 * 9.81 * q.height)
  const nozzle = 0.057
  const T = (rise + Math.sqrt(rise * rise + 2 * 9.81 * nozzle)) / 9.81
  return { source: [q.x, nozzle, q.z], velocity: [(q.tx - q.x) / T, rise, (q.tz - q.z) / T], T }
}
