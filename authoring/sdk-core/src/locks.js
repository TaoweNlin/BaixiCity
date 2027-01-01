/**
 * Escape a JSON Pointer segment per RFC 6901.
 * @param {string | number} token
 * @returns {string}
 */
export function escapePointer(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

/**
 * Parse a JSON Pointer (RFC 6901) into unescaped segments.
 * Empty string or "/" yields [].
 * @param {string} pointer
 * @returns {string[]}
 */
export function parseJsonPointer(pointer) {
  if (!pointer || pointer === '/' || pointer === '#') return [];
  const clean = pointer.startsWith('#') ? pointer.slice(1) : pointer;
  if (!clean.startsWith('/')) {
    throw new SyntaxError(`Invalid JSON Pointer "${pointer}": must start with "/"`);
  }
  return clean
    .slice(1)
    .split('/')
    .map((seg) => seg.replace(/~1/g, '/').replace(/~0/g, '~'));
}

/**
 * Read a nested value by JSON Pointer. Returns { found, value }.
 * @param {any} doc
 * @param {string} pointer
 */
export function getByPointer(doc, pointer) {
  const parts = parseJsonPointer(pointer);
  let cur = doc;
  for (const seg of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      return { found: false, value: undefined };
    }
    if (Array.isArray(cur)) {
      const idx = seg === '-' ? -1 : Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) {
        return { found: false, value: undefined };
      }
      cur = cur[idx];
    } else if (Object.prototype.hasOwnProperty.call(cur, seg)) {
      cur = cur[seg];
    } else {
      return { found: false, value: undefined };
    }
  }
  return { found: true, value: cur };
}

/**
 * Set a nested value by JSON Pointer (mutates target doc).
 * Supports RFC 6902 "-" array append token and intermediate object creation when requested.
 * @param {any} doc
 * @param {string} pointer
 * @param {unknown} value
 * @param {{ createParents?: boolean; mode?: 'add' | 'replace' | 'upsert' }} [opts]
 */
export function setByPointer(doc, pointer, value, opts = {}) {
  const parts = parseJsonPointer(pointer);
  if (parts.length === 0) return structuredClone(value);
  const { createParents = false, mode = 'upsert' } = opts;

  let cur = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (Array.isArray(cur)) {
      const idx = Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) {
        throw new RangeError(`Array index out of range at "${pointer}" segment "${seg}"`);
      }
      cur = cur[idx];
    } else if (cur && typeof cur === 'object') {
      if (!Object.prototype.hasOwnProperty.call(cur, seg) || cur[seg] === undefined) {
        if (!createParents) {
          throw new Error(`Parent path missing for "${pointer}" at "${seg}"`);
        }
        cur[seg] = {};
      }
      cur = cur[seg];
    } else {
      throw new Error(`Cannot traverse non-object at "${pointer}" segment "${seg}"`);
    }
  }

  const last = parts[parts.length - 1];
  if (Array.isArray(cur)) {
    if (last === '-') {
      if (mode === 'replace') throw new Error(`Cannot replace "-" append token at "${pointer}"`);
      cur.push(structuredClone(value));
      return doc;
    }
    const idx = Number(last);
    if (!Number.isInteger(idx) || idx < 0 || idx > cur.length) {
      throw new RangeError(`Array index out of range at "${pointer}"`);
    }
    if (mode === 'add') {
      cur.splice(idx, 0, structuredClone(value));
    } else {
      if (mode === 'replace' && idx >= cur.length) {
        throw new RangeError(`Cannot replace missing index ${idx} at "${pointer}"`);
      }
      cur[idx] = structuredClone(value);
    }
    return doc;
  }

  if (cur && typeof cur === 'object') {
    if (mode === 'replace' && !Object.prototype.hasOwnProperty.call(cur, last)) {
      throw new Error(`Cannot replace missing property "${last}" at "${pointer}"`);
    }
    cur[last] = structuredClone(value);
    return doc;
  }

  throw new Error(`Target parent is not an object/array at "${pointer}"`);
}

/**
 * Remove a value at a JSON Pointer (mutates target doc).
 * @param {any} doc
 * @param {string} pointer
 */
export function deleteByPointer(doc, pointer) {
  const parts = parseJsonPointer(pointer);
  if (parts.length === 0) throw new Error('Cannot remove root document');
  let cur = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      throw new Error(`Parent path missing for remove "${pointer}"`);
    }
    cur = Array.isArray(cur) ? cur[Number(seg)] : cur[seg];
  }
  const last = parts[parts.length - 1];
  if (Array.isArray(cur)) {
    const idx = Number(last);
    if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) {
      throw new RangeError(`Array index out of range for remove "${pointer}"`);
    }
    cur.splice(idx, 1);
    return doc;
  }
  if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, last)) {
    delete cur[last];
    return doc;
  }
  throw new Error(`Target missing for remove "${pointer}"`);
}

