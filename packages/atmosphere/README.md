# `@arcforge2/atmosphere`

WebGPU-only compute sky, atmospheric scattering, 3D volumetric clouds, cloud shadow map, GGX prefiltered IBL, logarithmic froxel volumetric air, analytic light-shaft cones, world-space precipitation, and generic `WeatherController`.

## Key Features
- **Compute Sky & Scattering (`createSky`)**: Precomputed optical transmittance LUT, Rayleigh/Mie/Ozone sky-view panorama, night moon/stars, periodic 3D Worley/fBM cloud noise volume, horizon storm banks, interleaved cloud ray-marching, cloud shadow map + penumbra filter, GGX prefiltered specular mip chain, and Lambertian diffuse irradiance. Zero Three.js dependency.
- **Generic `WeatherController`**: Continuous day/dusk/night solar curve and smooth weather preset transitions (`clear`, `overcast`, `drizzle`, `storm`) driving `WeatherState` with zero city constants.
- **Froxel Volumetric `Air`**: Camera-aligned logarithmic 3D scattering volume with shadow-cascade & cloud-shadow integration, local light scattering, and closed-form analytic elliptic light cones (`conesWGSL`).
- **World-Space `Precipitation`**: Rain streaks with roof shelter heightfield culling, umbrella masking, and concentric ground splash ripples + crowns.
- **RenderGraph Integration**: `createSkyPass`, `createRainPass`, and `createAirVolumePass`.
- **Zero-Leak Lifecycle**: All GPU textures and buffers are registered with `@arcforge2/gpu` `ResourceTracker` and cleanly released on `resize()` / `dispose()`.
