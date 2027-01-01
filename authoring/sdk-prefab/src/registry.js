// AssetRegistry v2 — Headless Prefab Editor SDK core.
// Generalizes pipeline/prototypes.js & shops/avenue/registry.js with:
//   - extends inheritance (cycle detection + deep field merge)
//   - variant overrides (materials, palette, params, sockets, colliders, interactions)
//   - nested prefab composition with rigid transform propagation
//   - typed Sockets, OBB/capsule colliders, interaction anchors
//   - CRUD + atomic batch patch, locks[]/overrides, SnapshotHistory diff/rollback
//   - incremental BuildDag (prefabs -> resolved -> geometry -> pack)
//   - deterministic .arcasset packing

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
  BUNDLE_SCHEMA,
  PREFAB_SCHEMA,
  SOCKET_SCHEMA,
  VARIANT_SCHEMA,
} from './schema-loader.js';
import {
  buildBinaryMeshPayload,
  generatePrefabGeometry,
} from './recipes.js';
import { packArcAsset } from './packer.js';

export const REGISTRY_VERSION = 2;
const MAX_EXTENDS_DEPTH = 12;
const MAX_COMPOSE_DEPTH = 8;

function round(v, digits = 4) {
  const s = 10 ** digits;
  return Math.round((Number.isFinite(v) ? v : 0) * s) / s;
}

function mergeById(baseList = [], overrideList = []) {
  const map = new Map();
  const order = [];
  for (const item of baseList) {
    if (!item || !item.id) continue;
    map.set(item.id, structuredClone(item));
    order.push(item.id);
  }
  for (const item of overrideList) {
    if (!item || !item.id) continue;
    if (map.has(item.id)) {
      map.set(item.id, { ...map.get(item.id), ...structuredClone(item) });
    } else {
      map.set(item.id, structuredClone(item));
      order.push(item.id);
    }
  }
  return order.map((id) => map.get(id));
}

function mergeMaterials(baseMats = {}, overrideMats = {}) {
  const out = structuredClone(baseMats);
  for (const [slot, val] of Object.entries(overrideMats)) {
    if (out[slot] && typeof out[slot] === 'object' && val && typeof val === 'object') {
      out[slot] = { ...out[slot], ...structuredClone(val) };
    } else {
      out[slot] = structuredClone(val);
    }
  }
  return out;
}

