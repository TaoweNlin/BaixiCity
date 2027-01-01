// Garment clearance sampling and arm-vs-torso avoidance.
// Uses optional @arcforge2/wasm contact kernel with exact pure-JS fallback.
import { createContactKernel, getContactKernelHandle } from './contact-kernel.js';

export function coatSamples(kit) {
  const bins = [new Map(), new Map()];
  for (const b of kit.parts) {
    if (!['lower', 'jackets'].includes(b.section)) continue;
    for (let i = 0; i < b.count; i++) {
      const w = b.weights[i];
      const label = typeof w === 'string' ? w : Object.keys(w).reduce((a, d) => (w[a] > w[d] ? a : d));
      if (!/^(hip|spine|chest|thigh|knee)/.test(label)) continue;
      const x = b.points[i * 3];
      const y = b.points[i * 3 + 1];
      const z = b.points[i * 3 + 2];
      if (y < kit.spec.arm[1] + 32 || y > kit.spec.knee[1] - 32 || Math.abs(x) < 37) continue;
      const slot = Math.round(y / 11) * 1000 + Math.round(z / 12);
      const grid = bins[+(x > 0)];
      if (Math.abs(x) > (grid.get(slot)?.width ?? 0)) {
        const pos = kit.toWorld(x, y, z).toArray();
        grid.set(slot, { width: Math.abs(x), a: [...pos, typeof w === 'string' ? { [w]: 1 } : w] });
      }
    }
  }
  return bins.map((g) => Array.from(g.values(), (v) => v.a));
}

export function createClearanceAvoidance(rig, samples, options = {}) {
  const kernel = createContactKernel(options.wasmHandle ?? getContactKernelHandle());
  const plan = samples.map((rows) => kernel.contactPlan(rig, rows));
  const fallbackPoint = rig.map.hand1?.rest.clone() ?? { copy() { return this; }, lerp() { return this; }, addScaledVector() { return this; }, x: 0, y: 0, z: 0 };
  const up = rig.map.elbow1.offset.length();
  const low = rig.map.hand1.offset.length();
  const fit = Boolean(rig.spec?.feminine ?? rig.spec?.F);

  return function avoid(i, ax, fy, hand, source, driver) {
    const side = i ? 1 : -1;
    const shoulder = source;
    const field = plan[i];
    kernel.deform(field, side);
    const ur = rig.map['elbow' + side].offset;
    const lr = rig.map['hand' + side].offset;
    const v = ur.clone().applyQuaternion(ax);
    const u = lr.clone().applyQuaternion(fy);
    const dip = rig.map['dip' + side + '_1'];
    const forward = dip
      ? dip.rest.clone().sub(rig.map['hand' + side].rest).normalize().applyQuaternion(hand)
      : lr.clone().normalize().applyQuaternion(hand);

    const swing = (dir, delta, q, length) => {
      const goal = dir.clone();
      const dx = Math.min(length * 0.895, Math.max(-length * 0.82, side * dir.x + delta));
      const scale = Math.sqrt(Math.max(0.00001, (length * length - dx * dx) / (dir.y * dir.y + dir.z * dir.z + 0.0000001)));
      goal.set(side * dx, dir.y * scale, dir.z * scale).setLength(length);
      const trim = q.clone().setFromUnitVectors(dir.clone().normalize(), goal.clone().normalize());
      q.premultiply(trim);
      dir.copy(goal);
    };

    const seat = driver?.w?.sit ?? 0;
    for (let it = 0; it < 2; it++) {
      const elbow = shoulder.clone().add(v);
      const wrist = elbow.clone().add(u);
      const hit = kernel.contacts(field, side, fit, elbow, wrist, forward, fallbackPoint);
      const touch = hit[0];
      const fore = Math.max(hit[1], hit[2], hit[3]);
      const dist = Math.max(hit[4], hit[5], hit[6]);
      const upper = Math.max(touch, fore * 0.646, dist * 0.485);
      const lower = Math.max((fore - upper) / 0.59, dist - upper);
      const free = 1 - Math.min(0.998, seat * 1.55);
      if (upper <= 0.00001 && lower <= 0.00001) break;
      if (upper > 0.00001) swing(v, upper * free, ax, up);
      if (lower > 0.00001) swing(u, lower * free, fy, low);
    }
  };
}
