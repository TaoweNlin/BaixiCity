# `@arcforge2/audio`

ArcForge 2.0 Level 3 **100% offline procedural Web Audio** subsystem:

- **`makeImpulse` / `createImpulseResponse` / `playSample`**: Deterministic synthetic percussion and stereo convolution reverb impulse response generation.
- **`Synth`**: Lightweight mixer compatible with live `AudioContext`, `OfflineAudioContext`, and mock contexts (zero hard `window` dependency).
- **`patches` (`bank.js`)**: Procedural offline synthesis bank (`exhaust`, `intake`, `rotor`, `air`, `clutch`, `valve`, `joint`, `latch`, `hiss`, `wash`).
- **`createAudioGraph` (`graph.js`)**: Slew-smoothed Web Audio routing graph with waveshaper limiter, interior/exterior filtering, looping beds, stereo panning, one-shot pool, and `dispose()`.
- **`createTransportSound` (`transport.js`) & `createPassers` (`passers.js`)**: Driven by generic **`AudioEmitterState`** records (combustion, electric, heavy, rail, coastalRail, watercraft) with Doppler passing emitters and deterministic absolute `at` timestamps for `OfflineAudioContext` rendering.
- **`createAmbience` (`ambience.js`)**: Procedural rain, awning/umbrella, fountain basin, parameterized shoreline surf, bird flock, and spatially bucketed canopy wind synthesis driven by `AmbienceFrameState`.

## Quick Example

```js
import { createTransportSound, createImpulseResponse } from '@arcforge2/audio';

// Works with AudioContext or OfflineAudioContext:
const transport = createTransportSound(ctx, ctx.destination, { seed: 73, volume: 0.9 });
transport.update(1 / 60, {
  emitter: { id: 'e1', kind: 'combustion', speed: 18, throttle: 0.7, gear: 3 },
  listener: { x: 0, y: 0, z: 0, yaw: 0 },
  at: 0.016,
});
const ir = createImpulseResponse(ctx, { duration: 1.2, seed: 42 });
transport.dispose();
```
