import { Box3, Group, InstancedMesh, InstancedBufferAttribute, Matrix4, Sphere } from 'three';
import { fixedInstances } from './traversal.js';
import { HLODRanges } from './hlod-ranges.js';

export { HLODRanges };

const identity = new Matrix4();
const dataKeys = o => Object.keys(o.userData).filter(k => k !== 'afBand');

function validate(o) {
  const g = o.geometry, u = o.userData;
  if (!o.isInstancedMesh || !o.visible || o.children.length || o.isSkinnedMesh ||
      !Number.isInteger(o.count) || o.count <= 0 || o.count > o.instanceMatrix.count ||
      o.instanceMatrix.itemSize !== 16 || !(o.instanceMatrix.array instanceof Float32Array) ||
      (o.instanceColor && (o.instanceColor.count < o.count || o.instanceColor.itemSize !== 3 ||
        o.instanceColor.normalized || !(o.instanceColor.array instanceof Float32Array))) ||
      Array.isArray(o.material) || o.material.transparent || o.morphTexture || o.afHLOD ||
      u.afForest || u.afWeights || u.afTransit || u.headlights || g.afGrowth || g.afSlices) {
    throw TypeError('HLOD requires fixed opaque single-material instance leaves');
  }
  o.updateWorldMatrix(true, false);
  if (!o.matrixWorld.equals(identity)) throw TypeError('HLOD input must already be in world space');
}

// A custom surface selector can depend on tags beyond material identity.
// Split on every user tag except the live, per-leaf coverage endpoints.
function compatible(bucket, source, variant, keys) {
  const a = bucket.template;
  if (bucket.variant !== variant || a.material !== source.material ||
      a.receiveShadow !== source.receiveShadow || a.layers.mask !== source.layers.mask ||
      a.renderOrder !== source.renderOrder || a.frustumCulled !== source.frustumCulled ||
      !!a.instanceColor !== !!source.instanceColor || bucket.tags.length !== keys.length) return false;
  for (const key of keys) {
    if (!Object.hasOwn(a.userData, key) || a.userData[key] !== source.userData[key]) return false;
  }
  return true;
}

function buildPage(root, cells, group, count, name) {
  const first = group[0].source;
  // No identity initialisation loop. Every 32-bit word is overwritten by
  // the matching source, including tints above 1 and non-orthogonal bases.
  const mesh = new InstancedMesh(first.geometry, first.material, 0);
  mesh.name = name;
  mesh.count = count;
  mesh.matrixAutoUpdate = false;
  mesh.receiveShadow = first.receiveShadow;
  mesh.layers.mask = first.layers.mask;
  mesh.renderOrder = first.renderOrder;
  mesh.frustumCulled = first.frustumCulled;
  mesh.userData = { ...first.userData };
  delete mesh.userData.afBand;
  mesh.instanceMatrix = new InstancedBufferAttribute(new Float32Array(count * 16), 16);
  if (first.instanceColor) mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  mesh.boundingSphere = new Sphere();
  mesh.afHLOD = new HLODRanges(count, group.length);
  const members = [];
  let offset = 0;
  for (const {source, owner, casts = source.castShadow} of group) {
    const n = source.count;
    mesh.instanceMatrix.array.set(source.instanceMatrix.array.subarray(0, n * 16), 16 * offset);
    if (mesh.instanceColor) mesh.instanceColor.array.set(source.instanceColor.array.subarray(0, n * 3), 3 * offset);
    if (!source.boundingSphere) source.computeBoundingSphere();
    mesh.boundingSphere.union(source.boundingSphere);
    let cell = cells.get(owner);
    if (!cell) {
      cell = { owner, pages: [], active: false, fresh: false, casts: false };
      cells.set(owner, cell);
    }
    members.push({ cell, offset, n, casts, band: source.userData.afBand });
    offset += n;
  }
  const page = { mesh, members, dirty: true };
  for (const {cell} of members) cell.pages.push(page);
  root.add(mesh);
  return page;
}

/**
 * Lossless instance HLOD. Supply fixed, world-space instance leaves and a
 * small live owner per cell. The parent pages reference original geometry
 * and materials. At a visibility/LOD boundary only the intersected spans
 * split; fully covered neighbours use one run. Never renders both copies.
 * Keep owners and band objects live. Recompile if the source assets change.
 * Sources stay caller-owned and must be retired from the scene by the caller.
 */
