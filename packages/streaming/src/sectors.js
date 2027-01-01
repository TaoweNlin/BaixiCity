import * as T from 'three';
import { fixedInstances, disposeObjectTree } from './traversal.js';

// Band and cross-fade helpers used by SectorStreamer.
export const fitUnit = (x) => Math.max(0, Math.min(1, x));
export function reveal(t) {
  const q = fitUnit(t);
  return q * q * (3 - 2 * q);
}

export function setBand(out, start, end, far = false, tree = false) {
  const a = Math.max(1, Math.min(65534, Math.round(start * 4)));
  const b = Math.min(65535, Math.max(a + 1, Math.round(end * 4)));
  out.word = (a | (b << 16)) >>> 0;
  out.flags = (far ? 128 : 0) + (tree ? 256 : 0);
  return out;
}

export function band(start, end, far = false, tree = false) {
  return setBand({ word: 0, flags: 0 }, start, end, far, tree);
}

export function handoff(root, weight, cap = 1) {
  if (!root.userData) root.userData = {};
  if (!root.userData.afTransit) {
    const q = (root.userData.afTransit = { weight: 0, cap: 1 });
    root.traverse?.((o) => {
      if (o.isMesh) {
        if (!o.userData) o.userData = {};
        o.userData.afTransit = q;
      }
    });
  }
  root.userData.afTransit.weight = weight;
  root.userData.afTransit.cap = cap;
}

export function lotBand(span, remaining, centre) {
  const amount = Math.round(fitUnit(remaining) * 65535);
  const point = Math.min(65535, Math.max(1, Math.round(centre * 4)));
  span.flags = 4096;
  span.word = amount >= 65535 ? 0 : (amount | (point << 16)) >>> 0;
  return span;
}

export function occupy(root, span) {
  root.traverse?.((o) => {
    if (o.isMesh) {
      if (!o.userData) o.userData = {};
      if (!o.userData.afBand) o.userData.afBand = span;
    }
  });
}

export function edgePad(range, seed) {
  return Math.max(38, Math.min(164, range * 0.305)) * (1 + seed * 0.313);
}

export function radial(root, x, z, range, blend = edgePad(range, 0.45)) {
  const span = lotBand({}, 1, range);
  occupy(root, span);
  let fading = false;
  return function updateRadial(ax, az, minDistance = 0) {
    const square = (ax - x) ** 2 + (az - z) ** 2;
    const enabled = square < (range + blend) ** 2 && minDistance < range + blend;
    if (enabled && (square > range * range || minDistance > range)) {
      const d = Math.sqrt(square);
      const keep = 1 - (Math.max(d, minDistance) - range) / blend;
      lotBand(span, keep, d);
      fading = true;
    } else if (fading) {
      span.word = 0;
      fading = false;
    }
    root.visible = enabled;
    return enabled;
  };
}

// Predictive generator stepping helpers.
export function finishSteps(iterator) {
  let part;
  do {
    part = iterator.next();
  } while (!part.done);
  return part.value;
}

export function staged(steps) {
  const build = (level) => finishSteps(steps(level));
  build.steps = steps;
  return build;
}

export class Approach {
  constructor() {
    this.work = new Map();
    this.serial = 0;
    this.stats = { started: 0, completed: 0, resumed: 0, dropped: 0, pending: 0, ms: 0, maxStep: 0 };
  }

  begin(dx, dz, dt, cut, low) {
    this.best = null;
    this.stats.ms = 0;
    this.distance = 0;
    if (cut) {
      this.clear();
      return;
    }
    const run = Math.hypot(dx, dz);
    if (run < 0.00015 || dt <= 0) return;
    const speed = Math.min(165, run / Math.max(dt, 0.005));
    this.ux = dx / run;
    this.uz = dz / run;
    this.distance = Math.min(166, 17 + speed * 1.714);
    this.cost = Infinity;
    this.slice = low ? 0.453 : Math.min(1.328, 0.451 + speed * 0.0108);
  }

