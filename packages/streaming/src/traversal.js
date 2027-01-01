import { Object3D } from 'three';

let placementEpoch = 0;

/**
 * Mark a group of immutable instanced meshes as stationary so frame traversal
 * skips recursive matrix composition while keeping visibility, LOD, and material
 * checks live.
 * @param {import('three').Object3D} group
 */
export function fixedInstances(group) {
  group.userData.afStationary = true;
  group.afPlacementEpoch = ++placementEpoch;
}

const ordinary = Object3D.prototype.updateWorldMatrix;
const local = Object3D.prototype.updateMatrix;

function composeVisible(o) {
  if (
    o.matrixAutoUpdate &&
    o.matrixWorldAutoUpdate &&
    o.updateWorldMatrix === ordinary &&
    o.updateMatrix === local &&
    o.parent
  ) {
    const p = o.position;
    const s = o.scale;
    const q = o.quaternion;
    if (
      p.x === 0 && p.y === 0 && p.z === 0 &&
      s.x === 1 && s.y === 1 && s.z === 1 &&
      q.x === 0 && q.y === 0 && q.z === 0 && q.w === 1
    ) {
      o.matrix.identity();
      o.matrixWorld.copy(o.parent.matrixWorld);
      o.matrixWorldNeedsUpdate = true;
      return;
    }
  }
  o.updateWorldMatrix(false, false);
}

function writeResident(out, offset) {
  const { bones, boneInverses } = this;
  for (let j = 0, t = offset; j < bones.length; j++, t += 16) {
    const m = bones[j].matrixWorld.elements;
    const v = boneInverses[j].elements;
    const x = v[12];
    const y = v[13];
    const z = v[14];
    out[t] = m[0]; out[t + 1] = m[1]; out[t + 2] = m[2]; out[t + 3] = 0;
    out[t + 4] = m[4]; out[t + 5] = m[5]; out[t + 6] = m[6]; out[t + 7] = 0;
    out[t + 8] = m[8]; out[t + 9] = m[9]; out[t + 10] = m[10]; out[t + 11] = 0;
    out[t + 12] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[t + 13] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[t + 14] = m[2] * x + m[6] * y + m[10] * z + m[14];
    out[t + 15] = 1;
  }
}

/**
 * Enable fast affine palette writes on skeletons whose inverse bind matrices
 * are pure translations.
 */
export function residentPalette(skeleton, pose) {
  const { bones, boneInverses } = skeleton;
  for (let j = 0; j < bones.length; j++) {
    const a = boneInverses[j]?.elements;
    if (
      !a || !bones[j] ||
      a[0] !== 1 || a[5] !== 1 || a[10] !== 1 || a[15] !== 1 ||
      a[1] || a[2] || a[3] || a[4] || a[6] || a[7] || a[8] || a[9] || a[11]
    ) {
      return;
    }
  }
  skeleton.afWriteResident = writeResident;
  skeleton.afPalettePose = pose;
  skeleton.afWritten = -1;
}

/**
 * Default single-pass visible scene traversal replacing the legacy reverse
 * import `pipeline/world-updates.js`. Hosts may supply a custom `visitFrame`
 * hook to `SceneStreams` to override or extend traversal.
 *
 * @param {import('three').Object3D} scene
 * @param {import('three').Camera} camera
 * @param {(node: any) => void} accept
 * @param {boolean} [deferCrowd=false]
 */
export function visitFrame(scene, camera, accept, deferCrowd = false, batch) {
  scene.updateWorldMatrix(false, false);
  const walk = (o) => {
    if (!o.visible) return;
    if (o.userData?.afStationary) {
      accept(o);
      const list = o.children;
      if (batch) { batch(list, o); return; }
      for (let j = 0; j < list.length; j++) {
        if (list[j].visible) accept(list[j]);
      }
      return;
    }
    if (o.isBone && o.afDrawJoints) {
      if (o.afStreetPose) {
        o.afStreetPose.prepare(o, deferCrowd);
        return;
      }
      const chain = o.afDrawJoints;
      const stamp = o.afResidentPose;
      if (stamp) {
        if (
          stamp.frame === stamp.sample &&
          stamp.chain === chain &&
          !o.matrixWorldNeedsUpdate &&
          stamp.parent.equals(o.parent.matrixWorld) &&
          stamp.hip.equals(o.matrixWorld)
        ) {
          return;
        }
        stamp.parent.copy(o.parent.matrixWorld);
        stamp.frame = stamp.sample;
        stamp.chain = chain;
        stamp.version++;
      }
      for (let i = 0; i < chain.length; i++) {
        const b = chain[i];
        b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
        b.matrixWorldNeedsUpdate = false;
      }
      if (stamp) stamp.hip.copy(o.matrixWorld);
      return;
    }
    if (o.isSkinnedMesh && o.skeleton?.afStreetPose) {
      const pose = o.skeleton.afStreetPose;
      if (pose.bind(o)) {
        accept(o);
        return;
      }
      pose.packable = false;
    }
    if (o.isSkinnedMesh || o.isBone || o.isCamera) {
      o.updateMatrixWorld(true);
      o.traverseVisible(accept);
      return;
    }
    composeVisible(o);
    if (o.isLOD && o.autoUpdate) o.update(camera);
    accept(o);
    const list = o.children;
    for (let j = 0; j < list.length; j++) walk(list[j]);
  };
  const children = scene.children;
  for (let j = 0; j < children.length; j++) walk(children[j]);
}

/**
 * Recursively dispose geometries and materials owned by a detached object tree.
 * Replaces legacy `library/kit.js` `disposeBuilt`.
 * @param {any} root
 */
export function disposeObjectTree(root) {
  if (!root?.traverse) return;
  const geometries = new Set();
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (Array.isArray(obj.material)) {
      for (const m of obj.material) if (m) materials.add(m);
    } else if (obj.material) {
      materials.add(obj.material);
    }
  });
  for (const g of geometries) g.dispose?.();
  for (const m of materials) m.dispose?.();
}