export function compileHLOD(leaves, { maxInstances = 16384, name = 'HLOD' } = {}) {
  if (!Number.isSafeInteger(maxInstances) || maxInstances <= 0) throw RangeError('Invalid HLOD page size');
  const root = new Group();
  root.name = name;
  fixedInstances(root);
  const buckets = new Map(), pages = [], cells = new Map(), bands = new Map();
  const stats = { leaves: 0, cells: 0, pages: 0, instances: 0, active: 0, objects: 0, submitted: 0, runs: 0, jobs: 0 };
  for (const leaf of leaves) {
    const {source, owner, variant} = leaf;
    if (!owner || typeof owner.visible !== 'boolean') throw TypeError('HLOD requires a visible owner');
    validate(source);
    const tags = dataKeys(source), key = source.geometry;
    let list = buckets.get(key);
    if (!list) buckets.set(key, list = []);
    let b = list.find(candidate => compatible(candidate, source, variant, tags));
    if (!b) {
      b = { template: source, variant, tags, count: 0, list: [] };
      list.push(b);
    }
    if (b.count && b.count + source.count > maxInstances) {
      pages.push(buildPage(root, cells, b.list, b.count, name));
      b.list = [];
      b.count = 0;
    }
    b.list.push(leaf);
    b.count += source.count;
    stats.instances += source.count;
    stats.leaves++;
  }
  for (const list of buckets.values()) {
    for (const b of list) pages.push(buildPage(root, cells, b.list, b.count, name));
  }
  for (const p of pages) {
    for (const {band} of p.members) {
      if (!band) continue;
      let entry = bands.get(band);
      if (!entry) bands.set(band, entry = { band, word: band.word, flags: band.flags, pages: [] });
      if (entry.pages.at(-1) !== p) entry.pages.push(p);
    }
  }
  const owners = Array.from(cells.values()), spans = Array.from(bands.values());
  stats.cells = owners.length;
  stats.pages = pages.length;
  let disposed = false;

  function update() {
    if (disposed) throw Error('Disposed HLOD');
    for (let i = 0; i < owners.length; i++) {
      const c = owners[i], active = c.owner.visible, casts = c.owner.shadows !== false;
      if (active === c.active && (!active || (!c.fresh && casts === c.casts))) continue;
      stats.active += +active - +c.active;
      c.fresh = active && !c.active;
      c.active = active;
      c.casts = casts;
      for (let j = 0; j < c.pages.length; j++) c.pages[j].dirty = true;
    }
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      if (s.word === s.band.word && s.flags === s.band.flags) continue;
      s.word = s.band.word; s.flags = s.band.flags;
      for (let j = 0; j < s.pages.length; j++) s.pages[j].dirty = true;
    }
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      if (!page.dirty) continue;
      page.dirty = false;
      const {mesh, members} = page, runs = mesh.afHLOD;
      stats.objects -= +(runs.count > 0);
      stats.submitted -= runs.count; stats.runs -= runs.runs; stats.jobs -= runs.jobs;
      runs.reset();
      for (let j = 0; j < members.length; j++) {
        const v = members[j], c = v.cell;
        if (c.active) runs.push(v.offset, v.n, c.casts && v.casts, v.band, c.fresh);
      }
      mesh.castShadow = runs.castShadow;
      mesh.visible = runs.count !== 0;
      stats.objects += +mesh.visible;
      stats.submitted += runs.count; stats.runs += runs.runs; stats.jobs += runs.jobs;
    }
    return stats;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    for (const {mesh} of pages) mesh.dispose(); // Shared assets are not owned by the pages.
    root.clear();
    pages.length = owners.length = spans.length = 0;
  }
  update();
  return {root, stats, update, dispose};
}

// A flat, stackless BVH for the streaming rings of finer descriptions.
// Every parent encloses complete child boxes. It cannot clip a protruding
// roof, a high-rise seen from above or an object crossing a cell boundary.
export class HLODIndex {
  constructor(items, {bounds = item => item.bounds, leafSize = 6} = {}) {
    if (!Number.isInteger(leafSize) || leafSize < 1) throw RangeError('Invalid HLOD leaf size');
    const entries = Array.from(items, (item, index) => {
      const box = bounds(item);
      if (!box?.isBox3 || box.isEmpty() ||
          ![box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].every(Number.isFinite)) {
        throw TypeError('HLOD requires finite bounds');
      }
      return {item, index, box};
    });
    const nodes = [];
    function split(rows) {
      const box = new Box3();
      for (const r of rows) box.union(r.box);
      const node = {box, rows: null, end: 0};
      nodes.push(node);
      if (rows.length <= leafSize) node.rows = rows;
      else {
        const x = box.max.x - box.min.x, y = box.max.y - box.min.y, z = box.max.z - box.min.z;
        const axis = x >= z && x >= y ? 'x' : y >= z ? 'y' : 'z';
        rows.sort((a, b) => a.box.min[axis] + a.box.max[axis] - (b.box.min[axis] + b.box.max[axis]) || a.index - b.index);
        const half = rows.length >> 1;
        split(rows.slice(0, half));
        split(rows.slice(half));
      }
      node.end = nodes.length;
    }
    if (entries.length) split(entries);
    this.nodes = nodes;
    this.stats = {items: entries.length, nodes: nodes.length, visited: 0, tested: 0, matches: 0};
  }

  query(eye, radius, visit, frustum = null, guard = 0) {
    const nodes = this.nodes, stats = this.stats;
    let i = 0, visited = 0, tested = 0, matches = 0;
    while (i < nodes.length) {
      const n = nodes[i++], d = n.box.distanceToPoint(eye);
      visited++;
      if (d >= radius || (frustum && d >= guard && !frustum.intersectsBox(n.box))) {
        i = n.end;
        continue;
      }
      if (!n.rows) continue;
      tested += n.rows.length;
      for (let j = 0; j < n.rows.length; j++) {
        const r = n.rows[j], distance = r.box.distanceToPoint(eye);
        if (distance >= radius || (frustum && distance >= guard && !frustum.intersectsBox(r.box))) continue;
        visit(r.item, distance, r.index);
        matches++;
      }
    }
    stats.visited = visited; stats.tested = tested; stats.matches = matches;
    return matches;
  }
}
