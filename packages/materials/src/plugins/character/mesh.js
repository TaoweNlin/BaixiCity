import { reducedIndices } from './silhouette.js';

/**
 * Default canonical body proportions and chroma clamp for character shading.
 * Callers can override `dyeLimit` or supply a custom `limitDye` function via
 * options without importing external styling modules.
 */
export const DEFAULT_HEAD_AXIS = 1.462;
export const DEFAULT_CHIN = 1.479;
export const DEFAULT_CROWN = 1.747;
export const DEFAULT_PROPORTIONS = Object.freeze([
  7.23, 7.096, 7.417, 7.134, 7.334, 7.078, 7.291, 7.177,
]);
export const DEFAULT_DYE_LIMIT = 0.979;

/**
 * Shared linear-space chroma limit for dyed surfaces. Mixes towards constant
 * luminance to preserve cel-shading value hierarchy; metal, eyes, skin, and
 * illuminated strips bypass this clamp.
 *
 * @param {ArrayLike<number>} rgb
 * @param {number} [i=0]
 * @param {number} [limit=DEFAULT_DYE_LIMIT]
 */
export function limitDye(rgb, i = 0, limit = DEFAULT_DYE_LIMIT) {
  const r = rgb[i];
  const g = rgb[i + 1];
  const b = rgb[i + 2];
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const excess = high * (1 - limit) - low;
  if (excess <= 0 || high <= 0) return;
  const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const fade = excess / (excess + grey * limit);
  rgb[i] += fade * (grey - r);
  rgb[i + 1] += fade * (grey - g);
  rgb[i + 2] += fade * (grey - b);
}

/**
 * Compute anatomical head-fit scale factor for a given preset index.
 *
 * @param {number} id
 * @param {{ headAxis?: number, chin?: number, crown?: number, proportions?: ReadonlyArray<number> }} [options]
 * @returns {number}
 */
export function headFit(id, options = {}) {
  const headAxis = options.headAxis ?? DEFAULT_HEAD_AXIS;
  const chin = options.chin ?? DEFAULT_CHIN;
  const crown = options.crown ?? DEFAULT_CROWN;
  const proportions = options.proportions ?? DEFAULT_PROPORTIONS;
  const target = proportions[id] ?? proportions[0];
  return headAxis / (target * (crown - chin) - (crown - headAxis));
}

// CPU -> GPU source conversion for the native forward character pass.
// Mutable cloth streams stay separate so static hair, portrait, decal, and
// tailoring buffers are never re-interleaved while an actor moves.
export const Kind = Object.freeze({
  cloth: 0,
  face: 1,
  hair: 2,
  trim: 3,
  led: 4,
  crowd: 5,
  lune: 6,
  tide: 7,
  festival: 8,
  echo: 9,
  gauze: 10,
});

export function classify(mesh) {
  if (!mesh?.isSkinnedMesh || !mesh.skeleton || !mesh.material || !mesh.geometry) return -1;
  const a = mesh.geometry.attributes;
  const m = mesh.material;
  const name = mesh.name || '';
  if (!a?.skinIndex || !a?.skinWeight || !a?.normal || !a?.color || !a?.position) return -1;
  if (a.weave) return Kind.crowd;
  if (a.fabric && name.startsWith('lune.')) return m.transparent ? Kind.gauze : Kind.lune;
  if (a.pivot && a.uv && a.finish) return Kind.festival;
  if (a.finish && a.chart) return Kind.echo;
  if (a.fiber && a.rootNormal && a.comb) return Kind.hair;
  if (a.finish && a.drapeZone) return /^Tide\./.test(name) ? Kind.tide : Kind.cloth;
  if (m.uniforms?.decal || name.endsWith('Q07.face')) return Kind.face;
  if (name.endsWith('Q07.led')) return Kind.led;
  if (name.endsWith('Q07.trim')) return Kind.trim;
  if (name.includes('Q07.edge')) return Kind.face;
  return -1;
}

export const isInk = (m) => m.material.side === 1;

