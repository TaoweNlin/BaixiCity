# `@arcforge2/sdk-core` API Reference

Foundational, authoring-only toolkit shared by all 7 ArcForge 2.0 Headless SDKs.

> Strictly forbidden from entering any single-HTML game runtime bundle.

## Modules & Exports

### 1. Deterministic Hashing & PRNG (`src/hash.js`)
- `canonicalJson(value, space?)`: Key-sorted deterministic JSON serializer.
- `sha256Hex(input)`: Sync SHA-256 hex digest over string, bytes, or canonicalized object.
- `seedHash(projectSeed, key)`: Deterministic unsigned 32-bit hash.
- `stableId(prefix, key, seed?, length?)`: Content-addressed stable ID (`prefix_xxxxxxxx`).
- `createSeededRng(seed)`: Deterministic Mulberry32 PRNG (`next`, `range`, `int`, `chance`, `pick`, `fork`).

### 2. Machine-Readable CLI Envelopes (`src/envelope.js`)
- `EXIT_CODES`: `{ OK: 0, ERROR: 1, VALIDATION_ERROR: 2, NOT_FOUND: 3, LOCK_CONFLICT: 4, IO_ERROR: 5 }`.
- `createIssue(code, message, { path?, hint?, severity? })`.
- `okEnvelope(command, data?, warnings?)` -> `{ ok: true, command, data, warnings, errors: [] }`.
- `errorEnvelope(command, errors, warnings?, data?)`.
- `formatEnvelope(env, pretty?)`.

### 3. JSON Schema Draft 2020-12 Validator (`src/schema.js`)
- `validateSchema(data, schema, opts?)` -> `{ valid, issues, errors }`.
- `assertValid(data, schema, label?)` -> throws `SchemaValidationError`.
- Supports `type`, `required`, `properties`, `patternProperties`, `additionalProperties`, `items`, `prefixItems`, `enum`, `const`, `minimum`/`maximum`, `exclusiveMinimum`/`exclusiveMaximum`, `multipleOf`, `minLength`/`maxLength`, `minItems`/`maxItems`, `uniqueItems`, `pattern`, `format`, `oneOf`/`anyOf`/`allOf`/`not`, `if`/`then`/`else`, and local `$ref`.

### 4. Locks, Overrides & JSON Pointers (`src/locks.js`)
- `parseJsonPointer`, `getByPointer`, `setByPointer`, `deleteByPointer`, `escapePointer`.
- `isTargetLocked(locks, targetId, field?)` & `isPathLocked(locks, pointer, doc?)`.
- `applyRegenWithLocks(base, next, locks, overrides)`: Protects locked entities (whole or per-field) and locked subtrees during partial regeneration, restores deleted locked entities, and replays overrides.

### 5. Atomic Patch Store (`src/store.js`)
- `applyPatchOp(doc, op, opts?)` & `applyPatch(doc, ops, opts?)`: RFC 6902 extended (`add`, `replace`, `remove`, `upsert`, `lock`, `unlock`) with atomic clone-and-validate semantics and `--dry-run`.
- `AuthoringStore`: Wraps `@arcforge2/core` `SceneDocument` with schema validation, lock guards, undo/redo, and batch transactions.

### 6. Content-Addressed Snapshot History (`src/snapshots.js`)
- `diffDocs(a, b, basePath?)`: Deterministic structural diff matching arrays of `{ id }` objects by ID.
- `SnapshotHistory`: In-memory + optional filesystem snapshot store (`commit`, `get`, `list`, `latest`, `diff`, `rollback`).

### 7. Incremental Build DAG (`src/dag.js`)
- `BuildDag`: Content-hash dependency tracking, cycle detection, topological ordering, selective invalidation, `plan()`, `run()`, cache persistence, and hot-reload patch events via `onEvent()`.

### 8. Natural-Language Design Intent (`src/intent.js`)
- `DESIGN_INTENT_SCHEMA`: Draft 2020-12 schema from `schemas/design-intent.schema.json`.
- `compileDesignIntent(intent)`: Validates and compiles declarative intents into structured authoring plans with explicit `gaps[]` and `warnings[]`.