/**
 * Check if an entity targetId (and optional field) is locked by locks[].
 * @param {ReadonlyArray<{ targetId?: string; targetPath?: string; fields?: string[]; reason?: string }>} locks
 * @param {string} targetId
 * @param {string} [field]
 */
export function isTargetLocked(locks, targetId, field) {
  if (!Array.isArray(locks) || !targetId) return false;
  for (const lock of locks) {
    if (!lock) continue;
    if (lock.targetId !== targetId) continue;
    if (!Array.isArray(lock.fields) || lock.fields.length === 0) return true;
    if (!field) return true;
    if (lock.fields.includes(field)) return true;
  }
  return false;
}

/**
 * Check if a JSON Pointer path is covered by any lock entry.
 * @param {ReadonlyArray<{ targetId?: string; targetPath?: string; fields?: string[] }>} locks
 * @param {string} pointer
 * @param {any} [doc]
 */
export function isPathLocked(locks, pointer, doc) {
  if (!Array.isArray(locks) || locks.length === 0) return false;
  const norm = pointer || '/';
  for (const lock of locks) {
    if (!lock) continue;
    if (lock.targetPath) {
      const lp = lock.targetPath.replace(/\/+$/, '') || '/';
      if (norm === lp || norm.startsWith(`${lp}/`)) return true;
    }
    if (lock.targetId && doc && typeof doc === 'object') {
      const parts = parseJsonPointer(norm);
      let cur = doc;
      for (let i = 0; i < parts.length; i++) {
        if (cur === null || cur === undefined || typeof cur !== 'object') break;
        cur = Array.isArray(cur) ? cur[Number(parts[i])] : cur[parts[i]];
        if (cur && typeof cur === 'object' && !Array.isArray(cur) && cur.id === lock.targetId) {
          const rest = parts.slice(i + 1);
          if (!Array.isArray(lock.fields) || lock.fields.length === 0) return true;
          if (rest.length === 0 || lock.fields.includes(rest[0])) return true;
        }
      }
    }
  }
  return false;
}

/**
 * Recursively index all objects with a string `.id` property, grouped by id.
 * @param {any} node
 * @param {string} path
 * @param {Map<string, Array<{ path: string; containerPath: string; key: string | number; value: any }>>} out
 */
function indexEntitiesById(node, path, out) {
  if (node === null || node === undefined || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const item = node[i];
      if (item && typeof item === 'object' && !Array.isArray(item) && typeof item.id === 'string') {
        const entry = {
          path: `${path}/${i}`,
          containerPath: path,
          key: i,
          value: item,
        };
        if (!out.has(item.id)) out.set(item.id, []);
        out.get(item.id).push(entry);
      }
      indexEntitiesById(item, `${path}/${i}`, out);
    }
    return;
  }
  for (const key of Object.keys(node)) {
    if (key === 'locks' || key === 'overrides') continue;
    const child = node[key];
    const childPath = `${path}/${escapePointer(key)}`;
    if (child && typeof child === 'object' && !Array.isArray(child) && typeof child.id === 'string') {
      const entry = {
        path: childPath,
        containerPath: path,
        key,
        value: child,
      };
      if (!out.has(child.id)) out.set(child.id, []);
      out.get(child.id).push(entry);
    }
    indexEntitiesById(child, childPath, out);
  }
}

/**
 * Apply partial regeneration while STRICTLY protecting `locks[]` and replaying `overrides`.
 *
 * - Locked entities (by `targetId` without `fields`) are restored verbatim from `base`
 *   (and preserved even if `next` deleted them).
 * - Field-locked entities (by `targetId` with `fields[]`) keep those specific fields from `base`
 *   while accepting regenerated values for all other fields from `next`.
 * - Path-locked subtrees (by `targetPath`) are restored verbatim from `base`.
 * - `overrides` may be an array of `{ targetPath, patch }` or a map `{ [targetPath]: patchObject }`.
 *
 * @param {any} base Previous hand-tuned document
 * @param {any} next Newly regenerated document
 * @param {ReadonlyArray<{ targetId?: string; targetPath?: string; fields?: string[]; reason?: string }>} [locks]
 * @param {ReadonlyArray<{ targetPath: string; patch: any }> | Record<string, any>} [overrides]
 */
