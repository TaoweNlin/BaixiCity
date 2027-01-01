// Reversible preconditioner for little-endian skinned vertex streams.
// Separates interleaved vertex attributes into planar delta-coded lanes so
// LZMA1 / gzip compress adjacent positions, normals, indices, and pose deltas.
'use strict';

const zlib = require('node:zlib');
const assert = require('node:assert/strict');

function lanes(layout) {
  const rows = [];
  let off = 0;
  const add = (base, n, stride, width, fields, tag, prior = 0) => {
    for (let j = 0; j < fields; j++) {
      rows.push([base + j * width, n, stride, width, prior, tag + j]);
    }
  };
  for (const [kind, n, len, fold] of layout.parts) {
    add(off, n, 20, 2, 3, 0);
    add(off + 6, n, 20, 1, 3, 3);
    add(off + 9, n, 20, 1, 3, 6);
    add(off + 12, n, 20, 1, 4, 9);
    add(off + 16, n, 20, 1, 4, 13);
    off += n * 20;
    add(off, len, 2, 2, 1, 17);
    off += len * 2;
    if (fold) {
      for (let k = 0; k < fold.angles.length; k++) {
        const prior = k ? n * 9 : 0;
        for (const [, start, count] of fold.sections) {
          void start;
          add(off, count, 6, 2, 3, 18, prior);
          off += count * 6;
          add(off, count, 3, 1, 3, 21, prior);
          off += count * 3;
        }
      }
    }
    if (kind === 'hair' && layout.fibreStream) {
      add(off, n, 6, 1, 6, 24);
      off += n * 6;
    }
    off += off % 2;
  }
  if (off !== layout.bytes) throw Error('Mesh table size mismatch');
  return rows.sort((a, b) => a[5] - b[5] || a[0] - b[0]);
}

function predict(mode, row, i) {
  switch (mode) {
    case 1: return i ? row[i - 1] : 0;
    case 2: return 2 * (i ? row[i - 1] : 0) - (i > 1 ? row[i - 2] : 0);
    case 3: return i >= 2 ? row[i - 2] : 0;
    case 4: return i >= 3 ? row[i - 3] : 0;
    case 5: return i >= 6 ? row[i - 6] : 0;
    case 6: return i >= 12 ? row[i - 12] : 0;
    case 7: return i >= 20 ? row[i - 20] : 0;
    default: return 0;
  }
}

function mirrorRows(layout, source) {
  const out = Buffer.from(source);
  const count = layout.vertices;
  const meta = Buffer.alloc(count * 2);
  let start = 0;
  for (const [base, n, , , , tag] of lanes(layout)) {
    if (tag !== 0) continue;
    const seen = new Map();
    const mirror = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      const p = base + i * 20;
      const x = source.readInt16LE(p);
      const yz = source.readUInt32LE(p + 2);
      const key = 4294967296 * Math.abs(x) + yz;
      const j = seen.get(key);
      if (j !== undefined && x === -source.readInt16LE(base + 20 * j)) {
        mirror[i] = i - j;
      }
      seen.set(key, i);
    }
    for (let i = 0; i < n; i++) {
      const d = mirror[i];
      if (!d || !(mirror[i - 1] || mirror[i + 1])) continue;
      const p = base + 20 * i;
      const q = p - d * 20;
      meta[start + i] = d;
      meta[start + i + count] = d >>> 8;
      out.fill(0, p, p + 6);
      for (let k = 6; k < 9; k++) {
        out[p + k] = source[p + k] + (k === 6 ? 1 : -1) * source[q + k];
      }
    }
    start += n;
  }
  assert.equal(start, count);
  return { meta, bytes: out };
}

