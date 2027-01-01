import { V, smooth, mix } from './runtime.js';

const TAU = Math.PI * 2;
const near = V();
const tangent = V();
const outward = V();
const leading = V();
const point = V();
const guide = V();
const side = V();
const normal = V();
const seam = V();
const transport = V();
const cross = V();

function basis(direction, preferred, b, backup) {
  b.copy(preferred).addScaledVector(direction, -direction.dot(preferred));
  if (b.lengthSq() < 0.024) b.copy(backup).addScaledVector(direction, -direction.dot(backup));
  if (b.lengthSq() < 0.001) {
    if (Math.abs(direction.y) < 0.71) b.set(0, 1, 0);
    else b.set(0, 0, 1);
    b.addScaledVector(direction, -direction.dot(b));
  }
  return b.normalize();
}

function slice(list, u) {
  const at = Math.min((list.length - 1) * u, list.length - 1.000001);
  const k = Math.floor(at);
  const b = list[k];
  const c = list[k + 1];
  const t = at - k;
  point.lerpVectors(b.pos, c.pos, t);
  tangent.subVectors(c.pos, b.pos).normalize();
  const a = list[k - 1];
  const d = list[k + 2];
  if (a && t < 0.425) tangent.lerp(near.subVectors(b.pos, a.pos).normalize(), 0.5 * (1 - smooth(0, 0.425, t)));
  if (d && t > 0.575) tangent.lerp(near.subVectors(d.pos, c.pos).normalize(), 0.5 * smooth(0.575, 1, t));
  tangent.normalize();
  return mix(b.radius, c.radius, t);
}

// Wrap a three-rail strip around articulated capsules.
export function contour(fx, id, list, config) {
  const { strength, color, phase = 0, width, guideX, front, sign = 1, radius = 1, arc = 1.79, offset = 0.009, flow, twist = 0, heat = 0.86 } = config;
  if (strength < 0.004 || list.some((q) => !q)) return;
  const n = Math.max(6, Math.ceil((list.length - 1) * 7 * fx.budget.detail));
  const stream = fx.surface;
  const history = fx.tracks.get(id);
  const normals = history?.serial === fx.serial - 1 ? history.normals : [];
  stream.begin();
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const base = slice(list, t) * radius;
    if (!j) basis(tangent, guideX, outward, front);
    else {
      basis(tangent, outward, guide, front);
      basis(tangent, guideX, outward, front);
      if (guide.dot(outward) < 0) outward.negate();
      outward.lerp(guide, 0.742).normalize();
    }
    leading.crossVectors(tangent, outward).normalize().multiplyScalar(sign);
    if (j === 0) seam.copy(leading);
    if (leading.dot(seam) < 0) leading.negate();
    seam.copy(leading);
    const theta = arc * (0.578 - t) + twist + 0.053 * Math.sin(fx.time * 7.81 + phase - 6.41 * t);
    normal.copy(outward).multiplyScalar(Math.cos(theta)).addScaledVector(leading, Math.sin(theta)).normalize();
    if (normals[j]) {
      transport.copy(normals[j]).addScaledVector(tangent, -tangent.dot(normals[j]));
      if (transport.lengthSq() > 0.35) {
        transport.normalize();
        const angle = Math.atan2(cross.crossVectors(transport, normal).dot(tangent), transport.dot(normal));
        const step = fx.dt * 16.3;
        if (Math.abs(angle) > step) normal.copy(transport).applyAxisAngle(tangent, Math.sign(angle) * step);
      }
      normals[j].copy(normal);
    } else normals[j] = normal.clone();
    side.crossVectors(tangent, normal).normalize();
    const hyp = fx.skin && config.skin ? fx.skin.support(config.skin, t, point, normal, tangent, base, point) : base;
    const h = mix(base, hyp, 0.973) + offset;
    point.addScaledVector(normal, h);
    const fan = width * (0.174 + 0.819 * Math.sin(t * 2.791) ** 0.59);
    const gain = smooth(0, 0.2, t) * strength * (0.73 + 0.246 * Math.sin(phase + 3.47 * t - 5.39 * fx.time));
    stream.section(point, side, fan, normal, 0.0041, t * 0.61, color, gain, heat, 0.018, -0.8, phase);
  }
  const emitter = fx.bind(id, point);
  emitter.normals = normals;
  const age = config.age || 0.121;
  if (emitter.count > 1) {
    trail(fx, emitter, side, normal, flow, {
      strength: strength * 0.592,
      width: width * 0.642,
      color,
      age,
      phase,
      heat,
      join: true,
      spread: 0.081,
      helix: 0.237,
      swirl: 3.27,
      twist: sign * (1.11 + twist),
    });
  }
}

