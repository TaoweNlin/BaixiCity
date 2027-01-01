import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VEHICLE_MODES,
  ModeSequence,
  forwardSpeed,
  carryFraction,
  flarePath,
  computeTurnRate,
  computeLeanAndPitch,
  computeContactOffsets,
  HydroHull,
  PropulsionSystem,
  SlipstreamSampler,
  OverdriveState,
  SurgeTransition,
  UndertowTrail,
  AeroWing,
  GroundDrive,
  TriModeVehicle,
  createVehicleFrame,
  updateFrameFromPose,
} from '../src/index.js';

test('ModeSequence transitions cleanly across ground/water/air', () => {
  const seq = new ModeSequence(VEHICLE_MODES.GROUND);
  assert.equal(seq.road, 1);
  assert.equal(seq.locked, true);
  assert.equal(seq.select(VEHICLE_MODES.GROUND), false);

  assert.equal(seq.select(VEHICLE_MODES.AIR), true);
  assert.equal(seq.locked, false);
  let lockedEvent = false;
  for (let i = 0; i < 180; i++) {
    if (seq.advance(1 / 60)) lockedEvent = true;
  }
  assert.equal(lockedEvent, true);
  assert.equal(seq.locked, true);
  assert.equal(seq.air, 1);
  assert.equal(seq.road, 0);

  seq.reset(VEHICLE_MODES.WATER);
  assert.equal(seq.water, 1);
});

test('forwardSpeed, carryFraction, and Hermite flarePath stability', () => {
  const seqGround = { air: 0, water: 0, locked: true };
  const seqAir = { air: 1, water: 0, locked: true };

  let v = 0;
  for (let i = 0; i < 120; i++) {
    v = forwardSpeed(v, 1 / 60, seqGround, VEHICLE_MODES.GROUND, false, 1, false, false, false, 0);
  }
  assert.ok(v > 10 && v <= 21.9);

  // Braking takes priority over boost
  const braked = forwardSpeed(20, 1 / 60, seqGround, VEHICLE_MODES.GROUND, false, 1, true, true, false, 0);
  assert.ok(braked < 20);

  // Reverse speed in ground mode
  const rev = forwardSpeed(0, 0.5, seqGround, VEHICLE_MODES.GROUND, false, -1, false, true, true, 0);
  assert.ok(rev < 0 && rev >= -3.75);

  // Air cruise higher limit
  let va = 0;
  for (let i = 0; i < 240; i++) {
    va = forwardSpeed(va, 1 / 60, seqAir, VEHICLE_MODES.AIR, false, 1, true, false, false, 0);
  }
  assert.ok(va > 40);

  assert.equal(carryFraction({ locked: false }, false, 1), 1);
  assert.equal(carryFraction({ locked: true }, false, 1), 0);

  const flare = flarePath(5, -2, 1.5);
  assert.ok(Math.abs(flare(0) - 5) < 1e-6);
  assert.ok(Math.abs(flare(1) - 0) < 1e-6);
});

test('Steering turn rate, lean/pitch, and contact offsets', () => {
  const rateGround = computeTurnRate({ speed: 12, turnInput: 1, seq: { road: 1, water: 0, air: 0 } });
  const rateWater = computeTurnRate({ speed: 12, turnInput: 1, seq: { road: 0, water: 1, air: 0 } });
  const rateAir = computeTurnRate({ speed: 30, turnInput: 1, seq: { road: 0, water: 0, air: 1 } });
  assert.ok(Number.isFinite(rateGround) && rateGround > 0);
  assert.ok(Number.isFinite(rateWater) && rateWater > 0);
  assert.ok(Number.isFinite(rateAir) && rateAir > 0);

  const lp = computeLeanAndPitch({
    speed: 15,
    prevSpeed: 14,
    dt: 1 / 60,
    yawRate: rateGround,
    turnInput: 1,
    vertical: 0,
    hit: 0,
    time: 1,
    seq: { water: 0, air: 0, click: 0 },
  });
  assert.ok(Number.isFinite(lp.targetRoll) && Number.isFinite(lp.targetPitch));
  assert.ok(computeContactOffsets({ water: 1, air: 0 }).length > 3);
  assert.ok(computeContactOffsets({ water: 0, air: 1 }).length > 3);
});

