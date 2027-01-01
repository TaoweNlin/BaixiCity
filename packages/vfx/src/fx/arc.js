import { Vector3 } from 'three';
import { clamp, smooth, lerp } from '@arcforge2/core';

const DEG = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/**
 * Each descriptor fixes a plane for the entire gesture. Angles here use
 * degrees to match authored animation channels. The result uses radians.
 * Descriptor tuple: [az, el, bank, begin, end, r, y, z, w, tint, x=0]
 *
 * @param {Record<string, ReadonlyArray<number>>} designs
 * @param {Record<string, (u: number) => ReadonlyArray<number>>} [timing={}]
 */
export function createArcLibrary(designs, timing = {}) {
  const planes = Object.fromEntries(
    Object.entries(designs).map(([name, d]) => {
      const [az, el, bank, begin, end, r, y, z, w, tint, x = 0] = d;
      if (!(r > 0 && w > 0 && begin !== end && d.every(Number.isFinite))) {
        throw new Error(`Invalid arc ${name}`);
      }
      const a = az * DEG;
      const e = el * DEG;
      const b = bank * DEG;
      const A = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
      const B = V(Math.cos(a), 0, -Math.sin(a)).applyAxisAngle(A, b);
      const N = V().crossVectors(A, B).normalize();
      return [
        name,
        {
          name,
          A,
          B,
          N,
          C: V(x, y, z),
          radius: r,
          from: begin * DEG,
          to: end * DEG,
          width: w,
          tint,
        },
      ];
    })
  );

  /**
   * Evaluate an arc descriptor tuple `[name, start, end, lag, release, lead=0]` at time `t`.
   */
  function arcAt(d, t) {
    const [name, a, b, age, release, lead = 0] = d;
    const plane = planes[name];
    if (!plane || t <= a || t >= b + release) return null;
    const phase = (k) => {
      const x = clamp((k - a) / (b - a), 0, 1);
      const v = x + lead * x * (1 - x);
      if (timing[name]) {
        return (timing[name](x)[0] * DEG - plane.from) / (plane.to - plane.from);
      }
      return lerp(v, smooth(v), 0.66);
    };
    const peak = phase(t);
    const wake = phase(t - age);
    const k = clamp((t - b) / release, 0, 1);
    const power = smooth((t - a) / ((b - a) * 0.21)) * (1 - smooth(k));
    if (power < 0.002 || peak - wake < 0.0001) return null;
    return {
      plane,
      head: lerp(plane.from, plane.to, peak),
      tail: lerp(plane.from, plane.to, wake),
      power,
      phase: peak + k * 0.51,
      tint: plane.tint,
      width: plane.width * (0.74 + 0.26 * Math.sin(peak * Math.PI)) * (1 - k * 0.52),
    };
  }

  return { planes, arcAt };
}

/**
 * Sample a point along an evaluated arc at normalized parameter `u` in [0, 1].
 */
export function pointAt(arc, u, out = V(), radius = arc.plane.radius) {
  const { A, B, C } = arc.plane;
  const ang = lerp(arc.tail, arc.head, u);
  return out.copy(C).addScaledVector(A, radius * Math.cos(ang)).addScaledVector(B, radius * Math.sin(ang));
}
