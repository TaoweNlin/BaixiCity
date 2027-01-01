# `@arcforge2/vfx`

WebGPU-only VFX runtime package (Level 4) for **ArcForge 2.0**.

## Contents

- **NativeEffects (`src/effects/*`)** — GPU instanced particle ring, continuous 3-rail ribbon stream, curl wind field, skeleton/skin envelope samplers, traversal emitters, and heat-distortion output (`t.distortion`, `rg16float`).
- **TyreSpray (`src/spray/*`)** — Wet-road water film, shoulder sheets, mist plumes, and ballistic spray streaks driven by fixed 96 Hz chassis history rings and parameterized axle tables (`DEFAULT_AXLE_SPECS`).
- **Arc / Beam / Clash Helpers (`src/fx/*`)** — Analytical gesture arc planes (`createArcLibrary`, `pointAt`), 3-layer instanced beam buffer builder (`Beams`, `burst`), and screen-aligned telegraph/clash metrics & 2D helpers (`computeSignalMetrics`, `computeClashMetrics`, `drawSignal`, `drawClash`).
- **Legacy FX → Pure WebGPU WGSL Ports (`src/combat/*`)**
  - `CombatParticles` (`particles.wgsl.js`, `particles.js`): All **10** analytical particle types (`0 spark`, `1 metal-chip`, `2 pin-light`, `3 glint`, `4 smoke`, `5 flash-blade`, `6 ground-ring`, `7 air-ring`, `8 hot-core`, `9 afterimage`), closed-form exponential drag + ground bounce, depth-softened rendering, and optional compute `ForceFieldConfig` updater.
  - `SlashTrail` (`trail.wgsl.js`, `trail.js`): Dual-layer analytical slash trail (sweep-plane broad band + camera-facing crisp filament) plus deterministic instanced spark motes.
  - `SkinWake` (`skin-wake.wgsl.js`, `skin-wake.js`): Time-keyed `SkinHistory` ring buffer with bone matrix interpolation, silhouette atlas capture pass, and HDR composite pass.
  - `Footfalls` (`steps.wgsl.js`, `steps.js`): World-space contact dust puffs with Reverse-Z soft depth fade.
- **Data-Driven Descriptors (`src/descriptors.js`)** — `EmitterConfig`, `TrailConfig`, `ForceFieldConfig`, `VfxTimelineTrack`, curve evaluator, force-field sampler, and structured descriptor validation ready for Wave 2C-2 `sdk-vfx`.
- **RenderGraph PassNodes (`src/passes.js`)** — `createNativeEffectsPass`, `createTyreSprayPass`, `createCombatParticlesPass`, `createSlashTrailPass`, `createSkinWakePass`, `createFootfallsPass`, and `createVfxStack`.

## Lifecycle & Safety Guarantees

- **WebGPU-only / Zero GLSL**: All shaders are native WGSL using `@arcforge2/gpu` `viewHeader` (252-float Reverse-Z `View` ABI). Zero WebGL2 or legacy GLSL code.
- **Zero-leak Resource Tracking**: Every GPU subsystem accepts `{ tracker, scope }` (`@arcforge2/gpu` `ResourceTracker`), releases resources deterministically on `dispose()`, and supports `restore(newDevice, targets, frame)` on `device.lost`.

## Honest Capability Status

- **Implemented**: `NativeEffects`, `TyreSpray`, 10-type WGSL `CombatParticles`, dual-layer WGSL `SlashTrail`, WGSL `SkinWake`, WGSL `Footfalls`, `arc`/`beam`/`clash` builders, runtime descriptor validators, and `RenderGraph` `PassNode` factories.
- **Planned (`未来规划`)**: General arbitrary grab-pass refraction editor node (per `docs/MIGRATION_PLAN.md §3.3`, schema field `refraction` is reserved for future renderer-stage integration).
