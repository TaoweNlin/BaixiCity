import fs from 'node:fs';
import path from 'node:path';
import { sha256Hex } from './hash.js';

/**
 * Incremental dependency DAG with content-hash invalidation, rebuild planning,
 * selective execution, cache persistence, and hot-reload patch event emission.
 */
export class BuildDag {
  /**
   * @param {{ cacheFile?: string }} [opts]
   */
  constructor(opts = {}) {
    this.cacheFile = opts.cacheFile ? path.resolve(opts.cacheFile) : null;
    /** @type {Map<string, { id: string; deps: string[]; inputs: (ctx: any) => any; build: (ctx: any) => any | Promise<any>; version: string }>} */
    this.nodes = new Map();
    /** @type {Map<string, { hash: string; output: any; rebuiltAt: string }>} */
    this.state = new Map();
    /** @type {Set<(event: any) => void>} */
    this.listeners = new Set();

    if (this.cacheFile && fs.existsSync(this.cacheFile)) {
      this.loadCache(this.cacheFile);
    }
  }

  /**
   * Register a DAG build node.
   * @param {{
   *   id: string;
   *   deps?: string[];
   *   version?: string;
   *   inputs?: (ctx: { input: any; depOutputs: Record<string, any> }) => any;
   *   build: (ctx: { input: any; depOutputs: Record<string, any>; nodeId: string }) => any | Promise<any>;
   * }} node
   */
  addNode(node) {
    if (!node || typeof node.id !== 'string' || !node.id) {
      throw new TypeError('BuildDag node requires a non-empty string id');
    }
    if (typeof node.build !== 'function') {
      throw new TypeError(`BuildDag node "${node.id}" requires a build() function`);
    }
    this.nodes.set(node.id, {
      id: node.id,
      deps: Array.isArray(node.deps) ? [...new Set(node.deps)] : [],
      version: String(node.version ?? '1'),
      inputs: typeof node.inputs === 'function' ? node.inputs : ({ input }) => input,
      build: node.build,
    });
    return this;
  }

