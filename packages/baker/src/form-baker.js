// Decoupled translational profile form baker.
// Generates an RGBA8 atlas encoding surface normal, sky visibility (ambient
// occlusion), signed mean curvature, and normalized thickness for extruded
// trim/mullion/cladding cross-sections, plus an aperture header driven by an
// injected `profileTable` (zero external business-domain imports).

const TEX_USAGE = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
}

/**
 * Default generating curves (millimetres on a plane normal to the edge).
 * Each control point is `[x, outerY, backWallY]`.
 */
export const DEFAULT_FORM_SECTIONS = Object.freeze([
  // Two pressed steel returns closing over a recessed weather seal.
  [[0, -3.9, -5], [0.96, -3.9, -5], [1.29, -3.59, -5], [1.81, -1.68, -5], [2.65, -0.69, -5], [4.4, -0.21, -5], [8, -0.01, -5], [11, 0.034, -5], [19, 0, -5], [24, 0, -5]],
  // Powder-coated bent sheet with a pressed channel behind the roll.
  [[0, -1.87, -3], [0.85, -0.921, -3], [2, -0.228, -3], [3.33, 0, -3], [5, 0, -3], [5.61, -0.14, -2.97], [6.18, -0.73, -2.83], [6.64, -0.81, -2.8], [7.37, -0.32, -2.93], [8.31, -0.03, -3], [10, 0, -3], [18, 0, -3]],
  // Broad architectural return and shadow joint in cladding.
  [[0, -6.8, -16], [2.8, -4.05, -16], [7, -1.52, -16], [11, -0.37, -16], [16, 0, -16], [22, 0, -16], [24, -0.34, -16], [25.3, -2.7, -16], [26.7, -3.6, -16], [28, -3.6, -16], [30, -0.75, -16], [32, -0.07, -16], [36, 0, -16], [56, 0, -16]],
  // Extruded sash, glazing bead, gasket, and recessed glass pane.
  [[0, 0, -19], [17, 0, -19], [20, -0.78, -19], [21, -3.8, -19], [22.7, -4.2, -19], [24, -0.49, -19], [27, 2.9, -19], [31, 4, -19], [40, 4, -19], [45, 2.9, -19], [48, -0.31, -19], [49.5, -6, -19], [52, -4.2, -19], [54, -4.5, -19], [56, -10, -19], [58, -10.5, -19], [71, -10.5, -19], [96, -10.5, -19]],
])

/**
 * Generic fallback architectural aperture profile table when the host does not
 * inject one. Columns: `[bayWidth, floorPitch, halfJamb, halfSpandrel]`.
 */
export const DEFAULT_PROFILE_TABLE = Object.freeze([
  [3.2, 3.8, 0.03, 0.08], // curtain wall
  [2.8, 3.6, 0.08, 0.12], // recessed mullion
  [2.4, 3.5, 0.15, 0.17], // masonry pier
  [3.0, 3.9, 0.05, 0.10], // storefront bay
])

const DEFAULT_WIDTH = 128
const DEFAULT_HEIGHT = 128
const DEFAULT_LEVELS = 4
const DEFAULT_SUBSAMPLES = 8

const clamp = x => Math.max(0, Math.min(1, x))
const byte = x => Math.round(255 * clamp(x))
const signed = x => Math.round(128 + 127 * Math.max(-1, Math.min(1, x)))

function normalizeProfileEntry(entry) {
  if (Array.isArray(entry) || ArrayBuffer.isView(entry)) {
    if (entry.length >= 4) return [entry[2], entry[3]]
    if (entry.length >= 2) return [entry[0], entry[1]]
  }
  if (entry && typeof entry === 'object') {
    return [entry.halfJamb ?? 0.03, entry.halfSpandrel ?? 0.08]
  }
  throw new RangeError('Form baker: invalid profileTable entry')
}

function resolveProfilePairs(profileTable) {
  if (profileTable == null) return DEFAULT_PROFILE_TABLE.map(normalizeProfileEntry)
  if (profileTable instanceof Float32Array) {
    // Support either packed `[halfJamb, halfSpandrel, ...]` pairs (length multiple of 2)
    // or full 4-float row format `[bay, pitch, halfJamb, halfSpandrel, ...]` when requested.
    if (profileTable.length % 4 === 0 && profileTable.length > 0) {
      const pairs = []
      for (let i = 0; i < profileTable.length; i += 4) {
        pairs.push([profileTable[i + 2], profileTable[i + 3]])
      }
      return pairs
    }
    if (profileTable.length % 2 === 0 && profileTable.length > 0) {
      const pairs = []
      for (let i = 0; i < profileTable.length; i += 2) {
        pairs.push([profileTable[i], profileTable[i + 1]])
      }
      return pairs
    }
    throw new RangeError('Form baker: Float32Array profileTable length must be a non-zero multiple of 2 or 4')
  }
  if (!Array.isArray(profileTable)) {
    throw new TypeError('Form baker: profileTable must be an array or Float32Array')
  }
  return profileTable.map(normalizeProfileEntry)
}

