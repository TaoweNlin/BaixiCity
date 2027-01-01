# Irradiance Probe Cache (`@arcforge2/lighting/irradiance`)

World-aligned toroidal irradiance probe cache with multi-scale regional diffuse strata and stackless BVH ray tracing.

## Modules
- `shared.js`: 32-direction antipodal Fibonacci ray table, `Config` & `Probe` WGSL structs.
- `lattice.js`: Near-field toroidal probe grid with coprime golden-ratio refresh stride, striped warm-up, and urgent lamp relight budgets.
- `strata.js`: 3-level regional `WorldLattice` (`street`, `district`, `world`) with parameterized `originXZ`/`spanXZ`.
- `world.js`: Scene proxy extractor (`staticWorld`) and pure stackless BVH builder (`flatten`).
- `trace.js`: Compute shader tracing 32 rays per probe with single-bounce Lambertian transport, sky irradiance, CSM/BVH solar visibility, and blocker tangent planes.
- `regional.js`: Regional coarse diffuse probe shader parameterized by `originXZ`/`spanXZ` and optional ground cutout.
- `interpolate.js`: Trilinear/tetrahedral multi-scale blending with wall/ceiling veto planes and weather-shift compensation.
- `gather.js`: Half-resolution screen-space probe gather pass with signed-axis weighting and Reverse-Z depth rejection.
- `index.js`: `createIrradiance(device, options)` lifecycle factory integrated with `@arcforge2/gpu` `ResourceTracker`.
