/**
 * Explicit GPU resource lifecycle tracker.
 * Tracks allocations by kind and scope so resize / restore / dispose
 * never leak GPU memory.
 */

export const RESOURCE_KINDS = Object.freeze([
  'buffer',
  'texture',
  'target',
  'bindGroup',
  'pipeline',
  'querySet',
]);

function makeEmptyByKind() {
  return {
    buffer: { count: 0, bytes: 0 },
    texture: { count: 0, bytes: 0 },
    target: { count: 0, bytes: 0 },
    bindGroup: { count: 0, bytes: 0 },
    pipeline: { count: 0, bytes: 0 },
    querySet: { count: 0, bytes: 0 },
  };
}

function destroyResource(resource) {
  if (!resource || typeof resource.destroy !== 'function') return;
  resource.destroy();
}

export class ResourceTracker {
  constructor() {
    /** @type {Map<object, { kind: string, resource: object, bytes: number, scope: string, label: string }>} */
    this._entries = new Map();
    /** @type {Map<string, Set<object>>} */
    this._scopes = new Map();
    this._byKind = makeEmptyByKind();
    this._totalBytes = 0;
    this._peakBytes = 0;
    this._budgetBytes = 0;
    this._onBudgetExceeded = null;
    this._budgetNotified = false;
    this._leakedOnLastReset = 0;
  }

  /**
   * Configure an optional VRAM budget in bytes with a one-shot breach callback.
   * Passing 0 or a non-positive value disables budget monitoring.
   * @param {number} budgetBytes
   * @param {((usage: { usedBytes: number, peakBytes: number, budgetBytes: number, ratio: number, overBudget: boolean }) => void) | null} [onExceeded]
   */
  setBudget(budgetBytes, onExceeded = null) {
    this._budgetBytes = Number.isFinite(budgetBytes) && budgetBytes > 0 ? Math.round(budgetBytes) : 0;
    this._onBudgetExceeded = typeof onExceeded === 'function' ? onExceeded : null;
    this._budgetNotified = false;
    if (this._budgetBytes > 0 && this._totalBytes > this._budgetBytes) {
      this._budgetNotified = true;
      this._onBudgetExceeded?.(this.budgetUsage());
    }
  }

  /**
   * Return current and peak tracked usage relative to the configured budget.
   */
  budgetUsage() {
    const budgetBytes = this._budgetBytes;
    const usedBytes = this._totalBytes;
    const peakBytes = this._peakBytes;
    const overBudget = budgetBytes > 0 && usedBytes > budgetBytes;
    const ratio = budgetBytes > 0 ? usedBytes / budgetBytes : 0;
    return { usedBytes, peakBytes, budgetBytes, ratio, overBudget };
  }

  /**
   * Register a GPU resource under a kind and scope.
   * Re-tracking the same object updates its metadata cleanly.
   * @template T
   * @param {'buffer'|'texture'|'target'|'bindGroup'|'pipeline'|'querySet'} kind
   * @param {T} resource
   * @param {number} [bytes=0]
   * @param {string} [scope='persistent']
   * @param {string} [label='']
   * @returns {T}
   */
  track(kind, resource, bytes = 0, scope = 'persistent', label = '') {
    if (!resource || (typeof resource !== 'object' && typeof resource !== 'function')) {
      return resource;
    }
    const normalizedKind = this._byKind[kind] ? kind : 'buffer';
    const normalizedBytes = Number.isFinite(bytes) && bytes > 0 ? Math.round(bytes) : 0;
    const normalizedScope = scope || 'persistent';

    if (this._entries.has(resource)) {
      this._untrackOnly(resource);
    }

    const entry = {
      kind: normalizedKind,
      resource,
      bytes: normalizedBytes,
      scope: normalizedScope,
      label: label || resource.label || '',
    };
    this._entries.set(resource, entry);

    let set = this._scopes.get(normalizedScope);
    if (!set) {
      set = new Set();
      this._scopes.set(normalizedScope, set);
    }
    set.add(resource);

    this._byKind[normalizedKind].count += 1;
    this._byKind[normalizedKind].bytes += normalizedBytes;
    this._totalBytes += normalizedBytes;
    if (this._totalBytes > this._peakBytes) {
      this._peakBytes = this._totalBytes;
    }
    if (this._budgetBytes > 0 && this._totalBytes > this._budgetBytes && !this._budgetNotified) {
      this._budgetNotified = true;
      this._onBudgetExceeded?.(this.budgetUsage());
    }

    return resource;
  }

  /**
   * Remove a resource from tracking without destroying it (for externally destroyed objects).
   * @param {object} resource
   * @returns {boolean}
   */
  untrack(resource) {
    return this._untrackOnly(resource);
  }

  _untrackOnly(resource) {
    const entry = this._entries.get(resource);
    if (!entry) return false;

    this._entries.delete(resource);
    const set = this._scopes.get(entry.scope);
    if (set) {
      set.delete(resource);
      if (set.size === 0) this._scopes.delete(entry.scope);
    }

    const bucket = this._byKind[entry.kind];
    bucket.count = Math.max(0, bucket.count - 1);
    bucket.bytes = Math.max(0, bucket.bytes - entry.bytes);
    this._totalBytes = Math.max(0, this._totalBytes - entry.bytes);
    if (this._budgetBytes > 0 && this._totalBytes <= this._budgetBytes) {
      this._budgetNotified = false;
    }
    return true;
  }

  /**
   * Untrack and destroy a single resource.
   * @param {object} resource
   */
  release(resource) {
    if (!resource) return;
    this._untrackOnly(resource);
    destroyResource(resource);
  }

  /**
   * Destroy and untrack every resource in the given scope.
   * Returns the number of released resources.
   * @param {string} scope
   * @returns {number}
   */
  releaseScope(scope) {
    const set = this._scopes.get(scope);
    if (!set || set.size === 0) return 0;

    const items = Array.from(set);
    let count = 0;
    for (const resource of items) {
      this._untrackOnly(resource);
      destroyResource(resource);
      count += 1;
    }
    return count;
  }

  /**
   * Record the count of live entries before resetting a scope or generation,
   * useful for leak assertions during restore/resize cycles.
   * @param {string} [scope]
   * @returns {number}
   */
  countScope(scope) {
    if (!scope) return this._entries.size;
    return this._scopes.get(scope)?.size ?? 0;
  }

  /**
   * Destroy all tracked resources across all scopes and record leaked count on reset.
   * @returns {number}
   */
  disposeAll() {
    const leaked = this._entries.size;
    const items = Array.from(this._entries.keys());
    for (const resource of items) {
      destroyResource(resource);
    }
    this._entries.clear();
    this._scopes.clear();
    this._byKind = makeEmptyByKind();
    this._totalBytes = 0;
    this._budgetNotified = false;
    this._leakedOnLastReset = leaked;
    return leaked;
  }

  /**
   * Return a snapshot of current tracked resource counts and byte totals.
   */
  stats() {
    const byKind = makeEmptyByKind();
    for (const kind of RESOURCE_KINDS) {
      byKind[kind].count = this._byKind[kind].count;
      byKind[kind].bytes = this._byKind[kind].bytes;
    }
    const scopes = {};
    for (const [name, set] of this._scopes) {
      scopes[name] = set.size;
    }
    return {
      totalCount: this._entries.size,
      totalBytes: this._totalBytes,
      peakBytes: this._peakBytes,
      budgetBytes: this._budgetBytes,
      overBudget: this._budgetBytes > 0 && this._totalBytes > this._budgetBytes,
      byKind,
      scopes,
      leakedOnLastReset: this._leakedOnLastReset,
    };
  }
}
