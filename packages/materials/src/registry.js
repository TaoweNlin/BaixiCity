import { WgslAssembler } from './wgsl-assembler.js';
import { createStandardPlugin, resolveBasicMaterial } from './standard.js';

/**
 * Priority-ordered plugin registry for materials and WGSL hook chunks.
 *
 * Replaces all hardcoded `select*` calls and locale-specific material names
 * with deterministic priority-ordered plugin resolution:
 *  - higher `priority` runs first;
 *  - equal `priority` preserves registration order (stable sort);
 *  - explicit `material.userData.customProgram` / `program` / `frameAdapter`
 *    escape hatches run before plugins for per-material overrides.
 */
export class MaterialRegistry {
  /**
   * @param {{
   *   assembler?: WgslAssembler,
   *   includeStandard?: boolean,
   * }} [options]
   */
  constructor(options = {}) {
    /** @type {Array<{ plugin: import('@arcforge2/types').MaterialPlugin, order: number, chunkKeys: string[] }>} */
    this._entries = [];
    this._nextOrder = 0;
    this._disposed = false;
    /** @type {WgslAssembler} */
    this.assembler = options.assembler || new WgslAssembler();

    if (options.includeStandard !== false) {
      this.register(createStandardPlugin());
    }
  }

  /**
   * Register a `MaterialPlugin` (and any `wgslChunks` it provides).
   * Re-registering the same `plugin.id` replaces the previous entry.
   * Returns an idempotent disposer function.
   *
   * @param {import('@arcforge2/types').MaterialPlugin} plugin
   * @returns {() => void}
   */
  register(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new TypeError('MaterialPlugin must be an object');
    }
    if (typeof plugin.id !== 'string' || !plugin.id.trim()) {
      throw new TypeError('MaterialPlugin.id must be a non-empty string');
    }
    if (typeof plugin.match !== 'function') {
      throw new TypeError(`MaterialPlugin "${plugin.id}" must implement match()`);
    }
    const priority = typeof plugin.priority === 'number' && Number.isFinite(plugin.priority)
      ? plugin.priority
      : 0;

    // Replace existing entry with same ID cleanly.
    this.unregister(plugin.id);

    const chunkKeys = [];
    if (plugin.wgslChunks && typeof plugin.wgslChunks === 'object') {
      for (const [name, code] of Object.entries(plugin.wgslChunks)) {
        if (typeof code === 'string') {
          this.assembler.registerChunk(name, code, { source: `plugin:${plugin.id}:${name}` });
          chunkKeys.push(name);
        }
      }
    }

    const entry = {
      plugin: { ...plugin, priority },
      order: this._nextOrder++,
      chunkKeys,
    };
    this._entries.push(entry);
    this._entries.sort((a, b) => (b.plugin.priority - a.plugin.priority) || (a.order - b.order));

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.unregister(plugin.id);
    };
  }

  /**
   * Convenience helper: register a named material family plugin.
   * @param {string} id
   * @param {import('@arcforge2/types').MaterialPlugin['match']} match
   * @param {{ priority?: number, wgslChunks?: Record<string, string>, onBind?: import('@arcforge2/types').MaterialPlugin['onBind'], dispose?: () => void }} [opts]
   */
  registerFamily(id, match, opts = {}) {
    return this.register({
      id,
      priority: opts.priority ?? 100,
      match,
      wgslChunks: opts.wgslChunks,
      onBind: opts.onBind,
      dispose: opts.dispose,
    });
  }

  /**
   * Convenience helper: register a matcher function with an explicit priority.
   * @param {string} id
   * @param {number} priority
   * @param {import('@arcforge2/types').MaterialPlugin['match']} matcherFn
   */
  registerMatcher(id, priority, matcherFn) {
    return this.register({
      id,
      priority,
      match: matcherFn,
    });
  }

  /**
   * Unregister a plugin by ID, invoking its `dispose()` if present and
   * removing chunks it contributed.
   * @param {string} pluginId
   * @returns {boolean}
   */
  unregister(pluginId) {
    const idx = this._entries.findIndex((e) => e.plugin.id === pluginId);
    if (idx === -1) return false;
    const [removed] = this._entries.splice(idx, 1);
    for (const key of removed.chunkKeys) {
      this.assembler.unregisterChunk(key);
    }
    removed.plugin.dispose?.();
    return true;
  }

  /**
   * Register a standalone WGSL chunk on the underlying `WgslAssembler`.
   * @param {string} name
   * @param {string} wgsl
   * @param {{ deps?: ReadonlyArray<string>, source?: string }} [meta]
   */
  registerChunk(name, wgsl, meta) {
    this.assembler.registerChunk(name, wgsl, meta);
  }

  /**
   * Retrieve a WGSL chunk from the underlying `WgslAssembler`.
   * @param {string} name
   * @returns {string | undefined}
   */
  getChunk(name) {
    return this.assembler.getChunk(name);
  }

  /**
   * Return the registered plugin metadata in priority execution order.
   * @returns {Array<{ id: string, priority: number, chunks: string[] }>}
   */
  list() {
    return this._entries.map((e) => ({
      id: e.plugin.id,
      priority: e.plugin.priority,
      chunks: [...e.chunkKeys],
    }));
  }

  /**
   * Resolve a `MaterialDescriptor` for `(object, material, context)`.
   * Evaluates registered plugins in descending priority order; falls back to
   * `resolveBasicMaterial(material)` if no plugin matches.
   *
   * @param {unknown} object
   * @param {any} material
   * @param {import('@arcforge2/types').MaterialMatchContext} [context={}]
   * @returns {import('@arcforge2/types').MaterialDescriptor & { __plugin?: import('@arcforge2/types').MaterialPlugin }}
   */
  resolve(object, material, context = {}) {
    const ud = material?.userData;
    if (ud?.customProgram) return ud.customProgram;
    if (ud?.zxProgram) return ud.zxProgram;
    if (typeof ud?.frameAdapter === 'function') {
      return ud.frameAdapter(resolveBasicMaterial(material));
    }
    if (typeof ud?.zxFrame === 'function') {
      return ud.zxFrame(resolveBasicMaterial(material));
    }

    const matchCtx = context && typeof context === 'object' ? context : {};
    for (const entry of this._entries) {
      const result = entry.plugin.match(object, material, matchCtx);
      if (result) {
        return result;
      }
    }
    return resolveBasicMaterial(material);
  }

  /**
   * Remove all plugins and clear non-default WGSL chunks.
   * Optionally re-install the core standard fallback plugin.
   * @param {{ keepStandard?: boolean }} [opts]
   */
  clear(opts = {}) {
    const entries = this._entries.splice(0, this._entries.length);
    for (const entry of entries) {
      entry.plugin.dispose?.();
    }
    this.assembler.clear();
    if (opts.keepStandard) {
      this.register(createStandardPlugin());
    }
  }

  /**
   * Idempotently dispose all registered plugins and clear chunks.
   */
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.clear({ keepStandard: false });
  }
}

/**
 * Create a new `MaterialRegistry`.
 * @param {{ assembler?: WgslAssembler, includeStandard?: boolean }} [options]
 */
export function createMaterialRegistry(options = {}) {
  return new MaterialRegistry(options);
}