  consider(c, level, x, z, distance, threshold) {
    if (!this.distance || !c.steps || level < 0 || c.versions[level] || !c.inView) return;
    const remain = distance - threshold;
    if (remain > this.distance || remain < 0) return;
    const a = c.x - x;
    const b = c.z - z;
    const front = a * this.ux + b * this.uz;
    if (front <= 0) return;
    const lateral = Math.abs(a * this.uz - b * this.ux);
    const edge = threshold + c.radius + 5.4;
    if (lateral > edge) return;
    const approach = front - Math.sqrt(Math.max(0, edge * edge - lateral * lateral));
    if (approach > this.distance) return;
    const existing = this.work.get(c);
    const cost = Math.max(0.1, approach) * 0.87 + remain * 0.13 + (level > 0 ? 2.8 : 0) - (existing ? 8.56 : 0);
    if (existing) existing.frame = this.serial;
    if (cost < this.cost) {
      this.cost = cost;
      this.best = c;
      this.level = level;
    }
  }

  drop(c) {
    const active = this.work.get(c);
    if (active) {
      active.iterator.return?.();
      this.stats.dropped++;
      this.work.delete(c);
    }
  }

  clear() {
    for (const c of this.work.keys()) this.drop(c);
    this.stats.pending = 0;
  }

  demand(c, level) {
    const active = this.work.get(c);
    if (!active || active.level !== level) return c.make(level);
    this.work.delete(c);
    this.stats.resumed++;
    return finishSteps(active.iterator);
  }

  tick(serial, busy) {
    this.serial = serial;
    const all = this.work;
    const stats = this.stats;
    const c = this.best;
    const level = this.level;
    for (const [node, job] of all) {
      if (serial - job.frame > 43 || node.versions[job.level]) this.drop(node);
    }
    stats.pending = all.size;
    if (busy || !c || c.versions[level]) return;
    const start = performance.now();
    let job = all.get(c);
    if (job && job.level !== level) {
      this.drop(c);
      job = null;
    }
    if (!job) {
      if (all.size >= 6) this.drop(all.keys().next().value);
      job = { iterator: c.steps(level), level, frame: serial };
      all.set(c, job);
      stats.started++;
    }
    job.frame = serial;
    let now = start;
    let steps = 0;
    do {
      const part = job.iterator.next();
      const end = performance.now();
      stats.maxStep = Math.max(stats.maxStep, end - now);
      now = end;
      if (part.done) {
        c.versions[level] = part.value;
        all.delete(c);
        stats.completed++;
        break;
      }
    } while (++steps < 48 && now - start < this.slice);
    stats.pending = all.size;
    stats.ms = now - start;
  }
}

const matrix = new T.Matrix4();
const frustum = new T.Frustum();
const d2 = (x, z, a, b) => (x - a) * (x - a) + (z - b) * (z - b);
const probeSphere = new T.Sphere();
const probeBox = new T.Box3();
const pivot = new T.Vector3();

function surveyEnvelope(c, v) {
  const root = v.root || v;
  if (!root?.isObject3D || c.measured.has(root)) return;
  c.measured.add(root);
  root.updateWorldMatrix(true, true);
  pivot.set(c.x, c.y, c.z);
  root.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || !m.geometry?.attributes?.position?.count) return;
    const shape = m.isInstancedMesh ? m : m.geometry;
    if (!shape.boundingSphere) shape.computeBoundingSphere();
    probeSphere.copy(shape.boundingSphere).applyMatrix4(m.matrixWorld);
    const radialDist = probeSphere.radius + pivot.distanceTo(probeSphere.center);
    if (radialDist <= c.visibilityRadius - 0.72) return;
    if (!shape.boundingBox) shape.computeBoundingBox();
    const { min: a, max: b } = probeBox.copy(shape.boundingBox).applyMatrix4(m.matrixWorld);
    if (probeBox.isEmpty()) return;
    const x = Math.max(pivot.x - a.x, b.x - pivot.x);
    const y = Math.max(pivot.y - a.y, b.y - pivot.y);
    const z = Math.max(pivot.z - a.z, b.z - pivot.z);
    c.visibilityRadius = Math.max(c.visibilityRadius, 0.72 + Math.min(radialDist, Math.sqrt(x * x + y * y + z * z)));
  });
}

function orderByScore(a, b) {
  return a.score - b.score;
}

