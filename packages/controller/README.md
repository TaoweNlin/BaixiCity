# `@arcforge2/controller`

Level 4 runtime package providing multi-device input, decoupled chase/shoulder cameras, data-driven combat timelines, and scoped UI helpers.

## Highlights

- **`Input` / `Buttons`**: 31-action bitmask union across keyboard, mouse, gamepad, and touch with edge-latched `press`/`release` samples and deadzone/rumble helpers.
  - **Safety contract**: `allowPointerLock` defaults to `false`. Pointer Lock is never requested unless explicitly opted in.
- **`ShoulderCamera` & `traceAim`**: Over-the-shoulder TPS camera with 5 closed-form `Spring` channels, shoulder crossing, predictive travel-path obstacle avoidance, sub-tick `sample(alpha)` interpolation, and reticle-vs-origin parallax occlusion checks.
- **`ChaseCamera`**: Generic orbit/follow camera with dynamic FOV, speed/pressure roll & pitch, optional wing-span framing fit, 13-direction ray obstacle sweep avoidance, and floor clearance enforcement.
- **Abstract `CollisionProbe`**: Cameras depend solely on an injected `{ cast, ray?, sampleFloor?, sampleSlope?, sampleDeck? }` probe (or bare cast function). Zero world/district imports.
- **Combat primitives**: `createMoveLibrary`, `hit`, `frameAt`, `displacement`, `swept`, `inCancelWindow`, `ComboPlayer` (input buffer, cancel windows, hitstop, swept hit deduplication), and `createParryRules`.
- **UI helpers**: `uiRoot`, `download`, `toggleFullscreen`.

## Quick Start

```js
import { Input, ChaseCamera, createMoveLibrary, hit, ComboPlayer } from '@arcforge2/controller';

const input = new Input({
  bindings: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Mouse0' },
  allowPointerLock: false, // default
});

const lib = createMoveLibrary();
lib.move('slash1', 'Slash 1', 24, 'slash_01', [[0, 0], [8, 0.4], [24, 1]], [[4, 10, 0.8]], [hit(6, 12, 2.4, 120, 20, 10)], {
  chain: 12,
  cancelWindows: [{ name: 'evade', start: 10, end: 20 }],
});
const combo = new ComboPlayer(lib.finish(), 'slash1');

const cam = { fov: 54, aspect: 16 / 9, far: 2000, position: { x: 0, y: 0, z: 0 }, lookAt() {}, rotateZ() {}, updateProjectionMatrix() {} };
const chase = new ChaseCamera(cam, { cast: () => null, sampleFloor: () => 0 });

// Dispose cleanly when tearing down
chase.dispose();
combo.dispose();
input.dispose();
```

See [examples/minimal.js](./examples/minimal.js) for a runnable headless example.
