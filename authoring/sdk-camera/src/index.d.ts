import type { CliEnvelope, Diagnostic, DiffChange, LockEntry, PatchOp } from '@arcforge2/sdk-core';
import type { CollisionProbeInput } from '@arcforge2/controller';
import type { LensState } from '@arcforge2/types';

export const DEFAULT_SENSOR_HEIGHT_MM: number;
export const CAMERA_EASE_MODES: ReadonlyArray<string>;

export const CAMERA_SCHEMAS: Readonly<{
  track: Record<string, unknown>;
  transition: Record<string, unknown>;
  shake: Record<string, unknown>;
  rigConfig: Record<string, unknown>;
  sequence: Record<string, unknown>;
}>;

export function getCameraSchemaPath(name: 'track' | 'transition' | 'shake' | 'rig-config' | 'sequence'): string;
export function focalLengthToFov(focalLengthMm: number, sensorHeightMm?: number): number;
export function fovToFocalLength(fovDeg: number, sensorHeightMm?: number): number;
export function evaluateDofState(params?: { focalLengthMm?: number; aperture?: number; focusDistance?: number; cocMm?: number }): {
  hyperfocalDistance: number;
  nearFocus: number;
  farFocus: number | null;
  cocMm: number;
  aperture: number;
  focusDistance: number;
};
export function evaluateEase(ease: string, u: number): number;
export function evaluateSplineVec3(keys: Array<Record<string, unknown>>, field: string, time: number, mode?: 'catmullrom' | 'cubic' | 'linear', tension?: number, loop?: boolean): [number, number, number];
export function evaluateSplineScalar(keys: Array<Record<string, unknown>>, field: string, time: number, fallback: number, mode?: 'catmullrom' | 'cubic' | 'linear', tension?: number, loop?: boolean): number;

export interface EvaluatedCameraState {
  trackId: string;
  time?: number;
  u: number;
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  rollDeg: number;
  lens: LensState;
  dof: {
    hyperfocalDistance: number;
    nearFocus: number;
    farFocus: number | null;
    cocMm: number;
    aperture: number;
    focusDistance: number;
  };
}

export interface CameraSequenceDoc {
  version: string;
  id: string;
  seed?: number;
  duration: number;
  tracks: Array<Record<string, unknown>>;
  transitions: Array<Record<string, unknown>>;
  shakes: Array<Record<string, unknown>>;
  rigs?: Array<Record<string, unknown>>;
  shots: Array<Record<string, unknown>>;
  events?: Array<Record<string, unknown>>;
  locks?: LockEntry[];
  overrides?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export function createEmptyCameraSequence(opts?: { id?: string; version?: string; seed?: number; duration?: number; meta?: Record<string, unknown> }): CameraSequenceDoc;
export function evaluateTrack(track: Record<string, unknown>, time?: number): EvaluatedCameraState;
export function evaluateTransition(transition: Record<string, unknown>, fromState: EvaluatedCameraState, toState: EvaluatedCameraState, elapsed: number): EvaluatedCameraState;
export function evaluateShake(preset: Record<string, unknown>, elapsed: number, opts?: { intensity?: number }): {
  active: boolean;
  elapsed: number;
  offset: { upward: number; lateral: number; roll: number; pull: number; vertical: number };
  magnitude: number;
};
export function evaluateSequence(sequence: CameraSequenceDoc, time?: number): EvaluatedCameraState & {
  sequenceId: string;
  activeShotId: string;
  activeTrackId: string;
  activeTransition: string | null;
  activeShakes: string[];
  shakeOffset: { upward: number; lateral: number; roll: number; pull: number; vertical: number };
  firedEvents: Array<Record<string, unknown>>;
};
export function simulateFollowRig(
  rigConfig: Record<string, unknown>,
  probe: CollisionProbeInput,
  targetStates: Array<{ x: number; y?: number; z: number; vx?: number; vz?: number; focus?: boolean; sprint?: boolean }>,
  opts?: { dt?: number; aspect?: number },
): Array<{ position: [number, number, number]; forward: [number, number, number]; arm: number; fovDeg: number; focalLengthMm: number; avoidedObstacle: boolean }>;
export function validateSequenceSemantics(sequence: CameraSequenceDoc): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };

export class CameraProject {
  readonly doc: CameraSequenceDoc;
  constructor(initial?: CameraSequenceDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number });
  upsertTrack(track: Record<string, unknown>): Record<string, unknown>;
  getTrack(id: string): Record<string, unknown> | null;
  removeTrack(id: string): boolean;
  upsertTransition(tr: Record<string, unknown>): Record<string, unknown>;
  removeTransition(id: string): boolean;
  upsertShake(sh: Record<string, unknown>): Record<string, unknown>;
  getShake(id: string): Record<string, unknown> | null;
  removeShake(id: string): boolean;
  upsertRig(rig: Record<string, unknown>): Record<string, unknown>;
  getRig(id: string): Record<string, unknown> | null;
  removeRig(id: string): boolean;
  upsertShot(shot: Record<string, unknown>): Record<string, unknown>;
  patch(ops: ReadonlyArray<PatchOp>, opts?: { dryRun?: boolean; respectLocks?: boolean }): unknown;
  lock(targetId: string, opts?: { fields?: string[]; reason?: string }): unknown;
  unlock(targetId: string, opts?: { fields?: string[] }): unknown;
  regen(nextDoc: CameraSequenceDoc): { doc: CameraSequenceDoc; preserved: unknown[]; overridden: unknown[]; warnings: string[] };
  validate(): { ok: boolean; errors: Diagnostic[]; warnings: Diagnostic[] };
  evaluate(time?: number): ReturnType<typeof evaluateSequence>;
  simulateRig(rigId: string, probe: CollisionProbeInput, targetStates: Array<{ x: number; y?: number; z: number }>, opts?: { dt?: number; aspect?: number }): ReturnType<typeof simulateFollowRig>;
  compile(opts?: { force?: boolean; saveCache?: boolean; allowInvalid?: boolean }): Promise<{ manifest: Record<string, unknown>; rebuilt: string[]; skipped: string[]; hashes: Record<string, string>; warnings: Diagnostic[] }>;
  commit(label?: string): { id: string; shortId: string };
  snapshots(): Array<{ id: string; shortId: string; label: string }>;
  diff(idA: string, idB?: string): { changed: boolean; added: number; removed: number; modified: number; changes: DiffChange[] };
  rollback(idOrPrefix: string): { id: string; doc: CameraSequenceDoc };
  serialize(): string;
}

export function createCameraProject(initial?: CameraSequenceDoc | null, opts?: { storageDir?: string; cacheFile?: string; id?: string; seed?: number }): CameraProject;
export function runCameraCli(argv?: string[], io?: { stdout?: (line: string) => void }): Promise<{ exitCode: number; envelope: CliEnvelope<unknown> }>;