function visibleFallback(ranges, planes, masks) {
  let visible = 0;
  for (let k = 0; k < masks.length; k++) {
    let mask = 0;
    for (let i = 0; i < 4; i++) {
      const n = k * 16 + i;
      const r = ranges[n + 12];
      if (r < 0) continue;
      const x = ranges[n];
      const y = ranges[n + 4];
      const z = ranges[n + 8];
      let keep = true;
      for (let j = 0; j < 24; j += 4) {
        if (planes[j] * x + planes[j + 1] * y + planes[j + 2] * z + planes[j + 3] < -r) {
          keep = false;
          break;
        }
      }
      if (keep) {
        mask |= 1 << i;
        visible++;
      }
    }
    masks[k] = mask;
  }
  return visible;
}

/**
 * Generic frustum + distance + hysteresis LOD sector streamer.
 * Zero domain/city hardcoding; supports optional SIMD `pack.visibility` kernel
 * and smooth cross-fade transitions with predictive generator prefetching.
 */
export class SectorStreamer {
  /**
   * @param {import('three').Scene} scene
   * @param {{
   *   hysteresisNear?: number;
   *   hysteresisMid?: number;
   *   evictAfterFrames?: number;
   *   evictMargin?: number;
   *   disposeObject?: (root: any) => void;
   * }} [options]
   */
  constructor(scene, options = {}) {
    this.approach = new Approach();
    this.scene = scene;
    this.cells = [];
    this.queue = [];
    this.serial = 0;
    this.fades = new Set();
    this.hysteresisNear = options.hysteresisNear ?? 12;
    this.hysteresisMid = options.hysteresisMid ?? 19;
    this.evictAfterFrames = options.evictAfterFrames ?? 512;
    this.evictMargin = options.evictMargin ?? 78;
    this.disposeObjectFn = options.disposeObject ?? disposeObjectTree;
    this.stats = {
      lookAhead: this.approach.stats,
      cells: 0,
      active: 0,
      visible: 0,
      levels: [0, 0, 0],
      queued: 0,
      built: 0,
      buildMs: 0,
      simd: false,
    };
    this.planes = new Float32Array(24);
    this.center = new T.Vector3(1e6, 0, 1e6);
    this.ranges = null;
    this.masks = null;
    this.cut = true;
    this.optical = 1;
  }

  add({
    id,
    x,
    y = 5,
    z,
    radius = 24,
    reach = 442,
    high = 61,
    mid = 164,
    base = 2,
    make,
    object,
    run,
    evict = true,
    skyline = false,
    solar = false,
  }) {
    if (!id || ![x, y, z, radius].every(Number.isFinite) || (!object && !make)) {
      throw new Error(`Invalid sector descriptor: ${id}`);
    }
    let seed = 1779033703;
    for (const c of String(id)) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
    const cell = {
      id,
      x,
      y,
      z,
      radius,
      reach,
      skyline,
      solar,
      high,
      mid,
      base,
      make,
      steps: run ? null : make?.steps,
      run,
      evict,
      versions: [],
      active: null,
      level: -1,
      target: base,
      used: 0,
      measured: new WeakSet(),
      visibilityRadius: radius + 3.466,
      offset: -1,
      advance: (seed >>> 0) / 4294967296,
      fade: 1,
      previous: null,
      reversed: false,
      outer: skyline || !Number.isFinite(reach) ? null : { word: 0, flags: 4096 },
    };
    const start = object || make(base);
    cell.versions[base] = start;
    this.cells.push(cell);
    this.ranges = null;
    this.stats.cells = this.cells.length;
    return start;
  }

  static(object, { x, z, y = 5, radius, reach, ...opt }) {
    return this.add({
      id: object.root?.name || object.name || 'sector',
      x,
      z,
      y,
      radius,
      reach,
      base: 0,
      object,
      evict: false,
      ...opt,
    });
  }

  rebuild() {
    const count = Math.ceil(this.cells.length / 4);
    this.ranges = new Float32Array(count * 16);
    this.masks = new Uint8Array(count);
    for (let i = 0; i < count * 4; i++) {
      const p = this.cells[i];
      const j = (i >> 2) * 16 + (i & 3);
      if (!p) {
        this.ranges[j + 12] = -1;
        continue;
      }
      p.offset = j + 12;
      for (const obj of p.versions) {
        if (obj) surveyEnvelope(p, obj);
      }
      this.ranges[j] = p.x;
      this.ranges[j + 4] = p.y;
      this.ranges[j + 8] = p.z;
      this.ranges[j + 12] = p.visibilityRadius;
    }
  }

