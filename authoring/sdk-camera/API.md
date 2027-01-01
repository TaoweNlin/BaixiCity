# `@arcforge2/sdk-camera` — API Reference

Tier 2 Authoring SDK for Camera choreography built on `@arcforge2/controller` (`ShoulderCamera`), `@arcforge2/core` (`Spring`), `@arcforge2/types` (`LensState`), and `@arcforge2/sdk-core`.

## Capability Matrix (Honest Status)
| Capability | Status | Notes |
| --- | --- | --- |
| Catmull-Rom / cubic Hermite / linear spline tracks | `已完整实现` | Real vector & scalar spline evaluation |
| Transition blending & easing | `已完整实现` | `linear`/`smooth`/`easeIn`/`easeOut`/`easeInOut`/`cubic`/`cut` |
| Damped-spring camera shake presets | `已完整实现` | Closed-form `@arcforge2/core` `Spring` across 5 axes |
| Follow & obstacle-avoidance rig simulation | `已完整实现` | Delegates directly to `@arcforge2/controller` `ShoulderCamera` |
| Physical focal length (mm) ↔ FOV (deg) & DoF curves | `已完整实现` | Outputs validated `@arcforge2/types` `LensState` + hyperfocal/near/far DoF bounds |
| Timeline sequence choreography | `已完整实现` | Multi-shot tracks, transitions, shake layering, events |

## Schemas (`schemas/`)
- `track.schema.json`
- `transition.schema.json`
- `shake.schema.json`
- `rig-config.schema.json`
- `sequence.schema.json`

## Key Exports
- `createCameraProject(initial?, opts?)` / `CameraProject`
  - CRUD: `upsertTrack`/`getTrack`/`removeTrack`, `upsertTransition`/`removeTransition`, `upsertShake`/`getShake`/`removeShake`, `upsertRig`/`getRig`/`removeRig`, `upsertShot`
  - Batch & Locks: `patch(ops, opts)`, `lock(targetId, opts)`, `unlock(targetId, opts)`, `regen(nextDoc)`
  - Versioning: `commit(label)`, `snapshots()`, `diff(idA, idB?)`, `rollback(idOrPrefix)`
  - Evaluation & Compile: `validate()`, `evaluate(time)`, `simulateRig(rigId, probe, targetStates, opts)`, `compile(opts)` (incremental `BuildDag`)
- Pure evaluators: `focalLengthToFov`, `fovToFocalLength`, `evaluateDofState`, `evaluateEase`, `evaluateSplineVec3`, `evaluateSplineScalar`, `evaluateTrack`, `evaluateTransition`, `evaluateShake`, `evaluateSequence`, `simulateFollowRig`, `validateSequenceSemantics`
- CLI: `runCameraCli(argv, io)` — subcommands: `track`, `shake`, `sequence`, `evaluate`, `compile`, `validate`, `diff`, `rollback`.
