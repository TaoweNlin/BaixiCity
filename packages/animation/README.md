# `@arcforge2/animation`

ArcForge 2.1 **Level 3** animation runtime package. Strictly decoupled from sibling L3 systems (`physics`, `navigation`, `audio`, `materials`), `authoring/*`, and WebGL2/GLSL.

[动画烘焙、姿态矩阵与覆盖策略快速入门](BAKED-MOTION.md) covers the independently importable `/baked` and `/coverage` subpaths, cache invalidation and runnable examples.

## Capabilities

- **29-Channel Semantic Rig & Dual-Bone IK** (`src/core/motion.js`): Shape-preserving cubic curves (`curves`), dual-bone analytical IK with knee-floor and singularity protection (`joint`), continuous limb frame transport (`orientRig`), and full-body solve (`solve`).
- **Parameterized `RigProfile`** (`src/rig/profile.js`): Eliminates legacy hardcoded `PILOT` constants (`PILOT` remains exported as an alias of `DEFAULT_RIG_PROFILE`). Built-in neutral presets: `slim-162`, `athletic-188`, `default-170`.
- **Cross-Proportion Retargeter** (`src/rig/retarget.js`): `createRetargeter(srcProfile, dstProfile)` scales pelvis height, leg/arm reach, hip/shoulder widths, root-motion deltas, and preserves foot grounding and gameplay event/cancel-window timing across arbitrary proportions (e.g., 1.62m vs 1.88m).
- **Data-Driven Runtime Evaluators** (`src/runtime/evaluator.js`): Zero-code-edit runtime evaluators for pure JSON clips, 1D/2D `BlendTree`s, and `AnimStateMachine`s supporting `rootMotion`, `events`, `cancelWindows`, and `InertialPose` transitions.
- **Locomotion, Contacts & Motion Matching** (`src/core/*`): `HumanoidAnimator`, `FootPlan`, `RunContact`, `InertialPose`, `buildLibrary` / `selectMotion` (quantized `Int16Array` motion matching), `stride`, `turns`, `gaits`, `travel`, `aim-match`, `precision`, `reaction`, `recovery`, `settle`, `grounding`, `ankle`, `footprint`.
- **Skinning, Hair, Hands & Cloth Wrapping**: `skin`, `modular-skin`, `hair`, `strands`, `hands`, `grasp`, `attachments`, and DI-based `GarmentCloth` (accepts `ClothSheet` via `registerClothSolver()` or constructor option — zero `@arcforge2/physics` import).
- **Optional `@arcforge2/wasm` Contact Kernel** (`src/rig/contact-kernel.js`): Zero inline base64 blobs; inject a loaded `contact` `WasmKernelHandle` from `@arcforge2/wasm` or automatically use the exact pure-JS fallback.

## Dependencies

- Level 0: `@arcforge2/core`, `@arcforge2/types`, `@arcforge2/wasm`
- Peer: `three` (`>=0.170.0`)

## Quick Start

```js
import {
  createRigProfile,
  createRetargeter,
  createAnimStateMachine,
  dispose,
} from '@arcforge2/animation';

const slim = createRigProfile({ from: 'slim-162' });
const tall = createRigProfile({ from: 'athletic-188' });
const retargeter = createRetargeter(slim, tall);

const fsm = createAnimStateMachine({
  initial: 'move',
  states: {
    move: { pose: { pelvis: { height: 94 } }, loop: true },
  },
  transitions: [],
}, { profile: tall });

const frame = fsm.step(1 / 60);
console.log(frame.solved.head.y, retargeter.ratios.height);

fsm.dispose();
dispose();
```

## Testing

```bash
node --test packages/animation/tests/*.test.js
node scripts/check-boundaries.mjs --strict
```
