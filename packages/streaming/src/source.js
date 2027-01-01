// One registered asset part, many instances. Selection is independent of
// frame number, world origin, and visibility. Original scene geometry is
// never edited in place.
export const revision = 'relief/2.0.0';

export const assetKinds = {
  paint: { rank: 1.48, radius: 0.34, reach: 142, cage: 0.0028, error: 0.0026, offset: 0.12 },
  trim: { rank: 1.09, radius: 0.21, reach: 460, cage: 0.0036, error: 0.004, offset: 0.18 },
  frame: { rank: 1.3, radius: 0.25, reach: 750, cage: 0.012, error: 0.0055, offset: 0.29 },
  skin: { rank: 1.1, radius: 0.47, reach: 710, cage: 0.011, error: 0.005, offset: 0.27 },
  street: { rank: 1.15, radius: 0.24, reach: 152, cage: 0.0037, error: 0.0047, offset: 0.19 },
  wheel: { rank: 0.96, radius: 0.122, reach: 85, cage: 0.0017, error: 0.0025, offset: 0.08 },
};

/**
 * Classify a mesh into a SurfacePages asset kind, or '' if ineligible.
 * Callers may supply a custom `classify(geometry, object, material)` plugin
 * function to map domain-specific assets without hardcoding names in core.
 *
 * @param {any} g Geometry
 * @param {any} o Object3D
 * @param {any} m Material
 * @param {((g: any, o: any, m: any) => string) | null} [classify]
 * @returns {string}
 */
export function assetKind(g, o, m, classify = null) {
  if (
    !o || !m || m.transparent || !g?.attributes?.normal || g.afGrowth || g.afSlices ||
    g.afEnvelope || g.morphAttributes?.position || o.userData?.afForest || o.userData?.afWeights ||
    o.userData?.shadowOnly || (g.attributes.position.usage !== undefined && g.attributes.position.usage !== 35044)
  ) {
    return '';
  }
  const n = (g.index?.count ?? g.attributes.position.count) / 3;
  if (!Number.isInteger(n) || n < 4) return '';
  if (classify) {
    const custom = classify(g, o, m);
    if (custom && assetKinds[custom]) return custom;
    if (custom === '') return '';
  }
  if (g.afRelief && assetKinds[g.afRelief]) return g.afRelief;
  if (o.userData?.afTrim && n < 62) return n === 12 ? 'frame' : 'trim';
  if (n > 3620) return '';
  if (m.userData?.curtain || m.userData?.curved) return 'skin';
  if ((g.attributes.faceFinish || g.afRigid) && n > 36) {
    if (m.userData?.plate || m.userData?.enamel) return 'street';
    if (['metal', 'ribs', 'ceramic', 'stucco', 'brass'].includes(m.name)) return 'trim';
  }
  if (m.userData?.clearcoat && m.roughness < 0.48 && n > 56 && n < 2440 && !m.emissive?.getHex?.()) return 'paint';
  if (n >= 40 && n <= 1536 && ['metal', 'coat', 'rubber', 'paint'].includes(m.name) && !g.attributes.faceFinish) return 'street';
  return '';
}

const F = Float32Array;
const U = Uint32Array;

function pickFaces(index, kind, label, n) {
  const limit = kind === 'paint' ? 3072 : 1856;
  if (n <= limit) return null;
  const chosen = new U(limit);
  let used = 0;
  if (label && kind === 'paint') {
    const a = label.array;
    for (let i = 0; i < n && used < limit; i++) {
      const k = a[index ? index[i * 3] : i * 3];
      if (k === 1 || k === 2 || k === 21 || k === 45) chosen[used++] = i;
    }
  }
  if (used >= 72) return chosen.subarray(0, used);
  const block = 128;
  for (let j = 0; j < limit; j += block) {
    const first = Math.floor(Math.floor((j * n) / limit) / 2) * 2;
    for (let i = 0; i < block && i + j < limit; i++) chosen[j + i] = first + i;
  }
  return chosen;
}

function copyAttribute(attr, n, list, width) {
  if (!attr || attr.itemSize < width) return null;
  const out = new F(n * width);
  if (!list && attr.itemSize === width && attr.array instanceof F && !attr.isInterleavedBufferAttribute && !attr.normalized) {
    out.set(attr.array);
    return out;
  }
  for (let i = 0; i < n; i++) {
    const src = list ? list[i] : i;
    const j = i * width;
    out[j] = attr.getX(src);
    out[j + 1] = attr.getY(src);
    if (width === 3) out[j + 2] = attr.getZ(src);
  }
  return out;
}

function assemblyStreams(g, a) {
  return {
    positions: a.position.array.slice(),
    normals: a.normal.array.slice(),
    indices: g.index.array.slice(),
    tags: a.partKind.array.slice(),
    labels: a.partTex?.array?.slice(),
    colors: a.color?.array?.slice(),
    spans: g.groups.map((x) => [x.start, x.start + x.count, x.materialIndex]),
  };
}

