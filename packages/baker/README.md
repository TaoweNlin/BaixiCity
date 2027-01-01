# `@arcforge2/baker`

WebGPU progressive BVH asset baker, triangle chart layout, dilation/mip filters, and decoupled profile form baker for ArcForge 2.0.

## Capabilities

- **SAH BVH Preparation (`prepareBake` & `createBakePreparer`)** — Binned Surface Area Heuristic BVH with preorder escape links, area-weighted normal fallback, Gram-Schmidt tangent generation, and canonical mirrored UV tangents. `createBakePreparer` runs the freestanding 4-lane SIMD `bake-tree.wasm` kernel and produces byte-identical packets safe to transfer across Workers.
- **Progressive GPU Asset Baker (`createAssetBaker`)** — Manages a 3-map `rgba8unorm` `2d-array` atlas (`surface`, `visibility`, `bounce`) with full mip chains, progressive ray-traced sampling (`traceWGSL`), hypotenuse-aware triangle chart dilation (`paddingWGSL`), and coverage-weighted tail mip filtering (`mipWGSL`).
- **Chart Layout & Shader Sampling (`chartLayout`, `chartVertex`, `bakeWGSL`)** — Computes disjoint padded triangle chart coordinates and emits WGSL helpers for clamped mip sampling and bent-normal relighting.
- **Decoupled Form Baker (`bakeSections`, `createFormBaker`, `buildFormWGSL`)** — Bakes extruded cross-sections (normal, sky visibility, signed curvature, thickness) and encodes bay aperture headers from an injected `profileTable` (falling back to clean generic `DEFAULT_PROFILE_TABLE`). Zero external business-domain imports.

## Usage

```js
import { readFile } from 'node:fs/promises'
import { createBakePreparer, bakeSections, chartLayout } from '@arcforge2/baker'

const preparer = await createBakePreparer(await readFile('packages/wasm/kernels/bake-tree.wasm'))
const packet = preparer.prepareBake(lowMesh, highMesh)
console.log('BVH nodes:', packet.nodes[3], 'depth:', packet.depth)
preparer.dispose()

const atlas = bakeSections({
  profileTable: [
    [3.0, 3.6, 0.04, 0.09],
    [2.6, 3.4, 0.12, 0.15],
  ],
})
console.log('Form atlas:', atlas.width, 'x', atlas.height, 'profiles:', atlas.profileCount)
console.log('Chart layout:', chartLayout(512, 16))
```

## Lifecycle & `ResourceTracker`

Both `createAssetBaker` and `createFormBaker` accept either an `EngineDevice` (preferred) or a raw `GPUDevice` with an optional `tracker` option. All atlas textures and transient bake buffers are tracked and deterministically released on `invalidate()`, `dispose()`, and `device.lost`.