export const layouts = [
  { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
  { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
  {
    arrayStride: 24,
    attributes: [
      { shaderLocation: 2, offset: 0, format: 'uint8x4' },
      { shaderLocation: 3, offset: 4, format: 'unorm16x4' },
      { shaderLocation: 4, offset: 12, format: 'float32x3' },
    ],
  },
];

function weightTriplet(attrs, kind, dyeClamp, dyeLimit) {
  const dyed =
    kind === Kind.hair ||
    kind === Kind.cloth ||
    kind === Kind.tide ||
    kind === Kind.lune ||
    kind === Kind.festival ||
    kind === Kind.echo;
  const { skinIndex: j, skinWeight: w, color: c } = attrs;
  const count = c.count;
  const packed = new ArrayBuffer(24 * count);
  const u8 = new Uint8Array(packed);
  const u16 = new Uint16Array(packed);
  const rgb = new Float32Array(packed);
  const a = j.array;
  const d = w.array;
  const color = c.array;
  const scale = w.normalized ? (d instanceof Uint8Array ? 257 : 1) : 65535;
  for (let i = 0; i < count; i++) {
    const k = i * 4;
    const off = i * 24;
    const wi = i * 12 + 2;
    const ci = i * 6 + 3;
    const col = i * 3;
    for (let t = 0; t < 4; t++) {
      u8[off + t] = a[k + t];
      u16[wi + t] = Math.min(65535, Math.max(0, Math.round(d[k + t] * scale)));
    }
    rgb[ci] = color[col];
    rgb[ci + 1] = color[col + 1];
    rgb[ci + 2] = color[col + 2];
    if (dyed && !(attrs.drapeZone?.getX(i) >= 3.5) && !(attrs.finish?.getZ(i) > 0.81)) {
      dyeClamp(rgb, ci, dyeLimit);
    }
  }
  return u8;
}

function packFields(a, kind) {
  const { fiber, strandAxis, rootNormal, chart, comb, finish, drapeZone, uv, pivot, fabric, weave } = a;
  const count = a.position.count;
  const stride = fiber ? 5 : pivot || chart ? 3 : finish ? 2 : fabric || weave ? 1 : 0;
  if (!stride) return null;
  const out = new Float32Array(stride * count * 4);
  const emit = (attr, componentIndex) => {
    if (!attr) return;
    const src = attr.array;
    const n = attr.itemSize;
    const s = attr.normalized ? (src instanceof Uint8Array ? 1 / 255 : 1 / 65535) : 1;
    for (let i = 0; i < count; i++) {
      const p = i * stride * 4 + componentIndex;
      const k = i * n;
      for (let c = 0; c < n; c++) out[p + c] = s * src[k + c];
    }
  };
  if (kind === Kind.hair) {
    emit(fiber, 0);
    emit(strandAxis, 4);
    emit(rootNormal, 8);
    emit(chart, 12);
    emit(comb, 16);
  } else if (finish) {
    emit(finish, 0);
    emit(drapeZone, 4);
    if (pivot) {
      emit(uv, 5);
      emit(pivot, 8);
    }
    if (chart) emit(chart, 8);
  } else {
    emit(fabric || weave, 0);
  }
  return out;
}

function morphAtlas(geometry) {
  const g = geometry.morphAttributes;
  const pc = g?.position?.length || 0;
  if (!pc) return null;
  if (pc > 8) throw new Error('Character morph slots exceeded (max 8)');
  const n = geometry.attributes.position.count;
  const hasNormal = !!g.normal?.length;
  const out = new Float32Array(pc * n * 4 * (hasNormal ? 2 : 1));
  for (const [field, offset] of [['position', 0], ['normal', pc]]) {
    if (!g[field]) continue;
    const src = geometry.attributes[field].array;
    for (let f = 0; f < pc; f++) {
      const a = g[field][f]?.array;
      if (!a) continue;
      const k = (f + offset) * n * 4;
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < 3; c++) {
          out[k + i * 4 + c] = a[i * 3 + c] - (geometry.morphTargetsRelative ? 0 : src[i * 3 + c]);
        }
      }
    }
  }
  return out;
}