  cover(c) {
    if (!c.active) return;
    const next = c.active.root || c.active;
    if (!c.previous) {
      handoff(next, 0);
      return;
    }
    const prev = c.previous.root || c.previous;
    const t = reveal(c.fade);
    const k = Math.max(0.002, Math.min(0.998, c.reversed ? 1 - t : t));
    handoff(next, c.reversed ? -k : k);
    handoff(prev, c.reversed ? k : -k);
  }

  finishFade(c) {
    if (!c.previous) return;
    const prev = c.previous.root || c.previous;
    handoff(prev, 0);
    prev.removeFromParent?.();
    c.previous = null;
    c.fade = 1;
    this.fades.delete(c);
    this.cover(c);
  }

  blend(dt) {
    for (const c of this.fades) {
      c.fade = Math.min(1, c.fade + dt * (3.78 + 0.83 * c.advance));
      if (c.fade >= 1 || this.cut) {
        this.finishFade(c);
        continue;
      }
      this.cover(c);
    }
  }

  activate(cell, level) {
    const next = cell.versions[level] || null;
    if (cell.active === next) return;
    const old = cell.active;
    if (next && old && cell.inView && !this.cut) {
      if (cell.previous === next) {
        cell.previous = old;
        cell.active = next;
        cell.level = level;
        cell.fade = 1 - cell.fade;
        cell.reversed = !cell.reversed;
        this.cover(cell);
        return;
      }
      this.finishFade(cell);
      cell.previous = old;
      cell.reversed = false;
      cell.fade = 0;
      this.fades.add(cell);
    } else {
      this.finishFade(cell);
      if (old) (old.root || old).removeFromParent?.();
    }
    if (next) {
      const root = next.root || next;
      surveyEnvelope(cell, next);
      if (this.ranges && cell.offset >= 0) this.ranges[cell.offset] = cell.visibilityRadius;
      if (cell.outer && root.userData?.afEdge !== cell.outer) {
        occupy(root, cell.outer);
        if (!root.userData) root.userData = {};
        root.userData.afEdge = cell.outer;
      }
      this.scene?.add?.(root);
      root.updateWorldMatrix?.(true, true);
      if (!cell.run && !next.update && root.isGroup && root.children.every((v) => v.isInstancedMesh && v.children.length === 0)) {
        fixedInstances(root);
      }
    }
    cell.active = next;
    cell.level = level;
    if (cell.previous) this.cover(cell);
  }

