import type { CliEnvelope, Diagnostic, DiffChange, LockEntry, PatchOp } from '@arcforge2/sdk-core';
import type { EmitterConfig, ForceFieldConfig, TrailConfig, VfxTimelineTrack } from '@arcforge2/vfx';

export const VFX_SCHEMAS: Readonly<{
  emitter: Record<string, unknown>;
  trail: Record<string, unknown>;
  forceField: Record<string, unknown>;
  timeline: Record<string, unknown>;
  bundle: Record<string, unknown>;
}>;

export const VFX_CAPABILITIES: Readonly<{
  particleTypes: ReadonlyArray<string>;
  particleTypeCount: number;
  slashTrails: string;
  forceFields: ReadonlyArray<string>;
  timelineTracks: ReadonlyArray<string>;
  boneSockets: string;
  materialParamTracks: string;
  eventTriggers: string;
  refractionSlot: string;
  grabPassRefraction: string;
  grabPassRefractionNote: string;
}>;

export function getVfxSchemaPath(name: 'emitter' | 'trail' | 'force-field' | 'timeline' | 'vfx-bundle'): string;

export interface VfxBundleDoc {
  version: string;
  id: string;
  seed?: number;
  emitters: EmitterConfig[];
  trails: TrailConfig[];
  forceFields: ForceFieldConfig[];
  timelines: VfxTimelineTrack[];
  socketBindings?: Array<Record<string, unknown>>;
  materialParamTracks?: Array<{ id: string; materialSlot: string; param: string; keyframes: Array<{ t: number; v: number; interp?: string }> }>;
  eventTriggers?: Array<{ id: string; eventType: string; timelineId: string; socket?: string; scale?: number; conditions?: Record<string, unknown> }>;
  refractionSlots?: Array<{ id: string; strength: number; radius: number; ior?: number; mode?: 'heat-distortion-slot' | 'grab-pass-future-plan'; enabled?: boolean; note?: string }>;
  locks?: LockEntry[];
  overrides?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export function createEmptyVfxBundle(opts?: { id?: string; version?: string; seed?: number; meta?: Record<string, unknown> }): VfxBundleDoc;
export function resolveSocketBinding(socket: Record<string, unknown> | undefined, bones?: Record<string, { position?: number[]; rotation?: number[] }> | null): Record<string, unknown>;
export function sampleEmitterAt(emitter: Partial<EmitterConfig>, time?: number, opts?: { bones?: Record<string, unknown> | null }): Record<string, unknown>;
export function sampleTrailAt(trail: Partial<TrailConfig>, time?: number, opts?: { bones?: Record<string, unknown> | null }): Record<string, unknown>;
export function sampleBundleAt(bundle: VfxBundleDoc, time?: number, opts?: { point?: [number, number, number]; velocity?: [number, number, number]; bones?: Record<string, unknown> | null }): Record<string, unknown>;
export function validateVfxBundleSemantics(bundle: VfxBundleDoc): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };

export class VfxProject {
  readonly doc: VfxBundleDoc;
  constructor(initial?: VfxBundleDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number });
  upsertEmitter(emitter: EmitterConfig): EmitterConfig;
  getEmitter(id: string): EmitterConfig | null;
  removeEmitter(id: string): boolean;
  upsertTrail(trail: TrailConfig): TrailConfig;
  getTrail(id: string): TrailConfig | null;
  removeTrail(id: string): boolean;
  upsertForceField(field: ForceFieldConfig): ForceFieldConfig;
  getForceField(id: string): ForceFieldConfig | null;
  removeForceField(id: string): boolean;
  upsertTimeline(timeline: VfxTimelineTrack): VfxTimelineTrack;
  getTimeline(id: string): VfxTimelineTrack | null;
  removeTimeline(id: string): boolean;
  upsertSocketBinding(binding: Record<string, unknown>): Record<string, unknown>;
  upsertMaterialParamTrack(track: Record<string, unknown>): Record<string, unknown>;
  upsertEventTrigger(trigger: Record<string, unknown>): Record<string, unknown>;
  upsertRefractionSlot(slot: Record<string, unknown>): Record<string, unknown>;
  patch(ops: ReadonlyArray<PatchOp>, opts?: { dryRun?: boolean; respectLocks?: boolean }): unknown;
  lock(targetId: string, opts?: { fields?: string[]; reason?: string }): unknown;
  unlock(targetId: string, opts?: { fields?: string[] }): unknown;
  regen(nextDoc: VfxBundleDoc): { doc: VfxBundleDoc; preserved: unknown[]; overridden: unknown[]; warnings: string[] };
  validate(): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };
  sample(time?: number, opts?: { point?: [number, number, number]; velocity?: [number, number, number]; bones?: Record<string, unknown> | null }): Record<string, unknown>;
  compile(opts?: { force?: boolean; saveCache?: boolean; allowInvalid?: boolean }): Promise<{ manifest: Record<string, unknown>; rebuilt: string[]; skipped: string[]; hashes: Record<string, string>; warnings: Diagnostic[] }>;
  commit(label?: string): { id: string; shortId: string };
  snapshots(): Array<{ id: string; shortId: string; label: string }>;
  diff(idA: string, idB?: string): { changed: boolean; added: number; removed: number; modified: number; changes: DiffChange[] };
  rollback(idOrPrefix: string): { id: string; doc: VfxBundleDoc };
  serialize(): string;
}

export function createVfxProject(initial?: VfxBundleDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number }): VfxProject;
export function runVfxCli(argv?: string[], io?: { stdout?: (line: string) => void }): Promise<{ exitCode: number; envelope: CliEnvelope<unknown> }>;
