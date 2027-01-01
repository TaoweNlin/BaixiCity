// Headless Animation Editor SDK manager built strictly on @arcforge2/animation.
// Zero edits to skeleton/IK solvers!
// Features:
//   - Declarative JSON Schema validation (RigProfile, Pose, Clip, BlendTree, StateMachine, ActionSet)
//   - CRUD + atomic batch patch, locks[]/overrides, SnapshotHistory diff/rollback
//   - Incremental BuildDag (rigs -> poses -> clips -> blendTrees -> stateMachines -> mmdb)
//   - Proportion-aware retarget(actionset, srcRig, dstRig)
//   - evaluate(clipOrFsm, time, rig) returning grounded 29-ch poses + events + active cancel windows

import {
  DEFAULT_RIG_PROFILE,
  createAnimStateMachine,
  createBlendTree,
  createRetargeter,
  createRigProfile,
  decodeSemanticPose,
  encodeSemanticPose,
  evaluateClip,
  getProfileMetrics,
  resolveRigProfile,
} from '@arcforge2/animation';
import {
  AuthoringStore,
  BuildDag,
  SnapshotHistory,
  applyRegenWithLocks,
  assertValid,
  canonicalJson,
  diffDocs,
  validateSchema,
} from '@arcforge2/sdk-core';
import {
  ACTIONSET_SCHEMA,
  BLEND_TREE_SCHEMA,
  CLIP_SCHEMA,
  POSE_SCHEMA,
  RIG_PROFILE_SCHEMA,
  STATE_MACHINE_SCHEMA,
} from './schema-loader.js';
import { bakeMmdb } from './mmdb.js';

export const ACTIONSET_VERSION = 1;

function cloneDefaultActionSet(opts = {}) {
  return {
    version: ACTIONSET_VERSION,
    id: opts.id ?? 'actionset-default',
    name: String(opts.name ?? 'Default ActionSet'),
    seed: Number.isInteger(opts.seed) ? opts.seed : 1,
    rigs: opts.rigs ? structuredClone(opts.rigs) : {},
    poses: opts.poses ? structuredClone(opts.poses) : {},
    clips: opts.clips ? structuredClone(opts.clips) : {},
    blendTrees: opts.blendTrees ? structuredClone(opts.blendTrees) : {},
    stateMachines: opts.stateMachines ? structuredClone(opts.stateMachines) : {},
    locks: Array.isArray(opts.locks) ? structuredClone(opts.locks) : [],
    overrides: opts.overrides ? structuredClone(opts.overrides) : {},
  };
}

/**
 * Resolve a blend tree definition by inlining referenced `clipId` entries from a clip map.
 */
function hydrateBlendTree(treeDef, clipsMap = {}) {
  const out = structuredClone(treeDef);
  out.nodes = (out.nodes ?? []).map((node) => {
    if (node.clip) return node;
    if (node.clipId && clipsMap[node.clipId]) {
      return { ...node, clip: structuredClone(clipsMap[node.clipId]) };
    }
    throw new Error(`BlendTree "${treeDef.id}" node references unknown clipId "${node.clipId}"`);
  });
  return out;
}

/**
 * Resolve a state machine definition by inlining referenced `clipId`, `blendTreeId`, and `poseId`.
 */
function hydrateStateMachine(smDef, clipsMap = {}, treesMap = {}, posesMap = {}) {
  const out = structuredClone(smDef);
  for (const [stateId, s] of Object.entries(out.states ?? {})) {
    if (s.clipId && !s.clip) {
      if (!clipsMap[s.clipId]) {
        throw new Error(`StateMachine "${smDef.id}" state "${stateId}" references unknown clipId "${s.clipId}"`);
      }
      s.clip = structuredClone(clipsMap[s.clipId]);
    }
    if (s.blendTreeId && !s.blendTree && !s.tree) {
      if (!treesMap[s.blendTreeId]) {
        throw new Error(`StateMachine "${smDef.id}" state "${stateId}" references unknown blendTreeId "${s.blendTreeId}"`);
      }
      s.blendTree = hydrateBlendTree(treesMap[s.blendTreeId], clipsMap);
    } else if (s.blendTree) {
      s.blendTree = hydrateBlendTree(s.blendTree, clipsMap);
    } else if (s.tree) {
      s.tree = hydrateBlendTree(s.tree, clipsMap);
    }
    if (s.poseId && !s.pose) {
      if (!posesMap[s.poseId]) {
        throw new Error(`StateMachine "${smDef.id}" state "${stateId}" references unknown poseId "${s.poseId}"`);
      }
      s.pose = structuredClone(posesMap[s.poseId]);
    }
  }
  return out;
}

