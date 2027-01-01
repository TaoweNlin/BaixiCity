import { fixed, set as createBindGroup, shader as compileShaderModule, tex as createGpuTexture } from '@arcforge2/gpu'
import { chartLayout } from './charts.js'
import { traceWGSL } from './trace.js'
import { paddingWGSL, mipWGSL, mipPixels } from './resolve.js'

const FIELDS = ['nodes', 'vertices', 'faces', 'low']
const RECORD_BYTES = 64
const JOB_BYTES = 80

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

function positive(v, label) {
  if (!(v > 0 && Number.isFinite(Math.fround(v)))) {
    throw new RangeError('Invalid asset bake ' + label)
  }
  return v
}

function integer(v, min, max, label) {
  if (!Number.isSafeInteger(v) || v < min || v > max) {
    throw new RangeError('Invalid asset bake ' + label)
  }
  return v
}

function validatePacket(data, layout, limit) {
  if (!data || typeof data !== 'object') {
    throw new RangeError('Invalid asset bake packet')
  }
  const { triangleCount, highCount } = data
  integer(triangleCount, 1, layout.capacity, 'triangle count')
  integer(highCount, 1, 0x0fffffff, 'source count')
  for (const k of ['extent', 'bias', 'projectionMax', 'aoRadius', 'thicknessMax']) {
    positive(data[k], k)
  }
  for (const k of FIELDS) {
    const a = data[k]
    if (!ArrayBuffer.isView(a) || !a.byteLength || a.byteLength > limit || a.byteLength % 32) {
      throw new RangeError('Invalid asset bake packet ' + k)
    }
  }
  if (
    data.nodes[3] * 32 !== data.nodes.byteLength ||
    data.faces.byteLength !== highCount * 32 ||
    data.low.byteLength !== triangleCount * 192
  ) {
    throw new RangeError('Inconsistent asset bake packet')
  }
}

function unwrapDevice(deviceOrEngine, options) {
  const isEngine = !!(deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device)
  const device = isEngine ? deviceOrEngine.device : deviceOrEngine
  const tracker = options.tracker ?? (isEngine ? deviceOrEngine.resources : null) ?? null
  const createShaderModule = isEngine && typeof deviceOrEngine.createShaderModule === 'function'
    ? (label, code) => deviceOrEngine.createShaderModule(label, code)
    : (label, code) => compileShaderModule(device, label, code, { disableDerivativeUniformity: false })
  return { device, tracker, createShaderModule }
}

/**
 * Progressive GPU compute BVH asset baker managing a 3-map `rgba8unorm`
 * `2d-array` atlas (`surface`, `visibility`, `bounce`) with full mip chains,
 * triangle chart dilation, and weighted tail mip filtering.
 *
 * Accepts either an `EngineDevice` (preferred — automatically integrates with
 * `ResourceTracker`) or a raw `GPUDevice`. All transient GPU buffers and atlas
 * textures are deterministically released on `invalidate()`, `dispose()`, and
 * `device.lost`.
 */