// Project a dense, slope-limited Hermite loft onto parallel rays through the
// low surface. The extrusion axis is invariant so one cross section suffices.
function loftSection(controls, z, back, sampleCount) {
  const last = controls.length - 1
  const step = controls[last][0] / sampleCount
  const sec = i => (controls[i + 1][1] - controls[i][1]) / (controls[i + 1][0] - controls[i][0])
  const slope = controls.map((_, i) => {
    const a = sec(Math.max(0, i - 1))
    const b = sec(Math.min(i, last - 1))
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  })
  let j = 0
  for (let i = 0; i <= sampleCount; i++) {
    const x = i * step
    while (j + 1 < last && x > controls[j + 1][0]) j++
    const a = controls[j]
    const b = controls[j + 1]
    const width = b[0] - a[0]
    const u = (x - a[0]) / width
    const v = 1 - u
    const t = u * u * (3 - 2 * u)
    z[i] = a[1] + (b[1] - a[1]) * t + width * u * v * (slope[j] * v - slope[j + 1] * u)
    back[i] = a[2] + (b[2] - a[2]) * t
  }
  return step
}

/**
 * Bake extruded cross-sections and injected aperture profile headers into an
 * RGBA8 byte buffer suitable for GPU texture upload.
 */
export function bakeSections(options = {}) {
  const sections = options.sections ?? DEFAULT_FORM_SECTIONS
  const width = options.width ?? DEFAULT_WIDTH
  const height = options.height ?? DEFAULT_HEIGHT
  const sub = options.subsamples ?? DEFAULT_SUBSAMPLES
  const profilePairs = resolveProfilePairs(options.profileTable)

  if (!Array.isArray(sections) || sections.length === 0) {
    throw new RangeError('Form baker: sections must be a non-empty array')
  }
  if (!Number.isInteger(width) || width < 8 || !Number.isInteger(height) || height < sections.length) {
    throw new RangeError('Form baker: invalid atlas dimensions')
  }
  if (!Number.isInteger(sub) || sub < 1) {
    throw new RangeError('Form baker: invalid subsamples count')
  }
  const bandHeight = Math.floor(height / sections.length)
  if (profilePairs.length > width) {
    throw new RangeError(`Form baker: profileTable length (${profilePairs.length}) exceeds atlas width (${width})`)
  }

  const sampleCount = width * sub
  const data = new Uint8Array(width * height * 4)
  const front = new Float32Array(sampleCount + 1)
  const back = new Float32Array(sampleCount + 1)

  for (let id = 0; id < sections.length; id++) {
    const piece = sections[id]
    if (!Array.isArray(piece) || piece.length < 2) {
      throw new RangeError('Form baker: each section requires at least 2 control points')
    }
    const step = loftSection(piece, front, back, sampleCount)
    const gauge = Math.max(1e-6, -piece[0][2])
    const baseRow = id * bandHeight

    for (let x = 0; x < width; x++) {
      let normal = 0
      let visibility = 0
      let bend = 0
      let thickness = 0
      for (let k = 0; k < sub; k++) {
        const i = x * sub + k
        const p = front[i]
        const a = i === 0 ? front[1] - p : p - front[i - 1]
        const b = front[i + 1] - p
        const slope = (a + b) / (2 * step)
        const nz = 1 / Math.sqrt(1 + slope * slope)
        normal -= slope * nz
        const curvature = ((a - b) / (step * step)) * nz * nz * nz * 2.6
        bend += curvature / (1 + Math.abs(curvature))
        thickness += clamp((p - back[i]) / gauge)

        // Blocked solid angle of an infinite extrusion delimited by left/right
        // horizons in its cross-section plane.
        let left = -slope
        let right = slope
        for (let j = 1; j <= sampleCount; j += 1 + (j >> 4)) {
          const l = id === 0 ? Math.abs(i - j) : i - j
          if (l >= 0) left = Math.max(left, (front[l] - p) / (j * step))
          if (i + j <= sampleCount) right = Math.max(right, (front[i + j] - p) / (j * step))
        }
        visibility += clamp(
          0.5 * nz * ((1 - left * slope) / Math.sqrt(1 + left * left) + (1 + right * slope) / Math.sqrt(1 + right * right)),
        )
      }
      const offset = (baseRow * width + x) * 4
      data[offset] = signed(normal / sub)
      data[offset + 1] = byte(visibility / sub)
      data[offset + 2] = signed(bend / sub)
      data[offset + 3] = byte(thickness / sub)
    }

    // Replicate guard bands across each section slot so mip filtering never
    // bleeds across different extrusions.
    const rowStart = baseRow * width * 4
    const rowBytes = width * 4
    for (let r = 1; r < bandHeight; r++) {
      data.copyWithin(rowStart + r * rowBytes, rowStart, rowStart + rowBytes)
    }
  }

  // Encode exact bay aperture steps into row 0 outside sampled footprints.
  for (let i = 0; i < profilePairs.length; i++) {
    const [halfJamb, halfSpandrel] = profilePairs[i]
    const x = Math.round(65535 * clamp(halfJamb))
    const y = Math.round(65535 * clamp(halfSpandrel))
    data.set([x >> 8, x & 255, y >> 8, y & 255], i * 4)
  }

  return {
    data,
    width,
    height,
    sections: sections.length,
    profileCount: profilePairs.length,
    samples: (sampleCount + 1) * sections.length,
    controls: sections.reduce((n, p) => n + p.length, 0),
    scratch: front.byteLength + back.byteLength,
  }
}

