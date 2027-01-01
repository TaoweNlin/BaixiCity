# ArcForge2 Blank WebGPU Example

Minimal offline single-HTML WebGPU example built with `@arcforge2/core`, `@arcforge2/gpu`, and `@arcforge2/render-graph`.

- Uses `openDevice()` with optional `indirect-first-instance` and `timestamp-query` profiling (`FrameTimer`).
- Renders a procedural WGSL shader pass through a declarative `RenderGraph`.
- Uses `FixedClock` and `Scope` for deterministic stepping and clean disposal.
- Handles viewport resize, `device.lost` recovery (`restore()`), and displays a clear error banner when WebGPU is unavailable.
- Zero WebGL2 fallback, zero CDN/external network requests.

## Build

```bash
node ../../packages/cli/bin/arcforge2.mjs build . --gzip
node ../../packages/cli/bin/arcforge2.mjs build . --lzma
```