export function createAssetBaker(deviceOrEngine, options = {}) {
  const { device, tracker, createShaderModule } = unwrapDevice(deviceOrEngine, options)
  if (!device) throw new TypeError('Asset baker: expected an EngineDevice or GPUDevice')

  const profile = deviceOrEngine && typeof deviceOrEngine === 'object' ? deviceOrEngine.profile : null
  const scope = options.scope ?? 'baker:asset'
  const transientScope = scope + ':transient'
  const size = options.size ?? profile?.bakerSize ?? 512
  const chart = options.chart ?? 16
  chartLayout(size, chart)

  const limits = device.limits ?? {}
  const defaultLayers = profile ? Math.min(4, profile.surfacePagePoolLayers ?? 4) : 4
  const layers = integer(options.layers ?? defaultLayers, 1, limits.maxTextureArrayLayers ?? 256, 'layer count')
  integer(size, 8, limits.maxTextureDimension2D ?? 8192, 'page size')
  const samples = integer(options.samples ?? 16, 1, 65535, 'samples')
  const perPass = integer(options.samplesPerStep ?? 4, 1, 64, 'samples per step')
  const budget = integer(options.budget ?? profile?.bakerBudget ?? 32768, 1, 0x7fffffff, 'budget')
  const maxBuffer = Math.min(limits.maxStorageBufferBindingSize ?? 134217728, limits.maxBufferSize ?? 268435456)
  const maxGroups = limits.maxComputeWorkgroupsPerDimension ?? 65535
  const mipCount = Math.log2(size) + 1
  const atlasBytes = Math.round((layers * 12 * (4 * size * size - 1)) / 3)
  const perTextureBytes = Math.round(atlasBytes / 3)

  const textures = []
  const views = []
  const tickets = new Map()
  const queue = []
  const owners = new Array(layers)
  const pending = new Set()
  const counters = {
    scheduled: 0,
    submitted: 0,
    completed: 0,
    reused: 0,
    adopted: 0,
    invalidated: 0,
    texels: 0,
    sampleTexels: 0,
    temporaryBytes: 0,
    peakTemporaryBytes: 0,
    failed: 0,
  }
  let disposed = false
  let lost = false
  let current = null
  let pipelines = null

  function destroyResource(res) {
    if (!res) return
    if (tracker) tracker.release(res)
    else res.destroy()
  }

  try {
    for (const name of ['surface', 'visibility', 'bounce']) {
      const label = 'Asset bake ' + name
      const texture = createGpuTexture(device, label, size, size, 'rgba8unorm', {
        levels: mipCount,
        layers,
        store: true,
        render: false,
        upload: true,
        copy: true,
        sample: true,
      })
      if (tracker) tracker.track('texture', texture, perTextureBytes, scope, label)
      textures.push(texture)
      views.push(texture.createView({ dimension: '2d-array' }))
    }
  } catch (error) {
    for (const t of textures) destroyResource(t)
    throw error
  }

  // Automatically release all transient & atlas resources on device loss.
  if (device.lost && typeof device.lost.then === 'function') {
    device.lost.then(() => {
      if (disposed) return
      lost = true
      dispose()
    }, () => {})
  }

  function compilePipeline(code, label) {
    const module = createShaderModule(label, code)
    return device.createComputePipeline({
      label,
      layout: 'auto',
      compute: { module, entryPoint: 'main' },
    })
  }

  function ensurePipelines() {
    if (!pipelines) {
      pipelines = [
        compilePipeline(traceWGSL, 'Trace asset BVH'),
        compilePipeline(paddingWGSL, 'Dilate triangle charts'),
        compilePipeline(mipWGSL, 'Filter asset lightmaps'),
      ]
    }
  }

  function check() {
    if (disposed) throw new Error(lost ? 'Asset baker disposed after device loss' : 'Asset baker disposed')
  }

  function releaseJob(job) {
    if (!job) return
    for (const buf of job.buffers) destroyResource(buf)
    counters.temporaryBytes = Math.max(0, counters.temporaryBytes - job.bytes)
    job.buffers.length = 0
    job.bytes = 0
    job.packet = job.bindings = job.uniform = null
    if (current === job) current = null
  }

  function invalidate(key) {
    const ticket = tickets.get(key)
    if (!ticket) return false
    tickets.delete(key)
    owners[ticket.layer] = undefined
    ticket.ready = false
    ticket.invalidated = true
    if (current?.ticket === ticket) releaseJob(current)
    const index = queue.findIndex(job => job.ticket === ticket)
    if (index >= 0) releaseJob(queue.splice(index, 1)[0])
    counters.invalidated++
    return true
  }

  function reserve(key, layout, config, thicknessMax) {
    const old = tickets.get(key)
    let layer = config.layer ?? old?.layer
    if (layer === undefined) layer = owners.findIndex(v => v === undefined)
    if (layer < 0) throw new RangeError('No unreserved asset bake layer')
    integer(layer, 0, layers - 1, 'layer')
    if (old) invalidate(key)
    if (owners[layer]) invalidate(owners[layer].key)
    const params = new Float32Array([layer, layout.chart, size, thicknessMax])
    const ticket = {
      key,
      layer,
      chart: layout.chart,
      size,
      thicknessMax,
      params,
      version: config.version ?? 0,
      ready: false,
      progress: 0,
      invalidated: false,
    }
    owners[layer] = ticket
    tickets.set(key, ticket)
    return ticket
  }

  // For a durable cache hit the three mip chains must already have been
  // written to this layer of textures[] on this device's queue.
  function adopt(key, config) {
    check()
    const layout = chartLayout(size, config.chart ?? chart)
    const ticket = reserve(key, layout, config, positive(config.thicknessMax, 'thicknessMax'))
    ticket.ready = true
    ticket.progress = 1
    counters.adopted++
    return ticket
  }

  function enqueue(key, packet, config = {}) {
    check()
    const layout = chartLayout(size, config.chart ?? chart)
    const old = tickets.get(key)
    const total = integer(config.samples ?? samples, 1, 65535, 'samples')
    const seed = integer(config.seed ?? options.seed ?? 0, 0, 0xffffffff, 'seed')
    if (
      old &&
      !old.error &&
      old.version === (config.version ?? 0) &&
      old.chart === layout.chart &&
      (config.layer == null || old.layer === config.layer) &&
      (old.samples == null || (old.samples === total && old.seed === seed))
    ) {
      counters.reused++
      return old
    }
    validatePacket(packet, layout, maxBuffer)
    const ticket = reserve(key, layout, config, packet.thicknessMax)
    ticket.samples = total
    ticket.seed = seed
    queue.push({ packet, ticket, layout, buffers: [], bytes: 0, first: 0, offset: 0, sample: 0, done: 0 })
    counters.scheduled++
    return ticket
  }

  function view(layer, level) {
    return textures.map(t => t.createView({
      dimension: '2d',
      baseArrayLayer: layer,
      arrayLayerCount: 1,
      baseMipLevel: level,
      mipLevelCount: 1,
    }))
  }

  function bind(pipeline, resources) {
    return createBindGroup(device, pipeline.getBindGroupLayout(0), resources)
  }

  function upload(job, amount) {
    ensurePipelines()
    const { packet, layout, ticket } = job
    const { texels, chart: pitch } = layout
    const capacity = Math.min(
      packet.triangleCount,
      Math.max(1, Math.floor(Math.max(amount, budget) / texels)),
      Math.floor(maxBuffer / (texels * RECORD_BYTES)),
      Math.floor((maxGroups * 64) / (pitch * pitch)),
    )
    if (!capacity) throw new RangeError('Asset chart exceeds WebGPU binding limits')

    const allocate = (label, byteSize, bufUsage, data) => {
      const fullLabel = 'Asset bake ' + label
      const buffer = data
        ? fixed(device, fullLabel, data, bufUsage)
        : device.createBuffer({ label: fullLabel, size: byteSize, usage: bufUsage })
      if (tracker) tracker.track('buffer', buffer, byteSize, transientScope, fullLabel)
      job.buffers.push(buffer)
      job.bytes += byteSize
      counters.temporaryBytes += byteSize
      counters.peakTemporaryBytes = Math.max(counters.peakTemporaryBytes, counters.temporaryBytes)
      return { buffer }
    }

    const vertexBufs = FIELDS.map(k => allocate(k, packet[k].byteLength, BUF_USAGE.STORAGE, packet[k]))
    const scratch = allocate('progressive records', capacity * texels * RECORD_BYTES, BUF_USAGE.STORAGE)
    const uniform = allocate('job', JOB_BYTES, BUF_USAGE.UNIFORM | BUF_USAGE.COPY_DST)
    job.uniform = uniform
    job.bindings = [
      bind(pipelines[0], [uniform, ...vertexBufs, scratch]),
      bind(pipelines[1], [uniform, scratch, ...view(ticket.layer, 0)]),
    ]
    job.capacity = capacity
    job.count = packet.triangleCount
    job.words = new Uint32Array(JOB_BYTES / 4)
    job.words.set([
      size,
      pitch,
      ticket.layer,
      0,
      0,
      texels,
      0,
      0,
      ticket.samples,
      ticket.seed,
      +packet.matchMaterials,
      job.count,
    ])
    job.floats = new Float32Array(job.words.buffer)
    job.floats.set([packet.bias, packet.projectionMax, packet.aoRadius, packet.thicknessMax, packet.extent], 12)
    job.packet = null
  }

  function dispatch(pass, index, bindings, n) {
    const groups = Math.ceil(n / 64)
    const y = Math.ceil(groups / maxGroups)
    pass.setPipeline(pipelines[index])
    pass.setBindGroup(0, bindings)
    pass.dispatchWorkgroups(Math.ceil(groups / y), y)
  }

  function filterMips(pass, job) {
    let src = view(job.ticket.layer, 0)
    for (let level = 1; level < mipCount; level++) {
      const dest = view(job.ticket.layer, level)
      const n = mipPixels(job.layout, job.count, level)
      dispatch(pass, 2, bind(pipelines[2], [job.uniform, ...src, ...dest]), n)
      src = dest
    }
  }

  function markFailed(ticket, error) {
    if (ticket.invalidated) return
    ticket.error = error
    ticket.ready = false
    counters.failed++
  }

  function finish(job) {
    const { ticket } = job
    // WebGPU retains resources referenced by submitted work; detach and release
    // transient buffers immediately without holding source geometry alive.
    releaseJob(job)
    const wait = device.queue.onSubmittedWorkDone().then(() => {
      if (!ticket.invalidated) {
        ticket.ready = true
        ticket.progress = 1
        counters.completed++
      }
    }, error => markFailed(ticket, error)).finally(() => pending.delete(wait))
    pending.add(wait)
  }

  function step(amount = budget, timestampWrites = undefined, frame = null) {
    check()
    integer(amount, 0, 0x7fffffff, 'step budget')
    if (!amount) return false
    if (!current) current = queue.shift()
    if (!current) return false
    const job = current
    const { layout, ticket } = job
    const { texels, chart: pitch } = layout
    try {
      if (job.packet) upload(job, amount)
      const batch = Math.min(job.capacity, job.count - job.first)
      const take = Math.min(batch - job.offset, Math.max(1, Math.floor(amount / texels)))
      const rays = Math.min(perPass, ticket.samples - job.sample)
      const resolved = job.sample + rays === ticket.samples
      const last = job.first + job.offset + take === job.count && resolved
      job.words[3] = job.first + job.offset
      job.words[4] = take
      job.words[6] = job.sample
      job.words[7] = rays
      job.floats[17] = job.offset * texels
      device.queue.writeBuffer(job.uniform.buffer, 0, job.words)
      const encoder = frame?.encoder || device.createCommandEncoder({ label: 'Progressive asset bake' })
      const pass = encoder.beginComputePass({ timestampWrites })
      dispatch(pass, 0, job.bindings[0], take * texels)
      if (resolved) dispatch(pass, 1, job.bindings[1], take * pitch * pitch)
      if (last) filterMips(pass, job)
      pass.end()
      if (!frame) device.queue.submit([encoder.finish()])
      counters.submitted++
      counters.sampleTexels += take * texels * rays
      if (resolved) counters.texels += take * texels
      job.done += take * rays
      ticket.progress = job.done / (job.count * ticket.samples)
      job.offset += take
      if (job.offset === batch) {
        job.sample += rays
        job.offset = 0
        if (resolved) {
          job.first += batch
          job.sample = 0
        }
      }
      if (last) {
        if (frame?.after) {
          current = null
          frame.after.push(() => finish(job))
        } else {
          finish(job)
        }
      }
      return true
    } catch (error) {
      releaseJob(job)
      markFailed(ticket, error)
      throw error
    }
  }

  async function drain() {
    check()
    while (!disposed && (current || queue.length || pending.size)) {
      for (let i = 0; i < 8 && step(); i++) {}
      if (pending.size) await Promise.all([...pending])
      else await device.queue.onSubmittedWorkDone()
    }
    for (const ticket of tickets.values()) {
      if (ticket.error) throw ticket.error
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const key of [...tickets.keys()]) invalidate(key)
    for (const job of queue.splice(0)) releaseJob(job)
    if (current) releaseJob(current)
    for (const t of textures) destroyResource(t)
    textures.length = 0
    views.length = 0
    if (tracker) {
      tracker.releaseScope(transientScope)
      tracker.releaseScope(scope)
    }
    pipelines = null
  }

  function stats() {
    return {
      ...counters,
      active: current ? 1 : 0,
      queued: queue.length,
      pending: pending.size,
      reserved: tickets.size,
      atlasBytes,
      disposed,
      lost,
    }
  }

  return {
    textures,
    views,
    mipCount,
    size,
    layers,
    chart,
    budget,
    enqueue,
    adopt,
    get: key => tickets.get(key),
    invalidate,
    step,
    drain,
    stats,
    dispose,
  }
}