  prepare(camera, viewer, pack, quality = 'high') {
    if (!this.ranges) this.rebuild();
    const { stats, queue } = this;
    const hi = quality === 'high';
    const lo = quality === 'low';
    camera.updateMatrixWorld?.(true);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    for (let i = 0; i < 6; i++) {
      const p = frustum.planes[i];
      p.normal.toArray(this.planes, 4 * i);
      this.planes[4 * i + 3] = p.constant;
    }
    stats.simd = !!pack?.visibility;
    stats.visible = stats.simd
      ? pack.visibility(this.ranges, this.planes, this.masks)
      : visibleFallback(this.ranges, this.planes, this.masks);
    const horizon = camera.userData?.reach ?? 13980;
    const lodScale = horizon < 3000 ? 0.66 : horizon < 6000 ? 0.79 : horizon < 10000 ? 0.91 : 1;
    const optical = (this.optical = Math.max(1, Math.min(1.48, 0.445 * camera.projectionMatrix.elements[5])));
    const middle = Math.sqrt(optical);
    const x = viewer.x;
    const z = viewer.z;
    const jump = d2(x, z, this.center.x, this.center.z) > 53 ** 2;
    this.cut = jump || !this.serial || camera.userData?.updateStep === 0;
    const stepDt = camera.userData?.updateStep ?? 1 / 60;
    this.blend(Math.min(0.055, stepDt));
    this.approach.begin(x - this.center.x, z - this.center.z, stepDt, this.cut, lo);
    this.center.set(x, 0, z);
    queue.length = 0;
    stats.active = 0;
    stats.levels.fill(0);
    this.serial++;

    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      const edge = Math.max(0, Math.sqrt(d2(x, z, c.x, c.z)) - c.radius);
      const inView = (this.masks[i >> 2] & (1 << (i & 3))) !== 0;
      const scopeBoost = camera.userData?.scope ? 1.38 : 1;
      const range = c.reach * lodScale * Math.max(c.skyline ? optical : middle, scopeBoost) * (camera.userData?.scope ? 1 : lo ? 0.801 : 1);
      c.distance = edge;
      c.inView = inView;
      const distant = edge > range;
      const pad = c.outer ? edgePad(range, c.advance) : 0;
      if (edge > horizon || (distant && !c.skyline && edge >= range + pad) || (!inView && edge > (lo ? 68 : 121))) {
        if (c.active) this.activate(c, -1);
        if (c.evict && c.base > 0 && edge > c.mid + this.evictMargin && this.serial - c.used > this.evictAfterFrames) {
          for (let k = 0; k < c.base; k++) {
            if (c.versions[k]) {
              const v = c.versions[k];
              if (v.dispose) v.dispose();
              else this.disposeObjectFn(v.root || v);
              c.versions[k] = null;
            }
          }
        }
        continue;
      }
      if (c.outer) {
        if (distant) lotBand(c.outer, 1 - (edge - range) / pad, edge + c.radius);
        else c.outer.word = 0;
      }
      c.used = this.serial;
      const lead = c.advance * (camera.userData?.flying ? 13 : 6);
      const near = c.high * lodScale * optical * (hi ? 1.22 : lo ? 0.544 : 1) + (c.level === 0 ? this.hysteresisNear : 0) + Math.min(lead, c.high * 0.27);
      const mid = c.mid * lodScale * middle * (hi ? 1.22 : lo ? 0.727 : 1) + (c.level <= 1 && c.level >= 0 ? this.hysteresisMid : 0) + Math.min(lead * 1.799, c.mid * 0.19);
      const visualEdge = c.skyline ? Math.max(edge, Math.abs(camera.position.y - c.y) - c.radius) : edge;
      const desired = distant ? c.base : Math.min(c.base, visualEdge < near ? 0 : visualEdge < mid ? 1 : 2);
      c.target = desired;
      if (desired && c.steps && !distant) {
        this.approach.consider(c, desired - 1, x, z, visualEdge, desired === 1 ? near : mid);
      }
      if (c.versions[desired]) {
        this.activate(c, desired);
      } else {
        if (!c.active) this.activate(c, c.versions[1] ? 1 : c.base);
        c.score = edge + (!inView ? 52 : 0) + desired * 32;
        queue.push(c);
      }
      stats.active++;
      stats.levels[c.level]++;
    }

    queue.sort(orderByScore);
    const start = performance.now();
    const max = jump ? 8 : lo ? 1 : 2;
    let created = 0;
    for (const c of queue) {
      if (created > 0 && (created >= max || performance.now() - start > (jump ? 32 : 2.71))) break;
      c.versions[c.target] = this.approach.demand(c, c.target);
      stats.levels[c.level]--;
      this.activate(c, c.target);
      stats.levels[c.level]++;
      created++;
      stats.built++;
    }
    this.approach.tick(this.serial, queue.length > 0);
    stats.queued = queue.length - created;
    stats.fades = this.fades.size;
    stats.buildMs = Math.round((performance.now() - start) * 100) / 100;
    return stats;
  }

  update(dt, clock, viewer, night) {
    for (const c of this.cells) {
      if (c.run && c.active) c.run(c.active, dt, clock, viewer, night, c.distance);
    }
  }

  dispose() {
    this.approach.clear();
    for (const c of Array.from(this.fades)) this.finishFade(c);
    for (const c of this.cells) {
      for (const v of c.versions) {
        if (v?.dispose) v.dispose();
        else if (v) this.disposeObjectFn(v.root || v);
      }
    }
    this.cells.length = 0;
    this.queue.length = 0;
    this.ranges = null;
    this.masks = null;
  }
}