/**
 * Compute groundedness metrics from a solved IK skeleton (returned by @arcforge2/animation's solve()).
 */
function computeGroundMetrics(solved, profile) {
  if (!solved) return { grounded: true, minFootY: 0, hipY: 0 };
  const footRY = Array.isArray(solved.footR) ? solved.footR[1] : 0;
  const footLY = Array.isArray(solved.footL) ? solved.footL[1] : 0;
  const hipY = Array.isArray(solved.hip) ? solved.hip[1] : (solved.pelvis?.[1] ?? 0);
  const floor = profile.footFloor ?? 0;
  const minFootY = Math.min(footRY, footLY);
  return {
    grounded: minFootY >= -0.02,
    floorHeight: floor,
    minFootY,
    hipY,
  };
}

/**
 * Proportion-aware retargeting of a clip, array of clips, or complete actionset document
 * between any two RigProfiles (e.g. 1.62m slim vs 1.88m broad-shouldered).
 * Built strictly on @arcforge2/animation's `createRetargeter` (zero edits to solvers).
 *
 * @param {object | Array<object>} target - ActionSet doc, single Clip def, or Array of Clip defs
 * @param {string | object} srcRigInput
 * @param {string | object} dstRigInput
 * @param {{ clampReach?: number; preserveGroundContact?: boolean }} [options]
 */
export function retarget(target, srcRigInput, dstRigInput, options = {}) {
  const srcRig = resolveRigProfile(typeof srcRigInput === 'object' && srcRigInput?.height ? createRigProfile(srcRigInput) : srcRigInput);
  const dstRig = resolveRigProfile(typeof dstRigInput === 'object' && dstRigInput?.height ? createRigProfile(dstRigInput) : dstRigInput);
  const retargeter = createRetargeter(srcRig, dstRig, options);

  // Single clip
  if (target && Array.isArray(target.keys)) {
    return retargeter.retargetClip(target, options);
  }

  // Array of clips
  if (Array.isArray(target)) {
    return target.map((c) => retargeter.retargetClip(c, options));
  }

  // Full actionset document
  if (target && typeof target === 'object' && (target.clips || target.poses || target.stateMachines)) {
    const out = structuredClone(target);
    out.sourceProfile = srcRig.id;
    out.targetProfile = dstRig.id;
    out.scaleRatios = { ...retargeter.ratios };
    out.rigs = { ...(out.rigs ?? {}), [srcRig.id]: srcRig, [dstRig.id]: dstRig };

    if (out.poses) {
      const nextPoses = {};
      for (const [id, pose] of Object.entries(out.poses)) {
        const ch = encodeSemanticPose(pose);
        const rt = retargeter.retargetPose(ch, options);
        nextPoses[id] = Array.isArray(pose) ? rt : { ...decodeSemanticPose(rt), ...(pose.id ? { id: pose.id } : {}) };
      }
      out.poses = nextPoses;
    }

    if (out.clips) {
      const nextClips = {};
      for (const [id, clip] of Object.entries(out.clips)) {
        nextClips[id] = retargeter.retargetClip(clip, options);
      }
      out.clips = nextClips;
    }

    if (out.blendTrees) {
      for (const bt of Object.values(out.blendTrees)) {
        for (const node of bt.nodes ?? []) {
          if (node.clip && Array.isArray(node.clip.keys)) {
            node.clip = retargeter.retargetClip(node.clip, options);
          }
        }
      }
    }

    if (out.stateMachines) {
      for (const sm of Object.values(out.stateMachines)) {
        sm.profile = dstRig.id;
        for (const state of Object.values(sm.states ?? {})) {
          if (state.clip && Array.isArray(state.clip.keys)) {
            state.clip = retargeter.retargetClip(state.clip, options);
          }
          if (state.pose) {
            const ch = encodeSemanticPose(state.pose);
            const rt = retargeter.retargetPose(ch, options);
            state.pose = Array.isArray(state.pose) ? rt : decodeSemanticPose(rt);
          }
        }
      }
    }

    return out;
  }

  // Raw 29-channel pose array or named semantic pose object
  if (Array.isArray(target) || (target && typeof target === 'object')) {
    const ch = encodeSemanticPose(target);
    const rt = retargeter.retargetPose(ch, options);
    return {
      sourceProfile: srcRig.id,
      targetProfile: dstRig.id,
      ratios: { ...retargeter.ratios },
      channels: rt,
      pose: decodeSemanticPose(rt),
    };
  }

  throw new TypeError('retarget() requires a clip, clip array, actionset, or pose');
}

