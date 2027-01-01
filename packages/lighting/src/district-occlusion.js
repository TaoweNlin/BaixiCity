import * as T from 'three';

/**
 * Collect static occluder root objects from a WorldDataProvider or generic world object.
 * Decoupled from city-specific cell graphs: prefers world.getOccluderRoots().
 */
export function solarRoots(world) {
  const roots = new Set();
  if (!world) return roots;
  if (typeof world.getOccluderRoots === 'function') {
    for (const root of world.getOccluderRoots() || []) {
      if (root) roots.add(root);
    }
    return roots;
  }
  for (const group of world.occluderRoots || []) {
    if (group) roots.add(group);
  }
  for (const group of world.roots || []) {
    if (group && group !== world.streets) roots.add(group);
  }
  return roots;
}

/**
 * Pack world-space vertex positions into spatial buckets for static solar occlusion.
 * Preserves sloping roofs, rounded facades, archways, and index holes.
 *
 * @param {Iterable<any>} roots
 * @param {{ unit?: number, minFaceArea?: number, minTopY?: number }} [opts]
 */
export function districtOccluders(roots, opts = {}) {
  const buckets = new Map();
  const matrix = new T.Matrix4();
  const local = new T.Matrix4();
  const point = new T.Vector3();
  const extent = new T.Vector3();
  const unit = opts.unit ?? 176;
  const minFaceArea = opts.minFaceArea ?? 6;
  const minTopY = opts.minTopY ?? 1.1;
  let vertices = 0;
  let indices = 0;
  let instances = 0;

  function add(m) {
    if (!m.isMesh || m.isSkinnedMesh || m.userData?.shadowOnly) return;
    const g = m.geometry;
    const mat = m.material;
    if (
      !g?.attributes?.position ||
      g.userData?.isGrowth ||
      Array.isArray(mat) ||
      mat?.visible === false ||
      mat?.alphaTest > 0 ||
      mat?.transparent ||
      (mat?.isMeshBasicMaterial && mat?.depthWrite === false)
    ) {
      return;
    }
    if (!g.boundingBox) g.computeBoundingBox();
    const box = g.boundingBox;
    if (!box || box.isEmpty()) return;
    box.getSize(extent);
    const pos = g.attributes.position;
    const idx = g.index?.array;
    const first = g.drawRange?.start ?? 0;
    const rawCount = g.drawRange?.count ?? Infinity;
    const count = Math.min((idx?.length ?? pos.count) - first, rawCount);
    if (count < 3) return;
    const total = m.isInstancedMesh ? m.count : 1;
    for (let i = 0; i < total; i++) {
      if (m.isInstancedMesh) {
        m.getMatrixAt(i, local);
        matrix.multiplyMatrices(m.matrixWorld, local);
      } else {
        matrix.copy(m.matrixWorld);
      }
      const e = matrix.elements;
      const w = extent.x * Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
      const h = extent.y * Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]);
      const d = extent.z * Math.sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]);
      if (Math.max(w * h, h * d, w * d) < minFaceArea) continue;
      box.getCenter(point).applyMatrix4(matrix);
      const dy = 0.5 * (Math.abs(e[1]) * extent.x + Math.abs(e[5]) * extent.y + Math.abs(e[9]) * extent.z);
      if (point.y + dy < minTopY) continue;
      const key = Math.floor(point.x / unit) + Math.floor(point.z / unit) * 1024;
      let batch = buckets.get(key);
      if (!batch) buckets.set(key, (batch = []));
      batch.push({ xf: matrix.clone(), pos, idx, first, count });
      vertices += pos.count;
      indices += count;
      instances++;
    }
  }

  for (const root of roots || []) {
    if (!root?.traverse) continue;
    root.updateWorldMatrix?.(true, true);
    root.traverse(add);
  }
  if (!indices) return null;

  const xyz = new Float32Array(vertices * 3);
  const ix = new Uint32Array(indices);
  const pages = [];
  let v = 0;
  let k = 0;
  for (const [, list] of [...buckets].sort((a, b) => a[0] - b[0])) {
    const start = k;
    const volume = new T.Box3();
    for (const { pos, idx, first, count, xf } of list) {
      for (let j = first; j < first + count; j++) ix[k++] = v + (idx ? idx[j] : j);
      for (let j = 0; j < pos.count; j++) {
        point.fromBufferAttribute(pos, j).applyMatrix4(xf);
        point.toArray(xyz, 3 * v++);
        volume.expandByPoint(point);
      }
    }
    const sphere = volume.expandByScalar(0.012).getBoundingSphere(new T.Sphere());
    pages.push({ sphere, start, count: k - start });
  }
  return { xyz, ix, pages, instances };
}