function transformPoint(pt, origin, yawDeg, scale = 1) {
  const rad = (yawDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const x = (pt[0] ?? 0) * scale;
  const y = (pt[1] ?? 0) * scale;
  const z = (pt[2] ?? 0) * scale;
  return [
    round(origin[0] + x * c + z * s),
    round(origin[1] + y),
    round(origin[2] - x * s + z * c),
  ];
}

function cloneDefaultBundle(opts = {}) {
  return {
    version: REGISTRY_VERSION,
    name: String(opts.name ?? 'prefab-library'),
    seed: Number.isInteger(opts.seed) ? opts.seed : 1,
    prefabs: opts.prefabs ? structuredClone(opts.prefabs) : {},
    variants: opts.variants ? structuredClone(opts.variants) : {},
    locks: Array.isArray(opts.locks) ? structuredClone(opts.locks) : [],
    overrides: opts.overrides ? structuredClone(opts.overrides) : {},
  };
}

function ensureSocketListValid(sockets, label) {
  if (!Array.isArray(sockets)) return;
  for (let i = 0; i < sockets.length; i++) {
    assertValid(sockets[i], SOCKET_SCHEMA, `${label}.sockets[${i}]`);
  }
}

export class AssetRegistryV2 {
  /**
   * @param {{
   *   bundle?: object;
   *   name?: string;
   *   seed?: number;
   *   capacity?: number;
   *   storageDir?: string;
   *   cacheFile?: string;
   * }} [options]
   */
  constructor(options = {}) {
    const initial = options.bundle ? structuredClone(options.bundle) : cloneDefaultBundle(options);
    if (initial.version === undefined) initial.version = REGISTRY_VERSION;
    if (!initial.prefabs) initial.prefabs = {};
    if (!initial.variants) initial.variants = {};
    if (!Array.isArray(initial.locks)) initial.locks = [];
    if (!initial.overrides) initial.overrides = {};
    assertValid(initial, BUNDLE_SCHEMA, 'prefab bundle');

    this.capacity = options.capacity ?? 288;
    this.cache = new Map();
    this.store = new AuthoringStore(initial, { schema: BUNDLE_SCHEMA, label: 'prefab bundle' });
    this.history = new SnapshotHistory(options.storageDir ? { storageDir: options.storageDir } : {});
    this.dag = new BuildDag(options.cacheFile ? { cacheFile: options.cacheFile } : {});
    this._setupDag();
    this.history.commit(this.store.value, { label: 'init' });
  }

  _setupDag() {
    const self = this;
    this.dag.addNode({
      id: 'prefabs',
      deps: [],
      inputs: ({ input }) => ({ prefabs: input.prefabs, variants: input.variants, seed: input.seed }),
      build: ({ input }) => ({
        prefabIds: Object.keys(input.prefabs ?? {}).sort(),
        variantIds: Object.keys(input.variants ?? {}).sort(),
        count: Object.keys(input.prefabs ?? {}).length + Object.keys(input.variants ?? {}).length,
      }),
    });
    this.dag.addNode({
      id: 'resolved',
      deps: ['prefabs'],
      inputs: ({ input }) => ({ prefabs: input.prefabs, variants: input.variants }),
      build: ({ depOutputs }) => {
        const resolved = {};
        for (const id of depOutputs.prefabs.prefabIds) {
          resolved[id] = self.resolve(id);
        }
        for (const id of depOutputs.prefabs.variantIds) {
          resolved[id] = self.resolveVariant(id);
        }
        return resolved;
      },
    });
    this.dag.addNode({
      id: 'geometry',
      deps: ['resolved'],
      inputs: ({ input }) => ({ seed: input.seed, prefabs: input.prefabs, variants: input.variants }),
      build: ({ depOutputs, input }) => {
        const out = {};
        for (const id of Object.keys(depOutputs.resolved).sort()) {
          out[id] = self.buildGeometry(id, {}, input.seed);
        }
        return out;
      },
    });
    this.dag.addNode({
      id: 'pack',
      deps: ['geometry', 'resolved'],
      inputs: ({ input }) => ({ name: input.name, seed: input.seed, locks: input.locks }),
      build: ({ depOutputs }) => self._packFromCompiled(depOutputs.resolved, depOutputs.geometry),
    });
  }

  _remember(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      this.cache.delete(this.cache.keys().next().value);
    }
    this.cache.set(key, value);
    return value;
  }

  _clearCache() {
    this.cache.clear();
  }

  get bundle() {
    return this.store.value;
  }

  /**
   * Define (or replace when unlocked) a prefab entry.
   */
  define(prefabDef, opts = {}) {
    assertValid(prefabDef, PREFAB_SCHEMA, `prefab "${prefabDef?.id ?? ''}"`);
    ensureSocketListValid(prefabDef.sockets, `prefab "${prefabDef.id}"`);
    const targetPath = `/prefabs/${prefabDef.id}`;
    const res = this.store.patch(
      [{ op: 'upsert', path: targetPath, value: structuredClone(prefabDef) }],
      { respectLocks: opts.respectLocks !== false, createParents: true },
    );
    this._clearCache();
    const snap = this.history.commit(this.store.value, { label: `define:${prefabDef.id}` });
    return { prefab: res.doc.prefabs[prefabDef.id], snapshotId: snap.id };
  }

  /**
   * Define a named variant override derived from an existing base prefab or variant.
   */
  variant(variantDef, opts = {}) {
    assertValid(variantDef, VARIANT_SCHEMA, `variant "${variantDef?.id ?? ''}"`);
    ensureSocketListValid(variantDef.sockets, `variant "${variantDef.id}"`);
    if (!this.has(variantDef.base)) {
      const err = new Error(`Variant "${variantDef.id}" references unknown base "${variantDef.base}"`);
      err.code = 'NOT_FOUND';
      throw err;
    }
    const targetPath = `/variants/${variantDef.id}`;
    const res = this.store.patch(
      [{ op: 'upsert', path: targetPath, value: structuredClone(variantDef) }],
      { respectLocks: opts.respectLocks !== false, createParents: true },
    );
    this._clearCache();
    const snap = this.history.commit(this.store.value, { label: `variant:${variantDef.id}` });
    return { variant: res.doc.variants[variantDef.id], snapshotId: snap.id };
  }

  /**
   * Define a composite prefab combining multiple child asset placements.
   */
  compose(id, children, meta = {}) {
    if (!Array.isArray(children) || children.length === 0) {
      throw new Error(`compose("${id}") requires a non-empty children array`);
    }
    const normalized = children.map((child, idx) => {
      const asset = typeof child === 'string' ? child : child?.asset;
      if (!asset || !this.has(asset)) {
        const err = new Error(`Composition "${id}" child[${idx}] references unknown asset "${asset}"`);
        err.code = 'NOT_FOUND';
        throw err;
      }
      return {
        path: child?.path ?? `child.${idx}.${asset}`,
        asset,
        at: Array.isArray(child?.at) ? child.at.slice(0, 3) : [0, 0, 0],
        yaw: Number.isFinite(child?.yaw) ? child.yaw : 0,
        ...(Number.isFinite(child?.scale) ? { scale: child.scale } : {}),
        ...(child?.options ? { options: structuredClone(child.options) } : {}),
        ...(child?.overrides ? { overrides: structuredClone(child.overrides) } : {}),
      };
    });

    const def = {
      id,
      name: meta.name ?? id,
      category: meta.category ?? 'composite',
      origin: meta.origin ?? 'center',
      ...(meta.description ? { description: meta.description } : {}),
      ...(meta.tags ? { tags: meta.tags } : {}),
      ...(meta.materials ? { materials: meta.materials } : {}),
      ...(meta.sockets ? { sockets: meta.sockets } : {}),
      ...(meta.colliders ? { colliders: meta.colliders } : {}),
      ...(meta.interactions ? { interactions: meta.interactions } : {}),
      composition: normalized,
    };

    // Guard against cyclic compositions immediately
    this._checkCompositionCycles(id, normalized, new Set([id]), 0);
    return this.define(def, meta);
  }

  _checkCompositionCycles(rootId, children, stack, depth) {
    if (depth > MAX_COMPOSE_DEPTH) {
      throw new Error(`Composition "${rootId}" exceeds max nesting depth ${MAX_COMPOSE_DEPTH}`);
    }
    for (const c of children) {
      if (stack.has(c.asset)) {
        throw new Error(`Cyclic prefab composition detected: ${[...stack, c.asset].join(' -> ')}`);
      }
      const target = this.store.value.prefabs[c.asset];
      if (target && Array.isArray(target.composition) && target.composition.length > 0) {
        const nextStack = new Set(stack);
        nextStack.add(c.asset);
        this._checkCompositionCycles(rootId, target.composition, nextStack, depth + 1);
      }
    }
  }

  has(id) {
    const b = this.store.value;
    return Boolean(b.prefabs[id] || b.variants[id]);
  }

  get(id) {
    const b = this.store.value;
    return b.prefabs[id] ?? b.variants[id] ?? null;
  }

  remove(id, opts = {}) {
    const b = this.store.value;
    const isPrefab = Object.prototype.hasOwnProperty.call(b.prefabs, id);
    const isVariant = Object.prototype.hasOwnProperty.call(b.variants, id);
    if (!isPrefab && !isVariant) {
      const err = new Error(`Prefab or variant not found: "${id}"`);
      err.code = 'NOT_FOUND';
      throw err;
    }
    const targetPath = isPrefab ? `/prefabs/${id}` : `/variants/${id}`;
    this.store.patch([{ op: 'remove', path: targetPath }], { respectLocks: opts.respectLocks !== false });
    this._clearCache();
    const snap = this.history.commit(this.store.value, { label: `delete:${id}` });
    return { deleted: id, kind: isPrefab ? 'prefab' : 'variant', snapshotId: snap.id };
  }

  /**
   * Apply atomic RFC 6902 extended batch patch operations.
   */
  patch(ops, opts = {}) {
    const res = this.store.patch(ops, opts);
    if (!opts.dryRun) {
      this._clearCache();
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

  /**
   * Partially regenerate the bundle while strictly preserving `locks[]` and replaying `overrides`.
   */
  regen(nextBundle, opts = {}) {
    const merged = applyRegenWithLocks(
      this.store.value,
      nextBundle,
      opts.locks ?? this.store.value.locks,
      opts.overrides ?? this.store.value.overrides,
    );
    assertValid(merged.doc, BUNDLE_SCHEMA, 'regenerated prefab bundle');
    this.store.replace(merged.doc);
    this._clearCache();
    const snap = this.history.commit(this.store.value, { label: 'regen' });
    return { ...merged, snapshotId: snap.id };
  }

  /**
   * Query prefabs and variants by category, tag, kind, or substring.
   */
  query(filter = {}) {
    const b = this.store.value;
    const includeVariants = filter.includeVariants !== false;
    const rows = [];

    for (const [id, p] of Object.entries(b.prefabs)) {
      const resolved = this.resolve(id);
      rows.push({ kind: 'prefab', id, entry: p, resolved });
    }
    if (includeVariants) {
      for (const [id, v] of Object.entries(b.variants)) {
        rows.push({ kind: 'variant', id, entry: v, resolved: this.resolveVariant(id) });
      }
    }

    return rows
      .filter(({ kind, id, entry, resolved }) => {
        if (filter.kind && kind !== filter.kind) return false;
        if (filter.category && resolved.category !== filter.category) return false;
        if (filter.extends && entry.extends !== filter.extends && entry.base !== filter.extends) return false;
        if (filter.tag && !(resolved.tags ?? []).includes(filter.tag)) return false;
        if (filter.search) {
          const needle = String(filter.search).toLowerCase();
          const hay = `${id} ${resolved.name ?? ''} ${(resolved.tags ?? []).join(' ')}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b2) => (a.id < b2.id ? -1 : a.id > b2.id ? 1 : 0))
      .map((r) => r.resolved);
  }

  /**
   * Resolve a prefab through its full `extends` inheritance chain with cycle detection.
   */
  resolve(id, _seen = new Set(), _depth = 0) {
    const cacheKey = `resolve:${id}`;
    if (_depth === 0 && this.cache.has(cacheKey)) {
      return structuredClone(this.cache.get(cacheKey));
    }
    if (_depth > MAX_EXTENDS_DEPTH) {
      throw new Error(`Prefab "${id}" exceeds max extends depth ${MAX_EXTENDS_DEPTH}`);
    }
    if (_seen.has(id)) {
      throw new Error(`Cyclic prefab inheritance detected: ${[..._seen, id].join(' -> ')}`);
    }

    const b = this.store.value;
    if (b.variants[id]) {
      return this.resolveVariant(id, _seen, _depth);
    }
    const raw = b.prefabs[id];
    if (!raw) {
      const err = new Error(`Prefab not found: "${id}"`);
      err.code = 'NOT_FOUND';
      throw err;
    }

    let merged;
    if (raw.extends) {
      const nextSeen = new Set(_seen);
      nextSeen.add(id);
      const base = this.resolve(raw.extends, nextSeen, _depth + 1);
      merged = {
        ...base,
        id: raw.id,
        name: raw.name ?? base.name ?? raw.id,
        category: raw.category ?? base.category ?? 'generic',
        origin: raw.origin ?? base.origin ?? 'center',
        extends: raw.extends,
        extendsChain: [...(base.extendsChain ?? [base.id]), raw.id],
        tags: [...new Set([...(base.tags ?? []), ...(raw.tags ?? [])])].sort(),
        levels: raw.levels ?? base.levels ?? 1,
        seed: raw.seed ?? base.seed ?? b.seed ?? 1,
        params: { ...(base.params ?? {}), ...(raw.params ?? {}) },
        defaults: { ...(base.defaults ?? {}), ...(raw.defaults ?? {}) },
        recipe: raw.recipe
          ? {
              kind: raw.recipe.kind ?? base.recipe?.kind,
              options: { ...(base.recipe?.options ?? {}), ...(raw.recipe.options ?? {}) },
            }
          : base.recipe,
        composition: raw.composition ? structuredClone(raw.composition) : base.composition,
        sockets: mergeById(base.sockets, raw.sockets),
        colliders: mergeById(base.colliders, raw.colliders),
        interactions: mergeById(base.interactions, raw.interactions),
        materials: mergeMaterials(base.materials, raw.materials),
        palette: { ...(base.palette ?? {}), ...(raw.palette ?? {}) },
        ...(raw.description || base.description ? { description: raw.description ?? base.description } : {}),
        ...(raw.meta || base.meta ? { meta: { ...(base.meta ?? {}), ...(raw.meta ?? {}) } } : {}),
      };
    } else {
      merged = {
        id: raw.id,
        name: raw.name ?? raw.id,
        category: raw.category ?? 'generic',
        origin: raw.origin ?? 'center',
        extendsChain: [raw.id],
        tags: [...new Set(raw.tags ?? [])].sort(),
        levels: raw.levels ?? 1,
        seed: raw.seed ?? b.seed ?? 1,
        params: structuredClone(raw.params ?? {}),
        defaults: structuredClone(raw.defaults ?? {}),
        ...(raw.recipe ? { recipe: structuredClone(raw.recipe) } : {}),
        ...(raw.composition ? { composition: structuredClone(raw.composition) } : {}),
        sockets: structuredClone(raw.sockets ?? []),
        colliders: structuredClone(raw.colliders ?? []),
        interactions: structuredClone(raw.interactions ?? []),
        materials: structuredClone(raw.materials ?? {}),
        palette: structuredClone(raw.palette ?? {}),
        ...(raw.description ? { description: raw.description } : {}),
        ...(raw.meta ? { meta: structuredClone(raw.meta) } : {}),
      };
    }

    if (_depth === 0) this._remember(cacheKey, merged);
    return structuredClone(merged);
  }

  /**
   * Resolve a named variant by layering its overrides atop its base prefab/variant.
   */
  resolveVariant(variantId, _seen = new Set(), _depth = 0) {
    if (_depth > MAX_EXTENDS_DEPTH) {
      throw new Error(`Variant "${variantId}" exceeds max inheritance depth ${MAX_EXTENDS_DEPTH}`);
    }
    if (_seen.has(variantId)) {
      throw new Error(`Cyclic variant inheritance detected: ${[..._seen, variantId].join(' -> ')}`);
    }
    const v = this.store.value.variants[variantId];
    if (!v) {
      const err = new Error(`Variant not found: "${variantId}"`);
      err.code = 'NOT_FOUND';
      throw err;
    }
    const nextSeen = new Set(_seen);
    nextSeen.add(variantId);
    const base = this.resolve(v.base, nextSeen, _depth + 1);
    const out = {
      ...base,
      id: v.id,
      base: v.base,
      isVariant: true,
      name: v.name ?? base.name ?? v.id,
      extendsChain: [...(base.extendsChain ?? [base.id]), v.id],
      tags: [...new Set([...(base.tags ?? []), ...(v.tags ?? [])])].sort(),
      defaults: { ...(base.defaults ?? {}), ...(v.params ?? {}) },
      palette: { ...(base.palette ?? {}), ...(v.palette ?? {}) },
      materials: mergeMaterials(base.materials, v.materials),
      sockets: v.sockets ? mergeById(base.sockets, v.sockets) : base.sockets,
      colliders: v.colliders ? mergeById(base.colliders, v.colliders) : base.colliders,
      interactions: v.interactions ? mergeById(base.interactions, v.interactions) : base.interactions,
      ...(v.description ? { description: v.description } : {}),
    };
    if (v.overrides && typeof v.overrides === 'object') {
      Object.assign(out, structuredClone(v.overrides));
    }
    return out;
  }

  /**
   * Expand a prefab/variant (including nested compositions & parametric recipes)
   * into flattened pure geometry, transformed OBB/capsule colliders, sockets, and interaction anchors.
   */
  buildGeometry(id, options = {}, seedOverride = undefined, _depth = 0) {
    if (_depth > MAX_COMPOSE_DEPTH) {
      throw new Error(`Composition "${id}" exceeds max nesting depth ${MAX_COMPOSE_DEPTH}`);
    }
    const resolved = this.resolve(id);
    const seed = seedOverride ?? resolved.seed ?? this.store.value.seed ?? 1;
    const params = { ...(resolved.defaults ?? {}), ...options };

    const parts = [];
    const colliders = [];
    const sockets = [];
    const interactions = [];

    if (resolved.recipe) {
      const geo = generatePrefabGeometry(resolved.recipe, params, seed);
      parts.push(...geo.parts);
      colliders.push(...geo.colliders);
      sockets.push(...geo.sockets);
      interactions.push(...geo.interactions);
    }

    // Merge explicitly authored sockets, colliders, interactions (authored override recipe defaults by id)
    const finalSockets = mergeById(sockets, resolved.sockets ?? []);
    const finalColliders = mergeById(colliders, resolved.colliders ?? []);
    const finalInteractions = mergeById(interactions, resolved.interactions ?? []);

    if (Array.isArray(resolved.composition)) {
      for (const child of resolved.composition) {
        const origin = child.at ?? [0, 0, 0];
        const yaw = Number(child.yaw ?? 0);
        const scale = Number(child.scale ?? 1);
        const sub = this.buildGeometry(child.asset, child.options ?? {}, seed, _depth + 1);
        const prefix = child.path ?? child.asset;

        for (const p of sub.parts) {
          const center = transformPoint(p.center, origin, yaw, scale);
          const next = { ...p, id: `${prefix}/${p.id}`, center };
          if (p.kind === 'box') {
            next.size = p.size.map((s) => round(s * scale));
            next.yaw = round((p.yaw ?? 0) + yaw);
          } else if (p.kind === 'cylinder') {
            next.radius = round(p.radius * scale);
            next.height = round(p.height * scale);
          }
          parts.push(next);
        }
        for (const c of sub.colliders) {
          const center = transformPoint(c.center, origin, yaw, scale);
          const next = { ...c, id: `${prefix}/${c.id}`, center };
          if (c.size) next.size = c.size.map((s) => round(s * scale));
          if (c.radius !== undefined) next.radius = round(c.radius * scale);
          if (c.height !== undefined) next.height = round(c.height * scale);
          if (c.yaw !== undefined || yaw !== 0) next.yaw = round((c.yaw ?? 0) + yaw);
          finalColliders.push(next);
        }
        for (const s of sub.sockets) {
          const pos = transformPoint(s.localTransform.position, origin, yaw, scale);
          const rot = s.localTransform.rotation ?? [0, 0, 0];
          finalSockets.push({
            ...s,
            id: `${prefix}/${s.id}`,
            localTransform: {
              ...s.localTransform,
              position: pos,
              rotation: [rot[0], round((rot[1] ?? 0) + yaw), rot[2]],
            },
          });
        }
        for (const ia of sub.interactions) {
          const pos = transformPoint(ia.position, origin, yaw, scale);
          finalInteractions.push({
            ...ia,
            id: `${prefix}/${ia.id}`,
            position: pos,
            yaw: round((ia.yaw ?? 0) + yaw),
          });
        }
      }
    }

    let vertices = 0;
    let triangles = 0;
    for (const p of parts) {
      vertices += p.vertices ?? 0;
      triangles += p.triangles ?? 0;
    }

    return {
      id: resolved.id,
      category: resolved.category,
      materials: resolved.materials ?? {},
      palette: resolved.palette ?? {},
      parts,
      colliders: finalColliders,
      sockets: finalSockets,
      interactions: finalInteractions,
      stats: {
        parts: parts.length,
        vertices,
        triangles,
        colliders: finalColliders.length,
        sockets: finalSockets.length,
        interactions: finalInteractions.length,
      },
    };
  }

  _packFromCompiled(resolvedMap, geometryMap) {
    const sections = [];
    for (const id of Object.keys(geometryMap).sort()) {
      const geo = geometryMap[id];
      const mesh = buildBinaryMeshPayload(geo);
      sections.push({
        name: `geo/${id}/meta`,
        kind: 'json',
        data: {
          id: geo.id,
          category: geo.category,
          colliders: geo.colliders,
          sockets: geo.sockets,
          interactions: geo.interactions,
          materials: geo.materials,
          palette: geo.palette,
          stats: geo.stats,
        },
      });
      if (mesh.positions.length > 0) {
        sections.push({ name: `geo/${id}/positions`, kind: 'positions', data: mesh.positions });
        sections.push({ name: `geo/${id}/indices`, kind: 'indices', data: mesh.indices });
      }
    }

    return packArcAsset({
      manifest: {
        version: REGISTRY_VERSION,
        name: this.store.value.name,
        seed: this.store.value.seed,
        prefabCount: Object.keys(this.store.value.prefabs).length,
        variantCount: Object.keys(this.store.value.variants).length,
        entries: resolvedMap,
      },
      sections,
    });
  }

  /**
   * Run the incremental BuildDag and return compiled outputs + rebuilt/skipped lists.
   */
  async build(opts = {}) {
    return this.dag.run(this.store.value, opts);
  }

  /**
   * Deterministically pack the registry into an `.arcasset` binary Buffer.
   */
  async pack(opts = {}) {
    const result = await this.build(opts);
    return {
      ...result.outputs.pack,
      rebuilt: result.rebuilt,
      skipped: result.skipped,
      hashes: result.hashes,
    };
  }

  /**
   * Validate bundle schema, all sockets, inheritance chains, and composition cycles.
   */
  validate() {
    const issues = [];
    const baseCheck = validateSchema(this.store.value, BUNDLE_SCHEMA);
    if (!baseCheck.valid) issues.push(...baseCheck.issues);

    for (const [id, p] of Object.entries(this.store.value.prefabs)) {
      const r = validateSchema(p, PREFAB_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/prefabs/${id}${i.path}` })));
      if (Array.isArray(p.sockets)) {
        for (let idx = 0; idx < p.sockets.length; idx++) {
          const sr = validateSchema(p.sockets[idx], SOCKET_SCHEMA);
          if (!sr.valid) issues.push(...sr.issues.map((i) => ({ ...i, path: `/prefabs/${id}/sockets/${idx}${i.path}` })));
        }
      }
      try {
        this.resolve(id);
        if (Array.isArray(p.composition) && p.composition.length > 0) {
          this._checkCompositionCycles(id, p.composition, new Set([id]), 0);
        }
      } catch (err) {
        issues.push({ code: err.code || 'PREFAB_ERROR', path: `/prefabs/${id}`, message: err.message, severity: 'error' });
      }
    }

    for (const [id, v] of Object.entries(this.store.value.variants)) {
      const r = validateSchema(v, VARIANT_SCHEMA);
      if (!r.valid) issues.push(...r.issues.map((i) => ({ ...i, path: `/variants/${id}${i.path}` })));
      try {
        this.resolveVariant(id);
      } catch (err) {
        issues.push({ code: err.code || 'VARIANT_ERROR', path: `/variants/${id}`, message: err.message, severity: 'error' });
      }
    }

    return { valid: issues.length === 0, issues };
  }

  diff(snapshotA, snapshotB) {
    if (snapshotA && snapshotB) return this.history.diff(snapshotA, snapshotB);
    const list = this.history.list();
    if (snapshotA) {
      const docA = this.history.get(snapshotA);
      if (!docA) throw new Error(`Snapshot not found: ${snapshotA}`);
      return { from: this.history.resolveId(snapshotA), to: 'current', ...diffDocs(docA, this.store.value) };
    }
    if (list.length >= 2) {
      return this.history.diff(list[list.length - 2].id, list[list.length - 1].id);
    }
    return { from: null, to: list[0]?.id ?? null, changed: false, added: 0, removed: 0, modified: 0, changes: [] };
  }

  rollback(snapshotId) {
    const res = this.history.rollback(snapshotId);
    this.store.replace(res.doc);
    this._clearCache();
    return res;
  }

  serialize() {
    return canonicalJson(this.store.value, 2) + '\n';
  }
}

export function createAssetRegistry(options = {}) {
  return new AssetRegistryV2(options);
}
