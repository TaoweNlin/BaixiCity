// Deterministic `.arcasset` binary packer & byte-exact verifier.
// Generalized from pipeline/cast-pack.mjs (zero project-specific filenames or CJK).
// Layout:
//   [0..3]   Magic 'ARCA' (4 bytes)
//   [4..7]   Format version uint32LE (= 1)
//   [8..11]  Manifest JSON byte length uint32LE
//   [12..15] Section count uint32LE
//   [16..19] Flags uint32LE (bit0 = compressed sections)
//   [20..83] Full SHA-256 hex digest of (manifestBytes + sectionPayloads) (64 ASCII bytes)
//   [84..]   Canonical sorted JSON manifest (zero-padded to 4-byte boundary)
//   [...]    Concatenated binary sections (each zero-padded to 4-byte boundary)

import { deflateSync, inflateSync } from 'node:zlib';
import { canonicalJson, sha256Hex } from '@arcforge2/sdk-core';

export const ARCASSET_MAGIC = 'ARCA';
export const ARCASSET_VERSION = 1;
const HEADER_PREFIX_SIZE = 20;
const HASH_HEX_SIZE = 64;
const HEADER_FIXED_SIZE = HEADER_PREFIX_SIZE + HASH_HEX_SIZE;

function align4(n) {
  return (n + 3) & ~3;
}

function sha256Buffer(buf) {
  return sha256Hex(buf);
}

/**
 * ZigZag-delta + byte-transpose transform for deterministic integer stream compression.
 */
function transposeEncode(bytes, stride) {
  const out = Buffer.allocUnsafe(bytes.length);
  const delta = Buffer.allocUnsafe(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const prev = i >= stride ? bytes[i - stride] : 0;
    delta[i] = (bytes[i] - prev) & 0xff;
  }
  let idx = 0;
  for (let c = 0; c < stride; c++) {
    for (let j = c; j < delta.length; j += stride) {
      out[idx++] = delta[j];
    }
  }
  return out;
}

function transposeDecode(encoded, stride) {
  const delta = Buffer.allocUnsafe(encoded.length);
  let idx = 0;
  for (let c = 0; c < stride; c++) {
    for (let j = c; j < delta.length; j += stride) {
      delta[j] = encoded[idx++];
    }
  }
  const out = Buffer.allocUnsafe(delta.length);
  for (let i = 0; i < delta.length; i++) {
    const prev = i >= stride ? out[i - stride] : 0;
    out[i] = (delta[i] + prev) & 0xff;
  }
  return out;
}

function normalizeSectionBytes(data) {
  if (Buffer.isBuffer(data)) return Buffer.from(data);
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  return Buffer.from(canonicalJson(data), 'utf8');
}

function encodeSection(raw, kind, compress) {
  if (!compress || raw.length < 32) {
    return { encoding: 'raw', stride: 0, payload: raw };
  }
  // Prefer delta+transpose+deflate for binary geometry buffers when smaller
  let bestEncoding = 'deflate';
  let bestStride = 0;
  let bestPayload = deflateSync(raw, { level: 9 });

  if (kind === 'positions' || kind === 'indices') {
    const stride = 4;
    if (raw.length >= 64) {
      const transformed = transposeEncode(raw, stride);
      const compressed = deflateSync(transformed, { level: 9 });
      if (compressed.length < bestPayload.length) {
        bestEncoding = 'delta-transpose-deflate';
        bestStride = stride;
        bestPayload = compressed;
      }
    }
  }

  if (bestPayload.length >= raw.length) {
    return { encoding: 'raw', stride: 0, payload: raw };
  }
  return { encoding: bestEncoding, stride: bestStride, payload: bestPayload };
}

function decodeSection(payload, encoding, stride) {
  if (encoding === 'raw') return Buffer.from(payload);
  if (encoding === 'deflate') return inflateSync(payload);
  if (encoding === 'delta-transpose-deflate') {
    const rawTransformed = inflateSync(payload);
    return transposeDecode(rawTransformed, stride || 4);
  }
  throw new Error(`Unsupported .arcasset section encoding: "${encoding}"`);
}

/**
 * Deterministically pack a manifest and binary sections into an `.arcasset` Buffer.
 * Packing identical inputs twice is guaranteed to produce byte-identical output.
 * Automatically verifies round-trip SHA-256 equality of every section.
 *
 * @param {object} input
 * @param {object} input.manifest - Canonical metadata (prefabs, variants, compositions, etc.)
 * @param {Array<{ name: string; kind?: string; data: Buffer | ArrayBufferView | object }>} [input.sections]
 * @param {{ compress?: boolean; verify?: boolean }} [options]
 */
