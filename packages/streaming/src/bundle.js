import { activeArea } from './cache.js';

// One compressed record contains the complete correspondence, index LODs,
// and baked lighting planes. Zero external image or binary assets required.
const magic = 0x41465350; // 'AFSP'
const align4 = (n) => Math.ceil(n / 4) * 4;
const align256 = (bytes) => Math.ceil(bytes / 256) * 256;
const view = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

export function encodeBundle(key, pixels, { draw: g, thicknessMax, info }) {
  const header = {
    key,
    chart: g.chart,
    first: g.first,
    thicknessMax,
    ranges: g.ranges,
    info: {
      kind: info.kind,
      faces: info.faces,
      charts: info.charts,
      high: info.high,
      bakeFaces: info.bakeFaces,
      collapses: info.collapses,
      assemblyCollapses: info.assemblyCollapses,
      protected: info.protected,
    },
    aliases: g.aliases.length,
    faces: g.part?.length || 0,
    indexCount: g.indexCount,
    element: g.indexStream?.BYTES_PER_ELEMENT || 0,
  };
  const json = new TextEncoder().encode(JSON.stringify(header));
  const parts = [json, g.aliases, g.encoded, g.part, g.indexStream].filter(Boolean);
  let n = 16;
  for (const arr of parts) n += align4(arr.byteLength);
  const at = align256(n);
  const dest = new Uint8Array(at + pixels.byteLength);
  new Uint32Array(dest.buffer, 0, 4).set([magic, json.byteLength, at, pixels.byteLength]);
  let cursor = 16;
  for (const a of parts) {
    dest.set(view(a), cursor);
    cursor += align4(a.byteLength);
  }
  dest.set(pixels, at);
  return dest;
}

function fail() {
  throw new Error('Page payload is inconsistent with the source mesh');
}
function check(n, low, high) {
  if (!Number.isSafeInteger(n) || n < low || n > high) fail();
  return n;
}

export function unpackBundle(key, source, size, buffer) {
  const [signature, bytes, offset, length] = new Uint32Array(buffer.buffer, buffer.byteOffset, 4);
  if (signature !== magic || offset % 256 || offset + length !== buffer.byteLength || bytes > 12288) fail();
  const h = JSON.parse(new TextDecoder().decode(buffer.subarray(16, 16 + bytes)));
  if (!h || h.key !== key || h.info.kind !== source.kind || !(h.thicknessMax > 0 && h.thicknessMax <= 3)) fail();
  const { first, chart, ranges, indexCount } = h;
  if (first !== (source.partial ? source.count : 0) || h.faces !== (source.part?.length || 0)) fail();
  if (!Array.isArray(ranges) || !ranges.length || ranges.length > 3 || ranges[0].length !== source.total * 3) fail();
  check(h.aliases, 3, 3 * (size / chart) ** 2);
  if (h.aliases % 3 || h.aliases !== 3 * h.info.charts || activeArea(size, chart, h.info.charts).bytes !== length) fail();
  if (h.info.faces * 3 !== source.mesh.indices.length) fail();
  let cursor = 16 + align4(bytes);
  let consumed = 0;
  function read(Type, n) {
    const start = cursor;
    cursor += align4(n * Type.BYTES_PER_ELEMENT);
    if (cursor > offset) fail();
    return new Type(buffer.buffer, buffer.byteOffset + start, n).slice();
  }
  for (const row of ranges) {
    if (row.start !== consumed || row.length % 3 || !Number.isFinite(row.error) || !Number.isFinite(row.offset) ||
        row.error < 0 || row.offset < 0) fail();
    consumed += check(row.length, 3, source.total * 3);
  }
  if (consumed !== indexCount) fail();
  const aliases = read(Uint32Array, h.aliases);
  for (const v of aliases) if (v >= source.count) fail();
  const encoded = read(Int16Array, h.aliases * 4);
  const part = h.faces ? read(Uint32Array, h.faces) : null;
  if (part) for (let i = 0; i < part.length; i++) if (part[i] !== source.part[i]) fail();
  const draw = { first, chart, aliases, encoded, part, indexCount, ranges };
  if (h.element) {
    if (!source.assembly || ![2, 4].includes(h.element)) fail();
    const ix = read(h.element === 4 ? Uint32Array : Uint16Array, indexCount);
    const n = first + aliases.length;
    for (let i = 0; i < ix.length; i++) {
      const k = ix[i];
      if (k >= n) fail();
      if (i < source.assembly.indices.length && (k < first ? k : aliases[k - first]) !== source.assembly.indices[i]) fail();
    }
    draw.indexStream = ix;
  } else if (source.assembly || (!part && h.aliases !== indexCount)) {
    fail();
  }
  if (align256(cursor) !== offset) fail();
  const info = { ...h.info, sourceMs: source.sourceMs, cachedGeometry: true, workerMs: 0, assemblyWorker: 0, treeMs: 0 };
  return { bytes: buffer.subarray(offset), info, draw, thicknessMax: h.thicknessMax };
}
