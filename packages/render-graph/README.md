# `@arcforge2/render-graph`

Declarative WebGPU render graph DAG for ArcForge 2.0.

## Modules

- `RenderGraph` — declarative `reads` / `writes` / `creates` resource handles, `sideEffect` retention, deterministic Kahn's topological sort (registration order breaks ties), cycle detection with descriptive cycle paths, and dead-pass culling.
- `TransientPool` — lifetime interval analysis and physical texture aliasing/reuse across non-overlapping passes, tracked in `ResourceTracker` under `'transient'` scope.
- `FrameState` — decoupled camera/time/grade/weather/lens uniform state (zero `cam.userData.bx*` or game imports) packing exact Reverse-Z, TAA Halton(2,3) jitter, CSM shadow matrices, previous-frame motion matrix, and capsule pressure into `@arcforge2/gpu`'s `FrameUniformWriter` (`256 f32`).
- `DebugInspector` — inspects any logical resource handle produced by the graph, lists debug view modes (`0, 1..8, 17`), and exposes active/culled pass and pooling statistics.
- `registerDefaultPipeline` — pluggable 19-step pass scaffold matching 17.0 execution order.

## Test

```bash
node --test tests/*.test.js
```
