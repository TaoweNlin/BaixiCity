# `@arcforge2/compiler`

Offline and runtime geometry compiler for ArcForge 2.0 (WebGPU-only, zero business coupling).

## Capabilities

- **QEM Mesh Simplification (`createMeshCompiler`)** — Backed by the freestanding C++17 `mesh-compiler.wasm` SIMD kernel. Supports multi-LOD ratio targets, plane-distance `error` and `maxOffset` caps, vertex locks, UV/normal/material seam preservation, deterministic outputs, and full source-vertex / source-face remapping.
- **TBN & Cage Frame Generation (`computeFrames` / built into `compile`)** — Generates orthonormal tangent frames with handedness (`±1`), smooth normals where missing, and outward projection cage coordinates using 4-wide SIMD lanes.
- **Point-Normal Triangle Subdivision (`subdivision`)** — Altitude-limited midpoint refinement that keeps locked rims and split charts strictly linear.
- **Creased Catmull-Clark Subdivision (`createCreasedSubdivider`)** — Instance-scoped tensor-grid subdivision backed by the freestanding `stream.wasm` `subd` SIMD kernel, supporting open and closed loops with fractional column/band crease weights and `buildRoundedCage()`.
- **GPU Corner Relay (`CornerRelay` / `relayWGSL`)** — Compute shader that expands packed vertex buffers to attach duplicated UV/bake chart corners on device without CPU readback.

## Usage

```js
import { readFile } from 'node:fs/promises'
import { createMeshCompiler, createCreasedSubdivider } from '@arcforge2/compiler'

const compilerWasm = await readFile('packages/wasm/kernels/mesh-compiler.wasm')
const compiler = await createMeshCompiler(compilerWasm)

const result = compiler.compile({ positions, indices, uv }, {
  ratios: [1, 0.7, 0.4],
  error: 0.01,
  cage: 0.004,
})
console.log(result.stats)
compiler.dispose()
```

All factories also accept a `WasmRuntime` instance (with `'mesh-compiler'` or `'stream'` loaded) or a `WasmKernelHandle`. Returned TypedArrays are detached from WebAssembly memory and safe to transfer to Workers.

## Lifecycle

Call `dispose()` on compilers, subdividers, and `CornerRelay` instances when finished. Calling methods after `dispose()` throws deterministically. `CornerRelay` integrates with `EngineDevice.resources` (`ResourceTracker`) to guarantee transient buffer cleanup on completion, error, or disposal.
