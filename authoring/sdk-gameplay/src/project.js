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
import { GAMEPLAY_SCHEMAS } from './schemas.js';
import {
  compileSkillMoveLibrary,
  simulateSkill,
  stepQuestGraph,
  tickBehaviorTree,
  validateGameplayBundleSemantics,
} from './evaluators.js';

export function createEmptyGameplayBundle(opts = {}) {
  return {
    version: opts.version ?? '2.0.0',
    id: opts.id ?? stableId('gp', opts.seed ?? 'default', opts.seed ?? 1),
    seed: opts.seed ?? 1,
    triggers: [],
    interactables: [],
    behaviorTrees: [],
    skills: [],
    spawners: [],
    quests: [],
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

export class GameplayProject {
  constructor(initial = null, opts = {}) {
    const doc = initial ? structuredClone(initial) : createEmptyGameplayBundle(opts);
    this.store = new AuthoringStore(doc, { schema: GAMEPLAY_SCHEMAS.bundle, label: 'gameplay-bundle' });
    this.history = new SnapshotHistory({ storageDir: opts.storageDir });
    this.dag = new BuildDag({ cacheFile: opts.cacheFile });
    this._setupDag();
    this.history.commit(this.store.value, { label: 'initial' });
  }

  _setupDag() {
    this.dag
      .addNode({
        id: 'triggers',
        inputs: ({ input }) => ({ triggers: input.triggers ?? [] }),
        build: ({ input }) => structuredClone(input.triggers ?? []),
      })
      .addNode({
        id: 'interactables',
        deps: ['triggers'],
        inputs: ({ input }) => ({ interactables: input.interactables ?? [] }),
        build: ({ input }) => structuredClone(input.interactables ?? []),
      })
      .addNode({
        id: 'behavior-trees',
        inputs: ({ input }) => ({ behaviorTrees: input.behaviorTrees ?? [] }),
        build: ({ input }) => structuredClone(input.behaviorTrees ?? []),
      })
      .addNode({
        id: 'skills',
        inputs: ({ input }) => ({ skills: input.skills ?? [] }),
        build: ({ input }) => {
          const list = input.skills ?? [];
          if (list.length === 0) return { raw: [], moveCount: 0, moveIds: [] };
          const compiled = compileSkillMoveLibrary(list);
          return {
            raw: structuredClone(list),
            moveCount: Object.keys(compiled).length,
            moveIds: Object.keys(compiled),
          };
        },
      })
      .addNode({
        id: 'spawners',
        deps: ['behavior-trees'],
        inputs: ({ input }) => ({ spawners: input.spawners ?? [] }),
        build: ({ input }) => structuredClone(input.spawners ?? []),
      })
      .addNode({
        id: 'quests',
        inputs: ({ input }) => ({ quests: input.quests ?? [] }),
        build: ({ input }) => structuredClone(input.quests ?? []),
      })
      .addNode({
        id: 'manifest',
        deps: ['triggers', 'interactables', 'behavior-trees', 'skills', 'spawners', 'quests'],
        inputs: ({ input }) => ({ id: input.id, version: input.version, seed: input.seed ?? 1 }),
        build: ({ input, depOutputs }) => {
          const compiled = {
            version: input.version,
            id: input.id,
            seed: input.seed ?? 1,
            triggers: depOutputs.triggers,
            interactables: depOutputs.interactables,
            behaviorTrees: depOutputs['behavior-trees'],
            skills: depOutputs.skills.raw,
            moveIds: depOutputs.skills.moveIds,
            spawners: depOutputs.spawners,
            quests: depOutputs.quests,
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

  upsertTrigger(t) { return this._updateCollection('triggers', GAMEPLAY_SCHEMAS.trigger, t); }
  getTrigger(id) { return (this.doc.triggers ?? []).find((x) => x.id === id) ?? null; }
  removeTrigger(id) { return this._removeFromCollection('triggers', id); }

  upsertInteractable(it) { return this._updateCollection('interactables', GAMEPLAY_SCHEMAS.interactable, it); }
  getInteractable(id) { return (this.doc.interactables ?? []).find((x) => x.id === id) ?? null; }
  removeInteractable(id) { return this._removeFromCollection('interactables', id); }

  upsertBehaviorTree(bt) { return this._updateCollection('behaviorTrees', GAMEPLAY_SCHEMAS.behaviorTree, bt); }
  getBehaviorTree(id) { return (this.doc.behaviorTrees ?? []).find((x) => x.id === id) ?? null; }
  removeBehaviorTree(id) { return this._removeFromCollection('behaviorTrees', id); }

  upsertSkill(sk) { return this._updateCollection('skills', GAMEPLAY_SCHEMAS.skill, sk); }
  getSkill(id) { return (this.doc.skills ?? []).find((x) => x.id === id) ?? null; }
  removeSkill(id) { return this._removeFromCollection('skills', id); }

  upsertSpawner(sp) { return this._updateCollection('spawners', GAMEPLAY_SCHEMAS.spawner, sp); }
  getSpawner(id) { return (this.doc.spawners ?? []).find((x) => x.id === id) ?? null; }
  removeSpawner(id) { return this._removeFromCollection('spawners', id); }

  upsertQuest(q) { return this._updateCollection('quests', GAMEPLAY_SCHEMAS.quest, q); }
  getQuest(id) { return (this.doc.quests ?? []).find((x) => x.id === id) ?? null; }
  removeQuest(id) { return this._removeFromCollection('quests', id); }

  patch(ops, opts = {}) { return this.store.patch(ops, opts); }
  lock(targetId, opts = {}) { return this.store.lock(targetId, opts); }
  unlock(targetId, opts = {}) { return this.store.unlock(targetId, opts); }

  regen(nextDoc) {
    const merged = applyRegenWithLocks(this.doc, nextDoc, this.doc.locks ?? [], this.doc.overrides ?? {});
    this.store.replace(merged.doc);
    return merged;
  }

  validate() {
    const schemaRes = validateSchema(this.doc, GAMEPLAY_SCHEMAS.bundle);
    const semRes = validateGameplayBundleSemantics(this.doc);
    const errors = [...schemaRes.issues.filter((i) => i.severity === 'error'), ...semRes.errors];
    const warnings = [...schemaRes.issues.filter((i) => i.severity !== 'error'), ...semRes.warnings];
    return { ok: errors.length === 0, errors, warnings };
  }

  tickBt(id, blackboard = {}, dt = 1 / 60, handlers = {}) {
    const bt = this.getBehaviorTree(id);
    if (!bt) throw new Error(`Behavior tree "${id}" not found.`);
    return tickBehaviorTree(bt, blackboard, dt, handlers);
  }

  stepQuest(id, events = [], blackboard = {}) {
    const quest = this.getQuest(id);
    if (!quest) throw new Error(`Quest "${id}" not found.`);
    return stepQuestGraph(quest, events, blackboard);
  }

  simulate(skillId, target = { id: 'dummy', x: 0, y: 0, z: 2.0, radius: 0.5 }, opts = {}) {
    const entry = this.getSkill(skillId);
    if (!entry) throw new Error(`Skill "${skillId}" not found.`);
    return simulateSkill(this.doc.skills, target, { ...opts, entryId: skillId });
  }

  async compile(opts = {}) {
    const validation = this.validate();
    if (!validation.ok && !opts.allowInvalid) {
      const err = new Error(`Gameplay bundle validation failed: ${validation.errors.map((e) => e.message).join('; ')}`);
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

export function createGameplayProject(initial = null, opts = {}) {
  return new GameplayProject(initial, opts);
}
