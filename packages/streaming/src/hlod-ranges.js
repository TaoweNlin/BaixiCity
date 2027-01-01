// CPU spans select an immutable instance page. The shader keeps its ordinary
// 256-wide task layout and exactly the same per-instance coverage/culling.
// A newly visible child must not inherit a sibling's last-frame Hi-Z test.
export class HLODRanges {
  constructor(capacity, maxSpans) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 0x3fffffff ||
        !Number.isSafeInteger(maxSpans) || maxSpans <= 0) throw RangeError('Invalid HLOD page capacity');
    this.capacity = capacity;
    this.words = new Uint32Array(maxSpans * 5);
    this.reset();
  }

  reset() {
    this.runs = this.count = this.jobs = this.end = 0;
    this.castShadow = false;
  }

  // Append disjoint, ascending physical spans. Adjacent leaves collapse
  // only when all their projected endpoints and history states agree.
  push(first, count, castShadow, band, fresh = false) {
    if (!Number.isInteger(first) || !Number.isInteger(count) ||
        first < this.end || count <= 0 || first + count > this.capacity) {
      throw RangeError('Overlapping or invalid HLOD instance span');
    }
    const a = this.words, p = 5 * this.runs;
    const mode = (castShadow ? 1 : 0) | (band?.flags || 0);
    const word = band?.word >>> 0, reset = fresh ? 1 : 0;
    if (p && this.end === first && a[p - 3] === mode && a[p - 2] === word && a[p - 1] === reset) {
      const old = a[p - 4];
      this.jobs += Math.ceil((old + count) / 256) - Math.ceil(old / 256);
      a[p - 4] = old + count;
    } else {
      if (p >= a.length) throw RangeError('HLOD span capacity exceeded');
      a[p] = first; a[p + 1] = count; a[p + 2] = mode; a[p + 3] = word; a[p + 4] = reset;
      this.jobs += Math.ceil(count / 256);
      this.runs++;
    }
    this.end = first + count;
    this.count += count;
    this.castShadow ||= !!castShadow;
  }

  emit(target, at, first, slot, batch, flags, forceShadow, freshSlot = slot) {
    const a = this.words, base = (flags & ~1) | (forceShadow ? 1 : 0);
    for (let i = 0; i < 5 * this.runs; i += 5) {
      const start = first + a[i], count = a[i + 1];
      const mode = base | a[i + 2], word = a[i + 3], owner = a[i + 4] ? freshSlot : slot;
      for (let j = 0; j < count; j += 256) {
        const p = at++ * 8;
        target[p] = start + j;
        target[p + 1] = Math.min(count - j, 256);
        target[p + 2] = owner;
        target[p + 3] = batch;
        target[p + 4] = mode;
        target[p + 5] = 0;
        target[p + 6] = 0;
        target[p + 7] = word;
      }
    }
    return at;
  }
}
