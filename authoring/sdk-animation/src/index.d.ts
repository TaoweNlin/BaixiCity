export const ACTIONSET_VERSION: 1;
export const MMDB_MAGIC: 'MMDB';
export const MMDB_VERSION: 1;
export const MMDB_STRIDE: 56;
export const MMDB_STEPS: readonly number[];

export const RIG_PROFILE_SCHEMA: Record<string, unknown>;
export const POSE_SCHEMA: Record<string, unknown>;
export const CLIP_SCHEMA: Record<string, unknown>;
export const BLEND_TREE_SCHEMA: Record<string, unknown>;
export const STATE_MACHINE_SCHEMA: Record<string, unknown>;
export const ACTIONSET_SCHEMA: Record<string, unknown>;
export const ANIMATION_SCHEMAS: Readonly<Record<string, Record<string, unknown>>>;

export interface MmdbBank {
  version: number;
  rigId: string;
  rigHeight: number;
  fps: number;
  stride: number;
  steps: number[];
  count: number;
  clips: Array<{
    id: string;
    name: string;
    type: string;
    begin: number;
    count: number;
    duration: number;
    loop: boolean;
    speed: number;
    heading: number;
    turn: number;
    lead: number;
  }>;
}

export interface BakedMmdb {
  bank: MmdbBank;
  buffer: Int16Array;
  sha256: string;
}

export function bakeMmdb(
  clipsInput: Array<Record<string, unknown>> | Record<string, Record<string, unknown>>,
  rigInput?: string | Record<string, unknown>,
  options?: { fps?: number; sourceRig?: string | Record<string, unknown>; contactLiftThresholdCm?: number },
): BakedMmdb;

export function queryMmdbNearest(
  baked: BakedMmdb,
  query?: { features?: number[]; vx?: number; vz?: number; contact?: number },
): {
  frame: number;
  clipId: string | null;
  localFrame: number;
  score: number;
  contact: number;
  phase: number;
  channels: number[];
};

export function packMmdbBinary(baked: BakedMmdb): { bytes: Buffer; sha256: string };
export function unpackMmdbBinary(input: Buffer | Uint8Array): BakedMmdb;

export function retarget(
  target: Record<string, unknown> | Array<Record<string, unknown>> | number[],
  srcRigInput: string | Record<string, unknown>,
  dstRigInput: string | Record<string, unknown>,
  options?: { clampReach?: number; preserveGroundContact?: boolean },
): Record<string, unknown> | Array<Record<string, unknown>>;

export function evaluate(
  clipOrFsm: Record<string, unknown>,
  time: number,
  rigInput?: string | Record<string, unknown>,
  options?: {
    loop?: boolean;
    prevTime?: number;
    dt?: number;
    params?: Record<string, unknown>;
    triggers?: Array<string | { name: string; at: number }>;
    clips?: Record<string, Record<string, unknown>>;
    blendTrees?: Record<string, Record<string, unknown>>;
    poses?: Record<string, unknown>;
  },
): {
  kind: 'clip' | 'blendTree' | 'stateMachine';
  id: string;
  rigId: string;
  time: number;
  channels: number[];
  semanticPose: Record<string, unknown>;
  rootMotion: { dx: number; dy: number; dz: number; dyaw: number };
  events: Array<Record<string, unknown>>;
  cancelWindows: Array<Record<string, unknown>>;
  canCancel: (tag?: string) => boolean;
  solved: Record<string, unknown> | null;
  grounding: { grounded: boolean; floorHeight?: number; minFootY: number; hipY: number };
  [key: string]: unknown;
};

export class AnimationProject {
  constructor(options?: {
    actionset?: Record<string, unknown>;
    id?: string;
    name?: string;
    seed?: number;
    storageDir?: string;
    cacheFile?: string;
  });
  readonly actionset: Record<string, unknown>;
  upsertRig(rigSpec: Record<string, unknown>): Record<string, unknown>;
  upsertPose(id: string, poseDef: Record<string, unknown> | number[]): Record<string, unknown>;
  upsertClip(clipDef: Record<string, unknown>): Record<string, unknown>;
  upsertBlendTree(treeDef: Record<string, unknown>): Record<string, unknown>;
  upsertStateMachine(smDef: Record<string, unknown>): Record<string, unknown>;
  patch(ops: Array<Record<string, unknown>>, opts?: { dryRun?: boolean; respectLocks?: boolean; label?: string }): Record<string, unknown>;
  lock(targetIdOrPath: string, opts?: { fields?: string[]; reason?: string }): Record<string, unknown>;
  unlock(targetIdOrPath: string, opts?: { fields?: string[] }): Record<string, unknown>;
  regen(nextActionSet: Record<string, unknown>, opts?: { locks?: Array<Record<string, unknown>>; overrides?: Record<string, unknown> }): Record<string, unknown>;
  retargetTo(srcRigIdOrSpec: string | Record<string, unknown>, dstRigIdOrSpec: string | Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  evaluate(idOrDef: string | Record<string, unknown>, time: number, rigIdOrSpec?: string | Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  bakeMmdb(rigIdOrSpec?: string | Record<string, unknown>, opts?: Record<string, unknown>): BakedMmdb;
  build(opts?: { force?: boolean }): Promise<{ order: string[]; rebuilt: string[]; skipped: string[]; hashes: Record<string, string>; outputs: Record<string, unknown> }>;
  validate(): { valid: boolean; issues: Array<{ code: string; path: string; message: string; severity: string }> };
  diff(snapshotA?: string, snapshotB?: string): Record<string, unknown>;
  rollback(snapshotId: string): { id: string; doc: Record<string, unknown> };
  serialize(): string;
}

export function createAnimationProject(options?: Record<string, unknown>): AnimationProject;

export function runAnimCli(argv?: string[]): Promise<{
  exitCode: number;
  envelope: { ok: boolean; command: string; data: unknown; warnings: unknown[]; errors: unknown[] };
  output: string;
}>;
