import fs from 'node:fs';
import { createRequire } from 'node:module';
import { sha256Hex } from '@arcforge2/sdk-core';

const require = createRequire(import.meta.url);

export const COLBIN_MAGIC = 0x43324641; // 'AF2C' little-endian
export const NAVBIN_MAGIC = 0x4e324641; // 'AF2N' little-endian
export const BINARY_VERSION = 1;

/**
 * Load the locked zero-import `route.wasm` kernel bytes from `@arcforge2/wasm`.
 * @returns {Uint8Array}
 */
export function loadRouteWasmBytes() {
  const wasmPath = require.resolve('@arcforge2/wasm/kernels/route.wasm');
  return new Uint8Array(fs.readFileSync(wasmPath));
}

/**
 * Encode an array of collision OBBs into deterministic `.colbin` binary bytes.
 * Layout:
 *   Header (24 B): magic(u32), version(u32), count(u32), stringBytes(u32), payloadHashPrefix(u32), reserved(u32)
 *   Records (count * 36 B): [x, y, z, w, h, d, yaw](7xf32), flags(u32), idOffset(u32)
 *   String Table (UTF-8 null-terminated entity IDs)
 *
 * @param {ReadonlyArray<{ id?: string; x: number; y?: number; z: number; w: number; h: number; d: number; yaw?: number; flags?: number }>} boxes
 * @returns {{ bytes: Uint8Array; sha256: string; count: number }}
 */
export function encodeColbin(boxes) {
  const encoder = new TextEncoder();
  const count = boxes.length;
  const idOffsets = new Uint32Array(count);
  const strChunks = [];
  let strLen = 0;

  for (let i = 0; i < count; i++) {
    idOffsets[i] = strLen;
    const raw = encoder.encode(String(boxes[i].id ?? `b${i}`));
    strChunks.push(raw);
    strLen += raw.length + 1;
  }

  const recordBytes = count * 36;
  const headerBytes = 24;
  const paddedStrBytes = (strLen + 3) & ~3;
  const totalBytes = headerBytes + recordBytes + paddedStrBytes;
  const buf = new ArrayBuffer(totalBytes);
  const view = new DataView(buf);
  const u8 = new Uint8Array(buf);

  let ptr = headerBytes;
  for (let i = 0; i < count; i++) {
    const b = boxes[i];
    view.setFloat32(ptr, b.x, true); ptr += 4;
    view.setFloat32(ptr, b.y ?? 0, true); ptr += 4;
    view.setFloat32(ptr, b.z, true); ptr += 4;
    view.setFloat32(ptr, b.w, true); ptr += 4;
    view.setFloat32(ptr, b.h, true); ptr += 4;
    view.setFloat32(ptr, b.d, true); ptr += 4;
    view.setFloat32(ptr, b.yaw ?? 0, true); ptr += 4;
    view.setUint32(ptr, (b.flags ?? 1) >>> 0, true); ptr += 4;
    view.setUint32(ptr, idOffsets[i], true); ptr += 4;
  }

  let sPtr = headerBytes + recordBytes;
  for (const chunk of strChunks) {
    u8.set(chunk, sPtr);
    sPtr += chunk.length + 1;
  }

  const payloadHash = sha256Hex(u8.subarray(headerBytes));
  view.setUint32(0, COLBIN_MAGIC, true);
  view.setUint32(4, BINARY_VERSION, true);
  view.setUint32(8, count, true);
  view.setUint32(12, paddedStrBytes, true);
  view.setUint32(16, parseInt(payloadHash.slice(0, 8), 16) >>> 0, true);
  view.setUint32(20, 0, true);

  return {
    bytes: u8,
    sha256: sha256Hex(u8),
    count,
  };
}

/**
 * Decode `.colbin` binary bytes back into OBB records, verifying magic, version, and payload hash prefix.
 * @param {Uint8Array} bytes
 */
export function decodeColbin(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8.byteLength < 24) throw new Error('Invalid .colbin: truncated header');
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (view.getUint32(0, true) !== COLBIN_MAGIC) throw new Error('Invalid .colbin: bad magic');
  const version = view.getUint32(4, true);
  if (version !== BINARY_VERSION) throw new Error(`Unsupported .colbin version: ${version}`);
  const count = view.getUint32(8, true);
  const strBytes = view.getUint32(12, true);
  const expectedPrefix = view.getUint32(16, true);
  const headerBytes = 24;
  const recordBytes = count * 36;
  if (u8.byteLength < headerBytes + recordBytes + strBytes) {
    throw new Error('Invalid .colbin: truncated payload');
  }
  const actualPrefix = parseInt(sha256Hex(u8.subarray(headerBytes)).slice(0, 8), 16) >>> 0;
  if (actualPrefix !== expectedPrefix) {
    throw new Error('Invalid .colbin: payload checksum mismatch');
  }

  const decoder = new TextDecoder();
  const strBase = headerBytes + recordBytes;
  const boxes = [];
  let ptr = headerBytes;
  for (let i = 0; i < count; i++) {
    const x = view.getFloat32(ptr, true); ptr += 4;
    const y = view.getFloat32(ptr, true); ptr += 4;
    const z = view.getFloat32(ptr, true); ptr += 4;
    const w = view.getFloat32(ptr, true); ptr += 4;
    const h = view.getFloat32(ptr, true); ptr += 4;
    const d = view.getFloat32(ptr, true); ptr += 4;
    const yaw = view.getFloat32(ptr, true); ptr += 4;
    const flags = view.getUint32(ptr, true); ptr += 4;
    const idOff = view.getUint32(ptr, true); ptr += 4;
    let end = strBase + idOff;
    while (end < u8.byteLength && u8[end] !== 0) end++;
    const id = decoder.decode(u8.subarray(strBase + idOff, end));
    boxes.push({ id, x, y, z, w, h, d, yaw, flags });
  }
  return { version, count, boxes };
}