export function packArcAsset({ manifest, sections = [] }, options = {}) {
  const compress = options.compress !== false;
  const verify = options.verify !== false;

  // Sort sections canonically by name for deterministic byte layout
  const sortedSections = sections
    .slice()
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  const sectionEntries = [];
  const encodedPayloads = [];
  let cursor = 0;

  for (const sec of sortedSections) {
    const raw = normalizeSectionBytes(sec.data);
    const kind = sec.kind ?? 'json';
    const rawHash = sha256Buffer(raw);
    const encoded = encodeSection(raw, kind, compress);
    const packedHash = sha256Buffer(encoded.payload);
    const paddedSize = align4(encoded.payload.length);

    sectionEntries.push({
      name: sec.name,
      kind,
      encoding: encoded.encoding,
      stride: encoded.stride,
      rawSize: raw.length,
      packedSize: encoded.payload.length,
      offset: cursor,
      rawSha256: rawHash,
      packedSha256: packedHash,
    });

    const padded = Buffer.alloc(paddedSize, 0);
    encoded.payload.copy(padded);
    encodedPayloads.push(padded);
    cursor += paddedSize;
  }

  const fullManifest = {
    format: 'arcforge2.arcasset',
    formatVersion: ARCASSET_VERSION,
    data: manifest,
    sections: sectionEntries,
  };

  const manifestBytes = Buffer.from(canonicalJson(fullManifest), 'utf8');
  const manifestPaddedLen = align4(manifestBytes.length);
  const manifestPadded = Buffer.alloc(manifestPaddedLen, 0);
  manifestBytes.copy(manifestPadded);

  const payloadBuf = encodedPayloads.length > 0 ? Buffer.concat(encodedPayloads) : Buffer.alloc(0);
  const digest = sha256Buffer(Buffer.concat([manifestPadded, payloadBuf]));

  const header = Buffer.alloc(HEADER_FIXED_SIZE, 0);
  header.write(ARCASSET_MAGIC, 0, 'ascii');
  header.writeUInt32LE(ARCASSET_VERSION, 4);
  header.writeUInt32LE(manifestBytes.length, 8);
  header.writeUInt32LE(sectionEntries.length, 12);
  header.writeUInt32LE(compress ? 1 : 0, 16);
  header.write(digest, HEADER_PREFIX_SIZE, 'ascii');

  const packed = Buffer.concat([header, manifestPadded, payloadBuf]);

  if (verify) {
    const check = unpackArcAsset(packed);
    if (check.sha256 !== digest) {
      throw new Error('.arcasset round-trip digest verification failed');
    }
  }

  return {
    bytes: packed,
    sha256: digest,
    manifestSize: manifestBytes.length,
    sectionCount: sectionEntries.length,
    sections: sectionEntries,
    totalBytes: packed.length,
  };
}

/**
 * Unpack and strictly verify an `.arcasset` binary Buffer.
 */
export function unpackArcAsset(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buf.length < HEADER_FIXED_SIZE) {
    throw new Error(`Invalid .arcasset: buffer too small (${buf.length} bytes)`);
  }
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== ARCASSET_MAGIC) {
    throw new Error(`Invalid .arcasset magic: "${magic}"`);
  }
  const version = buf.readUInt32LE(4);
  if (version !== ARCASSET_VERSION) {
    throw new Error(`Unsupported .arcasset version: ${version}`);
  }
  const manifestLen = buf.readUInt32LE(8);
  const sectionCount = buf.readUInt32LE(12);
  const flags = buf.readUInt32LE(16);
  const expectedHash = buf.toString('ascii', HEADER_PREFIX_SIZE, HEADER_FIXED_SIZE);

  const manifestPaddedLen = align4(manifestLen);
  const manifestStart = HEADER_FIXED_SIZE;
  const sectionsStart = manifestStart + manifestPaddedLen;
  if (sectionsStart > buf.length) {
    throw new Error('Invalid .arcasset: truncated manifest');
  }

  const computedHash = sha256Buffer(buf.subarray(manifestStart));
  if (computedHash !== expectedHash) {
    throw new Error(`.arcasset SHA-256 mismatch: expected ${expectedHash}, got ${computedHash}`);
  }

  const manifest = JSON.parse(buf.toString('utf8', manifestStart, manifestStart + manifestLen));
  if (!Array.isArray(manifest.sections) || manifest.sections.length !== sectionCount) {
    throw new Error('.arcasset section table count mismatch');
  }

  const sections = {};
  for (const entry of manifest.sections) {
    const start = sectionsStart + entry.offset;
    const end = start + entry.packedSize;
    if (end > buf.length) {
      throw new Error(`.arcasset section "${entry.name}" truncated`);
    }
    const packedSlice = buf.subarray(start, end);
    const actualPackedHash = sha256Buffer(packedSlice);
    if (actualPackedHash !== entry.packedSha256) {
      throw new Error(`.arcasset section "${entry.name}" packed SHA-256 mismatch`);
    }
    const decoded = decodeSection(packedSlice, entry.encoding, entry.stride);
    if (decoded.length !== entry.rawSize) {
      throw new Error(`.arcasset section "${entry.name}" raw size mismatch (${decoded.length} !== ${entry.rawSize})`);
    }
    const actualRawHash = sha256Buffer(decoded);
    if (actualRawHash !== entry.rawSha256) {
      throw new Error(`.arcasset section "${entry.name}" raw SHA-256 mismatch`);
    }
    sections[entry.name] = {
      kind: entry.kind,
      encoding: entry.encoding,
      rawSize: entry.rawSize,
      packedSize: entry.packedSize,
      sha256: entry.rawSha256,
      bytes: decoded,
    };
  }

  return {
    version,
    flags,
    sha256: expectedHash,
    manifest: manifest.data,
    sectionTable: manifest.sections,
    sections,
  };
}