const align4 = (n) => Math.ceil(n / 4) * 4;

const BUF_USAGE = {
  VERTEX: 0x20,
  INDEX: 0x10,
  STORAGE: 0x80,
  COPY_DST: 0x08,
};

/**
 * Upload a Three.js SkinnedMesh geometry to resident GPU buffers.
 *
 * @param {GPUDevice} device
 * @param {object} geometry
 * @param {number} kind
 * @param {GPUBuffer} zero
 * @param {object} book
 * @param {boolean} [motion=false]
 * @param {{ tracker?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string, dyeLimit?: number, limitDye?: Function }} [options]
 */
export function resident(device, geometry, kind, zero, book, motion = false, options = {}) {
  const tracker = options.tracker ?? null;
  const scope = options.scope ?? 'character';
  const dyeLimit = options.dyeLimit ?? DEFAULT_DYE_LIMIT;
  const dyeClamp = options.limitDye ?? limitDye;
  const usageFlags = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : BUF_USAGE;

  const a = geometry.attributes;
  const idx = geometry.index;
  const buffers = [];
  let footprint = 0;

  function buffer(data, label, usage) {
    if (!data) return zero;
    const bytes = align4(data.byteLength);
    const fullLabel = 'actor/' + label;
    const b = device.createBuffer({ label: fullLabel, size: bytes, usage, mappedAtCreation: true });
    const source = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    new Uint8Array(b.getMappedRange(), 0, data.byteLength).set(source);
    b.unmap();
    if (tracker) tracker.track('buffer', b, bytes, scope, fullLabel);
    buffers.push(b);
    footprint += bytes;
    return b;
  }

  const writable = usageFlags.VERTEX | usageFlags.COPY_DST;
  const pos = buffer(a.position.array, 'positions', writable);
  const norm = buffer(a.normal.array, 'normals', writable);
  const skin = buffer(weightTriplet(a, kind, dyeClamp, dyeLimit), 'skin', usageFlags.VERTEX);
  const ib = idx ? buffer(idx.array, 'triangles', usageFlags.INDEX) : null;

  // Compact shadow-only fringe indices in rest space once (excluding skin and ponytail).
  let fringe = null;
  if (
    !geometry.name?.startsWith('residents/') &&
    (kind === Kind.hair ||
      kind === Kind.cloth ||
      kind === Kind.lune ||
      kind === Kind.tide ||
      kind === Kind.echo ||
      kind === Kind.festival)
  ) {
    const n = idx?.count ?? a.position.count;
    const order = idx?.array;
    const F = [];
    function include(j) {
      if (kind === Kind.hair) return (a.fiber?.getZ(j) ?? 0) < 2.995;
      if (a.drapeZone?.getX(j) >= 3.5) return false;
      const y = a.position.getY(j);
      return y >= 1.305 && y <= 1.537 && Math.abs(a.position.getX(j)) < 0.188 && a.position.getZ(j) > -0.16;
    }
    for (let i = 0; i + 2 < n; i += 3) {
      const x = order ? order[i] : i;
      const y = order ? order[i + 1] : i + 1;
      const z = order ? order[i + 2] : i + 2;
      if (include(x) || include(y) || include(z)) F.push(x, y, z);
    }
    if (F.length) {
      fringe = { ib: buffer(new Uint32Array(F), 'bangs and collar', usageFlags.INDEX), count: F.length };
    }
  }

  const presets = buffer(packFields(a, kind), 'material channels', usageFlags.STORAGE);
  const shapes = buffer(morphAtlas(geometry), 'expressions', usageFlags.STORAGE);
  book.memoryBytes += footprint;
  book.staticBytes += footprint;

  // Consume initial update ranges once so creation upload is not merged into cloth deltas.
  a.position.clearUpdateRanges?.();
  a.normal.clearUpdateRanges?.();
  const streams = [
    { attr: a.position, version: a.position.version, key: 'pos', previous: 'oldPos', other: null, ranges: null },
    { attr: a.normal, version: a.normal.version, key: 'norm', previous: 'oldNorm', other: null, ranges: null },
  ];

  function write(attr, buf, start, count) {
    if (count <= 0) return;
    const bytes = count * attr.array.BYTES_PER_ELEMENT;
    device.queue.writeBuffer(buf, start * 4, attr.array.buffer, attr.array.byteOffset + start * 4, bytes);
    book.uploadBytes += bytes;
    book.writes++;
  }

  function ranges(attr) {
    const count = attr.array.length;
    const r = attr.updateRanges;
    if (!r?.length || r.length > 24) return [0, count];
    const out = [];
    for (const s of r) out.push(s.start, Math.min(count, s.start + s.count));
    return out;
  }

  function commit(attr, buf, r, old) {
    if (old && old.length === r.length) {
      let equal = true;
      for (let i = 0; i < old.length; i++) {
        if (old[i] !== r[i]) {
          equal = false;
          break;
        }
      }
      if (equal) old = null;
    }
    if (old) {
      let min = Infinity;
      let max = 0;
      for (let i = 0; i < old.length; i += 2) {
        min = Math.min(min, old[i]);
        max = Math.max(max, old[i + 1]);
      }
      for (let i = 0; i < r.length; i += 2) {
        min = Math.min(min, r[i]);
        max = Math.max(max, r[i + 1]);
      }
      write(attr, buf, min, max - min);
    } else {
      for (let i = 0; i < r.length; i += 2) write(attr, buf, r[i], r[i + 1] - r[i]);
    }
  }

  const binding = new Map();
  const snapshot = {
    pos,
    norm,
    fringe,
    oldPos: pos,
    oldNorm: norm,
    skin,
    ib,
    binding,
    presets,
    shapes,
    geometry,
    indexType: idx?.array instanceof Uint32Array ? 'uint32' : 'uint16',
    n: a.position.count,
    indices: idx?.count ?? a.position.count,
    frame: -1,
    count: geometry.morphAttributes?.position?.length ?? 0,
    normals: !!geometry.morphAttributes?.normal?.length,
    footprint,
    shadows: [null, null, null],
    caster(level) {
      if (this.shadows[level]) return this.shadows[level];
      const reduced = level > 0 ? reducedIndices(geometry, level === 2 ? 0.014 : 0.0075) : null;
      let mesh = { ib, count: this.indices };
      if (reduced) {
        mesh = { ib: buffer(reduced, 'shadow ' + level, usageFlags.INDEX), count: reduced.length };
        book.memoryBytes += mesh.ib.size;
        book.staticBytes += mesh.ib.size;
        this.footprint = footprint;
      }
      return (this.shadows[level] = mesh);
    },
    update(frame) {
      if (this.frame === frame) return;
      this.frame = frame;
      this.oldPos = this.pos;
      this.oldNorm = this.norm;
      if (streams[0].version === streams[0].attr.version && streams[1].version === streams[1].attr.version) return;
      for (const stream of streams) {
        const { attr, key, previous } = stream;
        if (stream.version === attr.version) continue;
        const r = ranges(attr);
        if (motion) {
          if (!stream.other) {
            this[key] = buffer(attr.array, key + ' motion', writable);
            book.memoryBytes += attr.array.byteLength;
            book.staticBytes += attr.array.byteLength;
            this.footprint = footprint;
          } else {
            this[key] = stream.other;
            commit(attr, this[key], r, stream.ranges);
          }
          stream.other = this[previous];
          stream.ranges = r;
        } else {
          commit(attr, this[key], r, null);
        }
        stream.version = attr.version;
        attr.clearUpdateRanges?.();
      }
    },
    dispose() {
      if (!buffers.length) return;
      for (const b of buffers) {
        if (tracker) tracker.release(b);
        else b.destroy();
      }
      buffers.length = 0;
      binding.clear();
      book.memoryBytes -= footprint;
    },
  };
  return snapshot;
}
