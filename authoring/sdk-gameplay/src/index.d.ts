import type { CliEnvelope, Diagnostic, DiffChange, LockEntry, PatchOp } from '@arcforge2/sdk-core';

export { compileCampaign } from '@arcforge2/gameplay';
export const GAMEPLAY_SCHEMAS: Readonly<{
  trigger: Record<string, unknown>;
  interactable: Record<string, unknown>;
  behaviorTree: Record<string, unknown>;
  skill: Record<string, unknown>;
  spawner: Record<string, unknown>;
  quest: Record<string, unknown>;
  bundle: Record<string, unknown>;
}>;

export function getGameplaySchemaPath(
  name: 'trigger' | 'interactable' | 'behavior-tree' | 'skill' | 'spawner' | 'quest' | 'gameplay-bundle',
): string;

export interface GameplayBundleDoc {
  version: string;
  id: string;
  seed?: number;
  triggers: Array<Record<string, unknown>>;
  interactables: Array<Record<string, unknown>>;
  behaviorTrees: Array<Record<string, unknown>>;
  skills: Array<Record<string, unknown>>;
  spawners: Array<Record<string, unknown>>;
  quests: Array<Record<string, unknown>>;
  locks?: LockEntry[];
  overrides?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export function createEmptyGameplayBundle(opts?: { id?: string; version?: string; seed?: number; meta?: Record<string, unknown> }): GameplayBundleDoc;
export function evaluateCondition(cond: Record<string, unknown> | undefined, blackboard?: Record<string, unknown>): boolean;

export function tickBehaviorTree(
  bt: { id?: string; root: Record<string, unknown> } | Record<string, unknown>,
  blackboard?: Record<string, unknown>,
  dt?: number,
  handlers?: Record<string, Function>,
): { status: 'success' | 'failure' | 'running'; trace: Array<{ id: string; type: string; status: string }>; blackboard: Record<string, unknown> };

export function stepQuestGraph(
  quest: Record<string, unknown>,
  stateOrEvents: Record<string, unknown> | Array<string | Record<string, unknown>>,
  maybeEvents?: Array<string | Record<string, unknown>> | Record<string, unknown>,
  maybeBlackboard?: Record<string, unknown>,
): {
  questId: string;
  currentNode: string;
  status: 'active' | 'completed' | 'failed';
  visited: string[];
  counts: Record<string, number>;
  rewards: Record<string, unknown>;
  history: Array<{ from: string; to: string; event: string }>;
};

export function compileSkillMoveLibrary(skills: Record<string, unknown> | Array<Record<string, unknown>>): Record<string, unknown>;
export function simulateSkill(
  skillOrSkills: Record<string, unknown> | Array<Record<string, unknown>>,
  targetOrTargets: Record<string, unknown> | Array<Record<string, unknown>>,
  opts?: { entryId?: string; attacker?: { x?: number; y?: number; z?: number; yaw?: number; size?: number }; resources?: Record<string, number>; chainPressTicks?: number[]; maxTicks?: number },
): {
  ok: boolean;
  reason?: string;
  skillId: string;
  hits: Array<Record<string, unknown>>;
  hitCount?: number;
  cancelTimeline: Record<string, Array<{ skillId: string; tick: number }>>;
  ticksSimulated: number;
  finalAttacker: { x: number; y: number; z: number; yaw: number; size: number };
  resources: Record<string, number>;
  cooldown: number;
  vfxRef?: string | null;
  sfxRef?: string | null;
  cameraShakeRef?: string | null;
};

export function evaluateTrigger(
  trigger: Record<string, unknown>,
  actorPos: [number, number, number] | { x: number; y: number; z: number },
  prevState?: Record<string, unknown>,
  opts?: { interact?: boolean; blackboard?: Record<string, unknown> },
): { inside: boolean; firedEvents: string[]; actions?: Array<Record<string, unknown>>; state: { inside: boolean; consumed?: boolean } };

export function planSpawnerWave(
  spawner: Record<string, unknown>,
  waveIndex?: number,
  occupiedPoints?: Array<[number, number, number] | { x: number; y: number; z: number }>,
  seedOverride?: number,
): { spawnerId: string; waveId: string; spawns: Array<{ archetype: string; btId: string | null; position: [number, number, number] }> };

export function validateGameplayBundleSemantics(bundle: GameplayBundleDoc): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };

export class GameplayProject {
  readonly doc: GameplayBundleDoc;
  constructor(initial?: GameplayBundleDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number });
  upsertTrigger(t: Record<string, unknown>): Record<string, unknown>;
  getTrigger(id: string): Record<string, unknown> | null;
  removeTrigger(id: string): boolean;
  upsertInteractable(it: Record<string, unknown>): Record<string, unknown>;
  getInteractable(id: string): Record<string, unknown> | null;
  removeInteractable(id: string): boolean;
  upsertBehaviorTree(bt: Record<string, unknown>): Record<string, unknown>;
  getBehaviorTree(id: string): Record<string, unknown> | null;
  removeBehaviorTree(id: string): boolean;
  upsertSkill(sk: Record<string, unknown>): Record<string, unknown>;
  getSkill(id: string): Record<string, unknown> | null;
  removeSkill(id: string): boolean;
  upsertSpawner(sp: Record<string, unknown>): Record<string, unknown>;
  getSpawner(id: string): Record<string, unknown> | null;
  removeSpawner(id: string): boolean;
  upsertQuest(q: Record<string, unknown>): Record<string, unknown>;
  getQuest(id: string): Record<string, unknown> | null;
  removeQuest(id: string): boolean;
  patch(ops: ReadonlyArray<PatchOp>, opts?: { dryRun?: boolean; respectLocks?: boolean }): unknown;
  lock(targetId: string, opts?: { fields?: string[]; reason?: string }): unknown;
  unlock(targetId: string, opts?: { fields?: string[] }): unknown;
  regen(nextDoc: GameplayBundleDoc): { doc: GameplayBundleDoc; preserved: unknown[]; overridden: unknown[]; warnings: string[] };
  validate(): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };
  tickBt(id: string, blackboard?: Record<string, unknown>, dt?: number, handlers?: Record<string, Function>): ReturnType<typeof tickBehaviorTree>;
  stepQuest(id: string, events?: Array<string | Record<string, unknown>>, blackboard?: Record<string, unknown>): ReturnType<typeof stepQuestGraph>;
  simulate(skillId: string, target?: Record<string, unknown>, opts?: Record<string, unknown>): ReturnType<typeof simulateSkill>;
  compile(opts?: { force?: boolean; saveCache?: boolean; allowInvalid?: boolean }): Promise<{ manifest: Record<string, unknown>; rebuilt: string[]; skipped: string[]; hashes: Record<string, string>; warnings: Diagnostic[] }>;
  commit(label?: string): { id: string; shortId: string };
  snapshots(): Array<{ id: string; shortId: string; label: string }>;
  diff(idA: string, idB?: string): { changed: boolean; added: number; removed: number; modified: number; changes: DiffChange[] };
  rollback(idOrPrefix: string): { id: string; doc: GameplayBundleDoc };
  serialize(): string;
}

export function createGameplayProject(initial?: GameplayBundleDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number }): GameplayProject;
export function runGameplayCli(argv?: string[], io?: { stdout?: (line: string) => void }): Promise<{ exitCode: number; envelope: CliEnvelope<unknown> }>;
