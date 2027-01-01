/**
 * Non-blocking GPU timestamp query profiler using a 4-slot async ring buffer.
 * Returns null from snapshot() when timestamp-query is unavailable; never
 * fabricates timing measurements.
 */

const QUERY_RESOLVE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.QUERY_RESOLVE : 0x0200;
const COPY_SRC = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.COPY_SRC : 0x0004;
const COPY_DST = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.COPY_DST : 0x0008;
const MAP_READ = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.MAP_READ : 0x0001;
const READ_MODE = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 0x0001;

export class FrameTimer {
  /**
   * @param {GPUDevice} device
   * @param {number} [count=128]
   * @param {{ slots?: number, maxSamples?: number, resources?: import('./resources.js').ResourceTracker }} [opts]
   */
  constructor(device, count = 128, opts = {}) {
    this.device = device;
    this.d = device;
    this.max = Math.max(2, count & ~1);
    this.maxSamples = opts.maxSamples ?? 300;
    this.resources = opts.resources ?? null;
    this.frames = 0;
    this.queued = 0;
    this.dropped = 0;
    this.dead = false;
    this.enabled = true;
    this.free = null;
    this.tags = [];
    this.available = Boolean(device?.features?.has?.('timestamp-query'));

    if (!this.available) return;

    const slotCount = Math.max(1, opts.slots ?? 4);
    const bufferBytes = 8 * this.max;

    this.querySet = device.createQuerySet({ type: 'timestamp', count: this.max });
    this.resolve = device.createBuffer({
      label: 'frame-timer/resolve',
      size: bufferBytes,
      usage: QUERY_RESOLVE | COPY_SRC,
    });
    this.slots = Array.from({ length: slotCount }, (_, idx) => {
      const read = device.createBuffer({
        label: `frame-timer/slot-${idx}`,
        size: bufferBytes,
        usage: MAP_READ | COPY_DST,
      });
      return { busy: false, read };
    });

    if (this.resources) {
      this.resources.track('querySet', this.querySet, bufferBytes, 'persistent', 'frame-timer/queries');
      this.resources.track('buffer', this.resolve, bufferBytes, 'persistent', 'frame-timer/resolve');
      for (const slot of this.slots) {
        this.resources.track('buffer', slot.read, bufferBytes, 'persistent', slot.read.label);
      }
    }

    this.average = Object.create(null);
    this.samples = [];
  }

  begin() {
    this.frames += 1;
    if (this.dead || !this.available || !this.enabled) {
      this.free = null;
      this.tags = [];
      return;
    }
    this.tags = [];
    this.free = this.slots.find((slot) => !slot.busy) ?? null;
    if (!this.free) this.dropped += 1;
  }

  /**
   * Allocate a timestamp pair for a render/compute pass.
   * @param {string} name
   * @returns {GPURenderPassTimestampWrites | GPUComputePassTimestampWrites | undefined}
   */
  stamp(name) {
    if (this.dead || !this.free || this.tags.length >= this.max / 2) return undefined;
    const base = this.tags.length * 2;
    this.tags.push(name);
    return {
      querySet: this.querySet,
      beginningOfPassWriteIndex: base,
      endOfPassWriteIndex: base + 1,
    };
  }

  /**
   * Encode query resolution and return a post-submit callback that schedules async readback.
   * @param {GPUCommandEncoder} encoder
   * @returns {(() => void) | undefined}
   */
  finish(encoder) {
    if (this.dead || !this.free || this.tags.length === 0) return undefined;
    const slot = this.free;
    const tags = this.tags;
    const frameIndex = this.frames;
    const count = tags.length;

    slot.busy = true;
    this.free = null;
    this.tags = [];

    encoder.resolveQuerySet(this.querySet, 0, count * 2, this.resolve, 0);
    encoder.copyBufferToBuffer(this.resolve, 0, slot.read, 0, count * 16);

    return () => {
      if (this.dead) {
        slot.busy = false;
        return;
      }
      this.queued += 1;
      slot.read
        .mapAsync(READ_MODE, 0, count * 16)
        .then(() => {
          if (this.dead) return;
          const values = new BigUint64Array(slot.read.getMappedRange(0, count * 16));
          const row = Object.create(null);
          let first = null;
          let last = null;
          for (let i = 0; i < count; i += 1) {
            const start = values[i * 2];
            const end = values[i * 2 + 1];
            if (end < start || start === 0n) continue;
            if (first === null || start < first) first = start;
            if (last === null || end > last) last = end;
            const ms = Number(end - start) / 1e6;
            row[tags[i]] = (row[tags[i]] || 0) + ms;
          }
          if (first !== null) {
            row.total = Number(last - first) / 1e6;
            for (const key of Object.keys(this.average)) {
              if (!(key in row)) delete this.average[key];
            }
            for (const [key, value] of Object.entries(row)) {
              this.average[key] =
                this.average[key] == null ? value : this.average[key] * 0.896 + value * 0.104;
            }
            this.samples.push({ frame: frameIndex, ...row });
            if (this.samples.length > this.maxSamples) this.samples.shift();
          }
        })
        .catch(() => {
          // Device loss or aborted mapAsync is handled by EngineDevice recovery.
        })
        .finally(() => {
          if (!this.dead) {
            try {
              slot.read.unmap();
            } catch {
              // Ignore unmap errors if the device was lost mid-readback.
            }
          }
          slot.busy = false;
          this.queued = Math.max(0, this.queued - 1);
        });
    };
  }

  /**
   * Returns averaged pass timings in milliseconds, or null if timestamp queries are unsupported.
   * @returns {{ measured: number, dropped: number, ms: Record<string, number> } | null}
   */
  snapshot() {
    if (!this.available) return null;
    const ms = {};
    for (const [key, value] of Object.entries(this.average)) {
      ms[key] = Math.round(value * 100) / 100;
    }
    return {
      measured: this.samples.length,
      dropped: this.dropped,
      ms,
    };
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.free = null;
    this.tags = [];
    if (!this.available) return;

    if (this.resources) {
      this.resources.release(this.resolve);
      this.resources.release(this.querySet);
      for (const slot of this.slots || []) {
        this.resources.release(slot.read);
      }
    } else {
      this.resolve?.destroy?.();
      this.querySet?.destroy?.();
      for (const slot of this.slots || []) {
        slot.read?.destroy?.();
      }
    }
  }
}
