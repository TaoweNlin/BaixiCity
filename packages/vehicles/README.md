# `@arcforge2/vehicles`

Optional Level 4 kinematic / aerodynamic / hydrodynamic tri-mode vehicle plugin (`ground` / `watercraft` / `aircraft`).

> **Scope & Honest Capability Boundary**
>
> Pacejka multi-body tire dynamics and full rigid-body suspension simulation are **未来规划** (not implemented in ArcForge 2.0). This package delivers kinematic Ackermann steering, hydrodynamic hull transitions, aerodynamic wing/flare altitude hold, and deterministic propulsion/wake state samplers.

## Decoupled Audio & VFX Hooks

This package has **zero** imports from `@arcforge2/vfx` or `@arcforge2/audio`. Consumers integrate via:

- `vehicle.on('sound', (ev) => ...)` / `vehicle.on('effect', (ev) => ...)` / `vehicle.on('note', (ev) => ...)`
- `vehicle.getAudioEmitterState()` — neutral emitter state (`position`, `velocity`, `speed`, `power`, `waterBlend`, `airBlend`, ...)
- `vehicle.getFxSnapshot()` — pure data descriptors for nozzles, hydro splashes/bow spray, slipstream ribbons, overdrive shock front, surge burst, and undertow trails

## Modules

- `ModeSequence` — smooth blending across ground, watercraft, and aircraft configurations
- `GroundDrive` — longitudinal momentum integration, Ackermann turn rate, shoreline skimming
- `HydroHull` — buoyancy waves, sea launch/touchdown crown impulses, bow spray descriptors
- `AeroWing` — altitude hold, obstacle-aware landing flare, wing fold articulation
- `PropulsionSystem` — dual-nozzle gimbal, extension, and exhaust plume kinematics
- `SlipstreamSampler` — arc-length subdivided flight/wake history ring-buffer
- `OverdriveState` — boost compression-front and speed-streak descriptors
- `SurgeTransition` — mode-morph pulse, helical blade, and impact ring envelopes
- `UndertowTrail` — ground fin afterglow and waterline hydrojet ribbon trails
- `TriModeVehicle` — integrated simulation orchestrator with clean `dispose()`

See [examples/minimal.js](./examples/minimal.js) for a runnable headless example.
