import { SceneDocument } from '@arcforge2/core';
import { createIssue } from './envelope.js';
import { deleteByPointer, getByPointer, isPathLocked, isTargetLocked, parseJsonPointer, setByPointer } from './locks.js';
import { assertValid } from './schema.js';

export class LockConflictError extends Error {
  /**
   * @param {string} message
   * @param {string} path
   */
  constructor(message, path = '') {
    super(message);
    this.name = 'LockConflictError';
    this.code = 'LOCK_CONFLICT';
    this.path = path;
  }
}

/**
 * Apply a single RFC 6902 extended patch operation to a cloned document.
 * Supported ops: `add`, `replace`, `remove`, `upsert`, `lock`, `unlock`.
 * @param {any} doc Target document (mutated in place by this helper; call via applyPatch for atomicity).
 * @param {{ op: string; path?: string; value?: any; targetId?: string; targetPath?: string; fields?: string[]; reason?: string }} op
 * @param {{ respectLocks?: boolean; createParents?: boolean }} [opts]
 */
export function applyPatchOp(doc, op, opts = {}) {
  if (!op || typeof op !== 'object' || typeof op.op !== 'string') {
    throw new TypeError('Patch operation must be an object with a string "op" property');
  }
  const { respectLocks = true, createParents = true } = opts;

  if (op.op === 'lock') {
    if (!Array.isArray(doc.locks)) doc.locks = [];
    const targetId = op.targetId;
    const targetPath = op.targetPath ?? op.path;
    if (!targetId && !targetPath) {
      throw new TypeError('lock op requires "targetId" or "targetPath"/"path"');
    }
    const existing = doc.locks.find(
      (l) => (targetId && l.targetId === targetId) || (targetPath && l.targetPath === targetPath),
    );
    const entry = {
      ...(targetId ? { targetId } : {}),
      ...(targetPath ? { targetPath } : {}),
      ...(Array.isArray(op.fields) && op.fields.length > 0 ? { fields: [...new Set(op.fields)] } : {}),
      ...(op.reason ? { reason: op.reason } : {}),
    };
    if (existing) {
      if (Array.isArray(existing.fields) && Array.isArray(entry.fields)) {
        existing.fields = [...new Set([...existing.fields, ...entry.fields])];
      } else {
        delete existing.fields;
      }
      if (entry.reason) existing.reason = entry.reason;
    } else {
      doc.locks.push(entry);
    }
    return doc;
  }

  if (op.op === 'unlock') {
    if (!Array.isArray(doc.locks)) return doc;
    const targetId = op.targetId;
    const targetPath = op.targetPath ?? op.path;
    if (!targetId && !targetPath) {
      throw new TypeError('unlock op requires "targetId" or "targetPath"/"path"');
    }
    const fieldsToRemove = Array.isArray(op.fields) && op.fields.length > 0 ? new Set(op.fields) : null;
    doc.locks = doc.locks.flatMap((l) => {
      const match = (targetId && l.targetId === targetId) || (targetPath && l.targetPath === targetPath);
      if (!match) return [l];
      if (!fieldsToRemove || !Array.isArray(l.fields)) return [];
      const remaining = l.fields.filter((f) => !fieldsToRemove.has(f));
      return remaining.length > 0 ? [{ ...l, fields: remaining }] : [];
    });
    return doc;
  }

  if (typeof op.path !== 'string') {
    throw new TypeError(`Patch op "${op.op}" requires a string "path"`);
  }

  if (respectLocks && isPathLocked(doc.locks ?? [], op.path, doc)) {
    throw new LockConflictError(`Path "${op.path}" is locked and cannot be modified by "${op.op}"`, op.path);
  }

  switch (op.op) {
    case 'add':
      return setByPointer(doc, op.path, op.value, { createParents, mode: 'add' });
    case 'replace':
      return setByPointer(doc, op.path, op.value, { createParents: false, mode: 'replace' });
    case 'upsert':
      return setByPointer(doc, op.path, op.value, { createParents, mode: 'upsert' });
    case 'remove':
      return deleteByPointer(doc, op.path);
    default:
      throw new TypeError(`Unsupported patch op: "${op.op}"`);
  }
}