  /**
   * Subscribe to hot-reload & build events.
   * @param {(event: { type: string; nodeId?: string; hash?: string; prevHash?: string | null; reason?: string; timestamp: string; outputs?: any }) => void} listener
   */
  onEvent(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _emit(event) {
    const payload = { ...event, timestamp: new Date().toISOString() };
    for (const fn of [...this.listeners]) fn(payload);
  }

  /**
   * Topologically sort all registered nodes. Throws on missing deps or cycles.
   * @returns {string[]}
   */
  topologicalOrder() {
    const visiting = new Set();
    const visited = new Set();
    const order = [];

    const visit = (id) => {
      if (visited.has(id)) return;
      if (visiting.has(id)) {
        throw new Error(`Cycle detected in BuildDag involving node "${id}"`);
      }
      const node = this.nodes.get(id);
      if (!node) throw new Error(`Missing BuildDag dependency "${id}"`);
      visiting.add(id);
      for (const dep of node.deps) {
        if (!this.nodes.has(dep)) {
          throw new Error(`BuildDag node "${id}" depends on unknown node "${dep}"`);
        }
        visit(dep);
      }
      visiting.delete(id);
      visited.add(id);
      order.push(id);
    };

    for (const id of this.nodes.keys()) visit(id);
    return order;
  }

  /**
   * Explicitly invalidate a node and all downstream dependents.
   * @param {string} nodeId
   */
  invalidate(nodeId) {
    if (!this.nodes.has(nodeId)) return [];
    const invalidated = [];
    const queue = [nodeId];
    const seen = new Set();
    while (queue.length > 0) {
      const cur = queue.shift();
      if (seen.has(cur)) continue;
      seen.add(cur);
      this.state.delete(cur);
      invalidated.push(cur);
      for (const node of this.nodes.values()) {
        if (node.deps.includes(cur) && !seen.has(node.id)) {
          queue.push(node.id);
        }
      }
    }
    this._emit({ type: 'graph-invalidated', nodeId, invalidated });
    return invalidated;
  }

  /**
   * Compute a rebuild plan without running build functions.
   * @param {Record<string, any>} [inputs={}]
   * @param {{ force?: boolean }} [opts]
   */
  plan(inputs = {}, opts = {}) {
    const order = this.topologicalOrder();
    const rebuildSet = new Set();
    const entries = [];
    const depHashes = new Map();

    for (const id of order) {
      const node = this.nodes.get(id);
      const sliced = Object.prototype.hasOwnProperty.call(inputs, id) ? inputs[id] : inputs;
      const nodeInput = node.inputs({ input: inputs, nodeInput: sliced, depOutputs: {} });
      const upstreamHashes = Object.fromEntries(node.deps.map((d) => [d, depHashes.get(d) ?? null]));
      const hash = sha256Hex({ id, version: node.version, input: nodeInput, upstream: upstreamHashes });
      depHashes.set(id, hash);

      const prev = this.state.get(id);
      const dirtyDep = node.deps.some((d) => rebuildSet.has(d));
      const hashChanged = !prev || prev.hash !== hash;
      const shouldRebuild = Boolean(opts.force || dirtyDep || hashChanged);
      if (shouldRebuild) rebuildSet.add(id);

      entries.push({
        id,
        hash,
        prevHash: prev?.hash ?? null,
        action: shouldRebuild ? 'rebuild' : 'skip',
        reason: opts.force
          ? 'forced'
          : !prev
            ? 'cold'
            : hashChanged
              ? 'input-changed'
              : dirtyDep
                ? 'dep-rebuilt'
                : 'cached',
      });
    }

    return {
      order,
      entries,
      toRebuild: entries.filter((e) => e.action === 'rebuild').map((e) => e.id),
      toSkip: entries.filter((e) => e.action === 'skip').map((e) => e.id),
    };
  }

  /**
   * Execute only stale/invalidated nodes in topological order.
   * @param {Record<string, any>} [inputs={}]
   * @param {{ force?: boolean; saveCache?: boolean }} [opts]
   */
  async run(inputs = {}, opts = {}) {
    const order = this.topologicalOrder();
    /** @type {Record<string, any>} */
    const outputs = {};
    const rebuilt = [];
    const skipped = [];
    const hashes = {};

    for (const id of order) {
      const node = this.nodes.get(id);
      const depOutputs = Object.fromEntries(node.deps.map((d) => [d, outputs[d]]));
      const sliced = Object.prototype.hasOwnProperty.call(inputs, id) ? inputs[id] : inputs;
      const nodeInput = node.inputs({ input: inputs, nodeInput: sliced, depOutputs });
      const upstreamHashes = Object.fromEntries(node.deps.map((d) => [d, hashes[d]]));
      const hash = sha256Hex({ id, version: node.version, input: nodeInput, upstream: upstreamHashes });
      hashes[id] = hash;

      const prev = this.state.get(id);
      const dirtyDep = node.deps.some((d) => rebuilt.includes(d));
      const hashChanged = !prev || prev.hash !== hash;

      if (!opts.force && !dirtyDep && !hashChanged && prev) {
        outputs[id] = prev.output;
        skipped.push(id);
        this._emit({ type: 'node-skipped', nodeId: id, hash, prevHash: prev.hash });
        continue;
      }

      try {
        const result = await node.build({ input: inputs, nodeInput: sliced, depOutputs, nodeId: id });
        const rebuiltAt = new Date().toISOString();
        this.state.set(id, { hash, output: result, rebuiltAt });
        outputs[id] = result;
        rebuilt.push(id);
        this._emit({
          type: 'node-rebuilt',
          nodeId: id,
          hash,
          prevHash: prev?.hash ?? null,
          outputs: result,
        });
      } catch (err) {
        this._emit({ type: 'node-failed', nodeId: id, hash, error: err.message });
        throw err;
      }
    }

    if (this.cacheFile && opts.saveCache !== false) {
      this.saveCache(this.cacheFile);
    }

    return {
      order,
      rebuilt,
      skipped,
      hashes,
      outputs,
    };
  }

  /**
   * Export cache manifest (hashes + timestamps; outputs optional).
   * @param {{ includeOutputs?: boolean }} [opts]
   */
  exportManifest(opts = {}) {
    const entries = {};
    for (const [id, st] of this.state.entries()) {
      entries[id] = {
        hash: st.hash,
        rebuiltAt: st.rebuiltAt,
        ...(opts.includeOutputs ? { output: st.output } : {}),
      };
    }
    return { schemaVersion: 1, entries };
  }

  saveCache(filePath = this.cacheFile) {
    if (!filePath) return;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(this.exportManifest({ includeOutputs: true }), null, 2) + '\n', 'utf8');
  }

  loadCache(filePath = this.cacheFile) {
    if (!filePath || !fs.existsSync(filePath)) return false;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && parsed.entries && typeof parsed.entries === 'object') {
        for (const [id, st] of Object.entries(parsed.entries)) {
          if (st && typeof st.hash === 'string') {
            this.state.set(id, {
              hash: st.hash,
              output: st.output,
              rebuiltAt: st.rebuiltAt ?? '',
            });
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  }
}