// Per-bank atlas cache keyed by WeakMap so multiple cameras share one texture.
const atlasStores = new WeakMap()

// Aggregate seam-distance stamping stats across calls.
const defaultStampStats = { uploads: 0, vertices: 0, ms: 0, peakArrayBytes: 0 }

function unwrapDeviceAndTracker(deviceOrEngine, options) {
  const isEngine = !!(deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device)
  return {
    device: isEngine ? deviceOrEngine.device : deviceOrEngine,
    tracker: options.tracker ?? (isEngine ? deviceOrEngine.resources : null) ?? null,
  }
}

/**
 * Create a reference-counted GPU form atlas from extruded cross-sections and
 * an optional injected `profileTable` (falls back to `DEFAULT_PROFILE_TABLE`).
 * Tracks texture allocation via `ResourceTracker` when available and releases
 * cleanly on `dispose()` and `device.lost`.
 */
export function createFormBaker(deviceOrEngine, bank, options = {}) {
  const { device, tracker } = unwrapDeviceAndTracker(deviceOrEngine, options)
  if (!device) throw new TypeError('Form baker: expected an EngineDevice or GPUDevice')
  if (!bank || !Array.isArray(bank.pending)) {
    throw new TypeError('Form baker: expected a texture bank with a pending array')
  }

  const scope = options.scope ?? 'baker:form'
  let record = atlasStores.get(bank)

  if (!record) {
    const t0 = performance.now()
    const levels = options.levels ?? DEFAULT_LEVELS
    const baked = bakeSections(options)
    const { data, width, height, sections, profileCount, samples, controls, scratch } = baked
    const label = 'Form atlas: normal / visibility / curvature / thickness'
    const texture = device.createTexture({
      label,
      size: [width, height],
      format: 'rgba8unorm',
      mipLevelCount: levels,
      usage: TEX_USAGE.TEXTURE_BINDING | TEX_USAGE.COPY_DST | TEX_USAGE.RENDER_ATTACHMENT,
    })

    let bytes = 0
    for (let i = 0; i < levels; i++) bytes += 4 * (width >> i) * (height >> i)
    if (tracker) tracker.track('texture', texture, bytes, scope, label)

    try {
      device.queue.writeTexture({ texture }, data, { bytesPerRow: 4 * width }, [width, height])
      const view = texture.createView()
      record = {
        device,
        tracker,
        texture,
        view,
        refs: 0,
        destroyed: false,
        meta: {
          width,
          height,
          levels,
          bytes,
          sections,
          profileCount,
          samples,
          controls,
          uploadBytes: data.byteLength,
          peakArrayBytes: data.byteLength + scratch,
          temporaryBytes: 0,
          bakeMs: performance.now() - t0,
        },
      }
      bank.pending.push(texture)
      bank.bytes = (bank.bytes ?? 0) + bytes
      atlasStores.set(bank, record)

      if (device.lost && typeof device.lost.then === 'function') {
        device.lost.then(() => {
          if (record.destroyed) return
          record.destroyed = true
          record.refs = 0
          const idx = bank.pending.indexOf(record.texture)
          if (idx >= 0) bank.pending.splice(idx, 1)
          bank.bytes = Math.max(0, (bank.bytes ?? 0) - record.meta.bytes)
          if (record.tracker) record.tracker.release(record.texture)
          else record.texture.destroy()
          atlasStores.delete(bank)
        }, () => {})
      }
    } catch (error) {
      if (tracker) tracker.release(texture)
      else texture.destroy()
      throw error
    }
  }

  if (device !== record.device) {
    throw new Error('Form baker: atlas belongs to a different GPUDevice')
  }
  record.refs++
  let live = true

  function dispose() {
    if (!live) return
    live = false
    if (record.destroyed) return
    if (--record.refs > 0) return
    record.destroyed = true
    const i = bank.pending.indexOf(record.texture)
    if (i >= 0) bank.pending.splice(i, 1)
    bank.bytes = Math.max(0, (bank.bytes ?? 0) - record.meta.bytes)
    if (record.tracker) record.tracker.release(record.texture)
    else record.texture.destroy()
    atlasStores.delete(bank)
  }

  return {
    view: record.view,
    profileCount: record.meta.profileCount,
    dispose,
    stats: () => ({
      ...record.meta,
      refs: record.refs,
      bytes: record.refs ? record.meta.bytes : 0,
      stamper: { ...defaultStampStats },
    }),
  }
}

