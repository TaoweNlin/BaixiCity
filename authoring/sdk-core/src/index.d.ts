export interface Diagnostic {
  code: string;
  path: string;
  message: string;
  hint?: string;
  severity: 'error' | 'warning' | 'info';
}

export interface CliEnvelope<T = unknown> {
  ok: boolean;
  command: string;
  data: T | null;
  warnings: Diagnostic[];
  errors: Diagnostic[];
}

export const EXIT_CODES: Readonly<{
  OK: 0;
  ERROR: 1;
  VALIDATION_ERROR: 2;
  NOT_FOUND: 3;
  LOCK_CONFLICT: 4;
  IO_ERROR: 5;
}>;

export function createIssue(
  code: string,
  message: string,
  opts?: { path?: string; hint?: string; severity?: 'error' | 'warning' | 'info' },
): Diagnostic;
export function okEnvelope<T = unknown>(command: string, data?: T | null, warnings?: Diagnostic[]): CliEnvelope<T>;
export function errorEnvelope(
  command: string,
  errors: Diagnostic | Diagnostic[] | Error | string,
  warnings?: Diagnostic[],
  data?: unknown,
): CliEnvelope<unknown>;
export function formatEnvelope(env: CliEnvelope<unknown>, pretty?: boolean): string;

export function canonicalJson(value: unknown, space?: number): string;
export function sha256Hex(input: string | ArrayBufferView | ArrayBuffer | unknown): string;
export function seedHash(projectSeed: string | number, key: string | number): number;
export function stableId(prefix: string, key: unknown, seed?: string | number, length?: number): string;

export interface SeededRng {
  readonly seed: number;
  next(): number;
  range(min: number, max: number): number;
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(arr: ReadonlyArray<T>): T;
  fork(label: string | number): SeededRng;
}
export function createSeededRng(seed?: number | string): SeededRng;

export class SchemaValidationError extends Error {
  code: string;
  issues: Diagnostic[];
  constructor(message: string, issues: Diagnostic[]);
}

export interface ValidationResult {
  valid: boolean;
  issues: Diagnostic[];
  errors: string[];
}
export function validateSchema(
  data: unknown,
  schema: Record<string, unknown>,
  opts?: { basePath?: string; rootSchema?: Record<string, unknown> },
): ValidationResult;
export function assertValid<T>(data: T, schema: Record<string, unknown>, label?: string): T;

export interface LockEntry {
  targetId?: string;
  targetPath?: string;
  fields?: string[];
  reason?: string;
}

export interface OverrideEntry {
  targetPath: string;
  patch: unknown;
}

export function escapePointer(token: string | number): string;
export function parseJsonPointer(pointer: string): string[];
export function getByPointer(doc: unknown, pointer: string): { found: boolean; value: unknown };
export function setByPointer<T>(
  doc: T,
  pointer: string,
  value: unknown,
  opts?: { createParents?: boolean; mode?: 'add' | 'replace' | 'upsert' },
): T;
export function deleteByPointer<T>(doc: T, pointer: string): T;
export function isTargetLocked(locks: ReadonlyArray<LockEntry>, targetId: string, field?: string): boolean;
export function isPathLocked(locks: ReadonlyArray<LockEntry>, pointer: string, doc?: unknown): boolean;
export function applyRegenWithLocks<T>(
  base: unknown,
  next: T,
  locks?: ReadonlyArray<LockEntry>,
  overrides?: ReadonlyArray<OverrideEntry> | Record<string, unknown>,
): {
  doc: T;
  preserved: Array<{ targetId?: string; targetPath?: string; fields?: string[]; path?: string; restoredDeleted?: boolean; reason?: string }>;
  overridden: Array<{ targetPath: string }>;
  warnings: string[];
};

export interface PatchOp {
  op: 'add' | 'replace' | 'remove' | 'upsert' | 'lock' | 'unlock';
  path?: string;
  value?: unknown;
  targetId?: string;
  targetPath?: string;
  fields?: string[];
  reason?: string;
}

export class LockConflictError extends Error {
  code: string;
  path: string;
  constructor(message: string, path?: string);
}

