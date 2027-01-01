import { Matrix4 } from 'three';
import { V, sat } from './runtime.js';

// Sparse support rings from real skinned vertices. Build once per costume,
// then only deform the outer samples. No GPU readback or duplicate model.
const radial = V();
const temp = V();
const fitted = V();
const stations = 20;
const sectors = 18;

function bucket() {
  return { samples: new Array(sectors), support: new Float32Array(sectors), current: [] };
}

const init = () => Array.from({ length: stations + 1 }, bucket);

function classify(bone) {
  if (/^(Chest|Hips|Spine)$/.test(bone)) return 'waist';
  const tag = bone.startsWith('Left') ? '1' : '0';
  if (/(UpperLeg|LowerLeg|KneeVolume)$/.test(bone)) return 'leg' + tag;
  if (/(UpperArm|LowerArm|Radius|ElbowVolume)$/.test(bone)) return 'arm' + tag;
  return null;
}

function capture(rig, geometries) {
  const hash = new Map();
  const tracks = new Map();
  const b = rig.skeleton.bones;
  const rest = b.map((node, i) => {
    hash.set(node.name, i);
    return V().setFromMatrixPosition(rig.skeleton.boneInverses[i].clone().invert());
  });
  const part = b.map((v) => classify(v.name));
  const section = (name, chain, limit, facing) => {
    const path = chain.map((s) => rest[hash.get(s)]);
    if (path.some((q) => !q)) return;
    const links = [];
    for (let i = 1; i < path.length; i++) {
      const start = path[i - 1];
      const n = path[i].clone().sub(start);
      const length = n.length();
      n.normalize();
      const u = V(facing, 0, 0);
      u.addScaledVector(n, -u.dot(n)).normalize();
      links.push({ start, n, length, u, v: V().crossVectors(n, u) });
    }
    tracks.set(name, { links, limit, rings: init() });
  };
  section('waist', ['Chest', 'Spine', 'Hips'], 0.241, 1);
  for (let i = 0; i < 2; i++) {
    const name = i ? 'Left' : 'Right';
    const sign = i ? 1 : -1;
    section('leg' + i, ['UpperLeg', 'LowerLeg', 'Foot'].map((s) => name + s), 0.202, sign);
    section('arm' + i, ['UpperArm', 'LowerArm', 'Hand'].map((s) => name + s), 0.157, sign);
  }
  const point = V();
  for (const mesh of geometries) {
    const a = mesh.geometry.attributes;
    if (!a.skinIndex || !a.skinWeight) continue;
    for (let i = 0; i < a.position.count; i++) {
      let best = -1;
      let bone = 0;
      for (let k = 0; k < 4; k++) {
        const w = a.skinWeight.getComponent(i, k);
        if (w > best) {
          bone = a.skinIndex.getComponent(i, k);
          best = w;
        }
      }
      const target = tracks.get(part[bone]);
      if (!target) continue;
      point.fromBufferAttribute(a.position, i);
      let distance = 1e4;
      let link;
      let t = 0;
      let index = 0;
      for (let j = 0; j < 2; j++) {
        const lane = target.links[j];
        temp.subVectors(point, lane.start);
        const p = temp.dot(lane.n);
        if (p < -0.025 || p > lane.length + 0.029) continue;
        const d = temp.addScaledVector(lane.n, -p).lengthSq();
        if (d < distance) {
          distance = d;
          t = sat(p / lane.length);
          index = j;
          link = lane;
          radial.copy(temp);
        }
      }
      if (!link || distance < 0.0004 || distance > target.limit ** 2) continue;
      const angle = Math.atan2(radial.dot(link.v), radial.dot(link.u));
      const k = Math.max(0, Math.min(sectors - 1, Math.floor(((angle + Math.PI) * sectors) / (2 * Math.PI))));
      const level = (index + t) * stations * 0.5;
      const cell = target.rings[Math.round(level)];
      const score = Math.sqrt(distance) - Math.abs(level - Math.round(level)) * 0.009;
      if (score > cell.support[k]) {
        cell.support[k] = score;
        cell.samples[k] = { i, mesh };
      }
    }
  }
  let size = 0;
  for (const { rings } of tracks.values()) {
    for (const ring of rings) {
      for (const sample of ring.samples) {
        if (!sample) continue;
        const { i, mesh } = sample;
        const g = mesh.geometry;
        const a = g.attributes;
        const bind = V().fromBufferAttribute(a.position, i);
        const weights = [];
        const morphs = [];
        for (let k = 0; k < 4; k++) {
          const w = a.skinWeight.getComponent(i, k);
          if (w > 0.0001) weights.push([a.skinIndex.getComponent(i, k), w]);
        }
        for (const [j, m] of (g.morphAttributes.position || []).entries()) {
          const delta = V().fromBufferAttribute(m, i);
          if (!g.morphTargetsRelative) delta.sub(bind);
          if (delta.lengthSq() > 1e-10) morphs.push([j, delta]);
        }
        ring.current.push({
          attr: a.position,
          id: i,
          weights,
          local: V(),
          world: V(),
          morphs,
          channels: mesh.morphTargetInfluences,
        });
        size++;
      }
      // Contours query these same points repeatedly for both arms and legs.
      // Double precision retains Vector3 results even far from the origin.
      ring.xyz = new Float64Array(3 * ring.current.length);
      ring.samples = null;
    }
  }
  return { tracks, size, matrices: rest.map(() => new Matrix4()) };
}

