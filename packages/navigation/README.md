# `@arcforge2/navigation`

ArcForge 2.0 Level 3 navigation subsystem with zero hardcoded city names or seeds:

- **`buildSurveyFromWorld(spec)`**: Generic data-driven raster walkmap survey builder (roads, sidewalks, trails, cutouts, bridges, platforms, crosswalks, rotated obstacles).
- **`createDirectionsRouter({ wasmBytes, survey, ... })`**: Bounded 8-neighbor A* grid router backed by `@arcforge2/wasm` (`route.wasm`, zero imports, automatic `memory.grow()` view rebinding). Supports explicit `seed`/`seeds`, auto largest-component pruning, or `pruneComponents: false`, corridor-constrained path smoothing, and `dispose()`.
- **`createRoadNetwork(plan)`**: Sparse road Dijkstra router with binary min-heap, continuous mid-segment snapping, curved-road knot expansion, configurable `edgeCost`, and optional gateway handoff to a local `DirectionsRouter`.
- **`createWorkerRouter(...)`**: Inline script worker integration via `@arcforge2/workers` (`WorkerPool`) with deterministic main-thread fallback and `dispose()`.

## Quick Example

```js
import fs from 'node:fs';
import { buildSurveyFromWorld, createDirectionsRouter } from '@arcforge2/navigation';

const wasmBytes = fs.readFileSync('packages/wasm/kernels/route.wasm');
const survey = buildSurveyFromWorld({
  bounds: { minX: -20, minZ: -20, maxX: 20, maxZ: 20 },
  unit: 1,
  obstacles: [{ x: 0, z: 0, w: 2, d: 14, h: 2 }],
});
const router = await createDirectionsRouter({ wasmBytes, survey });
const route = router.solve({ x: -10, z: 0 }, { x: 10, z: 0 }, 'free');
router.dispose();
```
