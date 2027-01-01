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
import {
  normalizeEmitterConfig,
  normalizeForceFieldConfig,
  normalizeTrailConfig,
  normalizeVfxTimelineTrack,
} from '@arcforge2/vfx';
import { VFX_SCHEMAS } from './schemas.js';
import { VFX_CAPABILITIES, sampleBundleAt, validateVfxBundleSemantics } from './evaluators.js';

export function createEmptyVfxBundle(opts = {}) {
  return {
    version: opts.version ?? '2.0.0',
    id: opts.id ?? stableId('vfx', opts.seed ?? 'default', opts.seed ?? 1),
    seed: opts.seed ?? 1,
    emitters: [],
    trails: [],
    forceFields: [],
    timelines: [],
    socketBindings: [],
    materialParamTracks: [],
    eventTriggers: [],
    refractionSlots: [],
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

export class VfxProject {
  /**
   * @param {object} [initial]
   * @param {{ storageDir?: string, cacheFile?: string }} [opts]
   */
  constructor(initial = null, opts = {}) {
    const doc = initial ? structuredClone(initial) : createEmptyVfxBundle(opts);
    this.store = new AuthoringStore(doc, { schema: VFX_SCHEMAS.bundle, label: 'vfx-bundle' });
    this.history = new SnapshotHistory({ storageDir: opts.storageDir });
    this.dag = new BuildDag({ cacheFile: opts.cacheFile });
    this._setupDag();
    this.history.commit(this.store.value, { label: 'initial' });
  }

  _setupDag() {
    this.dag
      .addNode({
        id: 'emitters',
        inputs: ({ input }) => ({ emitters: input.emitters ?? [] }),
        build: ({ input }) => (input.emitters ?? []).map((e) => normalizeEmitterConfig(e)),
      })
      .addNode({
        id: 'trails',
        inputs: ({ input }) => ({ trails: input.trails ?? [] }),
        build: ({ input }) => (input.trails ?? []).map((tr) => normalizeTrailConfig(tr)),
      })
      .addNode({
        id: 'force-fields',
        inputs: ({ input }) => ({ forceFields: input.forceFields ?? [] }),
        build: ({ input }) => (input.forceFields ?? []).map((f) => normalizeForceFieldConfig(f)),
      })
      .addNode({
        id: 'timelines',
        deps: ['emitters', 'trails', 'force-fields'],
        inputs: ({ input }) => ({ timelines: input.timelines ?? [] }),
        build: ({ input }) => (input.timelines ?? []).map((tl) => normalizeVfxTimelineTrack(tl)),
      })
      .addNode({
        id: 'bindings',
        deps: ['emitters', 'trails', 'timelines'],
        inputs: ({ input }) => ({
          socketBindings: input.socketBindings ?? [],
          materialParamTracks: input.materialParamTracks ?? [],
          eventTriggers: input.eventTriggers ?? [],
        }),
        build: ({ input }) => structuredClone({
          socketBindings: input.socketBindings ?? [],
          materialParamTracks: input.materialParamTracks ?? [],
          eventTriggers: input.eventTriggers ?? [],
        }),
      })
      .addNode({
        id: 'refraction',
        inputs: ({ input }) => ({ refractionSlots: input.refractionSlots ?? [] }),
        build: ({ input }) => ({
          capability: 'future-plan',
          note: VFX_CAPABILITIES.grabPassRefractionNote,
          slots: (input.refractionSlots ?? []).map((s) => ({
            ...s,
            capability: s.mode === 'grab-pass-future-plan' ? 'future-plan' : 'heat-distortion-slot',
          })),
        }),
      })
      .addNode({
        id: 'manifest',
        deps: ['emitters', 'trails', 'force-fields', 'timelines', 'bindings', 'refraction'],
        inputs: ({ input }) => ({ id: input.id, version: input.version, seed: input.seed ?? 1 }),
        build: ({ input, depOutputs }) => {
          const compiled = {
            version: input.version,
            id: input.id,
            seed: input.seed ?? 1,
            capabilities: VFX_CAPABILITIES,
            emitters: depOutputs.emitters,
            trails: depOutputs.trails,
            forceFields: depOutputs['force-fields'],
            timelines: depOutputs.timelines,
            socketBindings: depOutputs.bindings.socketBindings,
            materialParamTracks: depOutputs.bindings.materialParamTracks,
            eventTriggers: depOutputs.bindings.eventTriggers,
            refraction: depOutputs.refraction,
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

  upsertEmitter(emitter) {
    return this._updateCollection('emitters', VFX_SCHEMAS.emitter, emitter);
  }
  getEmitter(id) {
    return (this.doc.emitters ?? []).find((e) => e.id === id) ?? null;
  }
  removeEmitter(id) {
    return this._removeFromCollection('emitters', id);
  }

  upsertTrail(trail) {
    return this._updateCollection('trails', VFX_SCHEMAS.trail, trail);
  }
  getTrail(id) {
    return (this.doc.trails ?? []).find((t) => t.id === id) ?? null;
  }
  removeTrail(id) {
    return this._removeFromCollection('trails', id);
  }

  upsertForceField(field) {
    return this._updateCollection('forceFields', VFX_SCHEMAS.forceField, field);
  }
  getForceField(id) {
    return (this.doc.forceFields ?? []).find((f) => f.id === id) ?? null;
  }
  removeForceField(id) {
    return this._removeFromCollection('forceFields', id);
  }

  upsertTimeline(timeline) {
    return this._updateCollection('timelines', VFX_SCHEMAS.timeline, timeline);
  }
  getTimeline(id) {
    return (this.doc.timelines ?? []).find((t) => t.id === id) ?? null;
  }
  removeTimeline(id) {
    return this._removeFromCollection('timelines', id);
  }

  upsertSocketBinding(binding) {
    return this._updateCollection('socketBindings', null, binding);
  }
  upsertMaterialParamTrack(track) {
    return this._updateCollection('materialParamTracks', null, track);
  }
  upsertEventTrigger(trigger) {
    return this._updateCollection('eventTriggers', null, trigger);
  }
  upsertRefractionSlot(slot) {
    return this._updateCollection('refractionSlots', null, slot);
  }

  patch(ops, opts = {}) {
    return this.store.patch(ops, opts);
  }

  lock(targetId, opts = {}) {
    return this.store.lock(targetId, opts);
  }

  unlock(targetId, opts = {}) {
    return this.store.unlock(targetId, opts);
  }

  regen(nextDoc) {
    const merged = applyRegenWithLocks(this.doc, nextDoc, this.doc.locks ?? [], this.doc.overrides ?? {});
    this.store.replace(merged.doc);
    return merged;
  }

  validate() {
    const schemaRes = validateSchema(this.doc, VFX_SCHEMAS.bundle);
    const semRes = validateVfxBundleSemantics(this.doc);
    const errors = [...schemaRes.issues.filter((i) => i.severity === 'error'), ...semRes.errors];
    const warnings = [...schemaRes.issues.filter((i) => i.severity !== 'error'), ...semRes.warnings];
    return { ok: errors.length === 0, errors, warnings };
  }

  sample(time = 0, opts = {}) {
    return sampleBundleAt(this.doc, time, opts);
  }

  async compile(opts = {}) {
    const validation = this.validate();
    if (!validation.ok && !opts.allowInvalid) {
      const err = new Error(`VFX bundle validation failed: ${validation.errors.map((e) => e.message).join('; ')}`);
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

  commit(label = 'snapshot') {
    return this.history.commit(this.doc, { label });
  }

  snapshots() {
    return this.history.list();
  }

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

export function createVfxProject(initial = null, opts = {}) {
  return new VfxProject(initial, opts);
}
