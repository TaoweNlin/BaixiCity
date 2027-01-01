# `@arcforge2/water`

WebGPU-only optical water surface shader, parameterized planar reflections (`WaterPlane`), hierarchical Reverse-Z SSR with virtual-image temporal reprojection (`Gloss`), and local panoramic radiance probe cache (`createRadiance`).

## Capabilities

- **Optical Water Surface (`createWaterSurfaceWGSL`, `selectWater`)**
  - Six-band deep-water dispersion swell with screen-space derivative filtering (`waves.js`).
  - Wind slicks, gust modulation, capillary normal ripples, and GGX `alpha²` roughness reconstruction.
  - Refracted seabed parallax via Snell's law and Beer-Lambert optical column absorption.
  - Dual-field sunlight caustics, wash/shoal/breaker/pier contact foam, and narrow solar capillary sparkle.
  - Optional true-depth bathymetry hook (`bathymetryHook`) and parameterized `hydrograph` / `surveyLayout` (no hardcoded city coordinates).
  - Accepts optional WGSL chunks (`tiled`, `lightFunctions`, `vectorTools`) via parameters so it never imports other Level 3 packages.
- **Planar Reflections (`WaterPlane`, `reverseView`, `mirrorCoordinates`)**
  - Reads `WaterPlaneSpec[]` from `WorldDataProvider.getWaterPlanes()`, including parameterized `isLongViewEstuary` blending.
  - Supports rear-view mirror projection via `reverseView()`.
  - Tracks uniform buffers in `@arcforge2/gpu` `ResourceTracker` with `restore()` and idempotent `dispose()`.
- **Local Radiance Probe Cache (`createRadiance`, `radianceWGSL`)**
  - 4-layer panoramic HDR radiance + 4-layer hit-plane `2d-array` cache with progressive ray slicing and observation reprojection.
  - Parallax-corrected specular lookup linkable at arbitrary bind group/binding slots.
  - Domain-free `staticWorld()` / `flatten()` BVH flattener included (overridable via options).
- **Hierarchical SSR (`Gloss`, `createReflectionShaders`, `traceSource`)**
  - Reverse-Z interval ray walk over the depth range pyramid.
  - Virtual-image temporal reprojection, anisotropic grazing blur, and energy-conserving planar water replacement.
- **RenderGraph Integration**
  - `createWaterPlanePass(waterPlane, opts)`
  - `createRadiancePass(radiance, opts)`
  - `createReflectionsPass(gloss, opts)`
