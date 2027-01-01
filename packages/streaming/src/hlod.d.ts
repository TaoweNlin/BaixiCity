import type { Box3, Frustum, Group, InstancedMesh, Vector3 } from 'three';

/** Mutable CPU selector. Turning off shadows never overrides a forced material caster. */
export interface HLODOwner { visible: boolean; shadows?: boolean }
export interface HLODLeaf {
  source: InstancedMesh;
  owner: HLODOwner;
  /** Optional opaque key to keep different shader variants apart. */
  variant?: unknown;
  casts?: boolean;
}
export interface HLODStats {
  leaves: number;
  cells: number;
  pages: number;
  instances: number;
  active: number;
  objects: number;
  submitted: number;
  runs: number;
  jobs: number;
}
export interface HLODResult {
  readonly root: Group;
  readonly stats: HLODStats;
  /** Call after cell selection and coverage updates, before collecting a frame. */
  update(): HLODStats;
  /** Release page meshes only. Shared materials and geometry belong to the caller. */
  dispose(): void;
}
/** Compile world-space leaves. A single source larger than maxInstances stays intact. */
export function compileHLOD(
  leaves: Iterable<HLODLeaf>, options?: { maxInstances?: number; name?: string }
): HLODResult;

export class HLODRanges {
  constructor(capacity: number, maxSpans: number);
  readonly capacity: number;
  readonly words: Uint32Array;
  readonly runs: number;
  readonly jobs: number;
  readonly count: number;
  readonly castShadow: boolean;
  reset(): void;
  push(first: number, count: number, castShadow: boolean, band?: {word: number; flags: number} | null, fresh?: boolean): void;
  emit(target: Uint32Array, at: number, first: number, slot: number, batch: number,
    flags: number, forceShadow: boolean, freshSlot?: number): number;
}

/** Immutable world-space bounds. The guard bypasses frustum rejection inside its radius. */
export class HLODIndex<Item> {
  constructor(items: Iterable<Item>, options?: { bounds?: (item: Item) => Box3; leafSize?: number });
  readonly stats: { items: number; nodes: number; visited: number; tested: number; matches: number };
  query(eye: Vector3, radius: number, visit: (item: Item, distance: number, sourceIndex: number) => void,
    frustum?: Frustum | null, guard?: number): number;
}