/**
 * Evaluate a clip, blend tree, or state machine at `time` (seconds) on `rigInput`,
 * returning grounded 29-ch pose, semantic pose, solved IK skeleton, fired events,
 * active cancel windows, and root motion.
 *
 * @param {object} clipOrFsm
 * @param {number} time
 * @param {string | object} [rigInput]
 * @param {{
 *   loop?: boolean;
 *   prevTime?: number;
 *   dt?: number;
 *   params?: Record<string, any>;
 *   triggers?: string[];
 *   clips?: Record<string, object>;
 *   blendTrees?: Record<string, object>;
 *   poses?: Record<string, object>;
 * }} [options]
 */
export function evaluate(clipOrFsm, time, rigInput = DEFAULT_RIG_PROFILE, options = {}) {
  if (!clipOrFsm || typeof clipOrFsm !== 'object') {
    throw new TypeError('evaluate() requires a clip, blendTree, or stateMachine object');
  }
  const rig = resolveRigProfile(typeof rigInput === 'object' && rigInput?.height ? createRigProfile(rigInput) : rigInput);
  const dt = Number.isFinite(options.dt) && options.dt > 0 ? options.dt : 1 / 60;
  const targetTime = Math.max(0, Number.isFinite(time) ? time : 0);

  // State Machine evaluation: step deterministically from t=0 to targetTime
  if (clipOrFsm.states && typeof clipOrFsm.states === 'object') {
    const hydrated = hydrateStateMachine(
      clipOrFsm,
      options.clips ?? {},
      options.blendTrees ?? {},
      options.poses ?? {},
    );
    const fsm = createAnimStateMachine(hydrated, { profile: rig, solve: true });
    if (options.params) {
      for (const [k, v] of Object.entries(options.params)) fsm.setParam(k, v);
    }
    const triggerSchedule = Array.isArray(options.triggers) ? options.triggers : [];
    const steps = Math.max(1, Math.round(targetTime / dt));
    const events = [];
    let last = null;

    for (let i = 0; i < steps; i++) {
      const tCur = i * dt;
      for (const tr of triggerSchedule) {
        if (typeof tr === 'string' && i === 0) {
          fsm.trigger(tr);
        } else if (tr && typeof tr === 'object' && tr.name && tCur >= (tr.at ?? 0) && tCur - dt < (tr.at ?? 0)) {
          fsm.trigger(tr.name);
        }
      }
      last = fsm.step(dt, options.params ?? null);
      if (last.events.length > 0) events.push(...last.events);
    }
    const transitionHistory = fsm.transitionHistory;
    fsm.dispose();

    return {
      kind: 'stateMachine',
      id: clipOrFsm.id ?? 'fsm',
      rigId: rig.id,
      time: targetTime,
      state: last.state,
      stateTime: last.stateTime,
      inTransition: last.inTransition,
      transitionProgress: last.transitionProgress,
      transitionHistory,
      channels: last.channels,
      semanticPose: decodeSemanticPose(last.channels),
      rootMotion: last.rootMotion,
      events,
      cancelWindows: last.cancelWindows,
      canCancel: last.canCancel,
      solved: last.solved,
      grounding: computeGroundMetrics(last.solved, rig),
    };
  }

  // Blend Tree evaluation
  if ((clipOrFsm.type === '1d' || clipOrFsm.type === '2d') && Array.isArray(clipOrFsm.nodes)) {
    const hydrated = hydrateBlendTree(clipOrFsm, options.clips ?? {});
    const tree = createBlendTree(hydrated);
    const res = tree.evaluate(targetTime, options.params ?? {}, {
      loop: options.loop ?? true,
      prevTime: options.prevTime,
      dt,
      profile: rig,
      solve: true,
    });
    return {
      kind: 'blendTree',
      id: res.id,
      rigId: rig.id,
      time: targetTime,
      weights: res.weights,
      channels: res.channels,
      semanticPose: decodeSemanticPose(res.channels),
      rootMotion: res.rootMotion,
      events: res.events,
      cancelWindows: res.cancelWindows,
      canCancel: res.canCancel,
      solved: res.solved,
      grounding: computeGroundMetrics(res.solved, rig),
    };
  }

  // Single Clip evaluation
  const res = evaluateClip(clipOrFsm, targetTime, {
    loop: options.loop ?? Boolean(clipOrFsm.loop),
    prevTime: options.prevTime,
    dt,
    profile: rig,
    solve: true,
  });

  return {
    kind: 'clip',
    id: res.id,
    rigId: rig.id,
    time: res.time,
    normalizedTime: res.normalizedTime,
    duration: res.duration,
    finished: res.finished,
    channels: res.channels,
    semanticPose: decodeSemanticPose(res.channels),
    rootMotion: res.rootMotion,
    events: res.events,
    cancelWindows: res.cancelWindows,
    canCancel: res.canCancel,
    solved: res.solved,
    grounding: computeGroundMetrics(res.solved, rig),
  };
}

