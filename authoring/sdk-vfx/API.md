# `@arcforge2/sdk-vfx` — API Reference

Tier 2 Authoring SDK for VFX built on `@arcforge2/vfx` (10 WGSL analytical particle types, dual-layer slash trails, force fields, and timeline tracks) and `@arcforge2/sdk-core`.

## Capability Matrix (Honest Status)
| Capability | Status | Notes |
| --- | --- | --- |
| 10-type analytical particle emitters | `已完整实现` | Maps directly to `@arcforge2/vfx` `PARTICLE_TYPE_NAMES` (`0..9`) |
| Dual-layer slash trails & spark motes | `已完整实现` | Normalized via `normalizeTrailConfig` |
| Force fields (`directional`/`radial`/`vortex`/`curl`/`drag`) | `已完整实现` | Evaluated via `@arcforge2/vfx` `sampleForceField` |
| Multi-track timelines & curves | `已完整实现` | Evaluated via `evaluateCurve` & `sampleTimelineTrack` |
| Bone socket bindings & material parameter tracks | `已完整实现` | Deterministic JSON + world-offset resolution |
| Event triggers (`eventType -> timelineId`) | `已完整实现` | Cross-reference validated |
| Refraction slot metadata | `部分实现` | Maps to existing heat-distortion slot metadata |
| Full grab-pass/depth refraction authoring node | `未来规划` | Marked `future-plan` in `VFX_CAPABILITIES` and emits warning if used |

## Schemas (`schemas/`)
- `emitter.schema.json`
- `trail.schema.json`
- `force-field.schema.json`
- `timeline.schema.json`
- `vfx-bundle.schema.json`

## Key Exports
- `createVfxProject(initial?, opts?)` / `VfxProject`
  - CRUD: `upsertEmitter`/`getEmitter`/`removeEmitter`, `upsertTrail`/`getTrail`/`removeTrail`, `upsertForceField`/`getForceField`/`removeForceField`, `upsertTimeline`/`getTimeline`/`removeTimeline`, `upsertSocketBinding`, `upsertMaterialParamTrack`, `upsertEventTrigger`, `upsertRefractionSlot`
  - Batch & Locks: `patch(ops, opts)`, `lock(targetId, opts)`, `unlock(targetId, opts)`, `regen(nextDoc)`
  - Versioning: `commit(label)`, `snapshots()`, `diff(idA, idB?)`, `rollback(idOrPrefix)`
  - Compilation: `validate()`, `sample(time, opts)`, `compile(opts)` (incremental `BuildDag`)
- Evaluators: `sampleEmitterAt`, `sampleTrailAt`, `sampleBundleAt`, `resolveSocketBinding`, `validateVfxBundleSemantics`
- CLI: `runVfxCli(argv, io)` — subcommands: `emitter`, `trail`, `force-field`, `timeline`, `compile`, `sample`, `validate`, `diff`, `rollback` (`--json`, `--project`, `--time`, `--point`, `--rev`).
