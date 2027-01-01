import {
  Space,
  ClothSheet,
  ActiveBody,
  createActiveBodyProfile,
  createRestPose,
  PHYSICS_CAPABILITIES,
} from '../src/index.js';

const space = new Space({
  boxes: [{ id: 'pillar', x: 4, z: 0, w: 1, h: 3, d: 1, yaw: Math.PI * 0.25 }],
});
const rayHit = space.ray({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 });
const actor = { x: 0, y: 0, z: 0, radius: 0.35 };
const moveRes = space.move(actor, { x: 6, y: 0, z: 0 });

const cols = 4;
const rows = 4;
const rest = new Float64Array(cols * rows * 3);
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const i = (r * cols + c) * 3;
    rest[i] = c * 0.1;
    rest[i + 1] = 1.0 - r * 0.1;
    rest[i + 2] = 0;
  }
}
const cloth = new ClothSheet({ cols, rows, rest, material: 'silk', pin: 0.01 });
cloth.step(1 / 60, rest, { wind: [1.5, 0, 0.5], floor: 0 });
const clothStats = cloth.stats();

const profile = createActiveBodyProfile({ id: 'sample-170', scale: 1 });
const body = new ActiveBody({ profile, groundHeight: () => 0 });
const pose = createRestPose(profile);
const stepped = body.step({ id: 'unit-1', x: 0, y: 0, z: 0, hp: 100, life: 1, broken: 8 }, pose, 1 / 60);

console.log(
  `physics ok: hitT=${rayHit?.t.toFixed(3)} blocked=${moveRes.blocked} clothSteps=${clothStats.steps} boneErr=${body.maxPoseBoneError(stepped).toExponential(2)} rigidBody=${PHYSICS_CAPABILITIES.general3DRigidBody}`,
);

cloth.dispose();
body.dispose();
space.dispose();
