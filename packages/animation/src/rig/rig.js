// Generic humanoid skeleton builder from drafting-space form specifications.
// Decoupled from legacy character-specific hand marker imports.
import * as T from 'three';
import { fitHeadJoint } from './head-fit.js';
import { FORM_SPECS } from './profile.js';

export const SIDES = Object.freeze([-1, 1]);

function resolveFormSpec(profile) {
  if (typeof profile === 'string') {
    const spec = FORM_SPECS[profile];
    if (!spec) throw new Error(`Unknown rig form spec "${profile}"`);
    return spec;
  }
  return profile;
}

export function vectorFor(p, x, y, z) {
  return new T.Vector3(x * p.unit, (p.floor - y) * p.unit, z * p.unit);
}

export function rigMap(profile, options = {}) {
  const p = resolveFormSpec(profile);
  const F = Boolean(p.feminine ?? p.F);
  const map = {};
  const list = [];
  function add(key, parent, point) {
    if (key in map || (parent && !map[parent])) {
      throw new Error('Invalid joint order: ' + key);
    }
    if (/^(fringe|nape|sweep)/.test(key)) point = fitHeadJoint(p, point);
    const rest = vectorFor(p, ...point);
    const j = { key, id: list.length, parent: parent == null ? -1 : map[parent].id, rest, point };
    list.push(j);
    map[key] = j;
  }
  add('hip', null, [0, p.hip[1], p.hip[2]]);
  add('spine', 'hip', p.spine);
  add('chest', 'spine', p.chest);
  add('neck', 'chest', p.neck);
  add('head', 'neck', p.head);
  add('nape', 'head', [0, F ? 113 : 81, -23]);
  add('fringe', 'head', [0, F ? 72 : 52, 48]);
  for (const s of SIDES) {
    const at = (key) => [p[key][0] * s, ...p[key].slice(1)];
    add('thigh' + s, 'hip', at('hip'));
    add('knee' + s, 'thigh' + s, at('knee'));
    add('patella' + s, 'thigh' + s, at('knee'));
    add('foot' + s, 'knee' + s, at('foot'));
    add('toe' + s, 'foot' + s, at('toe'));
    add('arm' + s, 'chest', at('arm'));
    add('elbow' + s, 'arm' + s, at('elbow'));
    add('joint' + s, 'arm' + s, at('elbow'));
    add('hand' + s, 'elbow' + s, at('hand'));
    add('cuff' + s, 'elbow' + s, at('hand'));
    add('sweep' + s, 'head', [(F ? 47 : 39) * s, F ? 110 : 84, 15]);
    if (typeof options.addHandMarkers === 'function') {
      options.addHandMarkers(p, s, add);
    }
  }
  return { map, list, spec: p };
}

export function buildRig(profile, grade = null, options = {}) {
  const data = rigMap(profile, options);
  const { list, map } = data;
  if (grade) {
    data.spec = grade.spec;
    for (const o of list) {
      o.template = o.rest;
      o.fit = grade.shape(o.key);
      o.rest = grade.point(o.rest, o.key);
    }
  }
  const b = list.map((o) => {
    const bone = new T.Bone();
    bone.name = o.key === 'head' ? 'Head' : o.key;
    bone.matrixAutoUpdate = false;
    o.b = bone;
    o.i = o.id;
    o.pos = o.rest.clone();
    o.q = new T.Quaternion();
    o.matrix = new T.Matrix4();
    o.inverse = new T.Matrix4();
    o.offset = o.rest.clone();
    if (o.parent >= 0) {
      const parent = list[o.parent];
      parent.b.add(bone);
      o.offset.sub(parent.rest);
    }
    return bone;
  });
  const skeleton = new T.Skeleton(
    b,
    list.map((o) => {
      const base = o.template ?? o.rest;
      const inverse = new T.Matrix4().makeTranslation(-base.x, -base.y, -base.z);
      if (o.fit) inverse.premultiply(new T.Matrix4().makeScale(...o.fit));
      return inverse;
    }),
  );
  const scale = new T.Vector3(1, 1, 1);
  let localOnly = false;
  let waiting = false;
  function links(o) {
    o.inverse.copy(o.matrix).invert();
    if (o.parent >= 0) o.b.matrix.multiplyMatrices(list[o.parent].inverse, o.matrix);
    else o.b.matrix.copy(o.matrix);
    o.b.matrixWorldNeedsUpdate = true;
  }
  function ensureLinks() {
    if (!waiting) return;
    for (let i = 0; i < list.length; i++) links(list[i]);
    waiting = false;
  }
  function useLocalOnly(value) {
    localOnly = value;
  }
  function commit(o) {
    o.matrix.compose(o.pos, o.q, scale);
    if (localOnly) {
      waiting = true;
      if (o.parent < 0) {
        o.b.matrix.copy(o.matrix);
        o.b.matrixWorldNeedsUpdate = true;
      }
    } else if (waiting) {
      ensureLinks();
    } else {
      links(o);
    }
  }
  function set(name, pos, q) {
    const o = map[name];
    o.pos.copy(pos);
    o.q.copy(q);
    commit(o);
    return o;
  }
  function link(name, q = null) {
    const o = map[name];
    const parent = list[o.parent];
    o.pos.copy(o.offset).applyQuaternion(parent.q).add(parent.pos);
    if (q) o.q.copy(q);
    else o.q.copy(parent.q);
    commit(o);
    return o;
  }
  function reference() {
    for (const o of list) {
      o.pos.copy(o.rest);
      o.q.identity();
      commit(o);
    }
  }
  function dispose() {
    skeleton.dispose();
  }
  reference();
  return { ...data, bones: map, skeleton, top: b[0], set, link, reference, useLocalOnly, ensureLinks, dispose };
}
