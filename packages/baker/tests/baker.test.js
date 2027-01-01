import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWasmRuntime } from '@arcforge2/wasm'
import { ResourceTracker } from '@arcforge2/gpu'
import {
  prepareBake,
  createBakePreparer,
  createAssetBaker,
  chartLayout,
  chartVertex,
  bakeWGSL,
  traceWGSL,
  paddingWGSL,
  mipWGSL,
  mipPixels,
  bakeSections,
  createFormBaker,
  stampVehicle,
  formTag,
  buildFormWGSL,
  DEFAULT_PROFILE_TABLE,
} from '../src/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const bakeTreeWasmBytes = await readFile(resolve(here, '../../wasm/kernels/bake-tree.wasm'))

function buildCubeMesh() {
  const positions = new Float32Array([
    -1, -1,  1,  1, -1,  1,  1,  1,  1, -1,  1,  1,
    -1, -1, -1, -1,  1, -1,  1,  1, -1,  1, -1, -1,
  ])
  const indices = new Uint32Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    3, 2, 6, 3, 6, 5,
    4, 7, 1, 4, 1, 0,
    1, 7, 6, 1, 6, 2,
    4, 0, 3, 4, 3, 5,
  ])
  const uv = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 0, 1, 1, 1, 1, 0,
  ])
  return { positions, indices, uv }
}

function buildGridMesh(cols, rows) {
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3)
  const uv = new Float32Array((cols + 1) * (rows + 1) * 2)
  const indices = new Uint32Array(cols * rows * 6)
  for (let z = 0; z <= rows; z++) {
    for (let x = 0; x <= cols; x++) {
      const i = z * (cols + 1) + x
      positions[i * 3] = x * 0.5
      positions[i * 3 + 1] = Math.sin(x * 0.5) * Math.cos(z * 0.5) * 0.2
      positions[i * 3 + 2] = z * 0.5
      uv[i * 2] = x / cols
      uv[i * 2 + 1] = z / rows
    }
  }
  let k = 0
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const a = z * (cols + 1) + x
      const b = a + 1
      const c = a + cols + 1
      const d = c + 1
      indices[k++] = a; indices[k++] = c; indices[k++] = b
      indices[k++] = b; indices[k++] = c; indices[k++] = d
    }
  }
  return { positions, indices, uv }
}

function assertBalancedWGSL(source, label) {
  assert.equal(typeof source, 'string')
  assert.ok(source.length > 50, `${label} should be non-empty`)
  let braces = 0
  let parens = 0
  for (const ch of source) {
    if (ch === '{') braces++
    else if (ch === '}') braces--
    else if (ch === '(') parens++
    else if (ch === ')') parens--
    assert.ok(braces >= 0, `${label}: unmatched '}'`)
    assert.ok(parens >= 0, `${label}: unmatched ')'`)
  }
  assert.equal(braces, 0, `${label}: unbalanced braces`)
  assert.equal(parens, 0, `${label}: unbalanced parens`)
  assert.ok(!/\bbaixi\b|\bbxBake\b|\bbxPerp\b|Qinglan|型面|白汐/i.test(source), `${label}: contains forbidden legacy prefix/string`)
}

function createMockGpuDevice() {
  const buffers = new Set()
  const textures = new Set()
  const writes = []
  let triggerLost = null
  const lost = new Promise(resolve => { triggerLost = resolve })
  const device = {
    lost,
    limits: {
      maxTextureArrayLayers: 16,
      maxTextureDimension2D: 2048,
      maxStorageBufferBindingSize: 64 * 1024 * 1024,
      maxBufferSize: 128 * 1024 * 1024,
      maxComputeWorkgroupsPerDimension: 65535,
    },
    createBuffer(desc) {
      const data = new ArrayBuffer(desc.size)
      const buf = {
        label: desc.label,
        size: desc.size,
        usage: desc.usage,
        destroyed: false,
        getMappedRange: () => data,
        unmap: () => {},
        destroy() {
          this.destroyed = true
          buffers.delete(this)
        },
      }
      buffers.add(buf)
      return buf
    },
    createTexture(desc) {
      const tex = {
        label: desc.label,
        size: desc.size,
        format: desc.format,
        destroyed: false,
        createView: viewDesc => ({ texture: tex, ...viewDesc }),
        destroy() {
          this.destroyed = true
          textures.delete(this)
        },
      }
      textures.add(tex)
      return tex
    },
    createShaderModule: ({ label, code }) => ({ label, code }),
    createComputePipeline: desc => ({
      label: desc.label,
      getBindGroupLayout: () => ({}),
    }),
    createBindGroup: desc => ({ entries: desc.entries }),
    createCommandEncoder: () => ({
      beginComputePass: () => ({
        setPipeline: () => {},
        setBindGroup: () => {},
        dispatchWorkgroups: () => {},
        end: () => {},
      }),
      finish: () => ({}),
    }),
    queue: {
      writeBuffer: () => {},
      writeTexture: (dst, data) => writes.push({ dst, byteLength: data.byteLength }),
      submit: () => {},
      onSubmittedWorkDone: () => Promise.resolve(),
    },
  }
  return {
    device,
    buffers,
    textures,
    writes,
    lose: () => triggerLost({ reason: 'unknown', message: 'simulated device loss' }),
  }
}

