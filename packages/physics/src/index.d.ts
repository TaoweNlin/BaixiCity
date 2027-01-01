/**
 * @arcforge2/physics — TypeScript declarations.
 *
 * Capability status:
 * - Space analytic collision & swept movement: Implemented
 * - XPBD ClothSheet & layered ClothShell: Implemented
 * - Parameterized 17-node XPBD ActiveBody & ActivePilot: Implemented
 * - General 3D rigid-body dynamics & continuous collision detection (CCD): 未来规划 (future-plan)
 */

import type { Vector3, Quaternion } from 'three';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface BoxColliderSpec {
  x: number;
  y?: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw?: number;
  id?: string;
  mask?: number;
  section?: {
    trace(o: Vec3Like, dir: Vec3Like, max?: number, pad?: number): RayHit | null;
    disc(x: number, z: number, r: number, y?: number): PenetrationResult | null;
    down?: number;
    up?: number;
  };
}

export interface BoxCollider extends BoxColliderSpec {
  y: number;
  yaw: number;
  c: number;
  s: number;
  mask: number;
}

export interface RayHit {
  body: BoxCollider | { x: number; y: number; z: number; radius?: number } | null;
  t: number;
  point: Vec3Like;
  normal: Vec3Like;
}

export interface PenetrationResult {
  x: number;
  z: number;
  depth: number;
}

export interface CapsuleQueryHit {
  body: BoxCollider;
  normal: Vec3Like;
  depth: number;
}

export interface MoveResult {
  blocked: boolean;
  grounded: boolean;
  ceiling: boolean;
}

export const pointAt: (o: Vec3Like, d: Vec3Like, t: number) => Vec3Like;
export const distance3: (a: Vec3Like, b: Vec3Like) => number;
export function direction(a: Vec3Like, b: Vec3Like): Vec3Like;
export function box(spec: BoxColliderSpec): BoxCollider;
export function rayBox(o: Vec3Like, dir: Vec3Like, b: BoxCollider, max?: number, pad?: number): RayHit | null;
export function raySphere(
  o: Vec3Like,
  dir: Vec3Like,
  b: { x: number; y: number; z: number; radius?: number },
  max?: number,
  r?: number,
): RayHit | null;
export function penetration(x: number, z: number, r: number, b: BoxCollider, y?: number): PenetrationResult | null;

export class Space {
  boxes: BoxCollider[];
  radius: number;
  floor: number;
  groundHeight: ((x: number, z: number) => number) | null;
  constructor(options?: {
    boxes?: BoxColliderSpec[];
    radius?: number;
    floor?: number;
    groundHeight?: ((x: number, z: number) => number) | null;
  });
  sampleFloor(x: number, z: number): number;
  addBox(spec: BoxColliderSpec): BoxCollider;
  removeBox(id: string): boolean;
  ray(o: Vec3Like, dir: Vec3Like, max?: number, opts?: { pad?: number; mask?: number; floor?: boolean }): RayHit | null;
  cast(a: Vec3Like, b: Vec3Like, opts?: { pad?: number; mask?: number; floor?: boolean }): RayHit | null;
  queryCapsule(x: number, y: number, z: number, opts?: { radius?: number; height?: number; mask?: number }): CapsuleQueryHit[];
  move(actor: Vec3Like & { radius?: number }, delta: Partial<Vec3Like>, opts?: { height?: number; radius?: number; mask?: number }): MoveResult;
  dispose(): void;
}

export type ClothMaterialName = 'canvas' | 'satin' | 'silk' | 'chiffon';

export interface ClothPreset {
  density: number;
  stretch: number;
  shear: number;
  bend: number;
  drag: number;
  follow: number;
  pressure: number;
}

export const clothPresets: Readonly<Record<ClothMaterialName, ClothPreset>>;

export interface ClothCapsuleCollider {
  a: Vec3Like | [number, number, number];
  b?: Vec3Like | [number, number, number];
  radius: number;
  endRadius?: number;
}

export interface ClothStats {
  vertices: number;
  steps: number;
  extension: number;
  excursion: number;
  pinned: number;
  contacts: number;
}