function decodeSkin(layout, v) {
  const output = new Uint8Array(layout.bytes);
  const view = new DataView(output.buffer);
  const row = new Int32Array(Math.max(...layout.parts.map(s => Math.max(s[1], s[2]))));
  const rows = lanes(layout);
  const count = layout.vertices;
  let o = count * 2;
  for (const [base, n, inc, width, prior] of rows) {
    const flags = v[o++];
    const mask = width === 1 ? 255 : 65535;
    for (let i = 0, p = base; i < n; i++, p += inc) {
      let d = v[o + i];
      if (width === 2) d |= v[o + i + n] << 8;
      if (flags & 8) d = (d >>> 1) ^ -(d & 1);
      let x = (predict(flags & 7, row, i) + d) & mask;
      row[i] = x;
      if (flags & 16) x += width === 1 ? output[p - prior] : view.getUint16(p - prior, true);
      if (width === 1) output[p] = x;
      else view.setUint16(p, x, true);
    }
    o += width * n;
  }
  if (o !== v.length) throw Error('Mesh payload size mismatch');
  let k = 0;
  for (const [base, n, , , , tag] of rows) {
    if (tag !== 0) continue;
    for (let i = 0; i < n; i++, k++) {
      const d = v[k] + 256 * v[k + count];
      if (!d) continue;
      if (d > i) throw Error('Invalid mirror index');
      const p = base + i * 20;
      const q = p - d * 20;
      view.setInt16(p, -view.getInt16(q, true), true);
      view.setUint32(p + 2, view.getUint32(q + 2, true), true);
      output[p + 6] -= output[q + 6];
      output[p + 7] += output[q + 7];
      output[p + 8] += output[q + 8];
    }
  }
  return output;
}

function encodeSkin(layout, arr, stats = false) {
  const original = Buffer.from(arr);
  const { meta, bytes } = mirrorRows(layout, original);
  const stream = [meta];
  const amounts = {};
  const report = {};
  assert.strictEqual(bytes.length, layout.bytes);
  let last = -1;
  for (const [base, n, inc, width, prior, tag] of lanes(layout)) {
    if (tag !== last) {
      amounts[tag] = [];
      last = tag;
    }
    const mask = width === 1 ? 255 : 65535;
    const shift = width === 1 ? 24 : 16;
    const methods = tag === 17 ? [1, 2, 3, 4, 5] : tag >= 6 && tag < 17 ? [0, 1] : n < 55 ? [0, 1, 2] : [0, 1, 2, 3, 6, 7];
    let best = Infinity;
    let out;
    for (const f of prior ? [0, 16] : [0]) {
      const row = new Int32Array(n);
      for (let i = 0, p = base; i < n; i++, p += inc) {
        const cur = width === 1 ? bytes[p] : bytes.readUInt16LE(p);
        const ref = !f ? 0 : width === 1 ? bytes[p - prior] : bytes.readUInt16LE(p - prior);
        row[i] = (cur - ref) & mask;
      }
      for (const m of methods) {
        for (const zz of (m === 0 && width === 1 ? [0] : [0, 8])) {
          const payload = Buffer.allocUnsafe(n * width + 1);
          payload[0] = f | m | zz;
          for (let i = 0; i < n; i++) {
            let delta = ((row[i] - predict(m, row, i)) << shift) >> shift;
            if (zz) delta = (delta << 1) ^ (delta >> 31);
            payload[1 + i] = delta;
            if (width === 2) payload[n + 1 + i] = delta >>> 8;
          }
          const len = zlib.deflateRawSync(payload, { level: 4 }).byteLength;
          if (len < best) {
            best = len;
            out = payload;
          }
        }
      }
    }
    amounts[tag].push(out);
    stream.push(out);
  }
  const enc = Buffer.concat(stream);
  assert(Buffer.from(decodeSkin(layout, enc)).equals(original), 'Mesh reconstruction failed');
  if (stats) {
    for (const [k, a] of Object.entries(amounts)) {
      const buf = Buffer.concat(a);
      report[k] = [buf.length, zlib.gzipSync(buf, { level: 9 }).length, a.map(b => b[0]).slice(0, 8)];
    }
  }
  return enc;
}

const unpackSource = () => [lanes, predict, decodeSkin].map(f => f.toString()).join('\n');

module.exports = { encodeSkin, decodeSkin, unpackSource, lanes, predict };
