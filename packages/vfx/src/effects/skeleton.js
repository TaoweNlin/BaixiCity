import { V } from './runtime.js';

// Pose adapter. Every point is a joint or a calibrated cross-section of
// the rig. Animations and collisions have both run before it is sampled.
export class SkeletonSurface {
  constructor() {
    this.up = V();
    this.right = V();
    this.front = V();
    this.hips = V();
    this.wind = V();
    this.lateral = [V(), V()];
    this.legs = [V(), V()];
    this.tmp = V();
  }

  sample(fx, actor, pose, root) {
    const q = root.quaternion;
    const o = root.position;
    const p = this.tmp;
    const joint = (id, vector, r) => fx.bind(id, p.copy(vector).applyQuaternion(q).add(o), r);
    const local = (id, base, rot, x, y, z, r) => {
      p.set(x, y, z).applyQuaternion(rot).add(base).applyQuaternion(q).add(o);
      return fx.bind(id, p, r);
    };
    this.up.set(0, 1, 0).applyQuaternion(pose.bodyQ).applyQuaternion(q);
    this.right.set(1, 0, 0).applyQuaternion(pose.bodyQ).applyQuaternion(q);
    this.front.set(0, 0, 1).applyQuaternion(pose.bodyQ).applyQuaternion(q);
    this.hips.set(1, 0, 0).applyQuaternion(pose.hipsQ).applyQuaternion(q);
    this.wind.set(-actor.vx, -actor.vy, -actor.vz);
    if (this.wind.lengthSq() < 0.1) this.wind.copy(this.front).negate();
    else this.wind.normalize();
    joint('head', pose.head, 0.139);
    joint('neck', pose.neck, 0.08);
    joint('chest', pose.chest, 0.171);
    joint('waist', pose.waist, 0.143);
    joint('hips', pose.base, 0.168);
    for (const [i, sign, arm, leg] of [[0, -1, pose.a, pose.right], [1, 1, pose.o, pose.left]]) {
      this.lateral[i].copy(this.right).multiplyScalar(sign);
      this.legs[i].copy(this.hips).multiplyScalar(sign);
      local('collar' + i, pose.chest, pose.bodyQ, 0.083 * sign, 0.049, 0.006, 0.064);
      joint('shoulder' + i, arm.sh, 0.081);
      joint('elbow' + i, arm.elbow, 0.083);
      joint('wrist' + i, pose.contacts?.[i]?.wrist || arm.hand, 0.047);
      joint('hand' + i, arm.hand, 0.051);
      joint('hip' + i, leg.hip, 0.103);
      joint('knee' + i, leg.knee, 0.068);
      joint('ankle' + i, leg.ankle, 0.057);
      local('toe' + i, leg.ankle, leg.q, 0, -0.057, 0.118, 0.046);
      local('heel' + i, leg.ankle, leg.q, 0, -0.068, -0.036, 0.054);
    }
  }
}
