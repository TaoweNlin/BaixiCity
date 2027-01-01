import fs from 'node:fs';
import path from 'node:path';
import { canonicalJson, sha256Hex } from './hash.js';
import { escapePointer } from './locks.js';

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isIdArray(arr) {
  return Array.isArray(arr) && arr.length > 0 && arr.every((x) => isPlainObject(x) && typeof x.id === 'string');
}

function diffRecursive(a, b, basePath, changes) {
  if (Object.is(a, b)) return;
  if (a === undefined && b !== undefined) {
    changes.push({ op: 'add', path: basePath || '/', after: structuredClone(b) });
    return;
  }
  if (a !== undefined && b === undefined) {
    changes.push({ op: 'remove', path: basePath || '/', before: structuredClone(a) });
    return;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (canonicalJson(a) === canonicalJson(b)) return;
    if ((a.length === 0 || isIdArray(a)) && (b.length === 0 || isIdArray(b))) {
      const mapA = new Map(a.map((item) => [item.id, item]));
      const mapB = new Map(b.map((item) => [item.id, item]));
      const allIds = [...new Set([...mapA.keys(), ...mapB.keys()])].sort();
      for (const id of allIds) {
        const itemPath = `${basePath}[id=${id}]`;
        if (!mapA.has(id)) {
          changes.push({ op: 'add', path: itemPath, after: structuredClone(mapB.get(id)) });
        } else if (!mapB.has(id)) {
          changes.push({ op: 'remove', path: itemPath, before: structuredClone(mapA.get(id)) });
        } else {
          diffRecursive(mapA.get(id), mapB.get(id), itemPath, changes);
        }
      }
      return;
    }

    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      diffRecursive(a[i], b[i], `${basePath}/${i}`, changes);
    }
    return;
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    for (const key of keys) {
      const childPath = `${basePath}/${escapePointer(key)}`;
      const hasA = Object.prototype.hasOwnProperty.call(a, key) && a[key] !== undefined;
      const hasB = Object.prototype.hasOwnProperty.call(b, key) && b[key] !== undefined;
      if (!hasA && hasB) {
        changes.push({ op: 'add', path: childPath, after: structuredClone(b[key]) });
      } else if (hasA && !hasB) {
        changes.push({ op: 'remove', path: childPath, before: structuredClone(a[key]) });
      } else {
        diffRecursive(a[key], b[key], childPath, changes);
      }
    }
    return;
  }

  changes.push({
    op: 'replace',
    path: basePath || '/',
    before: structuredClone(a),
    after: structuredClone(b),
  });
}

/**
 * Compute a deterministic structural diff between two JSON documents.
 * Arrays whose elements all carry a string `.id` are matched by id for readable diffs.
 * @param {any} a
 * @param {any} b
 * @param {string} [basePath='']
 */
export function diffDocs(a, b, basePath = '') {
  const changes = [];
  diffRecursive(a, b, basePath, changes);
  let added = 0;
  let removed = 0;
  let modified = 0;
  for (const c of changes) {
    if (c.op === 'add') added++;
    else if (c.op === 'remove') removed++;
    else modified++;
  }
  return {
    changed: changes.length > 0,
    added,
    removed,
    modified,
    changes,
  };
}

/**
 * Content-addressed snapshot store with optional filesystem persistence.
 * Layout when `storageDir` is provided:
 *   `<storageDir>/snapshots/<sha256>.json`
 *   `<storageDir>/snapshots/index.json`
 */
