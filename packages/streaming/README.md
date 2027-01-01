# `@arcforge2/streaming`

ArcForge 2.0 Level 3 WebGPU streaming, GPU culling, LOD, Hi-Z occlusion, toroidal ground clipmap, asset atlas pool, and generic sector streamer.

## Honest Capability Matrix

| Capability | Status | Notes |
| --- | :---: | --- |
| `SceneStreams` (GPU compute frustum/LOD culling, Render Bundle reuse, `drawIndexedIndirect`) | **已完整实现** | Includes clean non-indirect `drawIndexed(..., firstInstance=0)` fallback when `engineDevice.capabilities.hasIndirectFirstInstance === false`. |
| `DepthRange` (Reverse-Z Hi-Z min/max pyramid) | **已完整实现** | Odd-edge conservative overlap, `rg32float` mip chain tracked via `ResourceTracker`. |
| `GroundPages` (4-LOD toroidal clipmap) | **已完整实现** | 128×128 interior + 2 px gutter, 7×7 toroidal ring per LOD, injected `flatten` / `queryLocal` callbacks (zero reverse imports). |
| `SurfacePages` (16-layer asset atlas pool) | **已完整实现** | Default `layers = 16`, progressive GPU baker scheduling, LRU eviction, `@arcforge2/workers` `WorkerPool`, configurable IndexedDB `cacheNamespace` (default `'arcforge2.surface-pages.1'`), reuses `CornerRelay` from `@arcforge2/compiler`. |
| `SectorStreamer` (frustum + distance + hysteresis LOD) | **已完整实现** | Predictive `Approach` generator stepping + smooth cross-fade bands, optional SIMD `pack.visibility` kernel, zero domain hardcoding. |
| General arbitrary-texture **Sparse Virtual Texturing (SVT) with GPU Mip Feedback** | **未来规划** | **NOT implemented.** `SurfacePages` is a fixed-layer asset atlas pool and `GroundPages` is a 4-LOD toroidal clipmap. |

## Layering & Zero Coupling

- Depends only on Level 0–2 packages (`@arcforge2/types`, `@arcforge2/gpu`, `@arcforge2/workers`, `@arcforge2/wasm`, `@arcforge2/compiler`, `@arcforge2/baker`) and `three`.
- Zero imports from sibling Level 3 packages (`materials`, `lighting`, `atmosphere`, `water`, `post`). When no procedural surface library is injected into `SurfacePages`, it creates a neutral 1×1 `rgba8unorm` `2d-array` fallback tracked by `ResourceTracker`.
- Zero WebGL2 fallback paths. Zero domain strings or hardcoded world coordinates.
- Deterministic `dispose()` releases all buffers, textures, `CornerRelay`, `AssetBaker`, and owned `WorkerPool` via `ResourceTracker`.

## Usage

See [examples/minimal.js](./examples/minimal.js) for a complete runnable setup using `PageRing`, `computePyramidShape`, `planBatches`, `resolveDirectDraw`, `SectorStreamer`, and `PageCache`.

## Tests

```powershell
node --test packages/streaming/tests/*.test.js
```