/**
 * Encode a navigation survey (`{ rect, unit, boxes, seed? }`) compatible with `@arcforge2/navigation`
 * into deterministic `.navbin` binary bytes.
 * Layout:
 *   Header (48 B): magic(u32), version(u32), boxCount(u32), hasSeed(u32),
 *                  minX(f32), minZ(f32), maxX(f32), maxZ(f32),
 *                  unit(f32), seedX(f32), seedZ(f32), hashPrefix(u32)
 *   Payload: boxCount * 6 * f32 (`[x, z, w, d, yaw, surface]`)
 *
 * @param {{ rect: [number, number, number, number]; unit: number; boxes: ArrayLike<number>; seed?: { x: number; z: number } }} survey
 */
export function encodeNavbin(survey) {
  const floats = survey.boxes instanceof Float32Array ? survey.boxes : Float32Array.from(survey.boxes);
  if (floats.length % 6 !== 0) {
    throw new RangeError('Navigation survey boxes length must be a multiple of 6');
  }
  const boxCount = floats.length / 6;
  const headerBytes = 48;
  const payloadBytes = floats.byteLength;
  const buf = new ArrayBuffer(headerBytes + payloadBytes);
  const view = new DataView(buf);
  const u8 = new Uint8Array(buf);

  const payloadView = new Uint8Array(floats.buffer, floats.byteOffset, floats.byteLength);
  u8.set(payloadView, headerBytes);

  const hashPrefix = parseInt(sha256Hex(u8.subarray(headerBytes)).slice(0, 8), 16) >>> 0;
  view.setUint32(0, NAVBIN_MAGIC, true);
  view.setUint32(4, BINARY_VERSION, true);
  view.setUint32(8, boxCount, true);
  view.setUint32(12, survey.seed ? 1 : 0, true);
  view.setFloat32(16, survey.rect[0], true);
  view.setFloat32(20, survey.rect[1], true);
  view.setFloat32(24, survey.rect[2], true);
  view.setFloat32(28, survey.rect[3], true);
  view.setFloat32(32, survey.unit, true);
  view.setFloat32(36, survey.seed?.x ?? 0, true);
  view.setFloat32(40, survey.seed?.z ?? 0, true);
  view.setUint32(44, hashPrefix, true);

  return {
    bytes: u8,
    sha256: sha256Hex(u8),
    boxCount,
  };
}

/**
 * Decode `.navbin` binary bytes back into a survey object ready for `createDirectionsRouter()`.
 * @param {Uint8Array} bytes
 */
export function decodeNavbin(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8.byteLength < 48) throw new Error('Invalid .navbin: truncated header');
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (view.getUint32(0, true) !== NAVBIN_MAGIC) throw new Error('Invalid .navbin: bad magic');
  const version = view.getUint32(4, true);
  if (version !== BINARY_VERSION) throw new Error(`Unsupported .navbin version: ${version}`);
  const boxCount = view.getUint32(8, true);
  const hasSeed = view.getUint32(12, true) === 1;
  const rect = [
    view.getFloat32(16, true),
    view.getFloat32(20, true),
    view.getFloat32(24, true),
    view.getFloat32(28, true),
  ];
  const unit = view.getFloat32(32, true);
  const seed = hasSeed ? { x: view.getFloat32(36, true), z: view.getFloat32(40, true) } : undefined;
  const expectedPrefix = view.getUint32(44, true);
  const payloadBytes = boxCount * 6 * 4;
  if (u8.byteLength < 48 + payloadBytes) throw new Error('Invalid .navbin: truncated payload');
  const payload = u8.subarray(48, 48 + payloadBytes);
  const actualPrefix = parseInt(sha256Hex(payload).slice(0, 8), 16) >>> 0;
  if (actualPrefix !== expectedPrefix) throw new Error('Invalid .navbin: payload checksum mismatch');

  const copy = new Uint8Array(payloadBytes);
  copy.set(payload);
  return {
    version,
    boxCount,
    rect,
    unit,
    boxes: new Float32Array(copy.buffer),
    ...(seed ? { seed } : {}),
  };
}
