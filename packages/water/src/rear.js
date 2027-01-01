/**
 * Rear-view mirror projection and mesh UV encoding helper.
 * Mirrors share a single wide rear camera target; vertex UVs encode
 * sub-windows flipped in X.
 */

import * as T from 'three';
import { extractFrustumPlanes } from '@arcforge2/render-graph';

export function mirrorCoordinates(stream, start, geometry, stride = 12, kindAttr = 'fleetKind', mirrorKindId = 31) {
  const p = geometry?.attributes?.position;
  const k = geometry?.attributes?.[kindAttr];
  if (!k || !p) return;
  const groups = new Map();
  for (let j = 0; j < k.count; j++) {
    if (k.getX(j) !== mirrorKindId) continue;
    const x = p.getX(j);
    const y = p.getY(j);
    const centre = y > 1.075 && Math.abs(x) < 0.21;
    const key = centre ? 0 : x < 0 ? -1 : 1;
    let q = groups.get(key);
    if (!q) {
      q = { xmin: x, xmax: x, ymin: y, ymax: y, pool: [] };
      groups.set(key, q);
    }
    q.xmin = Math.min(q.xmin, x);
    q.xmax = Math.max(q.xmax, x);
    q.ymin = Math.min(q.ymin, y);
    q.ymax = Math.max(q.ymax, y);
    q.pool.push(j);
  }
  for (const [key, m] of groups) {
    const dx = Math.max(0.001, m.xmax - m.xmin);
    const dy = Math.max(0.001, m.ymax - m.ymin);
    const small = dx < 0.165;
    for (const i of m.pool) {
      const t = start + i * stride;
      const nx = 0.5 - (p.getX(i) - m.xmin) / dx;
      const ny = 0.5 - (p.getY(i) - m.ymin) / dy;
      const span = key === 0 ? 0.426 : small ? 0.376 : 0.351;
      const middle = key === 0 ? 0.5 : small ? 0.5 - 0.178 * key : 0.5 - 0.227 * key;
      stream[t + 4] = middle + nx * span;
      stream[t + 5] = 0.456 + ny * span * (key === 0 ? 0.86 : 1.47);
    }
  }
}

const origin = new T.Vector3();
const dir = new T.Vector3();
const focus = new T.Vector3();
const sky = new T.Vector3(0, 1, 0);
const inv = new T.Matrix4();
const proj = new T.Matrix4();

/**
 * Configure a WaterPlane instance to render a wide rear-view mirror reflection pass.
 * @param {import('./water-plane.js').WaterPlane} panel
 * @param {object} frame
 * @param {{ eye: T.Object3D, target: T.Object3D, rearView?: boolean }} mount
 */
export function reverseView(panel, frame, mount) {
  const { eye, target, rearView } = mount;
  const car = !!rearView;
  eye.getWorldPosition(origin);
  target.getWorldPosition(dir).sub(origin).normalize();
  dir.y = 0;
  dir.normalize();
  origin.addScaledVector(dir, car ? -2.411 : -0.91);
  focus.copy(origin).addScaledVector(dir, -1);
  focus.y -= car ? 0.042 : 0.061;
  panel.view.lookAt(origin, focus, sky).setPosition(origin).invert();
  if (frame.proj?.elements) {
    proj.copy(frame.proj);
  } else if (frame.proj) {
    proj.fromArray(frame.proj);
  } else {
    proj.identity();
  }
  proj.elements[0] = -0.798;
  proj.elements[5] = 2.429;
  proj.elements[8] = proj.elements[9] = 0;
  panel.vp.multiplyMatrices(proj, panel.view);
  panel.planes = extractFrustumPlanes(panel.vp);
  const u = panel.values;
  if (frame.data) u.set(frame.data);
  panel.vp.toArray(u, 0);
  inv.copy(panel.vp).invert().toArray(u, 16);
  panel.vp.toArray(u, 32);
  panel.view.toArray(u, 48);
  proj.toArray(u, 64);
  inv.copy(proj).invert().toArray(u, 80);
  origin.toArray(u, 144);
  u[147] = -2048;
  u.set([panel.w, panel.h, 1 / panel.w, 1 / panel.h], 168);
  panel.opt.set([-2048, -1, 1 / panel.w, 1 / panel.h]);
  panel.enabled = true;
  panel.device.queue.writeBuffer(panel.uniform, 0, u);
  panel.device.queue.writeBuffer(panel.params, 0, panel.opt);
}