export function applyPatchOp<T>(doc: T, op: PatchOp, opts?: { respectLocks?: boolean; createParents?: boolean }): T;
export function applyPatch<T>(
  doc: T,
  ops: ReadonlyArray<PatchOp>,
  opts?: { schema?: Record<string, unknown>; dryRun?: boolean; respectLocks?: boolean; createParents?: boolean },
): { doc: T; preview: T; applied: number; dryRun: boolean; warnings: unknown[] };

export class AuthoringStore<T = any> {
  schema: Record<string, unknown> | null;
  label: string;
  readonly value: T;
  constructor(initialDoc: T, opts?: { schema?: Record<string, unknown>; historyLimit?: number; label?: string });
  onChange(fn: (doc: T) => void): () => void;
  get(pointer: string): { found: boolean; value: unknown };
  isLocked(targetIdOrPath: string, field?: string): boolean;
  patch(ops: ReadonlyArray<PatchOp>, opts?: { dryRun?: boolean; respectLocks?: boolean; createParents?: boolean }): { doc: T; preview: T; applied: number; dryRun: boolean; warnings: unknown[] };
  lock(targetId: string, opts?: { fields?: string[]; reason?: string }): unknown;
  unlock(targetId: string, opts?: { fields?: string[] }): unknown;
  replace(nextDoc: T): T;
  undo(): boolean;
  redo(): boolean;
  serialize(): string;
  validate(): ValidationResult;
}

export interface DiffChange {
  op: 'add' | 'remove' | 'replace';
  path: string;
  before?: unknown;
  after?: unknown;
}
export function diffDocs(a: unknown, b: unknown, basePath?: string): {
  changed: boolean;
  added: number;
  removed: number;
  modified: number;
  changes: DiffChange[];
};

export interface SnapshotRecord {
  id: string;
  shortId: string;
  parentId: string | null;
  label: string;
  timestamp: string;
  bytes: number;
}
export class SnapshotHistory {
  constructor(opts?: { storageDir?: string; maxEntries?: number });
  commit(doc: unknown, meta?: { label?: string; parentId?: string | null; timestamp?: string }): SnapshotRecord;
  resolveId(idOrPrefix: string): string | null;
  get<T = any>(idOrPrefix: string): T | null;
  list(): SnapshotRecord[];
  latest(): (SnapshotRecord & { doc: any }) | null;
  diff(idA: string, idB: string): { from: string | null; to: string | null; changed: boolean; added: number; removed: number; modified: number; changes: DiffChange[] };
  rollback<T = any>(idOrPrefix: string, opts?: { record?: boolean }): { id: string; doc: T };
}

export interface DagNodeSpec {
  id: string;
  deps?: string[];
  version?: string;
  inputs?: (ctx: { input: any; nodeInput: any; depOutputs: Record<string, any> }) => any;
  build: (ctx: { input: any; nodeInput: any; depOutputs: Record<string, any>; nodeId: string }) => any | Promise<any>;
}
export class BuildDag {
  constructor(opts?: { cacheFile?: string });
  addNode(node: DagNodeSpec): this;
  onEvent(listener: (event: Record<string, unknown>) => void): () => void;
  topologicalOrder(): string[];
  invalidate(nodeId: string): string[];
  plan(inputs?: Record<string, any>, opts?: { force?: boolean }): {
    order: string[];
    entries: Array<{ id: string; hash: string; prevHash: string | null; action: 'rebuild' | 'skip'; reason: string }>;
    toRebuild: string[];
    toSkip: string[];
  };
  run(inputs?: Record<string, any>, opts?: { force?: boolean; saveCache?: boolean }): Promise<{
    order: string[];
    rebuilt: string[];
    skipped: string[];
    hashes: Record<string, string>;
    outputs: Record<string, any>;
  }>;
  exportManifest(opts?: { includeOutputs?: boolean }): { schemaVersion: number; entries: Record<string, unknown> };
  saveCache(filePath?: string): void;
  loadCache(filePath?: string): boolean;
}

export const DESIGN_INTENT_SCHEMA: Record<string, unknown>;
export function compileDesignIntent(intent: Record<string, unknown>): {
  projectId: string;
  title: string;
  seed: number | string;
  prompt: string | null;
  style: string;
  districts: Array<Record<string, unknown>>;
  actions: Array<Record<string, unknown>>;
  interactions: Array<Record<string, unknown>>;
  constraints: Record<string, unknown>;
  locks: LockEntry[];
  gaps: Diagnostic[];
  warnings: Diagnostic[];
};
