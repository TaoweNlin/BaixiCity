import { fixed, set, kernel as createComputePipeline } from '@arcforge2/gpu'

const BUF_USAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  MAP_READ: 0x0001,
  MAP_WRITE: 0x0002,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100,
  QUERY_RESOLVE: 0x0200,
}

// Standalone GPU compute corner relay. Copies packed source vertex spans on
// device and gathers only duplicated chart corners using exact integer lanes.
// No re-encoding of normals, UVs, material tags, or auxiliary attributes.
export const relayWGSL = /* wgsl */`
struct Relay {
  count: u32,
  corners: u32,
  extra: u32,
  unused: u32,
}
@group(0) @binding(0) var<storage, read> before: array<u32>;
@group(0) @binding(1) var<storage, read_write> after: array<u32>;
@group(0) @binding(2) var<storage, read> ids: array<u32>;
@group(0) @binding(3) var<uniform> layoutInfo: Relay;
@compute @workgroup_size(64)
fn work(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let n = layoutInfo.count;
  let m = layoutInfo.corners;
  let w = layoutInfo.extra;
  if (i >= m) { return; }
  let v = ids[i];
  if (v >= n) { return; }
  for (var k = 0u; k < 8u; k++) { after[8u * (n + i) + k] = before[8u * v + k]; }
  for (var k = 0u; k < w; k++) { after[8u * (n + m) + w * (n + i) + k] = before[8u * n + w * v + k]; }
}
`

function unwrapDevice(deviceOrEngine) {
  if (deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device) {
    return {
      device: deviceOrEngine.device,
      tracker: deviceOrEngine.resources ?? null,
    }
  }
  return { device: deviceOrEngine, tracker: null }
}

function createStaticBuffer(device, label, data, usage, tracker, scope) {
  const buf = fixed(device, label, data, usage)
  const size = Math.max(4, (data.byteLength + 3) & ~3)
  if (tracker) tracker.track('buffer', buf, size, scope, label)
  return buf
}

function destroyBuffer(buf, tracker) {
  if (!buf) return
  if (tracker) tracker.release(buf)
  else buf.destroy()
}

/**
 * GPU compute relay that expands packed vertex buffers to accommodate
 * duplicated UV/bake chart corners without CPU readback or re-encoding.
 * Accepts either an `EngineDevice` (preferred) or a raw `GPUDevice`.
 */
export class CornerRelay {
  constructor(deviceOrEngine, options = {}) {
    const { device, tracker } = unwrapDevice(deviceOrEngine)
    if (!device) throw new TypeError('CornerRelay: expected an EngineDevice or GPUDevice')
    this.device = device
    this.tracker = options.tracker ?? tracker ?? null
    this.scope = options.scope ?? 'compiler:relay'
    this.disposed = false
    this.bytes = 0
    this.jobs = 0

    // GPUDevice takes a descriptor, EngineDevice accepts (label, code).
    if (deviceOrEngine !== device && typeof deviceOrEngine?.createShaderModule === 'function') {
      const module = deviceOrEngine.createShaderModule('CornerRelay', relayWGSL)
      this.pipe = device.createComputePipeline({
        label: 'CornerRelay',
        layout: 'auto',
        compute: { module, entryPoint: 'work' },
      })
    } else {
      this.pipe = createComputePipeline(device, 'CornerRelay', relayWGSL, 'work', 'auto')
    }
  }

  build(source, aliases, timer = null, frame = null) {
    if (this.disposed) throw new Error('CornerRelay disposed')
    const d = this.device
    const tracker = this.tracker
    const channel = source.channels ?? 0
    const n = source.vertices
    const totalVertices = n + aliases.length
    const vbSize = totalVertices * (32 + 4 * channel)
    const U = BUF_USAGE

    const vb = d.createBuffer({
      label: 'CornerRelay vertex buffer',
      size: vbSize,
      usage: U.VERTEX | U.STORAGE | U.COPY_DST | U.COPY_SRC,
    })
    if (tracker) tracker.track('buffer', vb, vbSize, this.scope, 'CornerRelay vertex buffer')

    const transientScope = this.scope + ':transient'
    const table = createStaticBuffer(d, 'CornerRelay alias table', aliases, U.STORAGE, tracker, transientScope)
    const config = createStaticBuffer(
      d,
      'CornerRelay layout',
      new Uint32Array([n, aliases.length, channel, 0]),
      U.UNIFORM,
      tracker,
      transientScope,
    )

    try {
      const group = set(d, this.pipe.getBindGroupLayout(0), [source.vb, vb, table, config], 'CornerRelay')
      const encoder = frame?.encoder || d.createCommandEncoder({ label: 'CornerRelay attach charts' })
      encoder.copyBufferToBuffer(source.vb, 0, vb, 0, 32 * n)
      if (channel > 0) {
        encoder.copyBufferToBuffer(source.vb, 32 * n, vb, 32 * totalVertices, 4 * channel * n)
      }
      const pass = encoder.beginComputePass({
        label: 'CornerRelay attach corners',
        timestampWrites: timer?.stamp?.('assetCopy'),
      })
      pass.setPipeline(this.pipe)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(aliases.length / 64))
      pass.end()

      if (frame?.after) {
        frame.after.push(() => {
          destroyBuffer(table, tracker)
          destroyBuffer(config, tracker)
        })
      } else {
        d.queue.submit([encoder.finish()])
      }
      this.jobs++
      this.bytes += vbSize
      return vb
    } catch (error) {
      destroyBuffer(vb, tracker)
      if (frame?.after) {
        destroyBuffer(table, tracker)
        destroyBuffer(config, tracker)
      }
      throw error
    } finally {
      if (!frame?.after) {
        destroyBuffer(table, tracker)
        destroyBuffer(config, tracker)
      }
    }
  }

  stats() {
    return { jobs: this.jobs, bytes: this.bytes, disposed: this.disposed }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    if (this.tracker) {
      this.tracker.releaseScope(this.scope + ':transient')
      this.tracker.releaseScope(this.scope)
    }
    this.pipe = null
  }
}
