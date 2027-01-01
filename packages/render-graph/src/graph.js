/**
 * Declarative RenderGraph DAG.
 * Supports explicit reads/writes/creates resource handles, sideEffect flags,
 * deterministic topological sorting (Kahn's algorithm with registration-order ties),
 * cycle detection naming the cycle, dead-pass culling, and TransientPool aliasing.
 */

import { TransientPool } from './transient-pool.js';

function findCyclePath(nodeIds, adj) {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map(nodeIds.map((id) => [id, WHITE]));
  const stack = [];

  function dfs(u) {
    color.set(u, GRAY);
    stack.push(u);
    for (const v of adj.get(u) ?? []) {
      const state = color.get(v);
      if (state === GRAY) {
        const start = stack.indexOf(v);
        return [...stack.slice(start), v];
      }
      if (state === WHITE) {
        const found = dfs(v);
        if (found) return found;
      }
    }
    stack.pop();
    color.set(u, BLACK);
    return null;
  }

  for (const id of nodeIds) {
    if (color.get(id) === WHITE) {
      const cycle = dfs(id);
      if (cycle) return cycle;
    }
  }
  return null;
}

export class RenderGraph {
  /**
   * @param {import('@arcforge2/gpu').EngineDevice | { device: GPUDevice, resources?: any, timer?: any }} [engine]
   */
  constructor(engine = null) {
    this.engine = engine;
    this.device = engine?.device ?? null;
    /** @type {Array<{ node: object, order: number }>} */
    this._passes = [];
    /** @type {Map<string, { node: object, order: number }>} */
    this._passMap = new Map();
    /** @type {Map<string, GPUTexture>} */
    this._externalTextures = new Map();
    /** @type {Map<string, GPUBuffer>} */
    this._externalBuffers = new Map();
    this._pool = this.device
      ? new TransientPool(this.device, { resources: engine?.resources ?? null, scope: 'transient' })
      : null;
    this._nextOrder = 0;
    this._compiled = null;
  }

  /**
   * Register a PassNode in the graph.
   * @param {object} node
   * @returns {this}
   */
  addPass(node) {
    if (!node || typeof node.id !== 'string' || !node.id) {
      throw new Error('RenderGraph.addPass requires a PassNode with a non-empty string id.');
    }
    if (this._passMap.has(node.id)) {
      throw new Error(`RenderGraph already contains a pass with id "${node.id}".`);
    }
    const entry = { node, order: this._nextOrder++ };
    this._passes.push(entry);
    this._passMap.set(node.id, entry);
    this._compiled = null;
    return this;
  }

  /**
   * Remove a pass by id.
   * @param {string} id
   * @returns {this}
   */
  removePass(id) {
    const entry = this._passMap.get(id);
    if (!entry) return this;
    this._passMap.delete(id);
    const idx = this._passes.indexOf(entry);
    if (idx !== -1) this._passes.splice(idx, 1);
    entry.node.dispose?.();
    this._compiled = null;
    return this;
  }

  hasPass(id) {
    return this._passMap.has(id);
  }

  getPass(id) {
    return this._passMap.get(id)?.node ?? null;
  }

  /**
   * Bind an imported external texture (e.g. swapchain backbuffer, sky LUT, shadow map)
   * under a logical resource id.
   */
  importTexture(id, texture) {
    this._externalTextures.set(id, texture);
    return this;
  }

  /**
   * Bind an imported external buffer under a logical resource id.
   */
  importBuffer(id, buffer) {
    this._externalBuffers.set(id, buffer);
    return this;
  }

