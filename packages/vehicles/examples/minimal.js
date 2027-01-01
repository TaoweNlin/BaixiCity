import { createTriModeVehicle, VEHICLE_MODES } from '../src/index.js';

const vehicle = createTriModeVehicle({
  surface: {
    sampleHeight: (x) => (x > 40 ? -0.86 : 0),
    isWater: (x) => x > 40,
  },
  onSound: (ev) => console.log('[sound]', ev.name),
  onEffect: (ev) => console.log('[effect]', ev.name),
});

for (let i = 0; i < 120; i++) {
  vehicle.step(1 / 60, { fwd: 1, sprint: i > 60 });
}

vehicle.requestMode(VEHICLE_MODES.AIR);
for (let i = 0; i < 120; i++) {
  vehicle.step(1 / 60, { fwd: 1, ascend: i < 60 });
}

const emitter = vehicle.getAudioEmitterState();
const fx = vehicle.getFxSnapshot();
console.log({ mode: emitter.mode, speed: emitter.speed.toFixed(2), altitude: emitter.altitude.toFixed(2), slipstreamSamples: fx.slipstream.count });

vehicle.dispose();