/**
 * Stateful authoring manager for an ActionSet document (CRUD, batch patch, locks,
 * snapshots, diff/rollback, incremental BuildDag, retarget, bakeMmdb, evaluate).
 */
export class AnimationProject {
  /**
   * @param {{
   *   actionset?: object;
   *   id?: string;
   *   name?: string;
   *   seed?: number;
   *   storageDir?: string;
   *   cacheFile?: string;
   * }} [options]
   */
  constructor(options = {}) {
    const initial = options.actionset ? structuredClone(options.actionset) : cloneDefaultActionSet(options);
    if (initial.version === undefined) initial.version = ACTIONSET_VERSION;
    for (const k of ['rigs', 'poses', 'clips', 'blendTrees', 'stateMachines', 'overrides']) {
      if (!initial[k]) initial[k] = {};
    }
    if (!Array.isArray(initial.locks)) initial.locks = [];
    assertValid(initial, ACTIONSET_SCHEMA, 'actionset');

    this.store = new AuthoringStore(initial, { schema: ACTIONSET_SCHEMA, label: 'actionset' });
    this.history = new SnapshotHistory(options.storageDir ? { storageDir: options.storageDir } : {});
    this.dag = new BuildDag(options.cacheFile ? { cacheFile: options.cacheFile } : {});
    this._setupDag();
    this.history.commit(this.store.value, { label: 'init' });
  }

