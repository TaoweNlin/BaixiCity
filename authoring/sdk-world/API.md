# `@arcforge2/sdk-world` API Reference

Tier 1 Headless World Editor SDK for ArcForge 2.0. Pure-JS default geometry kernel with an optional Python/Shapely JSON IR sidecar, zero binary serialization of untrusted Python objects, zero domain hardcoding, and full `@arcforge2/navigation` (`route.wasm`) integration.

> Strictly forbidden from entering any single-HTML game runtime bundle.

## Core Modules

### Geometry Kernels
- `JsGeometryKernel` (default, zero-dependency pure JS):
  - `signedArea`, `ensureWinding`, `polygonBounds`, `polygonCentroid`
  - `pointInPolygon` (with hole support)
  - `clipPolygon` (Sutherland-Hodgman)
  - `insetPolygon` (miter-clamped polygon offset)
  - `aabbOverlap`, `obbCorners`, `obbClearance`, `obbOverlap` (2D SAT)
  - `subdivideParcel`, `generateRoadRibbon`
  - `sliceBuildingShell`: orthogonal scanline slicing for solid buildings + **doorway wall slicing for `walkIn: true` shops** (shared opening intervals, lintel headers, interior floor slab).
- `PythonShapelySidecarKernel` (optional): speaks validated `schemas/world-ir.schema.json` over JSON stdin/stdout. Gracefully reports `isAvailable()` and delegates cleanly when unavailable.

### Deterministic Binaries (`src/binaries.js`)
- `encodeColbin(boxes)` / `decodeColbin(bytes)`: `AF2C` format with SHA-256 payload checksum prefix.
- `encodeNavbin(survey)` / `decodeNavbin(bytes)`: `AF2N` format directly compatible with `@arcforge2/navigation` `createDirectionsRouter()`.
- `loadRouteWasmBytes()`: loads `@arcforge2/wasm/kernels/route.wasm`.

### Compiler, Incremental DAG & Locks (`src/compiler.js`)
- `generateDistrictFromIntent(intent, opts?)`
- `createWorldProject(spec)`
- `sampleTerrainHeight(terrain, x, z)`
- `compileTrafficLanes(world)`
- `partitionStreamingSectors(world, opts?)`
- `compileCollision(world, kernel?)`
- `compileNavigation(world, collision, { verifyRoutes?, wasmBytes? })`
- `buildBakeManifest(world, sectorPack, hashes)`
- `createWorldBuildDag(opts?)` / `compileWorld(world, opts?)`
- `regenerateWorld(baseWorld, nextWorld)` (strictly protects `locks[]` and replays `overrides`)
- `queryWorld(world, filter?)`

### CLI (`src/cli.js` / `@arcforge2/sdk-world/cli`)
Exports `runWorldCli(argv)` and runs standalone via `node authoring/sdk-world/src/cli.js`:
- `init`, `patch`, `query`, `lock`, `unlock`, `regen`, `compile`, `diff`, `rollback`, `validate`
- Always pass `--json` for machine-readable `{ ok, command, data, warnings, errors }` envelopes.

## Schemas
- `schemas/world.schema.json`
- `schemas/world-ir.schema.json`
- `schemas/chunk-manifest.schema.json`
