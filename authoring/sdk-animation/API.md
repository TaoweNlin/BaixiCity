# `@arcforge2/sdk-animation` API Reference

ArcForge 2.0 **Tier 1** Headless Animation Editor SDK built strictly on top of `@arcforge2/animation` (zero edits to skeleton or IK solvers; strictly excluded from runtime single-HTML bundles).

## Core Capabilities

- **Declarative JSON Schemas (Draft 2020-12)**: `rig-profile.schema.json`, `pose.schema.json` (29-ch semantic rig), `clip.schema.json` (keyframes, monotone cubic curves, `rootMotion`, `events`, `cancelWindows`, `ikConstraints`), `blend-tree.schema.json` (1D/2D), `state-machine.schema.json` (with `InertialPose` blend durations), `actionset.schema.json`.
- **`AnimationProject`**: CRUD + atomic batch `patch`, `locks[]`/`overrides` regeneration protection, `SnapshotHistory` (`diff`/`rollback`), incremental `BuildDag` (`rigs -> poses -> clips -> blendTrees -> stateMachines -> mmdb`).
- **`retarget(target, srcRig, dstRig)`**: Proportion-aware retargeting across any two body proportions (e.g. 1.62m slim vs 1.88m broad) preserving exact event timestamps and cancel window frames.
- **`bakeMmdb(clips, rig)` / `packMmdbBinary` / `unpackMmdbBinary`**: Quantized 56-field `Int16Array` Motion Matching database matching `@arcforge2/animation`'s `move-library.js` layout, with deterministic binary serialization and SHA-256 verification.
- **`evaluate(clipOrFsm, time, rig)`**: Evaluates clips, blend trees, or state machines returning grounded 29-ch pose, named semantic pose, solved IK skeleton, grounding metrics, fired events, and active cancel windows.
- **CLI (`src/cli.js`, `runAnimCli(argv)`)**: `rig`, `pose`, `clip`, `blend-tree`, `fsm`, `retarget`, `bake-mmdb`, `evaluate`, `validate`, `diff`, `rollback` (`--json` envelope).

## Quick Usage

```js
import { AnimationProject, retarget, bakeMmdb, evaluate } from '@arcforge2/sdk-animation';

const proj = new AnimationProject({ actionset });
const retargeted = retarget(proj.actionset, proj.actionset.rigs['rig-a'], proj.actionset.rigs['rig-b']);
const mmdb = bakeMmdb(retargeted.clips, retargeted.rigs['rig-b']);
const sample = evaluate(retargeted.clips['attack-slash'], 0.35, retargeted.rigs['rig-b']);
console.log(sample.grounding, sample.cancelWindows);
```