export function snapshot(g, kind) {
  const start = performance.now();
  const a = g.attributes;
  const total = (g.index?.count || 0) / 3;
  if (total > 3072 && total <= 225000 && a.partKind && a.position.array instanceof F && a.normal.array instanceof F) {
    const assembly = assemblyStreams(g, a);
    return { assembly, kind, sourceMs: performance.now() - start };
  }
  return captureSource(g, kind);
}

export function materializeSource(snap) {
  if (snap.mesh) return snap;
  const { assembly: b, kind, sourceMs } = snap;
  function view(array, itemSize, scale = 1) {
    if (!array) return null;
    return {
      array,
      itemSize,
      count: array.length / itemSize,
      getX: (k) => array[k * itemSize] / scale,
      getY: (k) => array[k * itemSize + 1] / scale,
      getZ: (k) => array[k * itemSize + 2] / scale,
    };
  }
  const g = {
    index: view(b.indices, 1),
    groups: b.spans.map(([start, end, materialIndex]) => ({ start, count: end - start, materialIndex })),
    attributes: {
      position: view(b.positions, 3),
      normal: view(b.normals, 3),
      color: view(b.colors, 3),
      partKind: view(b.tags, 1),
      partTex: view(b.labels, 2, 65535),
    },
  };
  const packet = captureSource(g, kind, b);
  packet.pickMs = packet.sourceMs;
  packet.sourceMs = sourceMs;
  return packet;
}

export function captureSource(g, kind, existing = null) {
  const start = performance.now();
  const a = g.attributes;
  const count = a.position.count;
  const idx = g.index?.array;
  const total = (idx?.length ?? count) / 3;
  const part = pickFaces(idx, kind, a.partKind, total);
  const countT = part?.length ?? total;
  const indices = new U(countT * 3);
  let original = null;
  let vertices = count;
  if (part) {
    const remap = new Map();
    const refs = new U(indices.length);
    for (let i = 0; i < countT; i++) {
      for (let j = 0; j < 3; j++) {
        const p = part[i] * 3 + j;
        const k = idx ? idx[p] : p;
        let slot = remap.get(k);
        if (slot == null) {
          slot = remap.size;
          refs[slot] = k;
          remap.set(k, slot);
        }
        indices[3 * i + j] = slot;
      }
    }
    original = refs.slice(0, remap.size);
    vertices = original.length;
  } else if (idx) {
    indices.set(idx);
  } else {
    for (let i = 0; i < indices.length; i++) indices[i] = i;
  }

  const positions = copyAttribute(a.position, vertices, original, 3);
  const normals = copyAttribute(a.normal, vertices, original, 3);
  const uv = copyAttribute(a.partTex || a.uv, vertices, original, 2);
  const colors = copyAttribute(a.color, vertices, original, 3);
  const materials = new U(countT);
  const finish = a.partKind || a.faceFinish;
  const locks = new Uint8Array(vertices);

  for (let i = 0; i < countT; i++) {
    const j = indices[3 * i];
    const v = original ? original[j] : j;
    const mode = finish ? Math.round(finish.getX(v) * 16) : 0;
    const t = (part ? part[i] : i) * 3;
    let group = 0;
    if (g.groups?.length > 1) {
      for (const region of g.groups) {
        if (t >= region.start && t < region.start + region.count) {
          group = region.materialIndex;
          break;
        }
      }
    }
    materials[i] = ((group & 1023) << 22) | (mode & 4194303);
    if (a.partKind && ((mode >= 48 && mode <= 208) || mode === 496 || mode === 304)) {
      for (let c = 0; c < 3; c++) locks[indices[i * 3 + c]] = 1;
    }
  }

  const mesh = { positions, normals, uv, colors, materials, indices, locks };
  const assembly = part && idx && a.partKind && total <= 225000 && a.position.array instanceof F && a.normal.array instanceof F
    ? (existing || assemblyStreams(g, a))
    : null;
  return {
    mesh,
    assembly,
    kind,
    part,
    original,
    count,
    total,
    partial: !!part,
    metric: !!g.afMetric,
    sourceMs: performance.now() - start,
  };
}

export function sourceBuffers(source) {
  return [
    ...Object.values(source.mesh || {}),
    source.part,
    source.original,
    ...Object.values(source.assembly || {}),
  ].filter((a) => ArrayBuffer.isView(a)).map((a) => a.buffer);
}

export function buildIndices(original, packet) {
  if (packet.indexStream) return packet.indexStream;
  const { indexCount, ranges, first, aliases, part } = packet;
  const n = first + aliases.length;
  const Index = n <= 65535 ? Uint16Array : Uint32Array;
  const out = new Index(indexCount);
  if (part) {
    if (original) out.set(original);
    else for (let i = 0; i < ranges[0].length; i++) out[i] = i;
    for (let j = 0; j < part.length; j++) {
      const at = 3 * part[j];
      const v = first + 3 * j;
      out[at] = v;
      out[at + 1] = v + 1;
      out[at + 2] = v + 2;
    }
  } else {
    for (let i = 0; i < indexCount; i++) out[i] = i;
  }
  return out;
}