  /**
   * Compile the graph:
   * 1. Resolve producer/consumer & write-chain dependencies from reads/writes/creates.
   * 2. Run deterministic Kahn's topological sort (registration order breaks ties).
   * 3. Reject cycles with a descriptive error naming the cycle.
   * 4. Cull dead passes whose outputs never reach a sideEffect pass.
   * 5. Analyze transient texture lifetimes and plan physical aliasing via TransientPool.
   *
   * @param {{ width: number, height: number }} [size={ width: 1, height: 1 }]
   * @param {object | null} [frame=null]
   */
  compile(size = { width: 1, height: 1 }, frame = null) {
    const entries = this._passes.filter((entry) => {
      if (frame && typeof entry.node.enabled === 'function') {
        return Boolean(entry.node.enabled(frame));
      }
      return true;
    });

    const nodeIds = entries.map((e) => e.node.id);
    const orderById = new Map(entries.map((e) => [e.node.id, e.order]));
    const entryById = new Map(entries.map((e) => [e.node.id, e]));

    /** @type {Map<string, Set<string>>} */
    const adj = new Map(nodeIds.map((id) => [id, new Set()]));
    /** @type {Map<string, Set<string>>} */
    const revAdj = new Map(nodeIds.map((id) => [id, new Set()]));

    const addEdge = (from, to) => {
      if (from === to) return;
      if (!adj.has(from) || !adj.has(to)) return;
      if (!adj.get(from).has(to)) {
        adj.get(from).add(to);
        revAdj.get(to).add(from);
      }
    };

    // Collect resource ownership & access metadata.
    /** @type {Map<string, { creators: string[], writers: string[], readers: string[], desc: object | null }>} */
    const resources = new Map();
    const touchRes = (resId) => {
      let info = resources.get(resId);
      if (!info) {
        info = { creators: [], writers: [], readers: [], desc: null };
        resources.set(resId, info);
      }
      return info;
    };

    for (const { node } of entries) {
      const creates = node.creates ? Object.entries(node.creates) : [];
      for (const [resId, desc] of creates) {
        const info = touchRes(resId);
        info.creators.push(node.id);
        info.desc = desc;
      }
      for (const resId of node.writes ?? []) {
        touchRes(resId).writers.push(node.id);
      }
      for (const resId of node.reads ?? []) {
        touchRes(resId).readers.push(node.id);
      }
    }

    // Build dependency edges per logical resource.
    for (const [, info] of resources) {
      const creatorId = info.creators[0] ?? null;
      const writerSet = new Set([...info.creators, ...info.writers]);

      // Writers (excluding the creator itself) follow the creator and chain in registration order.
      const nonCreatorWriters = info.writers
        .filter((id) => id !== creatorId)
        .sort((a, b) => orderById.get(a) - orderById.get(b));

      if (creatorId) {
        if (nonCreatorWriters.length > 0) {
          addEdge(creatorId, nonCreatorWriters[0]);
        }
      }
      for (let i = 1; i < nonCreatorWriters.length; i += 1) {
        addEdge(nonCreatorWriters[i - 1], nonCreatorWriters[i]);
      }

      // Connect readers to the producer immediately preceding them in registration order,
      // or to the final producer if registered out of order (before all writers).
      const orderedProducers = creatorId
        ? [creatorId, ...nonCreatorWriters]
        : [...nonCreatorWriters];

      if (orderedProducers.length === 0) continue;

      for (const readerId of info.readers) {
        if (readerId === creatorId) continue;

        if (writerSet.has(readerId)) {
          // Read-modify-write pass is already ordered in the writer chain above.
          continue;
        }

        const readerOrder = orderById.get(readerId);
        let producer = null;
        for (const pId of orderedProducers) {
          if (orderById.get(pId) < readerOrder) {
            producer = pId;
          }
        }
        if (!producer) {
          producer = orderedProducers[orderedProducers.length - 1];
        }
        addEdge(producer, readerId);
      }
    }

    // Kahn's topological sort with deterministic registration-order tie breaking.
    const inDegree = new Map();
    for (const id of nodeIds) {
      inDegree.set(id, revAdj.get(id).size);
    }

    const ready = nodeIds.filter((id) => inDegree.get(id) === 0);
    ready.sort((a, b) => orderById.get(a) - orderById.get(b));

    const sortedAll = [];
    while (ready.length > 0) {
      const current = ready.shift();
      sortedAll.push(current);
      for (const next of adj.get(current)) {
        const deg = inDegree.get(next) - 1;
        inDegree.set(next, deg);
        if (deg === 0) {
          // Insert maintaining registration-order sort.
          const nextOrder = orderById.get(next);
          let insertIdx = ready.length;
          for (let i = 0; i < ready.length; i += 1) {
            if (orderById.get(ready[i]) > nextOrder) {
              insertIdx = i;
              break;
            }
          }
          ready.splice(insertIdx, 0, next);
        }
      }
    }

    if (sortedAll.length !== nodeIds.length) {
      const cycle = findCyclePath(nodeIds, adj) ?? nodeIds;
      throw new Error(`RenderGraph cycle detected: ${cycle.join(' -> ')}`);
    }

    // Dead-pass culling: backward reachability from all sideEffect nodes.
    const liveSet = new Set();
    const stack = sortedAll.filter((id) => Boolean(entryById.get(id).node.sideEffect));
    while (stack.length > 0) {
      const id = stack.pop();
      if (liveSet.has(id)) continue;
      liveSet.add(id);
      for (const dep of revAdj.get(id)) {
        if (!liveSet.has(dep)) stack.push(dep);
      }
    }

    const orderedPasses = sortedAll
      .filter((id) => liveSet.has(id))
      .map((id) => entryById.get(id).node);
    const culledPasses = sortedAll
      .filter((id) => !liveSet.has(id))
      .map((id) => entryById.get(id).node);

    // Compute transient resource lifetimes strictly across live passes.
    const liveIndexById = new Map(orderedPasses.map((p, idx) => [p.id, idx]));
    const lifetimes = [];
    for (const [resId, info] of resources) {
      if (!info.desc) continue; // imported / external resource
      const creatorId = info.creators[0];
      if (!liveIndexById.has(creatorId)) continue;
      const first = liveIndexById.get(creatorId);
      let last = first;
      for (const w of info.writers) {
        if (liveIndexById.has(w)) last = Math.max(last, liveIndexById.get(w));
      }
      for (const r of info.readers) {
        if (liveIndexById.has(r)) last = Math.max(last, liveIndexById.get(r));
      }
      lifetimes.push({ id: resId, desc: info.desc, first, last });
    }

    // Notify passes of resize when compiling for a concrete size.
    for (const pass of orderedPasses) {
      if (this.engine && typeof pass.resize === 'function') {
        pass.resize(size, this.engine);
      }
    }

    const poolStats = this._pool
      ? this._pool.plan(lifetimes, size)
      : {
          logicalCount: lifetimes.length,
          physicalCount: lifetimes.length,
          reusedCount: 0,
          logicalBytes: 0,
          physicalBytes: 0,
          savedBytes: 0,
        };

    this._compiled = {
      size: { ...size },
      order: orderedPasses.map((p) => p.id),
      culled: culledPasses.map((p) => p.id),
      passes: orderedPasses,
      lifetimes,
      pool: poolStats,
    };
    return this._compiled;
  }

