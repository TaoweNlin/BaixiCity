# `@arcforge2/lighting`

WebGPU-only lighting, shadow cascades, tiled local lights, GGX LTC area emitters, parameterized `SolarMap`, `SkyTransfer`, toroidal `Irradiance` GI probe cache, pure stackless BVH `flatten()`, and articulated foot contact AO.

## Key Features
- **3-Cascade CSM & PCSS Penumbra**: `shadowDomain` and `aperture` WGSL with orthographic 6-face margin blending and screen-space `localVisibility`.
- **Tiled Local Lights**: 16×16 pixel tile culling compute shader supporting up to 768 lights (isotropic point, cutoff lantern, dipped beam, rectangular LTC area emitter, narrow bar).
- **Deterministic GGX LTC**: Runtime-generated 64×64×2 `rgba16float` cosine-inverse & split-Fresnel lookup table (`ltcFit`, `makeLTC`).
- **Parameterized `SolarMap` & `SkyTransfer`**: Static world shadow projection and multi-elevation sky-openness/bent-normal baking driven by `WorldDataProvider.getSolarProjection()` and `getOccluderRoots()`.
- **Toroidal `Irradiance` GI Probes**: Full 32-ray antipodal Fibonacci probe cache with 3-level regional `WorldLattice`, stackless BVH (`flatten()`), and weather-shift compensation.
- **Pluggable Chunks**: Inject optional foliage translucency (`foliageLighting`), ground exposure (`groundFieldWGSL`), and cloud shadow (`sunColumnsWGSL`) without importing sibling Level 3 packages.
- **RenderGraph Integration**: `createSolarMapPass`, `createShadowCascadePass`, `createDirectLightingPass`, `createIrradiancePass`, and `createContactShadowPass`.
- **Zero-Leak Lifecycle**: Every GPU buffer/texture is registered with `@arcforge2/gpu` `ResourceTracker` and cleanly released on `resize()` / `dispose()`.
