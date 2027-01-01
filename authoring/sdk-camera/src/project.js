import {
  AuthoringStore,
  BuildDag,
  SnapshotHistory,
  applyRegenWithLocks,
  canonicalJson,
  diffDocs,
  sha256Hex,
  stableId,
  validateSchema,
} from '@arcforge2/sdk-core';
import { CAMERA_SCHEMAS } from './schemas.js';
import {
  evaluateSequence,
  evaluateShake,
  evaluateTrack,
  simulateFollowRig,
  validateSequenceSemantics,
} from './evaluators.js';

export function createEmptyCameraSequence(opts = {}) {
  return {
    version: opts.version ?? '2.0.0',
    id: opts.id ?? stableId('cam', opts.seed ?? 'default', opts.seed ?? 1),
    seed: opts.seed ?? 1,
    duration: opts.duration ?? 0,
    tracks: [],
    transitions: [],
    shakes: [],
    rigs: [],
    shots: [],
    events: [],
    locks: [],
    overrides: {},
    meta: opts.meta ?? {},
  };
}

function upsertById(list, item) {
  const arr = [...(list ?? [])];
  const idx = arr.findIndex((x) => x.id === item.id);
  if (idx >= 0) arr[idx] = structuredClone(item);
  else arr.push(structuredClone(item));
  return arr;
}

function removeById(list, id) {
  return (list ?? []).filter((x) => x.id !== id);
}

export class CameraProject {
  constructor(initial = null, opts = {}) {
    const doc = initial ? structuredClone(initial) : createEmptyCameraSequence(opts);
    this.store = new AuthoringStore(doc, { schema: CAMERA_SCHEMAS.sequence, label: 'camera-sequence' });
    this.history = new SnapshotHistory({ storageDir: opts.storageDir });
    this.dag = new BuildDag({ cacheFile: opts.cacheFile });
    this._setupDag();
    this.history.commit(this.store.value, { label: 'initial' });
  }

  _setupDag() {
    this.dag
      .addNode({
        id: 'tracks',
        inputs: ({ input }) => ({ tracks: input.tracks ?? [] }),
        build: ({ input }) => (input.tracks ?? []).map((tr) => ({
          ...structuredClone(tr),
          sampleStart: evaluateTrack(tr, tr.keys[0]?.t ?? 0),
          sampleEnd: evaluateTrack(tr, tr.keys[tr.keys.length - 1]?.t ?? 0),
        })),
      })
      .addNode({
        id: 'shakes',
        inputs: ({ input }) => ({ shakes: input.shakes ?? [] }),
        build: ({ input }) => (input.shakes ?? []).map((sh) => ({
          ...structuredClone(sh),
          peakSample: evaluateShake(sh, Math.min(0.05, sh.duration * 0.25)),
        })),
      })
      .addNode({
        id: 'rigs',
        inputs: ({ input }) => ({ rigs: input.rigs ?? [] }),
        build: ({ input }) => structuredClone(input.rigs ?? []),
      })
      .addNode({
        id: 'transitions',
        deps: ['tracks'],
        inputs: ({ input }) => ({ transitions: input.transitions ?? [] }),
        build: ({ input }) => structuredClone(input.transitions ?? []),
      })
      .addNode({
        id: 'manifest',
        deps: ['tracks', 'shakes', 'rigs', 'transitions'],
        inputs: ({ input }) => ({
          id: input.id,
          version: input.version,
          duration: input.duration,
          shots: input.shots ?? [],
          events: input.events ?? [],
        }),
        build: ({ input, depOutputs }) => {
          const compiled = {
            version: input.version,
            id: input.id,
            duration: input.duration,
            tracks: depOutputs.tracks,
            shakes: depOutputs.shakes,
            rigs: depOutputs.rigs,
            transitions: depOutputs.transitions,
            shots: input.shots ?? [],
            events: input.events ?? [],
          };
          return {
            ...compiled,
            sha256: sha256Hex(canonicalJson(compiled)),
          };
        },
      });
  }

  get doc() {
    return this.store.value;
  }

  _updateCollection(key, schema, item) {
    if (schema) {
      const check = validateSchema(item, schema);
      if (!check.valid) {
        const msg = check.issues.map((i) => `${i.path}: ${i.message}`).join('; ');
        throw new Error(`Schema validation failed for ${key}: ${msg}`);
      }
    }
    const next = structuredClone(this.doc);
    next[key] = upsertById(next[key], item);
    this.store.replace(next);
    return item;
  }