  get compiled() {
    return this._compiled;
  }

  get transientPool() {
    return this._pool;
  }

  /**
   * Execute all live passes in compiled topological order.
   */
  execute(encoder, frame = null, world = null) {
    if (!this._compiled) {
      this.compile(
        { width: frame?.width ?? 1, height: frame?.height ?? 1 },
        frame
      );
    }

    const timer = this.engine?.timer ?? null;
    const ctx = {
      device: this.engine,
      encoder,
      frame,
      world,
      getTexture: (id) =>
        this._pool?.getTexture(id) ?? this._externalTextures.get(id) ?? null,
      getView: (id, desc) => {
        const transientView = this._pool?.getView(id, desc);
        if (transientView) return transientView;
        const ext = this._externalTextures.get(id);
        if (!ext) return null;
        return typeof ext.createView === 'function' ? ext.createView(desc) : ext;
      },
      getBuffer: (id) => this._externalBuffers.get(id) ?? null,
      stamp: (name) => (timer ? timer.stamp(name) : undefined),
    };

    for (const pass of this._compiled.passes) {
      if (frame && typeof pass.enabled === 'function' && !pass.enabled(frame)) {
        continue;
      }
      pass.execute?.(ctx);
    }
  }

  /**
   * Retrieve a GPUTextureView for any logical resource produced by the graph (for DebugInspector).
   */
  inspectResource(id, desc) {
    const view = this._pool?.getView(id, desc);
    if (view) return view;
    const ext = this._externalTextures.get(id);
    if (!ext) return null;
    return typeof ext.createView === 'function' ? ext.createView(desc) : ext;
  }

  /**
   * Inspect lifetime and aliasing metadata for a logical resource.
   */
  inspectAllocation(id) {
    return this._pool?.getAllocation(id) ?? null;
  }

  dispose() {
    for (const { node } of this._passes) {
      node.dispose?.();
    }
    this._passes.length = 0;
    this._passMap.clear();
    this._externalTextures.clear();
    this._externalBuffers.clear();
    this._pool?.dispose();
    this._compiled = null;
  }
}
