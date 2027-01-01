# `@arcforge2/post`

WebGPU-only post-processing and screen-space lighting stack for ArcForge 2.0.

## Algorithms Preserved

- **ScreenLight (`ScreenLight`, `DepthRange`, `createHorizonShaders`)**: Reverse-Z min/max depth pyramid, half-res rotated-slice GTAO + SSGI diffuse bounce, edge-preserving bilateral upsample, and short-range contact shadows. Accepts an optional injected `gloss` reflection hook (no cross-L3 import).
- **TAA (`Temporal`, `createTemporalWGSL`)**: Full UV motion-vector reprojection (single jitter compensation), Catmull-Rom bicubic history sampling, bounded reversible YCoCg neighborhood variance clamp, and depth-based disocclusion rejection.
- **Bloom (`Bloom`, `createBloomWGSL`)**: Luminance-compressed high-pass filter, spare-channel log-luminance pyramid (`+localStop`), tent downsample/upsample chain, and six-blade aperture diffraction glare.
- **GPU Histogram Auto-Exposure (`Meter`, `collectWGSL`, `reduceWGSL`)**: 64-bin trimmed log2 luminance histogram with center weighting and asymmetric adaptation speed, reduced fully on GPU.
- **Display (`Display`, `createDisplayWGSL`)**:
  - RCAS edge-limited sharpening (`crisp()`).
  - Signed CoC Depth of Field (`focusImage()`, `lensWGSL`) with golden-angle spiral and foreground bleed guard, plus `filmPrint()` grades.
  - Real per-pixel velocity Motion Blur (`shutter()`) with depth rejection.
  - Radial optical compression and chromatic sweep (`rush()`).
  - Refraction/heat distortion warp (`bendMap`).
  - Local exposure adaptation (`+localStop`).
  - 3D `40³` Color LUT (`ColorVolume`) in exposure-compressed coordinates with highlight shoulder chroma preservation.
  - Debug views (`0, 1, 2, 3, 4, 5, 6, 7, 8, 17`) wired cleanly to `DebugInspector`.
- **Generic Tone/Color Helpers (`finish.js`)**: `toneShoulder`, `linearToSRGB`, `srgbToLinear`, `applyExposureAndTone`, `computeLocalStop`, `FINISH_PRESETS`.

## RenderGraph Factories

- `createScreenLightPass(screenLight, opts)`
- `createTemporalPass(temporal, opts)`
- `createDisplayPass(display, opts)`
- `createPostStack(engineOrDevice, format, bank, options)`

All GPU buffers and 3D LUT textures are tracked via `@arcforge2/gpu` `ResourceTracker` with `restore()` and idempotent `dispose()`.
