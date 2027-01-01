/**
 * Pure-Node PNG decoder and encoder built on `node:zlib`.
 * Supports 8-bit PNG images with color types 0 (grayscale), 2 (RGB), 4 (gray+alpha), and 6 (RGBA),
 * and all 5 PNG scanline filter types (None, Sub, Up, Average, Paeth).
 */

import fs from 'node:fs';
import zlib from 'node:zlib';

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decode an 8-bit non-interlaced PNG Buffer into `{ width, height, data: Uint8Array (RGBA) }`.
 */
export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + length;
    if (chunkEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk: ${type}`);
    }
    const chunkData = buf.subarray(chunkStart, chunkEnd);
    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = chunkEnd + 4;
  }

  if (width <= 0 || height <= 0) throw new Error('PNG missing valid IHDR dimensions');
  if (bitDepth !== 8) throw new Error(`Unsupported PNG bitDepth ${bitDepth} (only 8-bit supported)`);
  if (interlace !== 0) throw new Error('Unsupported interlaced PNG (Adam7)');

  const channels =
    colorType === 6 ? 4 :
    colorType === 2 ? 3 :
    colorType === 4 ? 2 :
    colorType === 0 ? 1 : 0;
  if (!channels) throw new Error(`Unsupported PNG colorType ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * channels;
  const expected = height * (stride + 1);
  if (raw.length < expected) {
    throw new Error(`PNG inflated data too short: got ${raw.length}, expected ${expected}`);
  }

  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    const dstStart = y * stride;
    const prevStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + 1 + x];
      const a = x >= channels ? pixels[dstStart + x - channels] : 0;
      const b = y > 0 ? pixels[prevStart + x] : 0;
      const c = x >= channels && y > 0 ? pixels[prevStart + x - channels] : 0;
      let recon;
      switch (filter) {
        case 0: recon = val; break;
        case 1: recon = (val + a) & 0xff; break;
        case 2: recon = (val + b) & 0xff; break;
        case 3: recon = (val + ((a + b) >>> 1)) & 0xff; break;
        case 4: recon = (val + paethPredictor(a, b, c)) & 0xff; break;
        default: throw new Error(`Unknown PNG filter type: ${filter}`);
      }
      pixels[dstStart + x] = recon;
    }
  }

  if (colorType === 6) {
    return { width, height, channels: 4, data: pixels };
  }

  const rgba = new Uint8Array(width * height * 4);
  const count = width * height;
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    if (colorType === 2) {
      const s = i * 3;
      rgba[o] = pixels[s];
      rgba[o + 1] = pixels[s + 1];
      rgba[o + 2] = pixels[s + 2];
      rgba[o + 3] = 255;
    } else if (colorType === 4) {
      const s = i * 2;
      rgba[o] = pixels[s];
      rgba[o + 1] = pixels[s];
      rgba[o + 2] = pixels[s];
      rgba[o + 3] = pixels[s + 1];
    } else {
      const g = pixels[i];
      rgba[o] = g;
      rgba[o + 1] = g;
      rgba[o + 2] = g;
      rgba[o + 3] = 255;
    }
  }
  return { width, height, channels: 4, data: rgba };
}

/**
 * Encode an RGBA `Uint8Array` into a valid PNG `Buffer`.
 */
export function encodePng(width, height, rgbaData) {
  const stride = width * 4;
  if (rgbaData.length < height * stride) {
    throw new Error('RGBA buffer length smaller than width * height * 4');
  }
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0; // None filter
    raw.set(
      rgbaData instanceof Uint8Array
        ? rgbaData.subarray(y * stride, (y + 1) * stride)
        : rgbaData.slice(y * stride, (y + 1) * stride),
      rowOff + 1,
    );
  }

  const makeChunk = (type, data) => {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filter
  ihdr[12] = 0; // no interlace

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function readPngFile(filePath) {
  return decodePng(fs.readFileSync(filePath));
}

export function writePngFile(filePath, width, height, rgbaData) {
  fs.writeFileSync(filePath, encodePng(width, height, rgbaData));
}
