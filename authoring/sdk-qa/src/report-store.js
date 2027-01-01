/**
 * CRUD, atomic batch patch, lock/override protection, content-addressed snapshot diff,
 * and rollback history for QA reports via `@arcforge2/sdk-core`.
 */

import {
  AuthoringStore,
  SnapshotHistory,
  applyRegenWithLocks,
  diffDocs,
} from '@arcforge2/sdk-core';
import { QA_REPORT_SCHEMA } from './schema.js';
import { buildQaReport } from './report.js';

export class QaReportStore {
  /**
   * @param {object} [initialReport]
   * @param {{ storageDir?: string; maxEntries?: number; historyLimit?: number }} [opts]
   */
  constructor(initialReport = null, opts = {}) {
    const seedReport = initialReport ?? buildQaReport({ label: 'initial', checks: [] });
    this._store = new AuthoringStore(seedReport, {
      schema: QA_REPORT_SCHEMA,
      historyLimit: opts.historyLimit ?? 64,
      label: opts.label ?? 'qa-report',
    });
    this._history = new SnapshotHistory({
      storageDir: opts.storageDir,
      maxEntries: opts.maxEntries ?? 64,
    });
    this._lastSnapshot = this._history.commit(this._store.value, { label: 'initial' });
  }

  get value() {
    return this._store.value;
  }

  get history() {
    return this._history;
  }

  get(pointer) {
    return this._store.get(pointer);
  }

  listChecks() {
    return Array.isArray(this._store.value.checks) ? this._store.value.checks.slice() : [];
  }

  getCheck(checkId) {
    return (this._store.value.checks ?? []).find((c) => c.id === checkId) ?? null;
  }

  upsertCheck(check) {
    const checks = (this._store.value.checks ?? []).slice();
    const idx = checks.findIndex((c) => c.id === check.id);
    if (idx >= 0) checks[idx] = check;
    else checks.push(check);
    return this.commitReport(
      buildQaReport({
        ...this._store.value,
        checks,
        errors: [],
        warnings: [],
      }),
      { label: `upsert-check:${check.id}` },
    );
  }

  removeCheck(checkId) {
    const checks = (this._store.value.checks ?? []).filter((c) => c.id !== checkId);
    return this.commitReport(
      buildQaReport({
        ...this._store.value,
        checks,
        errors: [],
        warnings: [],
      }),
      { label: `remove-check:${checkId}` },
    );
  }

  patch(ops, opts = {}) {
    const res = this._store.patch(ops, opts);
    if (!res.dryRun) {
      this._lastSnapshot = this._history.commit(res.doc, {
        label: opts.label ?? 'patch',
        parentId: this._lastSnapshot?.id ?? null,
      });
    }
    return res;
  }

  lock(targetId, opts = {}) {
    return this._store.lock(targetId, opts);
  }

  unlock(targetId, opts = {}) {
    return this._store.unlock(targetId, opts);
  }

  /**
   * Commit a new report snapshot while optionally protecting locked checks/fields
   * and replaying overrides.
   */
  commitReport(nextReport, opts = {}) {
    const useLocks = opts.respectLocks !== false;
    const base = this._store.value;
    let finalDoc = nextReport;
    if (useLocks && ((base.locks && base.locks.length > 0) || (base.overrides && Object.keys(base.overrides).length > 0))) {
      const merged = applyRegenWithLocks(base, nextReport, base.locks ?? [], base.overrides ?? {});
      finalDoc = merged.doc;
    }
    this._store.replace(finalDoc);
    this._lastSnapshot = this._history.commit(this._store.value, {
      label: opts.label ?? finalDoc.label ?? 'report',
      parentId: this._lastSnapshot?.id ?? null,
    });
    return {
      snapshot: this._lastSnapshot,
      report: this._store.value,
    };
  }

  listSnapshots() {
    return this._history.list();
  }

  diff(idA, idB) {
    if (idB === undefined && typeof idA === 'string') {
      const prev = this._history.get(idA);
      if (!prev) throw new Error(`Snapshot not found: ${idA}`);
      return diffDocs(prev, this._store.value);
    }
    return this._history.diff(idA, idB);
  }

  rollback(idOrPrefix) {
    const res = this._history.rollback(idOrPrefix, { record: true });
    this._store.replace(res.doc);
    this._lastSnapshot = this._history.latest();
    return res;
  }

  undo() {
    return this._store.undo();
  }

  redo() {
    return this._store.redo();
  }

  validate() {
    return this._store.validate();
  }

  serialize() {
    return this._store.serialize();
  }
}
