import { Input, ChaseCamera, ShoulderCamera, createMoveLibrary, hit, ComboPlayer } from '../src/index.js';

const input = new Input({
  bindings: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'KeyJ' },
});
// allowPointerLock defaults to false
console.assert(input.allowPointerLock === false, 'Pointer Lock must default to false');

const probe = {
  cast: () => null,
  sampleFloor: () => 0,
};

const cam = {
  fov: 54,
  aspect: 16 / 9,
  far: 5000,
  position: { x: 0, y: 0, z: 0 },
  lookAt() {},
  rotateZ() {},
  updateProjectionMatrix() {},
};

const chase = new ChaseCamera(cam, probe, { initialYaw: 0 });
chase.read(1 / 60, { dx: 0.05, dy: 0, dz: 0, manual: true }, { status: 'free' });
const chaseState = chase.aim(1 / 60, { x: 0, y: 0, z: 0, yaw: 0, speed: 3, grounded: true, status: 'free' });

const shoulder = new ShoulderCamera({ yaw: 0, distance: 3.2 });
shoulder.update(probe, { x: 0, y: 0, z: 0, vx: 0, vz: 2 }, 1 / 60);

const lib = createMoveLibrary();
lib.move('slash', 'Slash', 20, 'slash', [[0, 0], [10, 0.5], [20, 1]], [[4, 10, 0.6]], [hit(5, 11, 2.5, 120, 20, 10)], {
  chain: 10,
});
const combo = new ComboPlayer(lib.finish(), 'slash');
combo.press(8);
const sample = combo.advance({ x: 0, y: 0, z: 0, yaw: 0, size: 1 }, [{ id: 'dummy', x: 0, y: 0, z: 1.5, radius: 0.4 }]);

console.log({ chaseArm: chaseState.arm, shoulderArm: shoulder.arm, comboSample: sample });

chase.dispose();
shoulder.dispose();
combo.dispose();
input.dispose();
