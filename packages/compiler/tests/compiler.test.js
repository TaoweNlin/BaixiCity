import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWasmRuntime } from '@arcforge2/wasm'
import { ResourceTracker } from '@arcforge2/gpu'
import {
  createMeshCompiler,
  subdivision,
  createCreasedSubdivider,
  CornerRelay,
  relayWGSL,
} from '../src/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const wasmDir = resolve(here, '../../wasm/kernels')
const compilerWasmBytes = await readFile(resolve(wasmDir, 'mesh-compiler.wasm'))
const streamWasmBytes = await readFile(resolve(wasmDir, 'stream.wasm'))

function buildCurvedGrid(cols, rows) {
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3)
  const uv = new Float32Array((cols + 1) * (rows + 1) * 2)
  const indices = new Uint32Array(cols * rows * 6)
  for (let z = 0; z <= rows; z++) {
    for (let x = 0; x <= cols; x++) {
      const i = z * (cols + 1) + x
      const u = x / cols
      const v = z / rows
      positions[i * 3] = (u - 0.5) * 4
      positions[i * 3 + 1] = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.2
      positions[i * 3 + 2] = (v - 0.5) * 4
      uv[i * 2] = u
      uv[i * 2 + 1] = v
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
  return { positions, uv, indices }
}

function buildFlatGrid(cols, rows) {
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3)
  const uv = new Float32Array((cols + 1) * (rows + 1) * 2)
  const indices = new Uint32Array(cols * rows * 6)
  for (let z = 0; z <= rows; z++) {
    for (let x = 0; x <= cols; x++) {
      const i = z * (cols + 1) + x
      positions[i * 3] = x * 0.5
      positions[i * 3 + 1] = 0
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
  return { positions, uv, indices }
}

function assertValidFrames(level) {
  const n = level.positions.length / 3
  assert.equal(level.normals.length, n * 3)
  assert.equal(level.tangents.length, n * 4)
  assert.equal(level.cage.length, n * 3)
  for (let i = 0; i < n; i++) {
    const nx = level.normals[i * 3]
    const ny = level.normals[i * 3 + 1]
    const nz = level.normals[i * 3 + 2]
    const nLen = Math.hypot(nx, ny, nz)
    assert.ok(Number.isFinite(nLen) && Math.abs(nLen - 1) < 1e-4, `unit normal at ${i}: ${nLen}`)

    const tx = level.tangents[i * 4]
    const ty = level.tangents[i * 4 + 1]
    const tz = level.tangents[i * 4 + 2]
    const tw = level.tangents[i * 4 + 3]
    const tLen = Math.hypot(tx, ty, tz)
    assert.ok(Number.isFinite(tLen) && Math.abs(tLen - 1) < 1e-4, `unit tangent at ${i}: ${tLen}`)
    assert.ok(tw === 1 || tw === -1, `valid handedness at ${i}: ${tw}`)
    const ortho = Math.abs(nx * tx + ny * ty + nz * tz)
    assert.ok(ortho < 1e-4, `tangent orthogonal to normal at ${i}: ${ortho}`)

    for (let d = 0; d < 3; d++) {
      assert.ok(Number.isFinite(level.cage[i * 3 + d]), `finite cage at ${i}.${d}`)
    }
  }
}

function createMockGpuDevice() {
  const buffers = new Set()
  const dispatches = []
  let submitted = 0
  const makeBuffer = desc => {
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
  }
  const device = {
    createBuffer: makeBuffer,
    createShaderModule: ({ label, code }) => ({ label, code }),
    createComputePipeline: desc => ({
      label: desc.label,
      getBindGroupLayout: () => ({}),
    }),
    createBindGroup: desc => ({ entries: desc.entries }),
    createCommandEncoder: () => ({
      copyBufferToBuffer: () => {},
      beginComputePass: () => ({
        setPipeline: () => {},
        setBindGroup: () => {},
        dispatchWorkgroups: (x, y = 1, z = 1) => dispatches.push([x, y, z]),
        end: () => {},
      }),
      finish: () => ({}),
    }),
    queue: {
      submit: () => { submitted++ },
    },
  }
  return { device, buffers, dispatches, getSubmitted: () => submitted }
}

test('QEM mesh simplification via WasmRuntime produces deterministic reduced LODs and valid stats', async () => {
  const runtime = createWasmRuntime()
  await runtime.load({ id: 'mesh-compiler', bytes: compilerWasmBytes })

  const compiler = await createMeshCompiler(runtime)
  const mesh = buildFlatGrid(10, 10)
  const opts = { ratios: [1, 0.7, 0.4], error: 0.05, maxOffset: 2.0, cage: 0.02 }
  const a = compiler.compile(mesh, opts)
  const b = compiler.compile(mesh, opts)

  assert.equal(a.stats.simd, true)
  assert.equal(a.stats.inputTriangles, 200)
  assert.equal(a.levels.length, 3)
  assert.ok(a.levels[1].triangles < a.levels[0].triangles, 'LOD1 must reduce triangles')
  assert.ok(a.levels[2].triangles <= a.levels[1].triangles, 'LOD2 must not exceed LOD1')
  assert.equal(a.stats.outputTriangles, a.levels[2].triangles)
  assert.ok(a.stats.maxError <= 0.05 + 1e-6)
  assert.ok(a.stats.elapsedMs >= 0)
  assert.ok(a.stats.collapses > 0)

  // Deterministic byte-for-byte output across runs
  for (let i = 0; i < a.levels.length; i++) {
    assert.deepEqual(a.levels[i].positions, b.levels[i].positions)
    assert.deepEqual(a.levels[i].indices, b.levels[i].indices)
    assert.deepEqual(a.levels[i].normals, b.levels[i].normals)
    assert.deepEqual(a.levels[i].tangents, b.levels[i].tangents)
    assert.deepEqual(a.levels[i].cage, b.levels[i].cage)
    assertValidFrames(a.levels[i])
  }

  // Cage offset matches configured distance along normal
  const top = a.levels[0]
  for (let v = 0; v < top.positions.length / 3; v++) {
    const dx = top.cage[v * 3] - top.positions[v * 3]
    const dy = top.cage[v * 3 + 1] - top.positions[v * 3 + 1]
    const dz = top.cage[v * 3 + 2] - top.positions[v * 3 + 2]
    assert.ok(Math.abs(Math.hypot(dx, dy, dz) - 0.02) < 1e-4)
  }

  compiler.dispose()
  assert.throws(() => compiler.compile(mesh), /disposed/i)
  runtime.dispose()
})

test('vertex locks protect locked vertices during QEM simplification', async () => {
  const compiler = await createMeshCompiler(compilerWasmBytes)
  const mesh = buildFlatGrid(6, 6)
  const n = mesh.positions.length / 3
  mesh.locks = new Uint8Array(n).fill(1)
  const res = compiler.compile(mesh, { ratios: [1, 0.5], error: 1, maxOffset: 10 })
  assert.equal(res.stats.protected, n)
  assert.equal(res.levels[1].triangles, res.levels[0].triangles)
  assert.equal(res.stats.collapses, 0)
  compiler.dispose()
})

test('computeFrames generates valid TBN and cage frames from raw wasm bytes', async () => {
  const compiler = await createMeshCompiler(compilerWasmBytes)
  const mesh = buildCurvedGrid(6, 6)
  const frames = compiler.computeFrames(mesh, 0.05)
  const level = { ...mesh, ...frames }
  assertValidFrames(level)
  compiler.dispose()
})

test('point-normal subdivision refines triangles 4x and keeps locked rims linear', async () => {
  const compiler = await createMeshCompiler(compilerWasmBytes)
  const mesh = buildCurvedGrid(4, 4)
  const res = compiler.compile(mesh, { ratios: [1], subdivide: 1, cage: 0.02, maxBulge: 0.05 })
  assert.equal(res.high.triangles, res.levels[0].triangles * 4)
  assertValidFrames(res.high)

  const locked = { ...res.levels[0], locks: new Uint8Array(res.levels[0].positions.length / 3).fill(1) }
  const linearHigh = subdivision(locked, 0.05)
  assert.equal(linearHigh.maxOffset, 0)
  assert.equal(linearHigh.triangles, locked.triangles * 4)
  compiler.dispose()
})

test('creased Catmull-Clark subdivision via stream.wasm handles open/closed cages and creases', async () => {
  const runtime = createWasmRuntime()
  await runtime.load({ id: 'stream', bytes: streamWasmBytes })
  const subdivider = await createCreasedSubdivider(runtime)

  const rows = [
    [[-1, 0, -1], [0, 0, -1], [1, 0, -1]],
    [[-1, 0,  0], [0, 1,  0], [1, 0,  0]],
    [[-1, 0,  1], [0, 0,  1], [1, 0,  1]],
  ]
  const smooth = subdivider.subdivide(rows, { levels: 2, columns: [0, 0, 0], bands: [0, 0, 0] })
  const creased = subdivider.subdivide(rows, { levels: 2, columns: [0, 1, 0], bands: [0, 1, 0] })

  assert.equal(smooth.length, 9)
  assert.equal(smooth[0].length, 9)
  // Smooth center pulls down toward neighbors; full double-crease pins center at y=1
  assert.ok(smooth[4][4][1] < 0.99, `expected smoothed center < 0.99, got ${smooth[4][4][1]}`)
  assert.ok(Math.abs(creased[4][4][1] - 1.0) < 1e-5, `expected pinned center ~1.0, got ${creased[4][4][1]}`)

  // Closed rounded cage loop
  const cage = subdivider.buildRoundedCage(2.0, 1.2, 1.5, { levels: 2 })
  assert.equal(cage.length, 13)
  assert.equal(cage[0].length, 33) // 8*4 + 1 seam repeat
  assert.deepEqual(cage[0][0], cage[0][32])

  // Deterministic stats & errors
  assert.equal(subdivider.stats().cages, 3)
  assert.throws(() => subdivider.subdivide(rows, { columns: [1.5, 0, 0] }), /\[0, 1\]/)
  subdivider.dispose()
  assert.throws(() => subdivider.subdivide(rows), /disposed/i)
  runtime.dispose()
})

test('mesh compiler validates inputs and rejects invalid parameters', async () => {
  const compiler = await createMeshCompiler(compilerWasmBytes)
  assert.throws(() => compiler.compile({ positions: new Float32Array([0, 0, 0]) }), /size/)
  assert.throws(() => compiler.compile({ positions: new Float32Array([0, NaN, 0, 1, 0, 0, 0, 1, 0]) }), /nonfinite/)
  assert.throws(() => compiler.compile({ positions: new Float32Array(9), indices: new Uint32Array([0, 1, 9]) }), /bounds/)
  assert.throws(() => compiler.compile(buildFlatGrid(2, 2), { ratios: [0.5, 0.8] }), /decrease/)
  compiler.dispose()
})

test('CornerRelay WGSL sanity and ResourceTracker zero-leak dispose', () => {
  assert.match(relayWGSL, /@compute\s+@workgroup_size\(64\)/)
  assert.match(relayWGSL, /fn work\b/)
  assert.ok(!/baixi|coachwork|Qinglan/i.test(relayWGSL))

  const mock = createMockGpuDevice()
  const tracker = new ResourceTracker()
  const relay = new CornerRelay(mock.device, { tracker })
  const sourceVb = mock.device.createBuffer({ label: 'src', size: 32 * 10, usage: 0x20 })
  const outVb = relay.build({ vb: sourceVb, vertices: 10, channels: 2 }, new Uint32Array([0, 2, 5]))
  assert.equal(mock.dispatches.length, 1)
  assert.equal(mock.getSubmitted(), 1)
  assert.equal(relay.stats().jobs, 1)
  assert.equal(outVb.size, 13 * (32 + 8))

  // Transient alias & config buffers are already freed after submit
  assert.equal(tracker.stats().totalBytes, outVb.size)
  relay.dispose()
  assert.equal(tracker.stats().totalBytes, 0)
  sourceVb.destroy()
  assert.equal(mock.buffers.size, 0)
  assert.throws(() => relay.build({ vb: sourceVb, vertices: 10, channels: 0 }, new Uint32Array([0])), /disposed/i)
})