export class SkinEnvelope {
  constructor() {
    this.geometry = null;
    this.costume = null;
    this.samples = 0;
    this.cached = null;
    this.applied = 0;
  }

  prepare(hero) {
    if (!hero?.rig?.world || !hero.root) return;
    if (this.costume === hero.outfit && this.geometry === hero.wardrobe?.pieces) return;
    this.costume = hero.outfit;
    this.geometry = hero.wardrobe?.pieces;
    const unique = new Map();
    hero.root.traverseVisible((n) => {
      if (
        n.isSkinnedMesh &&
        n.skeleton === hero.rig.skeleton &&
        n.material.side !== 1 &&
        n.geometry.attributes.position.count >= 180 &&
        !/hair|face|fringe/i.test(n.name)
      ) {
        unique.set(n.geometry, n);
      }
    });
    this.cached = capture(hero.rig, unique.values());
    this.samples = this.cached.size;
  }

  update(hero) {
    this.prepare(hero);
    const data = this.cached;
    if (!data) return;
    const { rig, root } = hero;
    const { matrices } = data;
    for (let i = 0; i < matrices.length; i++) {
      matrices[i].multiplyMatrices(rig.world[i], rig.skeleton.boneInverses[i]);
    }
    for (const { rings } of data.tracks.values()) {
      for (const r of rings) {
        const values = r.xyz;
        for (let i=0; i<r.current.length; i++) {
          const { attr, id, weights, local, world, morphs, channels } = r.current[i];
          if (attr.itemSize === 3 && !attr.normalized && attr.isBufferAttribute)
            local.fromArray(attr.array, id*3);
          else local.fromBufferAttribute(attr, id);
          if (channels) {
            for (let k=0; k<morphs.length; k++) {
              const pair = morphs[k], amount = channels[pair[0]];
              if (amount) local.addScaledVector(pair[1], amount);
            }
          }
          world.set(0, 0, 0);
          for (let k=0; k<weights.length; k++) {
            const pair = weights[k];
            world.addScaledVector(temp.copy(local).applyMatrix4(matrices[pair[0]]), pair[1]);
          }
          world.applyQuaternion(root.quaternion).add(root.position);
          values[i*3]=world.x; values[i*3+1]=world.y; values[i*3+2]=world.z;
        }
      }
    }
  }

  support(name, t, origin, dir, tangent, fallback, contact) {
    const row = this.cached?.tracks.get(name);
    if (!row) return fallback;
    const s = sat(t) * stations;
    let reach = -Infinity;
    const low = Math.max(0, Math.ceil(s - 2.76));
    const high = Math.min(stations, Math.floor(s + 2.76));
    for (let i = low; i <= high; i++) {
      const fade = Math.max(0, Math.abs(s - i) - 0.86);
      const points = row.rings[i].xyz;
      for (let j=0; j<points.length; j+=3) {
        const dx=points[j]-origin.x, dy=points[j+1]-origin.y, dz=points[j+2]-origin.z;
        const r = dx*dir.x + dy*dir.y + dz*dir.z;
        // The remaining bias is nonnegative, so this sample cannot win.
        if (r <= reach) continue;
        const y = dx*tangent.x + dy*tangent.y + dz*tangent.z;
        const l2 = Math.max(0, dx*dx + dy*dy + dz*dz - r*r - y*y);
        const axial = Math.max(0, Math.abs(y) - 0.011);
        const lateral = Math.max(0, Math.sqrt(l2) - 0.009);
        const bias = (axial * axial + 0.79 * lateral * lateral) * 11.2 + fade * fade * 0.012;
        reach = Math.max(reach, r - bias);
      }
    }
    this.applied++;
    if (!Number.isFinite(reach)) return fallback;
    const height = Math.min(row.limit, Math.max(fallback * 0.252, reach));
    if (!contact) return height;
    temp.copy(origin).addScaledVector(dir, height);
    let gap2 = 1;
    let total = 0;
    fitted.set(0, 0, 0);
    for (let i = low; i <= high; i++) {
      const points = row.rings[i].xyz;
      for (let j=0; j<points.length; j+=3) {
        const x=points[j], y=points[j+1], z=points[j+2];
        const dx=x-temp.x,dy=y-temp.y,dz=z-temp.z;
        const delta=dx*dx+dy*dy+dz*dz;
        // Once a close match is found the fit cannot move the contact.
        if (delta <= 0.000729) return height;
        gap2 = Math.min(gap2, delta);
        const w=1/(0.00018+delta), weight=w*w*w;
        fitted.x+=x*weight; fitted.y+=y*weight; fitted.z+=z*weight;
        total += weight;
      }
    }
    if (contact && gap2 > 0.000729 && total > 0) {
      const weight = Math.min(0.81, (Math.sqrt(gap2) - 0.027) * 17);
      fitted.multiplyScalar(1 / total).sub(temp);
      contact.addScaledVector(fitted, weight);
    }
    return height;
  }
}
