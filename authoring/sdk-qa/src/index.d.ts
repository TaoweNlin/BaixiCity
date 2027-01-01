import type { Diagnostic, CliEnvelope, LockEntry, DiffChange, SnapshotRecord } from '@arcforge2/sdk-core';

export interface BoxCollider {
  id?: string;
  name?: string;
  x?: number;
  y?: number;
  z?: number;
  w?: number;
  h?: number;
  d?: number;
  width?: number;
  height?: number;
  depth?: number;
  yaw?: number;
  min?: [number, number, number];
  max?: [number, number, number];
  center?: [number, number, number];
  size?: [number, number, number];
  mask?: number;
  category?: string;
  kind?: string;
  tags?: string[];
  mounted?: boolean;
  attachTo?: string | null;
  ownerId?: string | null;
  isWall?: boolean;
}

export interface CollisionAuditResult {
  ok: boolean;
  status: 'pass' | 'fail';
  durationMs: number;
  overlaps: Array<Record<string, unknown>>;
  mounted: Array<Record<string, unknown>>;
  wallOverlaps: Array<Record<string, unknown>>;
  doorBlockers: Array<Record<string, unknown>>;
  roadBlockers: Array<Record<string, unknown>>;
  pathBlockers: Array<Record<string, unknown>>;
  idleBlockers: Array<Record<string, unknown>>;
  anchorBlockers: Array<Record<string, unknown>>;
  metrics: Record<string, number>;
  issues: Diagnostic[];
}

export function normalizeBox(raw: BoxCollider, idx?: number): Record<string, unknown>;
export function obbOverlapXZ(a: Record<string, unknown>, b: Record<string, unknown>, minOverlap?: number): number;
export function verticalOverlap(a: Record<string, unknown>, b: Record<string, unknown>, minOverlap?: number): number;
export function pointToObbDistanceXZ(x: number, z: number, box: Record<string, unknown>): number;
export function auditCollisions(scene?: Record<string, unknown>, rules?: Record<string, unknown>): CollisionAuditResult;

export interface FootSlideAuditResult {
  ok: boolean;
  status: 'pass' | 'fail';
  durationMs: number;
  profileId: string;
  frameRates: number[];
  byRate: Record<string, Record<string, unknown>>;
  metrics: {
    ratesChecked: number;
    maxMeanSlipMM: number;
    maxPeakSlipMM: number;
    totalPenetrations: number;
    totalKneeFlips: number;
  };
  issues: Diagnostic[];
}

export function auditFootSliding(
  poses: Array<Record<string, unknown>> | Record<string, unknown> | ((hz: number, profile: unknown) => Array<Record<string, unknown>>),
  spec?: Record<string, unknown>,
): FootSlideAuditResult;

export interface ClippingAuditResult {
  ok: boolean;
  status: 'pass' | 'fail';
  durationMs: number;
  penetrations: Array<Record<string, unknown>>;
  metrics: {
    capsulesCount: number;
    boxesCount: number;
    meshesCount: number;
    pairsChecked: number;
    penetrationCount: number;
    peakDepth: number;
    maxAllowedDepth: number;
  };
  issues: Diagnostic[];
}

export function segmentSegmentClosest(
  p1: [number, number, number],
  q1: [number, number, number],
  p2: [number, number, number],
  q2: [number, number, number],
): { distance: number; p1: [number, number, number]; p2: [number, number, number] };
export function pointToBoxSignedDistance(point: [number, number, number], box: { center: [number, number, number]; half: [number, number, number]; yaw?: number }): number;
export function auditClipping(capsulesOrMeshes: Array<Record<string, unknown>> | Record<string, unknown>, options?: Record<string, unknown>): ClippingAuditResult;

export interface ReachabilityQuery {
  id?: string;
  kind?: string;
  from: { x: number; z: number };
  to: { x: number; z: number };
  mode?: 'free' | 'ride' | 'drive' | string;
  maxGap?: number;
  maxLength?: number;
  allowSnap?: boolean;
  expectReachable?: boolean;
}