  _setupDag() {
    const self = this;
    this.dag.addNode({
      id: 'rigs',
      deps: [],
      inputs: ({ input }) => input.rigs ?? {},
      build: ({ input }) => {
        const out = {};
        for (const [id, spec] of Object.entries(input.rigs ?? {})) {
          out[id] = { profile: createRigProfile(spec), metrics: getProfileMetrics(createRigProfile(spec)) };
        }
        return out;
      },
    });
    this.dag.addNode({
      id: 'poses',
      deps: [],
      inputs: ({ input }) => input.poses ?? {},
      build: ({ input }) => {
        const out = {};
        for (const [id, pose] of Object.entries(input.poses ?? {})) {
          out[id] = encodeSemanticPose(pose);
        }
        return out;
      },
    });
    this.dag.addNode({
      id: 'clips',
      deps: ['poses'],
      inputs: ({ input }) => input.clips ?? {},
      build: ({ input }) => structuredClone(input.clips ?? {}),
    });
    this.dag.addNode({
      id: 'blendTrees',
      deps: ['clips'],
      inputs: ({ input }) => input.blendTrees ?? {},
      build: ({ input, depOutputs }) => {
        const out = {};
        for (const [id, bt] of Object.entries(input.blendTrees ?? {})) {
          out[id] = hydrateBlendTree(bt, depOutputs.clips);
        }
        return out;
      },
    });
    this.dag.addNode({
      id: 'stateMachines',
      deps: ['clips', 'blendTrees', 'poses'],
      inputs: ({ input }) => input.stateMachines ?? {},
      build: ({ input, depOutputs }) => {
        const out = {};
        for (const [id, sm] of Object.entries(input.stateMachines ?? {})) {
          out[id] = hydrateStateMachine(sm, depOutputs.clips, depOutputs.blendTrees, self.store.value.poses);
        }
        return out;
      },
    });
    this.dag.addNode({
      id: 'mmdb',
      deps: ['rigs', 'clips'],
      inputs: ({ input }) => ({ clips: Object.keys(input.clips ?? {}).sort(), rigIds: Object.keys(input.rigs ?? {}).sort() }),
      build: ({ depOutputs }) => {
        const clipList = Object.values(depOutputs.clips);
        if (clipList.length === 0) return null;
        const firstRigId = Object.keys(depOutputs.rigs).sort()[0];
        const rig = firstRigId ? depOutputs.rigs[firstRigId].profile : DEFAULT_RIG_PROFILE;
        return bakeMmdb(clipList, rig);
      },
    });
  }

  get actionset() {
    return this.store.value;
  }

  upsertRig(rigSpec) {
    assertValid(rigSpec, RIG_PROFILE_SCHEMA, `rig "${rigSpec?.id ?? ''}"`);
    const profile = createRigProfile(rigSpec);
    this.store.patch([{ op: 'upsert', path: `/rigs/${rigSpec.id}`, value: structuredClone(rigSpec) }], { createParents: true });
    const snap = this.history.commit(this.store.value, { label: `rig:${rigSpec.id}` });
    return { rig: rigSpec, profile, metrics: getProfileMetrics(profile), snapshotId: snap.id };
  }

  upsertPose(id, poseDef) {
    assertValid(poseDef, POSE_SCHEMA, `pose "${id}"`);
    this.store.patch([{ op: 'upsert', path: `/poses/${id}`, value: structuredClone(poseDef) }], { createParents: true });
    const snap = this.history.commit(this.store.value, { label: `pose:${id}` });
    return { id, pose: poseDef, channels: encodeSemanticPose(poseDef), snapshotId: snap.id };
  }

  upsertClip(clipDef) {
    assertValid(clipDef, CLIP_SCHEMA, `clip "${clipDef?.id ?? ''}"`);
    this.store.patch([{ op: 'upsert', path: `/clips/${clipDef.id}`, value: structuredClone(clipDef) }], { createParents: true });
    const snap = this.history.commit(this.store.value, { label: `clip:${clipDef.id}` });
    return { clip: clipDef, snapshotId: snap.id };
  }

  upsertBlendTree(treeDef) {
    assertValid(treeDef, BLEND_TREE_SCHEMA, `blendTree "${treeDef?.id ?? ''}"`);
    this.store.patch([{ op: 'upsert', path: `/blendTrees/${treeDef.id}`, value: structuredClone(treeDef) }], { createParents: true });
    const snap = this.history.commit(this.store.value, { label: `blendTree:${treeDef.id}` });
    return { blendTree: treeDef, snapshotId: snap.id };
  }

