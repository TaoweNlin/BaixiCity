/**
 * @arcforge2/workers — Inline `?worker-text` / string Blob Worker pool.
 * Level 1 package: depends only on @arcforge2/types. Zero `node:*` imports.
 */

const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_COOLDOWN_MS = 5000;
const DEFAULT_MAX_CONCURRENCY = 4;

/**
 * Create a resilient WorkerPool supporting:
 * - Inline script string (`?worker-text`) execution via Blob URL
 * - Immediate `URL.revokeObjectURL` after Worker creation
 * - Crash/timeout detection with automatic cooldown & retry
 * - Queue & concurrency limits
 * - Graceful main-thread fallback handler
 * - Deterministic `dispose()`
 *
 * @param {{
 *   maxConcurrency?: number;
 *   defaultTimeoutMs?: number;
 *   cooldownMs?: number;
 *   WorkerCtor?: typeof Worker;
 *   URLApi?: { createObjectURL(blob: Blob): string; revokeObjectURL(url: string): void };
 *   now?: () => number;
 * }} [options]
 * @returns {import('@arcforge2/types').WorkerPool & { resetDegraded(workerId?: string): void }}
 */
export function createWorkerPool(options = {}) {
  const maxConcurrency = Math.max(1, options.maxConcurrency ?? DEFAULT_MAX_CONCURRENCY);
  const defaultTimeoutMs = Math.max(1, options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS);
  const cooldownMs = Math.max(0, options.cooldownMs ?? DEFAULT_COOLDOWN_MS);
  const WorkerCtor = options.WorkerCtor ?? globalThis.Worker;
  const URLApi = options.URLApi ?? globalThis.URL;
  const now = options.now ?? (() => Date.now());

  /**
   * @typedef {{
   *   id: string;
   *   scriptText: string;
   *   fallbackHandler?: (payload: unknown) => Promise<unknown> | unknown;
   *   worker: Worker | null;
   *   degradedUntil: number;
   *   pending: Map<number, { resolve: (v: any) => void; reject: (e: any) => void; timer: any; cleanupAbort?: () => void }>;
   * }} RegisteredWorker
   */

  /** @type {Map<string, RegisteredWorker>} */
  const registry = new Map();
  /** @type {Array<{ workerId: string; payload: unknown; opts: import('@arcforge2/types').WorkerTaskOptions; resolve: (v: any) => void; reject: (e: any) => void }>} */
  const queue = [];

  let nextTaskId = 1;
  let active = 0;
  let failed = 0;
  let fallbackRuns = 0;
  let disposed = false;

  function canSpawnBlobWorker() {
    return (
      typeof WorkerCtor === 'function' &&
      URLApi &&
      typeof URLApi.createObjectURL === 'function' &&
      typeof URLApi.revokeObjectURL === 'function' &&
      typeof Blob === 'function'
    );
  }

  /**
   * @param {RegisteredWorker} entry
   */
  function terminateWorker(entry, reason) {
    const w = entry.worker;
    entry.worker = null;
    if (w) {
      try {
        w.terminate?.();
      } catch {
        // Ignore termination error
      }
    }
    for (const [, p] of entry.pending) {
      clearTimeout(p.timer);
      p.cleanupAbort?.();
      p.reject(reason);
    }
    entry.pending.clear();
  }

  /**
   * @param {RegisteredWorker} entry
   */
  function markDegraded(entry, err) {
    failed++;
    entry.degradedUntil = now() + cooldownMs;
    terminateWorker(entry, err);
  }

  /**
   * @param {RegisteredWorker} entry
   */
  function ensureWorker(entry) {
    if (entry.worker) return entry.worker;
    if (!canSpawnBlobWorker()) return null;
    if (entry.degradedUntil > now()) return null;

    const blob = new Blob([entry.scriptText], { type: 'text/javascript' });
    const url = URLApi.createObjectURL(blob);
    /** @type {Worker} */
    let worker;
    try {
      worker = new WorkerCtor(url);
    } finally {
      // Immediately revoke Blob URL regardless of constructor outcome
      try {
        URLApi.revokeObjectURL(url);
      } catch {
        // Ignore revoke error
      }
    }

    worker.onmessage = (event) => {
      const msg = event?.data;
      if (!msg || typeof msg.id !== 'number') return;
      const task = entry.pending.get(msg.id);
      if (!task) return;
      entry.pending.delete(msg.id);
      clearTimeout(task.timer);
      task.cleanupAbort?.();
      if (msg.error != null) {
        const err = msg.error instanceof Error ? msg.error : new Error(String(msg.error));
        failed++;
        task.reject(err);
      } else {
        task.resolve(msg.result);
      }
    };

    worker.onerror = (event) => {
      const msg = event?.message || `Worker "${entry.id}" crashed`;
      markDegraded(entry, new Error(msg));
    };

    entry.worker = worker;
    return worker;
  }

  async function runFallback(entry, payload, opts) {
    if (typeof entry.fallbackHandler !== 'function') {
      throw new Error(`Worker "${entry.id}" unavailable and no fallbackHandler registered`);
    }
    if (opts.signal?.aborted) {
      throw new Error(`Task aborted for worker "${entry.id}"`);
    }
    fallbackRuns++;
    return await entry.fallbackHandler(payload);
  }

  function dispatch(item) {
    const entry = registry.get(item.workerId);
    if (!entry) {
      item.reject(new Error(`Unknown worker id "${item.workerId}"`));
      return;
    }
    if (disposed) {
      item.reject(new Error('WorkerPool has been disposed'));
      return;
    }

    active++;
    const finish = () => {
      active = Math.max(0, active - 1);
      pump();
    };

    if (item.opts.signal?.aborted) {
      finish();
      item.reject(new Error(`Task aborted for worker "${item.workerId}"`));
      return;
    }

    let worker = null;
    try {
      worker = ensureWorker(entry);
    } catch (err) {
      markDegraded(entry, err);
    }

    if (!worker) {
      runFallback(entry, item.payload, item.opts).then(
        (res) => {
          finish();
          item.resolve(res);
        },
        (err) => {
          failed++;
          finish();
          item.reject(err);
        },
      );
      return;
    }

    const id = nextTaskId++;
    const timeoutMs = item.opts.timeoutMs ?? defaultTimeoutMs;

    const timer = setTimeout(() => {
      const p = entry.pending.get(id);
      if (!p) return;
      entry.pending.delete(id);
      p.cleanupAbort?.();
      const err = new Error(`Worker "${entry.id}" task ${id} timed out after ${timeoutMs}ms`);
      markDegraded(entry, err);
      finish();
      item.reject(err);
    }, timeoutMs);

    let cleanupAbort;
    if (item.opts.signal) {
      const onAbort = () => {
        const p = entry.pending.get(id);
        if (!p) return;
        entry.pending.delete(id);
        clearTimeout(p.timer);
        cleanupAbort?.();
        finish();
        item.reject(new Error(`Task aborted for worker "${entry.id}"`));
      };
      item.opts.signal.addEventListener('abort', onAbort, { once: true });
      cleanupAbort = () => item.opts.signal.removeEventListener('abort', onAbort);
    }

    entry.pending.set(id, {
      resolve: (val) => {
        finish();
        item.resolve(val);
      },
      reject: (err) => {
        finish();
        item.reject(err);
      },
      timer,
      cleanupAbort,
    });

    try {
      if (item.opts.transfer?.length) {
        worker.postMessage({ id, payload: item.payload }, item.opts.transfer);
      } else {
        worker.postMessage({ id, payload: item.payload });
      }
    } catch (err) {
      const p = entry.pending.get(id);
      if (p) {
        entry.pending.delete(id);
        clearTimeout(p.timer);
        p.cleanupAbort?.();
      }
      markDegraded(entry, err);
      runFallback(entry, item.payload, item.opts).then(
        (res) => {
          finish();
          item.resolve(res);
        },
        (fbErr) => {
          finish();
          item.reject(fbErr);
        },
      );
    }
  }

  function pump() {
    while (!disposed && active < maxConcurrency && queue.length > 0) {
      const next = queue.shift();
      dispatch(next);
    }
  }

  return {
    register(id, inlineScriptText, fallbackHandler) {
      if (disposed) throw new Error('WorkerPool has been disposed');
      if (!id || typeof id !== 'string') throw new TypeError('Worker id must be a non-empty string');
      if (typeof inlineScriptText !== 'string') throw new TypeError('inlineScriptText must be a string');
      const existing = registry.get(id);
      if (existing) terminateWorker(existing, new Error(`Worker "${id}" re-registered`));
      registry.set(id, {
        id,
        scriptText: inlineScriptText,
        fallbackHandler,
        worker: null,
        degradedUntil: 0,
        pending: new Map(),
      });
    },

    run(workerId, payload, opts = {}) {
      if (disposed) return Promise.reject(new Error('WorkerPool has been disposed'));
      if (!registry.has(workerId)) {
        return Promise.reject(new Error(`Unknown worker id "${workerId}"`));
      }
      return new Promise((resolve, reject) => {
        queue.push({ workerId, payload, opts, resolve, reject });
        pump();
      });
    },

    get degradedWorkers() {
      const t = now();
      const out = [];
      for (const entry of registry.values()) {
        if (entry.degradedUntil > t) out.push(entry.id);
      }
      return out;
    },

    resetDegraded(workerId) {
      if (workerId) {
        const entry = registry.get(workerId);
        if (entry) entry.degradedUntil = 0;
        return;
      }
      for (const entry of registry.values()) {
        entry.degradedUntil = 0;
      }
    },

    stats() {
      return {
        active,
        queued: queue.length,
        failed,
        fallbackRuns,
      };
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      const err = new Error('WorkerPool disposed');
      while (queue.length > 0) {
        queue.shift().reject(err);
      }
      for (const entry of registry.values()) {
        terminateWorker(entry, err);
      }
      registry.clear();
    },
  };
}