export interface ReachabilityAuditResult {
  ok: boolean;
  status: 'pass' | 'fail';
  durationMs: number;
  engine: 'route.wasm';
  grid: Record<string, unknown>;
  results: Array<Record<string, unknown>>;
  metrics: {
    queriesChecked: number;
    reachableCount: number;
    passedCount: number;
    failedCount: number;
    openCells: number;
    reachabilityRatio: number;
  };
  issues: Diagnostic[];
}

export function loadRouteWasmBytes(): Buffer;
export function resolveNavSurvey(navGrid: Record<string, unknown>): { boxes: Float32Array; rect: [number, number, number, number]; unit: number; seed?: { x: number; z: number } };
export function auditReachability(navGrid: Record<string, unknown>, queries?: ReachabilityQuery[], options?: Record<string, unknown>): Promise<ReachabilityAuditResult>;

export interface ImageInput {
  width: number;
  height: number;
  channels?: number;
  data: Uint8Array | Buffer | ArrayLike<number>;
}

export interface VisualDiffResult {
  ok: boolean;
  status: 'pass' | 'fail';
  durationMs: number;
  width: number;
  height: number;
  psnr: number;
  ssim: number;
  mse: number;
  rmse: number;
  mae: number;
  maxDiff: number;
  changedPixels: number;
  changedRatio: number;
  metrics: Record<string, number | boolean | null>;
  diffBuffer?: Uint8Array;
  issues: Diagnostic[];
}

export function computeVisualDiff(
  imgA: string | Buffer | Uint8Array | ImageInput,
  imgB: string | Buffer | Uint8Array | ImageInput,
  options?: { minSsim?: number; minPsnr?: number; pixelThreshold?: number; includeDiffBuffer?: boolean; windowSize?: number; compareAlpha?: boolean },
): VisualDiffResult;

export function decodePng(buffer: Buffer | Uint8Array): { width: number; height: number; channels: number; data: Uint8Array };
export function encodePng(width: number, height: number, rgbaData: Uint8Array | Buffer): Buffer;
export function readPngFile(filePath: string): { width: number; height: number; channels: number; data: Uint8Array };
export function writePngFile(filePath: string, width: number, height: number, rgbaData: Uint8Array | Buffer): void;

export const NO_POINTER_LOCK_GUARD_PATH: string;
export const BROWSER_RUNNER_SCRIPT_PATH: string;
export const DEFAULT_MIN_FREE_MEMORY_GIB: number;
export const DEFAULT_LOCK_FILE: string;

export interface BrowserLockHandle {
  lockFile: string;
  pid: number;
  token: string;
  label: string;
  host: string;
  acquiredAt: string;
  acquiredAtMs: number;
  released: boolean;
}

export function loadNoPointerLockGuard(): string;
export function checkSystemMemory(options?: { minFreeMemoryGiB?: number; freeBytes?: number; totalBytes?: number }): {
  ok: boolean;
  freeBytes: number;
  totalBytes: number;
  freeGiB: number;
  totalGiB: number;
  minFreeMemoryGiB: number;
  message: string;
};
export function acquireBrowserLock(options?: { lockFile?: string; pid?: number; label?: string; staleMs?: number }): BrowserLockHandle;
export function releaseBrowserLock(lockOrPath: BrowserLockHandle | string): boolean;
export function withBrowserLock<T>(fn: (lock: BrowserLockHandle) => Promise<T> | T, options?: { lockFile?: string; pid?: number; label?: string; staleMs?: number }): Promise<T>;
export function buildBrowserRunnerCommand(options?: Record<string, unknown>): {
  command: string;
  args: string[];
  configPath: string;
  guardPath: string;
  scriptPath: string;
  payload: Record<string, unknown>;
};
export function probeBrowserRunner(options?: { pythonBin?: string; minFreeMemoryGiB?: number; lockFile?: string }): Record<string, unknown>;
export function runBrowserQa(options: Record<string, unknown>): Promise<{
  ok: boolean;
  pointerLockDisabled: boolean;
  memory: Record<string, unknown>;
  consoleErrors: string[];
  pageErrors: string[];
  webgpuErrors: string[];
  externalRequests: string[];
  artifacts: Array<{ kind: string; path: string; label?: string; mimeType?: string }>;
  telemetry: Record<string, unknown>;
  metrics: Record<string, unknown>;
  durationMs: number;
  issues: Diagnostic[];
}>;