  upsertStateMachine(smDef) {
    assertValid(smDef, STATE_MACHINE_SCHEMA, `stateMachine "${smDef?.id ?? ''}"`);
    this.store.patch([{ op: 'upsert', path: `/stateMachines/${smDef.id}`, value: structuredClone(smDef) }], { createParents: true });
    const snap = this.history.commit(this.store.value, { label: `fsm:${smDef.id}` });
    return { stateMachine: smDef, snapshotId: snap.id };
  }

  patch(ops, opts = {}) {
    const res = this.store.patch(ops, opts);
    if (!opts.dryRun) {
      this.history.commit(this.store.value, { label: opts.label ?? `patch:${ops.length}` });
    }
    return res;
  }

  lock(targetIdOrPath, opts = {}) {
    const res = this.store.lock(targetIdOrPath, opts);
    this.history.commit(this.store.value, { label: `lock:${targetIdOrPath}` });
    return res;
  }

  unlock(targetIdOrPath, opts = {}) {
    const res = this.store.unlock(targetIdOrPath, opts);
    this.history.commit(this.store.value, { label: `unlock:${targetIdOrPath}` });
    return res;
  }

  regen(nextActionSet, opts = {}) {
    const merged = applyRegenWithLocks(
      this.store.value,
      nextActionSet,
      opts.locks ?? this.store.value.locks,
      opts.overrides ?? this.store.value.overrides,
    );
    assertValid(merged.doc, ACTIONSET_SCHEMA, 'regenerated actionset');
    this.store.replace(merged.doc);
    const snap = this.history.commit(this.store.value, { label: 'regen' });
    return { ...merged, snapshotId: snap.id };
  }

  retargetTo(srcRigIdOrSpec, dstRigIdOrSpec, opts = {}) {
    const src = typeof srcRigIdOrSpec === 'string' && this.store.value.rigs[srcRigIdOrSpec]
      ? this.store.value.rigs[srcRigIdOrSpec]
      : srcRigIdOrSpec;
    const dst = typeof dstRigIdOrSpec === 'string' && this.store.value.rigs[dstRigIdOrSpec]
      ? this.store.value.rigs[dstRigIdOrSpec]
      : dstRigIdOrSpec;
    return retarget(this.store.value, src, dst, opts);
  }

  evaluate(idOrDef, time, rigIdOrSpec, opts = {}) {
    const a = this.store.value;
    let target = idOrDef;
    if (typeof idOrDef === 'string') {
      target = a.stateMachines[idOrDef] ?? a.blendTrees[idOrDef] ?? a.clips[idOrDef];
      if (!target) {
        const err = new Error(`Animation asset not found: "${idOrDef}"`);
        err.code = 'NOT_FOUND';
        throw err;
      }
    }
    const rig = typeof rigIdOrSpec === 'string' && a.rigs[rigIdOrSpec]
      ? a.rigs[rigIdOrSpec]
      : (rigIdOrSpec ?? DEFAULT_RIG_PROFILE);
    return evaluate(target, time, rig, {
      ...opts,
      clips: a.clips,
      blendTrees: a.blendTrees,
      poses: a.poses,
    });
  }

  bakeMmdb(rigIdOrSpec, opts = {}) {
    const a = this.store.value;
    const rig = typeof rigIdOrSpec === 'string' && a.rigs[rigIdOrSpec]
      ? a.rigs[rigIdOrSpec]
      : (rigIdOrSpec ?? DEFAULT_RIG_PROFILE);
    return bakeMmdb(Object.values(a.clips), rig, opts);
  }

  async build(opts = {}) {
    return this.dag.run(this.store.value, opts);
  }

