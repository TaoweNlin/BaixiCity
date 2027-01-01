import { fixed } from '@arcforge2/gpu'

// Position-only passes can share vertices across normal and UV seams. Keep
// every original draw range and baseVertex=0. A triangle still resolves the
// same three IEEE-754 tuples, in the same order, including signed zero.
export class PassIndexPool {
  constructor({ maxBytes = 8 * 1048576, maxVertices = 4096, minReuse = .16, preserveWords = [] } = {}) {
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 ||
        !Number.isSafeInteger(maxVertices) || maxVertices < 3 || maxVertices > 1048576 ||
        !(minReuse >= 0 && minReuse <= 1)) throw RangeError('Invalid shadow index budget')
    this.maxBytes = maxBytes
    this.maxVertices = maxVertices
    this.minReuse = minReuse
    // Optional extra interleaved attributes (32-bit word offsets) for
    // other passes. Never infer the fields read by a particular shader.
    this.extra = Uint32Array.from(preserveWords)
    for (let j = 0; j < this.extra.length; j++) {
      if (this.extra[j] !== preserveWords[j] || this.extra[j] < 3) throw RangeError('Invalid vertex field')
    }
    this.table = new Uint32Array(2 ** Math.ceil(Math.log2(maxVertices * 2)))
    this.map = new Uint32Array(maxVertices)
    this.stage = new Uint8Array(0)
    this.stats = { bytes: 0, peakBytes: 0, meshes: 0, scanned: 0, built: 0, merged: 0, invalidated: 0, extraBuffers: 0 }
  }

  compile(packed, index, vertices, stride = 32) {
    if (!Number.isInteger(vertices) || vertices < 4 || vertices > this.maxVertices ||
        !Number.isInteger(stride) || stride < 12 || stride % 4 ||
        !(index instanceof Uint16Array || index instanceof Uint32Array) ||
        index.length < 3 || !ArrayBuffer.isView(packed) ||
        (packed.byteOffset & 3) || vertices * stride > packed.byteLength) return null
    const words = new Uint32Array(packed.buffer, packed.byteOffset, vertices * stride / 4)
    const table = this.table, map = this.map, fields = this.extra
    for (let j = 0; j < fields.length; j++) if (fields[j] >= stride / 4) return null
    const mask = (1 << (33 - Math.clz32(vertices - 1))) - 1
    table.fill(0, 0, mask + 1)
    let merged = 0
    this.stats.scanned++
    for (let i = 0, k = 0; i < vertices; i++, k += stride / 4) {
      const x = words[k], y = words[k + 1], z = words[k + 2]
      let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b) ^ Math.imul(z, 0xc2b2ae35)
      h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
      h = (h ^ (h >>> 15)) & mask
      for (;;) {
        const j = table[h] - 1
        if (j < 0) {
          table[h] = i + 1
          map[i] = i
          break
        }
        const a = j * (stride / 4)
        if (words[a] === x && words[a + 1] === y && words[a + 2] === z) {
          let f = 0
          while (f < fields.length && words[a + fields[f]] === words[k + fields[f]]) f++
          if (f === fields.length) {
            map[i] = j
            merged++
            break
          }
        }
        h = (h + 1) & mask
      }
    }
    if (!merged || merged < this.minReuse * vertices) return null
    const output = index instanceof Uint16Array ? new Uint16Array(index.length) : new Uint32Array(index.length)
    let changed = false
    for (let j = 0; j < index.length; j++) {
      const v = index[j]
      if (v >= vertices) return null
      output[j] = map[v]
      if (map[v] !== v) changed = true
    }
    return changed ? { index: output, merged } : null
  }

  // Append the second stream to the same native IB at a four-byte boundary.
  // The owner tracks and releases this one buffer. No extra GPU allocation,
  // bind group, draw command or index-buffer upload per stage.
  prepare(owner, geometry, packed, index, vertices) {
    const position = geometry.attributes.position
    const bytes = Math.ceil(index.byteLength / 4) * 4
    if (vertices > this.maxVertices || index.length > 6 * this.maxVertices ||
        bytes + this.stats.bytes > this.maxBytes || position.version > 0 ||
        position.usage != null && position.usage !== 35044 ||
        geometry.morphAttributes?.position?.length || geometry.attributes.skinIndex) return null
    const result = this.compile(packed, index, vertices)
    if (!result) return null
    const original = new Uint8Array(bytes)
    original.set(new Uint8Array(index.buffer, index.byteOffset, index.byteLength))
    if (this.stage.length < bytes * 2) this.stage = new Uint8Array(2 ** Math.ceil(Math.log2(bytes * 2)))
    const upload = this.stage.subarray(0, bytes * 2)
    upload.set(original)
    upload.set(new Uint8Array(result.index.buffer, result.index.byteOffset, result.index.byteLength), bytes)
    if (index.byteLength !== bytes) upload.fill(0, bytes + index.byteLength)
    const ib = fixed(owner.d, 'IB/stages/' + (geometry.name || geometry.id), upload, 0x10 | 0x08) // INDEX | COPY_DST
    const s = this.stats
    s.bytes += bytes
    s.peakBytes = Math.max(s.peakBytes, s.bytes)
    s.meshes++
    s.built++
    s.merged += result.merged
    return { ib, offset: bytes, original }
  }

  // A formerly static mesh can become deformable. Make all previously
  // recorded bundles fall back atomically, without reallocating GPU buffers.
  invalidate(owner, page) {
    if (!page?.original) return
    owner.d.queue.writeBuffer(page.ib, page.offset, page.original)
    page.original = null
    this.stats.invalidated++
  }

  // Resource lifetime follows the owner's existing primary IB.
  forget(page) {
    if (!page?.ib) return
    this.stats.bytes -= page.offset
    this.stats.meshes--
    page.ib = page.original = null
  }
}
export { PassIndexPool as ShadowIndexPool }
