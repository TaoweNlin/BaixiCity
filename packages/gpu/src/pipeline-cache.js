/**
 * Key-based deduplicating cache for render and compute pipelines.
 * Supports async warming with graceful synchronous fallback when async
 * creation is unavailable or explicitly bypassed.
 */

export class PipelineCache {
  /**
   * @param {GPUDevice} device
   * @param {import('./resources.js').ResourceTracker | null} [resources=null]
   */
  constructor(device, resources = null) {
    this.device = device;
    this.resources = resources;
    /** @type {Map<string, GPURenderPipeline>} */
    this._render = new Map();
    /** @type {Map<string, GPUComputePipeline>} */
    this._compute = new Map();
    /** @type {Map<string, Promise<GPURenderPipeline>>} */
    this._renderPending = new Map();
    /** @type {Map<string, Promise<GPUComputePipeline>>} */
    this._computePending = new Map();
    this._hits = 0;
    this._misses = 0;
  }

  /**
   * Retrieve or create a render pipeline.
   * When warm=true and the pipeline is not cached, returns a Promise that resolves
   * once async compilation completes (falling back to sync if unsupported).
   * When warm=false and cached, returns the cached pipeline synchronously.
   * @param {string} key
   * @param {GPURenderPipelineDescriptor} desc
   * @param {boolean} [warm=false]
   * @returns {GPURenderPipeline | Promise<GPURenderPipeline>}
   */
  getOrCreateRender(key, desc, warm = false) {
    const existing = this._render.get(key);
    if (existing) {
      this._hits += 1;
      return existing;
    }

    if (warm) {
      const pending = this._renderPending.get(key);
      if (pending) {
        this._hits += 1;
        return pending;
      }
      this._misses += 1;
      if (typeof this.device.createRenderPipelineAsync === 'function') {
        const promise = this.device
          .createRenderPipelineAsync(desc)
          .then((pipeline) => {
            this._renderPending.delete(key);
            this._storeRender(key, pipeline);
            return pipeline;
          })
          .catch(() => {
            this._renderPending.delete(key);
            const fallback = this.device.createRenderPipeline(desc);
            this._storeRender(key, fallback);
            return fallback;
          });
        this._renderPending.set(key, promise);
        return promise;
      }
      const syncPipeline = this.device.createRenderPipeline(desc);
      this._storeRender(key, syncPipeline);
      return Promise.resolve(syncPipeline);
    }

    this._misses += 1;
    const pipeline = this.device.createRenderPipeline(desc);
    this._storeRender(key, pipeline);
    return pipeline;
  }

  /**
   * Retrieve or create a compute pipeline.
   * @param {string} key
   * @param {GPUComputePipelineDescriptor} desc
   * @param {boolean} [warm=false]
   * @returns {GPUComputePipeline | Promise<GPUComputePipeline>}
   */
  getOrCreateCompute(key, desc, warm = false) {
    const existing = this._compute.get(key);
    if (existing) {
      this._hits += 1;
      return existing;
    }

    if (warm) {
      const pending = this._computePending.get(key);
      if (pending) {
        this._hits += 1;
        return pending;
      }
      this._misses += 1;
      if (typeof this.device.createComputePipelineAsync === 'function') {
        const promise = this.device
          .createComputePipelineAsync(desc)
          .then((pipeline) => {
            this._computePending.delete(key);
            this._storeCompute(key, pipeline);
            return pipeline;
          })
          .catch(() => {
            this._computePending.delete(key);
            const fallback = this.device.createComputePipeline(desc);
            this._storeCompute(key, fallback);
            return fallback;
          });
        this._computePending.set(key, promise);
        return promise;
      }
      const syncPipeline = this.device.createComputePipeline(desc);
      this._storeCompute(key, syncPipeline);
      return Promise.resolve(syncPipeline);
    }

    this._misses += 1;
    const pipeline = this.device.createComputePipeline(desc);
    this._storeCompute(key, pipeline);
    return pipeline;
  }

  _storeRender(key, pipeline) {
    this._render.set(key, pipeline);
    if (this.resources) {
      this.resources.track('pipeline', pipeline, 0, 'persistent', key);
    }
  }

  _storeCompute(key, pipeline) {
    this._compute.set(key, pipeline);
    if (this.resources) {
      this.resources.track('pipeline', pipeline, 0, 'persistent', key);
    }
  }

  hasRender(key) {
    return this._render.has(key);
  }

  hasCompute(key) {
    return this._compute.has(key);
  }

  stats() {
    return {
      renderCount: this._render.size,
      computeCount: this._compute.size,
      pendingCount: this._renderPending.size + this._computePending.size,
      hits: this._hits,
      misses: this._misses,
    };
  }

  clear() {
    if (this.resources) {
      for (const p of this._render.values()) this.resources.untrack(p);
      for (const p of this._compute.values()) this.resources.untrack(p);
    }
    this._render.clear();
    this._compute.clear();
    this._renderPending.clear();
    this._computePending.clear();
  }

  dispose() {
    this.clear();
  }
}