/**
 * Atomically apply a batch of patch operations to a document.
 * Either ALL operations succeed (and optional schema validation passes) or NONE are applied.
 *
 * @template T
 * @param {T} doc
 * @param {ReadonlyArray<any>} ops
 * @param {{ schema?: object; dryRun?: boolean; respectLocks?: boolean; createParents?: boolean }} [opts]
 * @returns {{ doc: T; applied: number; dryRun: boolean; warnings: any[] }}
 */
export function applyPatch(doc, ops, opts = {}) {
  if (!Array.isArray(ops)) {
    throw new TypeError('applyPatch expects ops to be an array');
  }
  const { schema, dryRun = false, respectLocks = true, createParents = true } = opts;
  const working = structuredClone(doc);
  const warnings = [];

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    try {
      applyPatchOp(working, op, { respectLocks, createParents });
    } catch (err) {
      if (err instanceof LockConflictError) throw err;
      const wrapped = new Error(`Patch op[${i}] (${op?.op ?? 'unknown'} ${op?.path ?? ''}) failed: ${err.message}`);
      wrapped.code = err.code || 'PATCH_ERROR';
      wrapped.cause = err;
      throw wrapped;
    }
  }

  if (schema) {
    assertValid(working, schema, 'patched document');
  }

  return {
    doc: dryRun ? doc : working,
    preview: working,
    applied: ops.length,
    dryRun,
    warnings,
  };
}

/**
 * Transaction-safe authoring store backed by `@arcforge2/core` SceneDocument.
 */
export class AuthoringStore {
  /**
   * @param {any} initialDoc
   * @param {{ schema?: object; historyLimit?: number; label?: string }} [opts]
   */
  constructor(initialDoc, opts = {}) {
    this.schema = opts.schema ?? null;
    this.label = opts.label ?? 'document';
    const validator = this.schema
      ? (doc) => assertValid(doc, this.schema, this.label)
      : (doc) => doc;
    this.document = new SceneDocument(initialDoc, validator, opts.historyLimit ?? 100);
  }

  get value() {
    return this.document.value;
  }

  onChange(fn) {
    return this.document.onChange(fn);
  }

  get(pointer) {
    return getByPointer(this.document.value, pointer);
  }

  isLocked(targetIdOrPath, field) {
    const locks = this.document.value?.locks ?? [];
    if (String(targetIdOrPath).startsWith('/')) {
      return isPathLocked(locks, targetIdOrPath, this.document.value);
    }
    return isTargetLocked(locks, targetIdOrPath, field);
  }

  /**
   * Atomically apply a batch of operations as a single undoable transaction.
   * @param {ReadonlyArray<any>} ops
   * @param {{ dryRun?: boolean; respectLocks?: boolean; createParents?: boolean }} [opts]
   */
  patch(ops, opts = {}) {
    const res = applyPatch(this.document.value, ops, {
      schema: this.schema ?? undefined,
      dryRun: opts.dryRun ?? false,
      respectLocks: opts.respectLocks ?? true,
      createParents: opts.createParents ?? true,
    });
    if (!opts.dryRun) {
      this.document.replace(res.doc);
    }
    return res;
  }

  lock(targetId, opts = {}) {
    return this.patch([
      {
        op: 'lock',
        ...(String(targetId).startsWith('/') ? { targetPath: targetId } : { targetId }),
        fields: opts.fields,
        reason: opts.reason,
      },
    ], { respectLocks: false });
  }

  unlock(targetId, opts = {}) {
    return this.patch([
      {
        op: 'unlock',
        ...(String(targetId).startsWith('/') ? { targetPath: targetId } : { targetId }),
        fields: opts.fields,
      },
    ], { respectLocks: false });
  }

  replace(nextDoc) {
    this.document.replace(nextDoc);
    return this.document.value;
  }

  undo() {
    return this.document.undo();
  }

  redo() {
    return this.document.redo();
  }

  serialize() {
    return this.document.serialize();
  }

  validate() {
    if (!this.schema) return { valid: true, issues: [], errors: [] };
    try {
      assertValid(this.document.value, this.schema, this.label);
      return { valid: true, issues: [], errors: [] };
    } catch (err) {
      const issues = err.issues ?? [createIssue('SCHEMA_VALIDATION_ERROR', err.message)];
      return { valid: false, issues, errors: issues.map((i) => `${i.path || '/'}: ${i.message}`) };
    }
  }
}

export { parseJsonPointer };
