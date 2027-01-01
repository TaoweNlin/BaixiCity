// Calibrate head proportions in drafting space so meshes, hair guides,
// eye poses, and bind joints share one consistent transform.

export function resolveHeadSize(source) {
  const p = source;
  const f = p?.headFit;
  if (!f) return p;
  const [sx, sy, sz] = f.axes;
  if (![sx, sy, sz].every((a) => Number.isFinite(a) && a > 0)) {
    throw new Error('Invalid head dimensions');
  }
  const y = (v) => p.chin + (v - p.chin) * sy;
  const crown = y(p.crown);
  const original = { unit: p.unit, eyes: p.eyes, crown: p.crown, head: p.head };
  return {
    ...p,
    original,
    crown,
    eyes: y(p.eyes),
    head: fitHeadJoint(p, p.head),
    unit: (p.unit * (p.floor - p.crown)) / (p.floor - crown),
  };
}

export function fitHeadJoint(p, q) {
  const f = p?.headFit;
  if (!f) return q;
  const [a, b, c] = f.axes;
  return [q[0] * a, p.chin + (q[1] - p.chin) * b, f.pivotZ + (q[2] - f.pivotZ) * c];
}

export function fitHeadPieces(parts, spec, style = null) {
  const f = spec?.headFit;
  if (!f) return;
  const [sx, sy, sz] = f.axes;
  const pivot = f.pivotZ;
  const lift = style === null ? 0 : f.crownLift[style];
  if (!Number.isFinite(lift)) throw new Error('Missing cut calibration: ' + style);
  const normalize = (v, x, y, z) => {
    const k = 1 / (Math.hypot(x, y, z) || 1);
    return [x * k, y * k, z * k, v[3]];
  };
  for (const b of parts) {
    const P = b.points;
    if (b.adjusted) throw new Error('Repeated fitting: ' + b.name);
    b.adjusted = true;
    if (b.chart) {
      const c = b.chart;
      c.sx *= sx;
      c.sy *= sy;
      c.sz *= sz;
      c.oy = spec.eyes;
      c.oz = c.oz * sz + pivot * (sz - 1);
    }
    for (let i = 0, j = 0; i < P.length; i += 3, j++) {
      const y = P[i + 1];
      const t = Math.min(1, Math.max(0, (92 - y) / 65));
      const delta = lift * t * t * (3 - 2 * t);
      const vertical = sy + (lift * 6 * t * (1 - t)) / 65;
      P[i] *= sx;
      P[i + 1] = spec.chin + (y - spec.chin) * sy - delta;
      P[i + 2] = pivot + (P[i + 2] - pivot) * sz;
      if (b.keys) {
        for (const v of b.keys) {
          v[i] *= sx;
          v[i + 1] *= sy;
          v[i + 2] *= sz;
        }
      }
      const e = b.extras?.[j];
      const a = e?.strandAxis;
      const n = e?.rootNormal;
      if (a || n) {
        const q = (b.extras[j] = { ...e });
        if (a) q.strandAxis = normalize(a, a[0] * sx, a[1] * vertical, a[2] * sz);
        if (n) q.rootNormal = normalize(n, n[0] / sx, n[1] / vertical, n[2] / sz);
      }
    }
  }
}