export class ClothSheet {
  readonly cols: number;
  readonly rows: number;
  readonly count: number;
  readonly output: Float64Array;
  readonly rest: Float64Array;
  constructor(options: {
    cols: number;
    rows: number;
    rest: ArrayLike<number>;
    material?: ClothMaterialName;
    limits?: ArrayLike<number> | ((u: number, v: number) => number);
    pin?: number;
    maxDistance?: number;
    iterations?: number;
    frequency?: number;
    damping?: number;
    thickness?: number;
    friction?: number;
    guideContacts?: boolean;
    freeHem?: number;
    flow?: number;
    strainLimit?: number;
    selfDistance?: number;
    inertia?: number;
    shape?: number;
    maxSpeed?: number;
    teleport?: number;
  });
  reset(points?: ArrayLike<number>, obstacles?: ClothCapsuleCollider[]): Float64Array;
  step(
    dt: number,
    target?: ArrayLike<number>,
    opts?: {
      wind?: [number, number, number] | Vec3Like;
      gravity?: [number, number, number] | Vec3Like;
      colliders?: ClothCapsuleCollider[];
      floor?: number;
      reset?: boolean;
    },
  ): Float64Array;
  stats(): ClothStats;
  dispose(): void;
}

export class ClothShell {
  cx: number;
  cz: number;
  bottom: number;
  step: number;
  bands: number;
  sectors: number;
  limit: number;
  radii: Float32Array;
  constructor(
    index: ArrayLike<number>,
    limit: number,
    options?: { cx?: number; cz?: number; bottom?: number; bands?: number; sectors?: number; step?: number },
  );
  update(points: ArrayLike<number>): this;
  radius(x: number, y: number, z: number): number;
  push(points: Float32Array | Float64Array | number[], from: number, to: number, margin?: number): number;
  bridge(points: Float32Array | Float64Array | number[], index: ArrayLike<number>, from?: number, margin?: number): void;
  dispose(): void;
}

export function solveTwoBoneJoint(
  base: Vector3,
  tip: Vector3,
  pole: Vector3,
  a: number,
  b: number,
  side?: number,
  prior?: Vector3 | null,
  dt?: number,
  floor?: number,
): Vector3;

export function orientSegment(a: Vector3, b: Vector3, guide: Vector3, old: Quaternion | null | undefined, dt: number, rate: number): Quaternion;
export function orientRigFrames(pose: any, before: Record<string, Quaternion> | null | undefined, dt: number): Record<string, Quaternion>;

export const ACTIVE_BODY_NODE_NAMES: ReadonlyArray<string>;

export interface ActiveBodyBones {
  waist: readonly [number, number, number];
  chest: readonly [number, number, number];
  neck: readonly [number, number, number];
  head: readonly [number, number, number];
  shoulder: readonly [number, number, number];
  hip: readonly [number, number, number];
  thigh: number;
  shin: number;
  upperArm: number;
  foreArm: number;
  toolTip: number;
  toolEnd: number;
}

export interface ActiveBodyProfile {
  readonly id: string;
  readonly stepHz: number;
  readonly iterations: number;
  readonly activeGravity: number;
  readonly braceGravity: number;
  readonly freeGravity: number;
  readonly groundFloor: number;
  readonly boundaryRadius: number;
  readonly bones: Readonly<ActiveBodyBones>;
  readonly parts: ReadonlyArray<readonly [number, number, number]>;
  readonly damping: Readonly<{
    planted: number;
    pelvis: number;
    head: number;
    arm: number;
    leg: number;
    spine: number;
  }>;
  readonly sole: Readonly<{
    y: number;
    z: number;
    absX: number;
    absY: number;
    absZ: number;
    bias: number;
    minHeight: number;
    handClearance: number;
    kneeClearance: number;
    elbowClearance: number;
    ankleClearance: number;
    headClearance: number;
    chestClearance: number;
    pelvisClearance: number;
  }>;
}

export interface ActiveBodyProfileSpec {
  id?: string;
  scale?: number;
  massScale?: number;
  motorScale?: number;
  stepHz?: number;
  iterations?: number;
  activeGravity?: number;
  braceGravity?: number;
  freeGravity?: number;
  groundFloor?: number;
  boundaryRadius?: number;
  bones?: Partial<ActiveBodyBones>;
  parts?: ReadonlyArray<readonly [number, number, number]>;
  damping?: Partial<ActiveBodyProfile['damping']>;
  sole?: Partial<ActiveBodyProfile['sole']>;
}