test('SAH BVH prepare (JS) vs prepare-simd (bake-tree.wasm) parity', async () => {
  const runtime = createWasmRuntime()
  await runtime.load({ id: 'bake-tree', bytes: bakeTreeWasmBytes })
  const preparer = await createBakePreparer(runtime)

  for (const [name, mesh] of [['cube', buildCubeMesh()], ['grid', buildGridMesh(8, 8)]]) {
    const js = prepareBake(mesh, mesh)
    const simd = preparer.prepareBake(mesh, mesh)

    assert.equal(simd.nodes[3], js.nodes[3], `${name}: matching BVH node count`)
    assert.equal(simd.depth, js.depth, `${name}: matching BVH depth`)
    assert.equal(simd.triangleCount, js.triangleCount)
    assert.equal(simd.highCount, js.highCount)
    assert.deepEqual(simd.nodes, js.nodes, `${name}: byte-identical BVH nodes`)
    assert.deepEqual(simd.faces, js.faces, `${name}: byte-identical face ordering & colors`)
    assert.deepEqual(simd.vertices, js.vertices, `${name}: byte-identical vertices`)
    assert.deepEqual(simd.low, js.low, `${name}: byte-identical low chart records`)
  }

  assert.equal(preparer.stats().simd, true)
  assert.equal(preparer.stats().count, 2)
  preparer.dispose()
  assert.throws(() => preparer.prepareBake(buildCubeMesh()), /disposed/i)
  runtime.dispose()
})

test('chart UV atlas layout guarantees disjoint non-overlapping triangle tiles', () => {
  for (const chart of [8, 16, 32]) {
    const size = 128
    const layout = chartLayout(size, chart)
    const seenTiles = new Set()
    for (let tri = 0; tri < layout.capacity; tri++) {
      const c0 = chartVertex(tri * 3, size, chart)
      const c1 = chartVertex(tri * 3 + 1, size, chart)
      const c2 = chartVertex(tri * 3 + 2, size, chart)
      for (const [u, v] of [c0, c1, c2]) {
        assert.ok(u > 0 && u < 1 && v > 0 && v < 1, 'UV inside (0,1)')
        const tx = Math.floor((u * size) / chart)
        const ty = Math.floor((v * size) / chart)
        assert.equal(tx, tri % layout.columns)
        assert.equal(ty, Math.floor(tri / layout.columns))
      }
      const key = `${Math.floor((c0[0] * size) / chart)},${Math.floor((c0[1] * size) / chart)}`
      assert.ok(!seenTiles.has(key), `tile ${key} must be unique`)
      seenTiles.add(key)
    }
    assert.equal(seenTiles.size, layout.capacity)
    assert.throws(() => chartVertex(layout.capacity * 3, size, chart), /outside/)
  }

  const layout = chartLayout(256, 16)
  assert.equal(mipPixels(layout, 20, 1), 20 * 8 * 8)
  assert.equal(mipPixels(layout, 20, 4), 20)
  assert.ok(mipPixels(layout, 20, 5) > 0)
})

test('trace, resolve, chart, and form-baker WGSL shaders pass syntax sanity checks', () => {
  assertBalancedWGSL(traceWGSL, 'traceWGSL')
  assertBalancedWGSL(paddingWGSL, 'paddingWGSL')
  assertBalancedWGSL(mipWGSL, 'mipWGSL')
  assertBalancedWGSL(bakeWGSL(1, 11, 'edge'), 'bakeWGSL')
  const customForm = buildFormWGSL({ profileCount: 12, group: 2, binding: 7, sampler: 'clampEdge' })
  assertBalancedWGSL(customForm, 'buildFormWGSL')
  assert.match(traceWGSL, /@compute\s+@workgroup_size\(64\)/)
  assert.match(paddingWGSL, /@compute\s+@workgroup_size\(64\)/)
  assert.match(mipWGSL, /@compute\s+@workgroup_size\(64\)/)
  assert.match(customForm, /@group\(2\)\s+@binding\(7\)/)
  assert.match(customForm, /clamp\(i32\(floor\(chart\.x \/ 1536\.\)\), 0, 11\)/)
})