const DEFAULT_METAL_TAG = k => k === 1 || k === 2 || k === 17 || k === 32

/**
 * Stamp geodesic distance from open panel boundaries into vertex stream slot 4
 * (unused U on opaque coated panels). Preserves exact algorithm with decoupled
 * attribute naming and metal-tag predicate.
 */
export function stampVehicle(stream, start, geometry, stride = 8, options = {}) {
  const attrName = options.tagAttribute ?? 'partKind'
  const isMetal = options.isMetal ?? DEFAULT_METAL_TAG
  const kind = geometry?.attributes?.[attrName] ?? geometry?.attributes?.fleetKind
  const normal = geometry?.attributes?.normal
  const idx = geometry?.index?.array
  if (!kind || !idx) return 0

  const n = kind.count
  const tags = kind.array
  const begin = performance.now()
  let count = 0
  for (let i = 0; i < n; i++) {
    if (isMetal(tags[i])) count++
  }
  if (!count) return 0

  // Each interior neighbour appears twice in an indexed manifold fan; XOR
  // cancels paired neighbours leaving only open boundary edges.
  const border = new Uint32Array(n)
  const dist = new Float32Array(n)
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]
    const b = idx[i + 1]
    const c = idx[i + 2]
    if (!isMetal(tags[a])) continue
    border[a] ^= b ^ c
    border[b] ^= a ^ c
    border[c] ^= a ^ b
  }

  // Suppress closed guide-ring seams where position and normal match.
  const seams = new Map()
  for (let i = 0; i < n; i++) {
    if (border[i] && normal) {
      const k = start + stride * i
      const h =
        Math.imul(Math.round(stream[k] * 1e5), 73856093) ^
        Math.imul(Math.round(stream[k + 1] * 1e5), 19349663) ^
        Math.imul(Math.round(stream[k + 2] * 1e5), 83492791)
      const j = seams.get(h)
      if (j !== undefined && tags[j] === tags[i]) {
        const at = start + stride * j
        const dx = stream[at] - stream[k]
        const dy = stream[at + 1] - stream[k + 1]
        const dz = stream[at + 2] - stream[k + 2]
        const dotN =
          normal.getX(j) * normal.getX(i) +
          normal.getY(j) * normal.getY(i) +
          normal.getZ(j) * normal.getZ(i)
        if (dx * dx + dy * dy + dz * dz < 1e-10 && dotN > 0.994) {
          border[i] = border[j] = 0
          continue
        }
      }
      seams.set(h, i)
    }
  }

  for (let i = 0; i < n; i++) dist[i] = border[i] ? 0 : 0.25

  const relax = (a, b) => {
    if (dist[a] === dist[b] || Math.min(dist[a], dist[b]) > 0.049) return
    const j = start + stride * a
    const k = start + stride * b
    const x = stream[j] - stream[k]
    const y = stream[j + 1] - stream[k + 1]
    const z = stream[j + 2] - stream[k + 2]
    const d = Math.sqrt(x * x + y * y + z * z)
    if (dist[a] < dist[b]) dist[b] = Math.min(dist[b], dist[a] + d)
    else dist[a] = Math.min(dist[a], dist[b] + d)
  }

  for (const dir of [1, -1]) {
    for (let i = dir > 0 ? 0 : idx.length - 3; i >= 0 && i < idx.length; i += 3 * dir) {
      const a = idx[i]
      const b = idx[i + 1]
      const c = idx[i + 2]
      if (!isMetal(tags[a])) continue
      relax(a, b)
      relax(b, c)
      relax(c, a)
    }
  }

  for (let i = 0; i < n; i++) {
    if (isMetal(tags[i])) stream[start + stride * i + 4] = dist[i] - 1
  }
  defaultStampStats.uploads++
  defaultStampStats.vertices += count
  defaultStampStats.ms += performance.now() - begin
  defaultStampStats.peakArrayBytes = Math.max(defaultStampStats.peakArrayBytes, border.byteLength + dist.byteLength)
  return count
}