export const QA_REPORT_SCHEMA: Record<string, unknown>;
export const QA_CONFIG_SCHEMA: Record<string, unknown>;
export const QA_SHOTS_SCHEMA: Record<string, unknown>;
export function validateQaReport(report: unknown): { valid: boolean; issues: Diagnostic[]; errors: string[] };
export function assertValidQaReport<T>(report: T): T;
export function validateQaConfig(config: unknown): { valid: boolean; issues: Diagnostic[]; errors: string[] };
export function validateQaShots(shotsDoc: unknown): { valid: boolean; issues: Diagnostic[]; errors: string[] };

export interface QaCheck {
  id: string;
  category: string;
  status: 'pass' | 'fail' | 'warn' | 'skipped';
  message: string;
  durationMs: number;
  metrics: Record<string, unknown>;
  issues: Diagnostic[];
}

export interface QaReport {
  schemaVersion: '2.0.0';
  reportId: string;
  label?: string;
  target?: string;
  createdAt: string;
  status: 'pass' | 'fail' | 'warn' | 'skipped';
  seed?: number;
  summary: { total: number; passed: number; failed: number; warned: number; skipped: number };
  checks: QaCheck[];
  metrics: Record<string, unknown>;
  artifacts: Array<Record<string, unknown>>;
  environment?: Record<string, unknown>;
  errors: Diagnostic[];
  warnings: Diagnostic[];
  locks?: LockEntry[];
  overrides?: Record<string, unknown>;
}

export function createCheck(input: Partial<QaCheck> & { id: string }): QaCheck;
export function buildQaReport(input?: Partial<QaReport>): QaReport;
export function runQaSuite(config?: Record<string, unknown>, options?: { baseDir?: string; skipBrowser?: boolean }): Promise<QaReport>;

export class QaReportStore {
  constructor(initialReport?: QaReport | null, opts?: { storageDir?: string; maxEntries?: number; historyLimit?: number; label?: string });
  readonly value: QaReport;
  get(pointer: string): { found: boolean; value: unknown };
  listChecks(): QaCheck[];
  getCheck(checkId: string): QaCheck | null;
  upsertCheck(check: QaCheck): { snapshot: SnapshotRecord; report: QaReport };
  removeCheck(checkId: string): { snapshot: SnapshotRecord; report: QaReport };
  patch(ops: Array<Record<string, unknown>>, opts?: Record<string, unknown>): Record<string, unknown>;
  lock(targetId: string, opts?: { fields?: string[]; reason?: string }): unknown;
  unlock(targetId: string, opts?: { fields?: string[] }): unknown;
  commitReport(nextReport: QaReport, opts?: { label?: string; respectLocks?: boolean }): { snapshot: SnapshotRecord; report: QaReport };
  listSnapshots(): SnapshotRecord[];
  diff(idA: string, idB?: string): { changed: boolean; added: number; removed: number; modified: number; changes: DiffChange[] };
  rollback(idOrPrefix: string): { id: string; doc: QaReport };
  undo(): boolean;
  redo(): boolean;
  validate(): { valid: boolean; issues: Diagnostic[]; errors: string[] };
  serialize(): string;
}

export function runQaCli(argv?: string[]): Promise<{ exitCode: number; envelope: CliEnvelope<unknown>; output: string }>;