export class SnapshotHistory {
  /**
   * @param {{ storageDir?: string; maxEntries?: number }} [opts]
   */
  constructor(opts = {}) {
    this.storageDir = opts.storageDir ? path.resolve(opts.storageDir) : null;
    this.snapshotsDir = this.storageDir ? path.join(this.storageDir, 'snapshots') : null;
    this.indexPath = this.snapshotsDir ? path.join(this.snapshotsDir, 'index.json') : null;
    this.maxEntries = opts.maxEntries ?? 200;
    /** @type {Map<string, any>} */
    this.memory = new Map();
    /** @type {Array<{ id: string; parentId: string | null; label: string; timestamp: string; bytes: number }>} */
    this.index = [];
    if (this.indexPath && fs.existsSync(this.indexPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.indexPath, 'utf8'));
        if (Array.isArray(parsed)) this.index = parsed;
      } catch {
        this.index = [];
      }
    }
  }

  _persistIndex() {
    if (!this.indexPath) return;
    fs.mkdirSync(this.snapshotsDir, { recursive: true });
    fs.writeFileSync(this.indexPath, JSON.stringify(this.index, null, 2) + '\n', 'utf8');
  }

  /**
   * Commit a document snapshot addressed by its canonical SHA-256 hash.
   * @param {any} doc
   * @param {{ label?: string; parentId?: string | null; timestamp?: string }} [meta]
   */
  commit(doc, meta = {}) {
    const serialized = canonicalJson(doc);
    const id = sha256Hex(serialized);
    const shortId = id.slice(0, 12);
    const cloned = JSON.parse(serialized);
    this.memory.set(id, cloned);

    if (this.snapshotsDir) {
      fs.mkdirSync(this.snapshotsDir, { recursive: true });
      const filePath = path.join(this.snapshotsDir, `${id}.json`);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, serialized + '\n', 'utf8');
      }
    }

    const parentId = meta.parentId !== undefined
      ? meta.parentId
      : (this.index.length > 0 ? this.index[this.index.length - 1].id : null);

    const record = {
      id,
      shortId,
      parentId,
      label: meta.label ?? 'snapshot',
      timestamp: meta.timestamp ?? new Date().toISOString(),
      bytes: Buffer.byteLength(serialized, 'utf8'),
    };
    this.index.push(record);
    if (this.index.length > this.maxEntries) {
      this.index = this.index.slice(-this.maxEntries);
    }
    this._persistIndex();
    return record;
  }

  /**
   * Resolve a full SHA-256 or unique prefix to a full snapshot ID.
   * @param {string} idOrPrefix
   */
  resolveId(idOrPrefix) {
    if (!idOrPrefix) return null;
    if (this.memory.has(idOrPrefix)) return idOrPrefix;
    const hit = this.index.find((e) => e.id === idOrPrefix || e.id.startsWith(idOrPrefix));
    if (hit) return hit.id;
    if (this.snapshotsDir && fs.existsSync(this.snapshotsDir)) {
      const files = fs.readdirSync(this.snapshotsDir).filter((f) => f.endsWith('.json') && f !== 'index.json');
      const match = files.find((f) => f.slice(0, -5) === idOrPrefix || f.startsWith(idOrPrefix));
      if (match) return match.slice(0, -5);
    }
    return null;
  }

  /**
   * Retrieve a snapshot document by full hash or prefix.
   * @param {string} idOrPrefix
   */
  get(idOrPrefix) {
    const id = this.resolveId(idOrPrefix);
    if (!id) return null;
    if (this.memory.has(id)) return structuredClone(this.memory.get(id));
    if (this.snapshotsDir) {
      const filePath = path.join(this.snapshotsDir, `${id}.json`);
      if (fs.existsSync(filePath)) {
        const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        this.memory.set(id, doc);
        return structuredClone(doc);
      }
    }
    return null;
  }

  list() {
    return this.index.map((e) => ({ ...e }));
  }

  latest() {
    if (this.index.length === 0) return null;
    const head = this.index[this.index.length - 1];
    return { ...head, doc: this.get(head.id) };
  }

  /**
   * Compute structural diff between two snapshots.
   * @param {string} idA
   * @param {string} idB
   */
  diff(idA, idB) {
    const docA = this.get(idA);
    const docB = this.get(idB);
    if (!docA) throw new Error(`Snapshot not found: ${idA}`);
    if (!docB) throw new Error(`Snapshot not found: ${idB}`);
    return {
      from: this.resolveId(idA),
      to: this.resolveId(idB),
      ...diffDocs(docA, docB),
    };
  }

  /**
   * Roll back to a previous snapshot (returns cloned doc and optionally appends a rollback entry).
   * @param {string} idOrPrefix
   * @param {{ record?: boolean }} [opts]
   */
  rollback(idOrPrefix, opts = {}) {
    const id = this.resolveId(idOrPrefix);
    if (!id) {
      const err = new Error(`Snapshot not found: ${idOrPrefix}`);
      err.code = 'NOT_FOUND';
      throw err;
    }
    const doc = this.get(id);
    if (opts.record !== false) {
      this.commit(doc, { label: `rollback:${id.slice(0, 12)}` });
    }
    return { id, doc };
  }
}