const lateral = V();
const radial = V();
const velocity = V();
const binormal = V();
const at = V();
const wind = V();
const pathVector = V();
const prior = V();

export function trail(fx, track, axis, next, flow, opt) {
  if (!track || opt.strength < 0.002) return;
  const {
    strength,
    width,
    color,
    phase = 0,
    heat = 0.3,
    swirl = 1.29,
    spread = 0.116,
    twist = 1,
    join = false,
    age = 0.091,
    jet = 0,
    noise = 0.84,
    helix = 0,
    flare = 0.93,
  } = opt;
  const n = Math.max(6, Math.ceil((opt.detail || 17) * fx.budget.detail));
  const mesh = fx.surface;
  const start = mesh.count;
  if (!join) mesh.begin();
  lateral.copy(axis);
  radial.copy(next);
  const available = Math.min(age, Math.max(track.h, (track.count - 1) * track.h));
  const reach = Math.min(available, (opt.span || 2.366) / Math.max(4.2, track.vel.length()));
  prior.copy(track.pos);
  for (let j = join ? 1 : 0; j <= n; j++) {
    const s = j / n;
    const a = s * reach;
    track.sample(a, at);
    const time = fx.time - a;
    fx.wind.sample(at, wind, 0.82, phase);
    const theta = phase + (s + 0.213 * s * (1 - s)) * swirl * twist + 4.37 * time;
    const driftAmount = spread * mix(s * (1 + 0.25 * s), smooth(0, 0.33, s) * (0.638 + 0.572 * s), helix);
    velocity.copy(flow).multiplyScalar(a * (jet + 0.113 * s));
    at.add(velocity).addScaledVector(wind, a * 0.57);
    at.addScaledVector(radial, driftAmount * (0.83 - 0.62 * helix + (0.39 + 0.69 * helix) * Math.cos(theta)));
    at.addScaledVector(lateral, driftAmount * (0.786 + 0.339 * helix) * Math.sin(theta));
    pathVector.subVectors(at, prior).normalize();
    prior.copy(at);
    binormal.copy(lateral).multiplyScalar(Math.cos(s * twist)).addScaledVector(radial, Math.sin(s * twist));
    binormal.addScaledVector(pathVector, -binormal.dot(pathVector));
    if (binormal.lengthSq() < 0.021) binormal.copy(lateral);
    binormal.normalize();
    const fade = (1 - s) ** (1.381 - 0.369 * helix) * (join ? 1 : smooth(0, 0.071, s));
    const w = width * (1 + s * flare) * (0.973 + 0.12 * Math.sin(theta * 2.41));
    mesh.section(at, binormal, w, radial, 0.0055, join ? 0.61 + 0.39 * s : s, color, fade * strength, heat, 0.091, noise, phase);
  }
  if (opt.shed && !join) fx.wakes.keep(fx, opt.shed, start, flow, jet * 0.66, opt.life || 0.21);
}

const facing = V();
const across = V();
const p = V();

export function ring(fx, center, right, up, axis, { radius, width, strength, color, age = 0, phase = 0, heat = 1.3, curl = 0.039, start = 0, arc = TAU }) {
  if (strength < 0.001) return;
  const mesh = fx.surface;
  const n = Math.max(12, Math.round((66 * fx.budget.detail * arc) / TAU));
  mesh.begin();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = phase + start + arc * u;
    facing.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
    across.copy(facing).multiplyScalar(0.701).addScaledVector(axis, -0.716);
    const wave = 0.613 * Math.sin(6 * a + age * 7.56) + 0.387 * Math.cos(11 * a - age * 5.34);
    const r = radius * (1 + curl * wave);
    p.copy(center).addScaledVector(facing, r).addScaledVector(axis, curl * 0.871 * wave);
    const taper = arc < 6.28 ? Math.sin(Math.PI * u) : 1;
    mesh.section(p, across, width * (0.91 + 0.21 * wave), facing, 0.011, u, color, strength * (0.678 + 0.32 * wave) * taper, heat, 0.115, 0.91, phase);
  }
}
