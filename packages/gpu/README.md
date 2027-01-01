# `@arcforge2/gpu`

WebGPU-only hardware abstraction layer for ArcForge 2.0. Zero WebGL2 fallback, zero business coupling.

## Modules

- `EngineDevice` / `openDevice` — capability negotiation (optional `indirect-first-instance`, optional `timestamp-query`, `maxStorageBuffersInVertexStage >= 4` check, software fallback rejection), `uncapturederror` capture, generation-guarded `device.lost` recovery preserving `scene`/`camera`/`options` references, idempotent `dispose()`.
- `ResourceTracker` — scoped GPU resource tracking (`buffer`, `texture`, `target`, `bindGroup`, `pipeline`, `querySet`) with byte totals, `releaseScope(scope)`, `stats()` (`leakedOnLastReset`), and `disposeAll()`.
- `FrameTimer` — 4-slot async timestamp-query ring buffer; returns `null` when unsupported (never fabricates timing).
- `PipelineCache` — key-based render/compute pipeline deduplication with async warming and synchronous fallback.
- `Targets` — G-buffer (`rgba8unorm`, `rgba8unorm`, `rgba16float`, `rg16float`) + Reverse-Z `depth32float` + `direct` / `indirect` / `main`, registered in the `'transient'` scope.
- `TextureBank` — uploads Three.js-style `Texture` objects, raw `{ width, height, data }` typed arrays, or `ImageBitmap` with GPU mip generation and full `dispose()`.
- `abi.js` — exact 256-float WGSL `View` struct layout (`viewHeader`, `surfaceHeader`, `shelterWGSL`, `clipUV`, `unproject`) and typed `FrameUniformWriter`.
- `shader.js` & `buffers.js` — shader module diagnostics and WebGPU helper functions (`fixed`, `upload`, `set`, `passColor`, `passDepth`, `dispatch`, `screenVtx`, `triangle`, `kernel`, `tex`).

## Test

```bash
node --test tests/*.test.js
```