  _removeFromCollection(key, id) {
    const next = structuredClone(this.doc);
    const before = (next[key] ?? []).length;
    next[key] = removeById(next[key], id);
    this.store.replace(next);
    return next[key].length < before;
  }

  upsertTrack(track) { return this._updateCollection('tracks', CAMERA_SCHEMAS.track, track); }
  getTrack(id) { return (this.doc.tracks ?? []).find((t) => t.id === id) ?? null; }
  removeTrack(id) { return this._removeFromCollection('tracks', id); }

  upsertTransition(tr) { return this._updateCollection('transitions', CAMERA_SCHEMAS.transition, tr); }
  removeTransition(id) { return this._removeFromCollection('transitions', id); }

  upsertShake(sh) { return this._updateCollection('shakes', CAMERA_SCHEMAS.shake, sh); }
  getShake(id) { return (this.doc.shakes ?? []).find((s) => s.id === id) ?? null; }
  removeShake(id) { return this._removeFromCollection('shakes', id); }

  upsertRig(rig) { return this._updateCollection('rigs', CAMERA_SCHEMAS.rigConfig, rig); }
  getRig(id) { return (this.doc.rigs ?? []).find((r) => r.id === id) ?? null; }
  removeRig(id) { return this._removeFromCollection('rigs', id); }

  upsertShot(shot) {
    const next = structuredClone(this.doc);
    next.shots = upsertById(next.shots, shot);
    if (shot.end > (next.duration ?? 0)) next.duration = shot.end;
    this.store.replace(next);
    return shot;
  }

  patch(ops, opts = {}) { return this.store.patch(ops, opts); }
  lock(targetId, opts = {}) { return this.store.lock(targetId, opts); }
  unlock(targetId, opts = {}) { return this.store.unlock(targetId, opts); }

  regen(nextDoc) {
    const merged = applyRegenWithLocks(this.doc, nextDoc, this.doc.locks ?? [], this.doc.overrides ?? {});
    this.store.replace(merged.doc);
    return merged;
  }

  validate() {
    const schemaRes = validateSchema(this.doc, CAMERA_SCHEMAS.sequence);
    const semRes = validateSequenceSemantics(this.doc);
    const errors = [...schemaRes.issues.filter((i) => i.severity === 'error'), ...semRes.errors];
    const warnings = [...schemaRes.issues.filter((i) => i.severity !== 'error'), ...semRes.warnings];
    return { ok: errors.length === 0, errors, warnings };
  }

  evaluate(time = 0) {
    return evaluateSequence(this.doc, time);
  }

  simulateRig(rigId, probe, targetStates, opts = {}) {
    const rig = this.getRig(rigId);
    if (!rig) throw new Error(`Camera rig "${rigId}" not found.`);
    return simulateFollowRig(rig, probe, targetStates, opts);
  }

  async compile(opts = {}) {
    const validation = this.validate();
    if (!validation.ok && !opts.allowInvalid) {
      const err = new Error(`Camera sequence validation failed: ${validation.errors.map((e) => e.message).join('; ')}`);
      err.issues = validation.errors;
      throw err;
    }
    const result = await this.dag.run(this.doc, { force: opts.force, saveCache: opts.saveCache });
    return {
      manifest: result.outputs.manifest,
      rebuilt: result.rebuilt,
      skipped: result.skipped,
      hashes: result.hashes,
      warnings: validation.warnings,
    };
  }

  commit(label = 'snapshot') { return this.history.commit(this.doc, { label }); }
  snapshots() { return this.history.list(); }

  diff(idA, idB) {
    if (idB === undefined) {
      const prev = this.history.get(idA);
      if (!prev) throw new Error(`Snapshot "${idA}" not found.`);
      return diffDocs(prev, this.doc);
    }
    return this.history.diff(idA, idB);
  }

  rollback(idOrPrefix) {
    const res = this.history.rollback(idOrPrefix);
    this.store.replace(structuredClone(res.doc));
    return res;
  }

  serialize() {
    return canonicalJson(this.doc, 2);
  }
}

export function createCameraProject(initial = null, opts = {}) {
  return new CameraProject(initial, opts);
}