test('HydroHull, PropulsionSystem, SlipstreamSampler, OverdriveState, SurgeTransition, UndertowTrail', () => {
  const frame = updateFrameFromPose(createVehicleFrame(), { x: 0, y: 0, z: 0, yaw: 0, air: 0.8, water: 0 });
  const seq = new ModeSequence(VEHICLE_MODES.WATER);
  seq.select(VEHICLE_MODES.AIR);
  seq.t = 0.2;
  seq.refresh();

  const hydro = new HydroHull({ waterLevel: -0.8 });
  const cue = hydro.step(1 / 60, frame, { onSea: true, height: 0.1, speed: 10, water: 0.6 }, seq);
  assert.equal(cue, 'waterBreak');
  assert.equal(hydro.active, true);
  const fxHydro = hydro.sampleEffects(frame, { onSea: true, height: 0.1, speed: 10, water: 0.6 }, 0.5, 0.5);
  assert.equal(fxHydro.splashes.length, 1);
  assert.ok(fxHydro.bowSpray !== null);
  hydro.dispose();
  assert.equal(hydro.active, false);

  const prop = new PropulsionSystem();
  const nozzles = prop.update({ air: 1, water: 0, power: 0.8, time: 1 });
  assert.equal(nozzles.length, 2);
  assert.equal(nozzles[0].flameVisible, true);
  assert.ok(prop.getExhaustIntensity({ air: 1, power: 0.8 }) > 0.5);
  prop.dispose();

  const slip = new SlipstreamSampler();
  for (let i = 0; i < 15; i++) {
    updateFrameFromPose(frame, { x: 0, y: 10, z: i * 0.5, yaw: 0, air: 1 });
    slip.append(frame, { air: 1, speed: 25, power: 0.7 }, 1 / 60);
  }
  const paths = slip.sampleAll(frame, { air: 1, speed: 25, power: 0.7 }, { time: 0.5, burn: 0.4 });
  assert.ok(paths.leftJet.length > 0 && paths.rightTip.length > 0);
  // Teleport resets ring buffer
  updateFrameFromPose(frame, { x: 500, y: 10, z: 500, yaw: 0, air: 1 });
  slip.append(frame, { air: 1, speed: 25, power: 0.7 }, 1 / 60);
  assert.equal(slip.count, 1);
  slip.dispose();

  const od = new OverdriveState();
  od.triggerPulse();
  od.step(0.05, { boosting: true, speed: 30, power: 1 });
  const shock = od.sampleShockFront(frame, { air: 1, water: 0, speed: 30 }, 0.5);
  assert.equal(shock.active, true);
  assert.ok(shock.rings.length > 0);
  od.dispose();

  const surge = new SurgeTransition();
  const sBurst = surge.sample(frame, { height: 0.2, onSea: false }, seq, { burn: 0.5, time: 0.3 });
  assert.equal(sBurst.active, true);
  assert.equal(sBurst.blades.length, 2);
  surge.dispose();

  const under = new UndertowTrail();
  for (let i = 0; i < 12; i++) {
    updateFrameFromPose(frame, { x: 0, y: 0, z: i * 0.3, yaw: 0, water: 1 });
    under.step(frame, { speed: 12, water: 1, air: 0, height: 0.05, onSea: true }, 1 / 60);
  }
  const ribbons = under.sampleRibbons(frame, { speed: 12, water: 1, onSea: true }, { burn: 0.3, time: 0.5 });
  assert.ok(ribbons.water[0].length > 0);
  under.dispose();

  const aero = new AeroWing();
  const art = aero.articulation(1, 0);
  assert.ok(art.wingLock > 0.9 && art.flapSlide > 0.9);
  aero.dispose();

  const gd = new GroundDrive();
  const skimmed = gd.skimShore({
    x: 0,
    z: 0,
    y: -0.8,
    speed: 10,
    velocityYaw: 0,
    waterLevel: -0.86,
    isWater: (_x, z) => z < 3,
    sampleHeight: () => -0.2,
  });
  assert.ok(skimmed >= -0.8);
  gd.dispose();
});

test('TriModeVehicle full ground -> water -> air -> landing lifecycle with audio/VFX hooks and dispose', () => {
  const sounds = [];
  const effects = [];
  const vehicle = new TriModeVehicle({
    surface: {
      sampleHeight: (_x, z) => (z > 25 ? -0.86 : 0),
      isWater: (_x, z) => z > 25,
    },
    onSound: (ev) => sounds.push(ev.name),
    onEffect: (ev) => effects.push(ev.name),
  });

  // Accelerate across shoreline into water
  for (let i = 0; i < 240; i++) {
    const snap = vehicle.step(1 / 60, { fwd: 1, sprint: i > 60 && i < 140 });
    assert.ok(Number.isFinite(snap.pose.x + snap.pose.y + snap.pose.z + snap.state.speed));
  }
  assert.ok(vehicle.pose.z > 25, 'Vehicle should have driven into water');
  assert.equal(vehicle.seq.target, VEHICLE_MODES.WATER, 'Should auto-shift to watercraft mode');
  assert.ok(sounds.includes('boostStart'));
  assert.ok(sounds.includes('waterEnter'));

  // Take off into air mode
  vehicle.requestMode(VEHICLE_MODES.AIR);
  for (let i = 0; i < 180; i++) {
    const snap = vehicle.step(1 / 60, { fwd: 1, side: 0.25, ascend: i < 80 });
    assert.ok(Number.isFinite(snap.pose.x + snap.pose.y + snap.pose.z + snap.state.roll + snap.state.pitch));
  }
  assert.equal(vehicle.state.mode, VEHICLE_MODES.AIR);
  assert.ok(vehicle.state.height > 2);

  // Audio emitter & FX snapshot contracts
  const audioState = vehicle.getAudioEmitterState();
  assert.equal(audioState.kind, 'tri-mode-vehicle');
  assert.equal(audioState.mode, 'aircraft');
  const fx = vehicle.getFxSnapshot();
  assert.equal(fx.nozzles.length, 2);
  assert.ok(fx.slipstream.count > 0);
  assert.ok(effects.includes('modeShift'));

  // Request landing back onto water/ground
  vehicle.requestMode(VEHICLE_MODES.WATER);
  for (let i = 0; i < 300; i++) {
    vehicle.step(1 / 60, { fwd: 0.3 });
  }
  assert.ok(Number.isFinite(vehicle.pose.y) && vehicle.pose.y >= -2);

  vehicle.dispose();
  assert.equal(vehicle.propulsion.nozzles.length, 0);
});
