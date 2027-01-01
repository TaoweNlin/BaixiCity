// Bounded LZMA1 range decoder for the single raw profile emitted by ship.cjs.
// Profile: raw range stream (pb=0, lp=0, lc=3, dict_size=4MiB), output size in page header.
// Zero external codecs, workers, eval, or extra dictionary allocations.
'use strict';

const MAX_PAYLOAD_BYTES = 33554432; // 32 MiB

function expandLZ(input, size, lc) {
  if (size < 1 || size > MAX_PAYLOAD_BYTES || !Number.isInteger(size) || input[0] !== 0 || lc < 0 || lc > 4) {
    throw Error('Corrupted LZMA1 header');
  }
  const bytes = new Uint8Array(size);
  const prob = new Uint16Array(2048 + 768 * (1 << lc));
  prob.fill(1024);
  let range = 0xffffffff;
  let code = 0;
  let at = 1;
  for (let i = 0; i < 4; i++) code = code * 256 + input[at++];
  function norm() {
    if (range < 16777216) {
      if (at === input.length) throw Error('Truncated LZMA1 payload');
      range *= 256;
      code = code * 256 + input[at++];
    }
  }
  function bit(c) {
    const p = prob[c];
    const bound = (range >>> 11) * p;
    if (code < bound) {
      range = bound;
      prob[c] = p + ((2048 - p) >>> 5);
      norm();
      return 0;
    }
    range -= bound;
    code -= bound;
    prob[c] = p - (p >>> 5);
    norm();
    return 1;
  }
  function tree(base, n) {
    let i = 1;
    for (let k = 0; k < n; k++) i = i * 2 + bit(base + i);
    return i - (1 << n);
  }
  function reverse(base, n) {
    let v = 0;
    let node = 1;
    for (let k = 0; k < n; k++) {
      const a = bit(base + node);
      node = node * 2 + a;
      v += a << k;
    }
    return v;
  }
  function length(base) {
    return !bit(base)
      ? 2 + tree(base + 2, 3)
      : !bit(base + 1)
        ? 10 + tree(base + 10, 3)
        : 18 + tree(base + 18, 8);
  }
  // With pb=0 the model uses one position context. Model ranges:
  // 0..71 state decisions, 80/360 lengths, 650 slots, 910 distance suffixes,
  // 1040 alignment, and 2048..end literal trees.
  let pos = 0;
  let state = 0;
  let last = 1;
  let second = 1;
  let third = 1;
  let fourth = 1;
  while (pos < size) {
    if (!bit(state)) {
      const start = 2048 + ((bytes[pos - 1] >>> (8 - lc)) * 768);
      let symbol = 1;
      if (state >= 7) {
        let match = bytes[pos - last];
        while (symbol < 256) {
          const guess = (match >> 7) & 1;
          const n = bit(start + (guess + 1) * 256 + symbol);
          symbol = symbol * 2 + n;
          match <<= 1;
          if (guess !== n) break;
        }
      }
      while (symbol < 256) symbol = symbol * 2 + bit(start + symbol);
      bytes[pos++] = symbol & 255;
      state = state < 4 ? 0 : state < 10 ? state - 3 : state - 6;
      continue;
    }
    let count = 0;
    if (bit(12 + state)) {
      if (!bit(24 + state)) {
        if (!bit(36 + state)) {
          count = 1;
          state = state < 7 ? 9 : 11;
        }
      } else {
        let offset = second;
        if (bit(48 + state)) {
          offset = third;
          if (bit(60 + state)) {
            offset = fourth;
            fourth = third;
          }
          third = second;
        }
        second = last;
        last = offset;
      }
      if (!count) {
        count = length(360);
        state = state < 7 ? 8 : 11;
      }
    } else {
      count = length(80);
      state = state < 7 ? 7 : 10;
      const slot = tree(650 + 64 * Math.min(3, count - 2), 6);
      let distance = slot;
      if (slot >= 4) {
        const n = (slot >> 1) - 1;
        distance = (2 + (slot & 1)) * (2 ** n);
        if (slot < 14) {
          distance += reverse(910 + distance - slot - 1, n);
        } else {
          let direct = 0;
          for (let j = n - 4; j > 0; j--) {
            range >>>= 1;
            direct *= 2;
            if (code >= range) {
              code -= range;
              direct++;
            }
            norm();
          }
          distance += direct * 16 + reverse(1040, 4);
        }
      }
      fourth = third;
      third = second;
      second = last;
      last = distance + 1;
    }
    if (last > pos || pos + count > size) throw Error('Corrupted LZMA1 stream');
    for (let i = 0; i < count; i++) {
      bytes[pos] = bytes[pos - last];
      pos++;
    }
  }
  return bytes;
}

// Adler-32-style integrity checksum run on the decoded payload before execution.
function checksum(bytes, media, archive) {
  let a = 1;
  let b = 0;
  for (const section of [bytes, media, archive]) {
    if (!section) continue;
    for (let i = 0; i < section.length;) {
      const end = Math.min(section.length, i + 4096);
      while (i < end) {
        a += section[i++];
        b += a;
      }
      a %= 65521;
      b %= 65521;
    }
  }
  return a + 65536 * b;
}

module.exports = { expandLZ, checksum, MAX_PAYLOAD_BYTES };