/**
 * Resolve the packed form-atlas tag (0..6) for a surface descriptor.
 * Business/domain material IDs are supplied via optional `options.classify`
 * instead of hardcoded project strings.
 */
export function formTag(object, material, desc, options = {}) {
  if (!desc || desc.transparent || desc.customVertex) return 0
  if (typeof options.classify === 'function') {
    const custom = options.classify(object, material, desc)
    if (typeof custom === 'number') return custom
  }
  switch (desc.id) {
    case 'vehicle.finish':
    case 'vehicle.panel':
      return 1
    case 'vehicle.shell':
      return material?.roughness < 0.39 && !material?.emissive?.getHex?.() ? 2 : 0
    case 'surface.enamel':
      return 3
    case 'arch.trim':
      return 4
    case 'arch.facade':
      return desc.earth || desc.params?.[3] ? 0 : 5
    case 'arch.office':
      return 6
    case 'standard':
      if (material?.userData?.shellForm) {
        return material.roughness < 0.39 && !material?.emissive?.getHex?.() ? 2 : 0
      }
      if (
        object?.geometry?.attributes?.finish &&
        (material?.metalness > 0.32 || material?.userData?.surface === 'paint' || material?.name === 'coat')
      ) {
        return 4
      }
  }
  return 0
}

/**
 * Generate the form-atlas sampling WGSL snippet parameterized by the active
 * `profileCount` (and optional bind group/binding indices).
 */