export const DEFAULT_ACTIVE_BODY_PROFILE: ActiveBodyProfile;
export function createActiveBodyProfile(spec?: ActiveBodyProfileSpec): ActiveBodyProfile;
export function buildActiveBodyLinks(profile: ActiveBodyProfile, h: number): Array<{ i: number; j: number; min: number; max: number; alpha: number; lambda: number; structural: boolean }>;
export function createRestPose(profile?: ActiveBodyProfile): any;
export function plantedPose(pose: any, floor: number, profile?: ActiveBodyProfile): any;
export function interpolateActivePose(a: any, b: any, t: number, floor: number, profile?: ActiveBodyProfile): any;

export interface ActiveBodyHit {
  seq?: number;
  at?: number;
  angle?: number;
  amplitude?: number;
  heavy?: boolean;
  rising?: boolean;
  broken?: boolean;
  slash?: number;
  source?: number;
}

export interface ActiveBodyActorState {
  id?: string;
  kind?: string;
  player?: boolean;
  slot?: number;
  x?: number;
  y?: number;
  z?: number;
  vy?: number;
  kx?: number;
  kz?: number;
  yaw?: number;
  size?: number;
  hp?: number;
  act?: string;
  life?: number;
  broken?: number;
  freeze?: boolean;
  downTime?: number;
  blows?: ActiveBodyHit[];
  landing?: { at: number; force: number };
}

export class ActiveBody {
  readonly profile: ActiveBodyProfile;
  readonly edge: number;
  readonly b: Array<{ im: number; r: number; f: number; p: Vector3; v: Vector3; kick: Vector3; planted: boolean }>;
  free: boolean;
  live: boolean;
  substeps: number;
  contacts: any[];
  firstGround: number | null;
  constructor(options?: number | { profile?: ActiveBodyProfileSpec; boundaryRadius?: number; edge?: number; groundHeight?: (x: number, z: number) => number });
  reset(): void;
  start(): void;
  recover(duration?: number): void;
  impact(actor: ActiveBodyActorState, hit: ActiveBodyHit): void;
  release(actor?: ActiveBodyActorState): void;
  integrate(actor: ActiveBodyActorState, f: number): void;
  maxBoneError(): number;
  maxPoseBoneError(pose: any): number;
  step(actor: ActiveBodyActorState, pose: any, dt: number): any;
  dispose(): void;
}

export class ActiveBodyDriver {
  readonly body: ActiveBody;
  constructor(motion: { sample(actor: any, t: any, clock: any, dt: number): any }, options?: ConstructorParameters<typeof ActiveBody>[0]);
  advance(actor: any, tick: number, clock: number): void;
  display(actor: any, alpha: number): { pose: any; unit: any };
  dispose(): void;
}

export const DEFAULT_ACTIVE_PILOT_PARTS: ReadonlyArray<readonly [number, number, number, number]>;
export function updateLegs(p: any, prior: Record<string, Quaternion> | null | undefined, dt: number): Record<string, Quaternion>;

export class ActivePilot {
  readonly profile: { thigh: number; shin: number };
  live: boolean;
  contacts: number;
  peak: number;
  lean: number;
  bend: number;
  stagger: number;
  constructor(
    profile?: { thigh: number; shin: number },
    options?: { parts?: ReadonlyArray<readonly [number, number, number, number]>; iterations?: number; stepHz?: number },
  );
  reset(): void;
  impulse(index: number, vector: Vector3): void;
  solve(p: any, t: Array<{ point: Vector3; pole: Vector3; away: number; close: number }>, dt: number, input: any): void;
  dispose(): void;
}

export const PHYSICS_CAPABILITIES: Readonly<{
  analyticSpace: 'implemented';
  xpbdClothSheet: 'implemented';
  layeredClothShell: 'implemented';
  activeRagdoll17: 'implemented';
  general3DRigidBody: 'future-plan';
  continuousCollisionDetection: 'future-plan';
}>;


export * from './human/index.js'