export function applyRegenWithLocks(base, next, locks, overrides) {
  const result = structuredClone(next);
  const effectiveLocks = Array.isArray(locks)
    ? structuredClone(locks)
    : (Array.isArray(base?.locks) ? structuredClone(base.locks) : []);
  const effectiveOverrides = overrides !== undefined
    ? structuredClone(overrides)
    : (base?.overrides !== undefined ? structuredClone(base.overrides) : []);

  const preserved = [];
  const overridden = [];
  const warnings = [];

  const baseEntities = new Map();
  indexEntitiesById(base, '', baseEntities);

  // 1. Restore locked entities (by targetId) and locked paths (by targetPath)
  for (const lock of effectiveLocks) {
    if (!lock || typeof lock !== 'object') continue;

    if (lock.targetPath) {
      const baseVal = getByPointer(base, lock.targetPath);
      if (baseVal.found) {
        try {
          setByPointer(result, lock.targetPath, baseVal.value, { createParents: true, mode: 'upsert' });
          preserved.push({ targetPath: lock.targetPath, reason: lock.reason ?? 'locked' });
        } catch (err) {
          warnings.push(`Could not restore locked path "${lock.targetPath}": ${err.message}`);
        }
      } else {
        warnings.push(`Locked path "${lock.targetPath}" not found in base document`);
      }
      continue;
    }

    if (lock.targetId) {
      const baseHits = baseEntities.get(lock.targetId);
      if (!baseHits || baseHits.length === 0) {
        warnings.push(`Locked targetId "${lock.targetId}" not found in base document`);
        continue;
      }
      const nextEntities = new Map();
      indexEntitiesById(result, '', nextEntities);
      const nextHits = nextEntities.get(lock.targetId);
      const baseHit = baseHits[0];

      if (nextHits && nextHits.length > 0) {
        const nextHit = nextHits[0];
        if (Array.isArray(lock.fields) && lock.fields.length > 0) {
          const merged = structuredClone(nextHit.value);
          for (const field of lock.fields) {
            if (Object.prototype.hasOwnProperty.call(baseHit.value, field)) {
              merged[field] = structuredClone(baseHit.value[field]);
            } else {
              delete merged[field];
            }
          }
          setByPointer(result, nextHit.path, merged, { mode: 'replace' });
          preserved.push({ targetId: lock.targetId, fields: [...lock.fields], path: nextHit.path, reason: lock.reason ?? 'locked' });
        } else {
          setByPointer(result, nextHit.path, baseHit.value, { mode: 'replace' });
          preserved.push({ targetId: lock.targetId, path: nextHit.path, reason: lock.reason ?? 'locked' });
        }
      } else {
        // Re-insert locked entity that regeneration removed
        const container = getByPointer(result, baseHit.containerPath);
        if (container.found && Array.isArray(container.value)) {
          container.value.push(structuredClone(baseHit.value));
          preserved.push({ targetId: lock.targetId, path: `${baseHit.containerPath}/-`, restoredDeleted: true, reason: lock.reason ?? 'locked' });
        } else if (container.found && container.value && typeof container.value === 'object') {
          container.value[baseHit.key] = structuredClone(baseHit.value);
          preserved.push({ targetId: lock.targetId, path: baseHit.path, restoredDeleted: true, reason: lock.reason ?? 'locked' });
        } else {
          warnings.push(`Container missing to restore deleted locked targetId "${lock.targetId}"`);
        }
      }
    }
  }

  // 2. Preserve locks list on result
  if (effectiveLocks.length > 0 || Array.isArray(result?.locks)) {
    result.locks = effectiveLocks;
  }

  // 3. Replay overrides on top of merged document
  const overrideList = Array.isArray(effectiveOverrides)
    ? effectiveOverrides
    : (effectiveOverrides && typeof effectiveOverrides === 'object'
      ? Object.entries(effectiveOverrides).map(([targetPath, patch]) => ({ targetPath, patch }))
      : []);

  for (const ov of overrideList) {
    if (!ov || !ov.targetPath) continue;
    const current = getByPointer(result, ov.targetPath);
    if (ov.patch && typeof ov.patch === 'object' && !Array.isArray(ov.patch) && current.found && current.value && typeof current.value === 'object' && !Array.isArray(current.value)) {
      const merged = { ...structuredClone(current.value), ...structuredClone(ov.patch) };
      setByPointer(result, ov.targetPath, merged, { mode: 'replace' });
    } else {
      setByPointer(result, ov.targetPath, ov.patch, { createParents: true, mode: 'upsert' });
    }
    overridden.push({ targetPath: ov.targetPath });
  }

  if (effectiveOverrides !== undefined && (Array.isArray(effectiveOverrides) ? effectiveOverrides.length > 0 : Object.keys(effectiveOverrides || {}).length > 0)) {
    result.overrides = effectiveOverrides;
  }

  return {
    doc: result,
    preserved,
    overridden,
    warnings,
  };
}