test('form-baker is decoupled from metro/profiles.js and cleans up on dispose and device.lost', async () => {
  const defaultAtlas = bakeSections()
  assert.equal(defaultAtlas.profileCount, DEFAULT_PROFILE_TABLE.length)
  assert.equal(defaultAtlas.data.byteLength, 128 * 128 * 4)

  const customProfiles = [
    [3.0, 3.6, 0.25, 0.50],
    [2.4, 3.2, 0.75, 0.125],
  ]
  const customAtlas = bakeSections({ profileTable: customProfiles })
  assert.equal(customAtlas.profileCount, 2)
  // Verify exact header encoding for profile 0 and profile 1
  const p0x = Math.round(65535 * 0.25)
  const p0y = Math.round(65535 * 0.50)
  assert.equal(customAtlas.data[0], p0x >> 8)
  assert.equal(customAtlas.data[1], p0x & 255)
  assert.equal(customAtlas.data[2], p0y >> 8)
  assert.equal(customAtlas.data[3], p0y & 255)

  // Ref-counting & ResourceTracker zero-leak dispose
  const mock = createMockGpuDevice()
  const tracker = new ResourceTracker()
  const bank = { pending: [], bytes: 0 }
  const a = createFormBaker(mock.device, bank, { tracker, profileTable: customProfiles })
  const b = createFormBaker(mock.device, bank, { tracker, profileTable: customProfiles })
  assert.equal(a.view, b.view)
  assert.equal(a.stats().refs, 2)
  assert.equal(mock.textures.size, 1)
  assert.ok(tracker.stats().totalBytes > 0)
  a.dispose()
  assert.equal(mock.textures.size, 1)
  b.dispose()
  assert.equal(mock.textures.size, 0)
  assert.equal(bank.pending.length, 0)
  assert.equal(bank.bytes, 0)
  assert.equal(tracker.stats().totalBytes, 0)

  // Decoupled formTag & stampVehicle
  assert.equal(formTag({}, {}, { id: 'arch.trim' }), 4)
  assert.equal(formTag({}, {}, { id: 'custom.panel' }, { classify: (_o, _m, d) => d.id === 'custom.panel' ? 3 : 0 }), 3)
  assert.equal(formTag({}, {}, { id: 'baixi.trim' }), 0)

  const stream = new Float32Array(3 * 8)
  stream[0] = 0; stream[8] = 0.02; stream[16] = 0.02; stream[18] = 0.02
  const stamped = stampVehicle(stream, 0, {
    attributes: { partKind: { count: 3, array: new Uint8Array([1, 1, 1]) } },
    index: { array: new Uint16Array([0, 1, 2]) },
  })
  assert.equal(stamped, 3)
  assert.equal(stream[4], -1)

  // Device loss cleanup
  const mock2 = createMockGpuDevice()
  const tracker2 = new ResourceTracker()
  const bank2 = { pending: [], bytes: 0 }
  createFormBaker(mock2.device, bank2, { tracker: tracker2 })
  assert.equal(mock2.textures.size, 1)
  mock2.lose()
  await new Promise(r => setImmediate(r))
  assert.equal(mock2.textures.size, 0)
  assert.equal(tracker2.stats().totalBytes, 0)
})

test('createAssetBaker tracks and frees all transient GPU buffers and textures on drain, dispose, and device.lost', async () => {
  const mock = createMockGpuDevice()
  const tracker = new ResourceTracker()
  const engineLike = {
    device: mock.device,
    resources: tracker,
    createShaderModule: (label, code) => mock.device.createShaderModule({ label, code }),
  }

  const baker = createAssetBaker(engineLike, { size: 64, chart: 16, layers: 2, samples: 8, samplesPerStep: 4, budget: 32768 })
  const packet = prepareBake(buildCubeMesh())
  const ticket = baker.enqueue('cube', packet)
  assert.equal(ticket.ready, false)

  await baker.drain()
  assert.equal(ticket.ready, true)
  assert.equal(ticket.progress, 1)
  assert.equal(baker.stats().completed, 1)
  assert.equal(baker.stats().temporaryBytes, 0)
  assert.ok(baker.stats().peakTemporaryBytes > 0)
  assert.equal(mock.buffers.size, 0, 'all transient bake buffers released after completion')
  assert.equal(mock.textures.size, 3, '3 atlas textures remain alive until dispose')

  const adopted = baker.adopt('cached-prop', { layer: 1, chart: 16, thicknessMax: 1.0 })
  assert.equal(adopted.ready, true)
  assert.equal(baker.stats().adopted, 1)

  baker.dispose()
  assert.equal(mock.textures.size, 0, 'all atlas textures released on dispose')
  assert.equal(mock.buffers.size, 0)
  assert.equal(tracker.stats().totalBytes, 0, 'ResourceTracker reports zero bytes after dispose')
  assert.throws(() => baker.step(), /disposed/i)

  // Verify automatic cleanup on device.lost
  const mock2 = createMockGpuDevice()
  const tracker2 = new ResourceTracker()
  const baker2 = createAssetBaker(mock2.device, { tracker: tracker2, size: 64, chart: 16, layers: 2 })
  baker2.enqueue('cube2', packet)
  baker2.step()
  assert.ok(mock2.buffers.size > 0)
  mock2.lose()
  await new Promise(r => setImmediate(r))
  assert.equal(mock2.buffers.size, 0, 'device.lost releases active transient buffers')
  assert.equal(mock2.textures.size, 0, 'device.lost releases atlas textures')
  assert.equal(tracker2.stats().totalBytes, 0)
  assert.equal(baker2.stats().lost, true)
})
