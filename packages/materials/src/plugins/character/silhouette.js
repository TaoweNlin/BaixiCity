/**
 * Shadow-only triangle reduction for character casters.
 * Clusters merge vertices only when they share the same dominant bone and
 * swing pendant, reusing actual source vertices and discarding degenerates.
 */
export function reducedIndices(g, cell) {
  const { position, skinIndex, skinWeight, pivot } = g.attributes;
  const index = g.index?.array;
  if (!index || index.length < 1536) return null;
  const n = position.count;
  const xyz = position.array;
  const joints = skinIndex.array;
  const w = skinWeight.array;
  const capacity = 2 ** Math.ceil(Math.log2(n * 1.64));
  const mask = capacity - 1;
  const table = new Uint32Array(capacity);
  const key = new Uint32Array(n);
  const locked = new Uint16Array(n);
  const scores = new Float32Array(n);
  const node = new Uint32Array(n);
  const inv = 1 / cell;
  const swings = pivot?.array;
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    const p = i * 4;
    const x = xyz[j] * inv;
    const y = xyz[j + 1] * inv;
    const z = xyz[j + 2] * inv;
    const a = Math.floor(x + 0.5);
    const b = Math.floor(y + 0.5);
    const c = Math.floor(z + 0.5);
    const code = (a & 1023) | ((b & 1023) << 10) | ((c & 1023) << 20);
    let s = p;
    if (w[p + 1] > w[s]) s = p + 1;
    if (w[p + 2] > w[s]) s = p + 2;
    if (w[p + 3] > w[s]) s = p + 3;
    const bone = joints[s] + (swings ? ((swings[p + 3] | 0) << 8) : 0);
    const d = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2;
    key[i] = code;
    locked[i] = bone;
    scores[i] = d;
    let h = Math.imul(code ^ (code >>> 16), 0x9e3779b1) ^ Math.imul(bone, 0x9e3779b9);
    h = (h ^ (h >>> 13)) & mask;
    while (table[h]) {
      const v = table[h] - 1;
      if (key[v] === code && locked[v] === bone) break;
      h = (h + 1) & mask;
    }
    if (!table[h] || d < scores[table[h] - 1]) table[h] = i + 1;
    node[i] = h;
  }
  const compact = new index.constructor(index.length);
  let count = 0;
  for (let j = 0; j < index.length; j += 3) {
    const a = table[node[index[j]]] - 1;
    const b = table[node[index[j + 1]]] - 1;
    const c = table[node[index[j + 2]]] - 1;
    if (a === b || b === c || a === c) continue;
    compact[count++] = a;
    compact[count++] = b;
    compact[count++] = c;
  }
  if (count < 3 || count > index.length * 0.854) return null;
  return compact.subarray(0, count);
}

/**
 * Select the shadow-caster LOD level (0..2) from a cascade projection matrix
 * and shadow map resolution.
 */
export function casterLevel(matrix, texels) {
  if (!matrix || !texels) return 0;
  const a = matrix.elements;
  const worldPerTexel = 2 / (texels * Math.hypot(a[0], a[4], a[8]));
  return worldPerTexel >= 0.115 ? 2 : worldPerTexel >= 0.032 ? 1 : 0;
}