  validate() {
    const a = this.store.value;
    const issues = [];
    const rootCheck = validateSchema(a, ACTIONSET_SCHEMA);
    if (!rootCheck.valid) issues.push(...rootCheck.issues);

    for (const [id, rig] of Object.entries(a.rigs)) {
      const r = validateSchema(rig, RIG_PROFILE_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/rigs/${id}${i.path}` })));
    }
    for (const [id, pose] of Object.entries(a.poses)) {
      const r = validateSchema(pose, POSE_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/poses/${id}${i.path}` })));
    }
    for (const [id, clip] of Object.entries(a.clips)) {
      const r = validateSchema(clip, CLIP_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/clips/${id}${i.path}` })));
      for (const w of clip.cancelWindows ?? []) {
        if (w.end < w.start) {
          issues.push({ code: 'INVALID_WINDOW', path: `/clips/${id}/cancelWindows/${w.id}`, message: `end (${w.end}) < start (${w.start})`, severity: 'error' });
        }
      }
    }
    for (const [id, bt] of Object.entries(a.blendTrees)) {
      const r = validateSchema(bt, BLEND_TREE_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/blendTrees/${id}${i.path}` })));
      for (const n of bt.nodes ?? []) {
        if (n.clipId && !a.clips[n.clipId]) {
          issues.push({ code: 'MISSING_CLIP', path: `/blendTrees/${id}`, message: `Unknown clipId "${n.clipId}"`, severity: 'error' });
        }
      }
    }
    for (const [id, sm] of Object.entries(a.stateMachines)) {
      const r = validateSchema(sm, STATE_MACHINE_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/stateMachines/${id}${i.path}` })));
      const stateNames = Object.keys(sm.states ?? {});
      if (!sm.states?.[sm.initial]) {
        issues.push({ code: 'MISSING_INITIAL_STATE', path: `/stateMachines/${id}/initial`, message: `Initial state "${sm.initial}" missing`, severity: 'error' });
      }
      const reachable = new Set([sm.initial]);
      const transitions = sm.transitions ?? [];
      for (const tr of transitions) {
        if (!sm.states?.[tr.to]) {
          issues.push({ code: 'MISSING_TARGET_STATE', path: `/stateMachines/${id}/transitions`, message: `Unknown target state "${tr.to}"`, severity: 'error' });
        }
      }
      let expanded = true;
      while (expanded) {
        expanded = false;
        for (const tr of transitions) {
          const fromList = tr.from === '*' ? stateNames : Array.isArray(tr.from) ? tr.from : [tr.from];
          if (fromList.some((f) => reachable.has(f)) && sm.states?.[tr.to] && !reachable.has(tr.to)) {
            reachable.add(tr.to);
            expanded = true;
          }
        }
      }
      for (const sName of stateNames) {
        if (!reachable.has(sName)) {
          issues.push({ code: 'UNREACHABLE_STATE', path: `/stateMachines/${id}/states/${sName}`, message: `State "${sName}" is unreachable from "${sm.initial}"`, severity: 'warning' });
        }
        const s = sm.states[sName];
        if (s.clipId && !a.clips[s.clipId]) {
          issues.push({ code: 'MISSING_CLIP', path: `/stateMachines/${id}/states/${sName}`, message: `Unknown clipId "${s.clipId}"`, severity: 'error' });
        }
        if (s.blendTreeId && !a.blendTrees[s.blendTreeId]) {
          issues.push({ code: 'MISSING_BLEND_TREE', path: `/stateMachines/${id}/states/${sName}`, message: `Unknown blendTreeId "${s.blendTreeId}"`, severity: 'error' });
        }
      }
    }

    const errors = issues.filter((i) => i.severity !== 'warning');
    return { valid: errors.length === 0, issues };
  }

  diff(snapshotA, snapshotB) {
    if (snapshotA && snapshotB) return this.history.diff(snapshotA, snapshotB);
    const list = this.history.list();
    if (snapshotA) {
      const docA = this.history.get(snapshotA);
      if (!docA) throw new Error(`Snapshot not found: ${snapshotA}`);
      return { from: this.history.resolveId(snapshotA), to: 'current', ...diffDocs(docA, this.store.value) };
    }
    if (list.length >= 2) return this.history.diff(list[list.length - 2].id, list[list.length - 1].id);
    return { from: null, to: list[0]?.id ?? null, changed: false, added: 0, removed: 0, modified: 0, changes: [] };
  }

  rollback(snapshotId) {
    const res = this.history.rollback(snapshotId);
    this.store.replace(res.doc);
    return res;
  }

  serialize() {
    return canonicalJson(this.store.value, 2) + '\n';
  }
}

export function createAnimationProject(options = {}) {
  return new AnimationProject(options);
}