export function buildFormWGSL(options = {}) {
  const profileCount = options.profileCount ?? DEFAULT_PROFILE_TABLE.length
  const group = options.group ?? 1
  const binding = options.binding ?? 11
  const sampler = options.sampler ?? 'edge'
  if (!Number.isInteger(profileCount) || profileCount < 1) {
    throw new RangeError('Form baker: profileCount must be a positive integer')
  }
  if (!Number.isInteger(group) || group < 0 || !Number.isInteger(binding) || binding < 0) {
    throw new RangeError('Form baker: invalid group or binding index')
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(sampler)) {
    throw new RangeError('Form baker: invalid sampler identifier')
  }
  const maxProfileIndex = profileCount - 1

  return /* wgsl */`
@group(${group}) @binding(${binding}) var formAtlas: texture_2d<f32>;
fn bakedForm(i: SurfaceIn, s: Surface) -> Surface {
  let tag = (u32(mat.features.x + .5) >> 8u) & 7u;
  if (tag == 0u) { return s; }
  let screenX = dpdx(i.world);
  let screenY = dpdy(i.world);
  let pixel = max(length(screenX), length(screenY));
  let f = i.finish;
  let facade = tag == 5u && i.uv.y >= 0. && f.z > 0.;
  let bay = facade || tag == 6u;
  let rigid = tag == 4u || tag == 5u;
  var chart = select(i.uv, f.xy, rigid && !facade);
  if (tag == 6u) { chart *= vec2f(8., 5.); }
  let dx = dpdx(chart);
  let dy = dpdy(chart);
  if (pixel > .067) { return s; }
  if (tag == 1u && i.uv.x > -.749) { return s; }
  if (tag == 2u && any(abs(i.uv - .5) > vec2f(.50001))) { return s; }
  if (tag == 3u && (f.w < 1. || f.w >= 3. || abs(f.y) < 1.)) { return s; }
  if (rigid && !facade && (f.z >= 0. || i.uv.y < -1.5)) { return s; }
  if ((bay && abs(i.normal.y) > .26) || (tag == 5u && abs(i.normal.y) > .71)) { return s; }
  // Differential of the source chart in metres. Tracks negative scale,
  // sheared instances, sloped frames, and rotating panels.
  let U = cross(screenY, i.normal);
  let V = cross(i.normal, screenX);
  let det = dot(screenX, U);
  if (abs(det) < 1e-15) { return s; }
  let gu = U * dx.x + V * dy.x;
  let gv = U * dx.y + V * dy.y;
  let dl = vec2f(length(gu), length(gv));
  let metric = abs(det) / max(dl, vec2f(1e-15));
  let extent = select(vec2f(1.), -f.zw, rigid && !facade && f.w < 0.);
  var dist = min(chart, extent - chart) * metric;
  var direction = sign(.5 * extent - chart);
  var shape = select(0., 1., tag == 3u || rigid);
  var span = select(.024, .018, shape == 1.);
  var gain = 1.;
  if (tag == 1u) {
    dist = vec2f((1. + chart.x) * metric.x, 1.);
    direction = vec2f(1., 0.);
    if (f.x > 2.5) { shape = 1.; span = .012; }
  } else if (tag == 2u) {
    // Discard tiny tubes and bolt circles in merged shell islands.
    if (min(metric.x, metric.y) < .026 || max(metric.x, metric.y) > 4.) { return s; }
    span = min(.016, .18 * min(metric.x, metric.y));
    gain = .78;
  } else if (tag == 3u) {
    if (f.x < 0.) { dist.x = 1.; }
    span = min(.018, .29 * min(floor(abs(f.x)), floor(abs(f.y))) * .001);
  } else if (bay) {
    let side = min(f.x, f.z - f.x);
    if (facade && f.z > 2.7 && side < .056) {
      dist = vec2f(side, 1.);
      direction = vec2f(sign(.5 * f.z - f.x), 0.);
      shape = 2.;
      span = .056;
      gain = .7;
    } else {
      var jamb = vec2f(.019, .049);
      if (facade) {
        let key = clamp(i32(floor(chart.x / 1536.)), 0, ${maxProfileIndex});
        let b = textureLoad(formAtlas, vec2i(key, 0), 0);
        jamb = (256. * b.xz + b.yw) / 257.;
      }
      let q = fract(chart);
      let rim = min(q, 1. - q);
      let gate = (rim - jamb) * metric;
      if (min(gate.x, gate.y) < -.056) { return s; }
      dist = gate + vec2f(.056);
      direction = sign(.5 - q);
      shape = 3.;
      span = .096;
      gain = select(.78, .51, s.metallic < .11);
    }
  } else {
    let narrow = min(extent.x * metric.x, extent.y * metric.y);
    if (narrow > .61) { shape = 2.; span = .056; }
    span = min(span, narrow * .26);
    gain = .73;
  }
  let d = min(dist.x, dist.y);
  if (span < .001 || d < 0. || d > span || pixel > span * .71) { return s; }
  let u = dist.x <= dist.y;
  let grad = select(gv, gu, u);
  let size = select(dl.y, dl.x, u);
  if (size < 1.e-14) { return s; }
  let tangent = grad * (sign(det) * select(direction.y, direction.x, u) / size);
  let relative = pixel / span;
  let lod = clamp(log2(max(1., relative * 128.)), 0., 3.);
  let q = textureSampleLevel(formAtlas, ${sampler}, vec2f(d / span, (shape + .5) * .25), lod);
  let nx = (q.r * 255. - 128.) / 127.;
  let curve = (q.b * 255. - 128.) / 127.;
  let hollow = 1. - q.a;
  let contact = 1. - q.g;
  let fade = gain * (1. - smoothstep(.042, .71, relative)) * (1. - smoothstep(.81, 1., d / span));
  let rolled = nx * inverseSqrt(max(.19, 1. - nx * nx));
  var out = s;
  out.normal = normalize(s.normal + tangent * rolled * fade);
  out.ao *= 1. - fade * min(.72, .82 * contact + .076 * hollow);
  out.roughness = clamp(s.roughness + fade * (.14 * contact + .041 * hollow - .108 * curve), .048, 1.);
  return out;
}`
}

export const formWGSL = buildFormWGSL()
