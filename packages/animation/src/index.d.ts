import type { Vector3, Quaternion, Matrix4, Bone, Skeleton, BufferGeometry, Group, Material } from 'three';
import type { WasmKernelHandle } from '@arcforge2/types';

export function compileSkinLinks(skeleton: Skeleton, world: Matrix4[], inverses: Matrix4[], joints: ReadonlyArray<readonly [string,number,...unknown[]]>): () => void;
export function inverseSkinMatrix(out: Matrix4, world: Matrix4): Matrix4;
export function bindSkinOrder(skeleton: Skeleton, key?: string): boolean;
export interface SkinFold {
  side: string;
  angles: number[];
  sections: [unknown,number,number][];
}
export interface SkinTypeOptions<Hands,Hair> {
  layout: {
    joints: [string,number,number[]][];
    parts: [string,number,number,SkinFold?][];
    bytes: number;
  };
  packed: string | Uint8Array;
  HandRig: new () => Hands;
  HairRig: new () => Hair;
  pilotMaterials: (materials:Record<string,Material>, commonFace:unknown) => void;
  exclude?: string[];
  twistChains?: { from:string; to:string; bones:string[]; preserveRadius?:boolean }[];
  /** Use a fixed parent-first, locally solved hierarchy. */
  compiledLinks?: boolean;
}
export function createSkinType<Hands,Hair>(options:SkinTypeOptions<Hands,Hair>): {
  skinBuffers():{g:BufferGeometry;kind:string;fold?:SkinFold}[];
  FlightSkin:new () => {
    root: Group;
    skeleton: Skeleton;
    hands: Hands;
    hairRig: Hair;
    world: Matrix4[];
    inverses: Matrix4[];
    writeLinks: (() => void) | null;
    mats: Record<string,Material>;
    set(pose:object,cold:boolean,actor:object,clock:number,dt:number,menu:boolean):void;
    dispose():void;
  };
};

export interface RigProfile {
  readonly id: string;
  readonly name?: string;
  readonly feminine?: boolean;
  readonly height: number;
  readonly shoulder: number;
  readonly rise: number;
  readonly upper: number;
  readonly lower: number;
  readonly hip: number;
  readonly hipOffsetY: number;
  readonly thigh: number;
  readonly shin: number;
  readonly kneeFloor: number;
  readonly footFloor: number;
  readonly waistHeight: number;
  readonly chestHeight: number;
  readonly neckOffsetY: number;
  readonly neckOffsetZ: number;
  readonly headHeight: number;
  readonly headOffsetZ: number;
  readonly handFloor: number;
  readonly dockX: number;
  readonly dockZ: number;
  readonly dockYaw: number;
  readonly soleMM: unknown;
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface RigProfileSpec extends Partial<Omit<RigProfile, 'meta'>> {
  from?: string;
  meta?: Record<string, unknown>;
}

export interface ProfileMetrics {
  id: string;
  height: number;
  legLength: number;
  armLength: number;
  hipStandingHeight: number;
  shoulderHeight: number;
  footFloor: number;
  maxLegReach: number;
  maxArmReach: number;
}

export interface SemanticPoseObject {
  pelvis?: { height?: number; yaw?: number };
  chest?: { yaw?: number; pitch?: number; roll?: number };
  head?: { gaze?: number; nod?: number };
  footR?: { pos?: [number, number, number]; toeYaw?: number; toePitch?: number; kneeYaw?: number };
  footL?: { pos?: [number, number, number]; toeYaw?: number; toePitch?: number; kneeYaw?: number };
  handR?: { pos?: [number, number, number]; strokeAz?: number; strokeEl?: number; elbowPole?: number };
  handL?: { pos?: [number, number, number]; elbowPole?: number };
}

export interface RootMotionDelta {
  dx: number;
  dy: number;
  dz: number;
  dyaw: number;
}

export interface RootMotionKeyframe extends Partial<RootMotionDelta> {
  t: number;
}

export interface AnimationEvent {
  t: number;
  type: string;
  payload?: unknown;
}

export interface CancelWindowDef {
  id: string;
  start: number;
  end: number;
  tags?: string[];
}

export interface ActiveCancelWindow extends CancelWindowDef {
  tags: string[];
  progress: number;
}

export interface ClipKeyframeDef {
  t: number;
  channels?: number[];
  pose?: SemanticPoseObject;
}

export interface ClipDefinition {
  id?: string;
  duration?: number;
  loop?: boolean;
  keys?: ClipKeyframeDef[];
  pose?: SemanticPoseObject | number[];
  rootMotion?: RootMotionKeyframe[];
  events?: AnimationEvent[];
  cancelWindows?: CancelWindowDef[];
  windows?: CancelWindowDef[];
}

export interface SolvedLimbLeg {
  hip: Vector3;
  knee: Vector3;
  ankle: Vector3;
  q: Quaternion;
  pitch?: number;
  yaw?: number;
  cue?: unknown;
}

export interface SolvedLimbArm {
  sh: Vector3;
  elbow: Vector3;
  hand: Vector3;
}

export interface SolvedPose {
  profile: RigProfile | null;
  base: Vector3;
  hipsQ: Quaternion;
  bodyQ: Quaternion;
  spineQ: Quaternion;
  waist: Vector3;
  chest: Vector3;
  neck: Vector3;
  headQ: Quaternion;
  head: Vector3;
  right: SolvedLimbLeg;
  left: SolvedLimbLeg;
  a: SolvedLimbArm;
  o: SolvedLimbArm;
  dir: Vector3;
  tip: Vector3;
  end: Vector3;
  displace: Vector3;
  frames?: Record<string, Quaternion>;
  [key: string]: unknown;
}

export interface ClipEvaluationResult {
  id: string;
  channels: number[];
  rootMotion: RootMotionDelta;
  events: AnimationEvent[];
  cancelWindows: ActiveCancelWindow[];
  time: number;
  normalizedTime: number;
  duration: number;
  finished: boolean;
  canCancel(tag?: string): boolean;
  solved?: SolvedPose;
}

export interface BlendTreeNodeDef {
  id?: string;
  clip: ClipDefinition;
  threshold?: number;
  position?: [number, number];
  speed?: number;
}

export interface BlendTreeDefinition {
  id?: string;
  type: '1d' | '2d';
  param?: string;
  params?: string[];
  nodes: BlendTreeNodeDef[];
}

export interface BlendTreeInstance {
  readonly id: string;
  readonly type: '1d' | '2d';
  readonly nodes: BlendTreeNodeDef[];
  computeWeights(params?: Record<string, number>): number[];
  evaluate(
    time: number,
    params?: Record<string, number>,
    options?: { loop?: boolean; prevTime?: number; solve?: boolean; profile?: string | RigProfile | RigProfileSpec; prevSolved?: SolvedPose | null; dt?: number },
  ): ClipEvaluationResult & { type: '1d' | '2d'; weights: number[]; dominantIndex: number };
}

export interface AnimTransitionCondition {
  trigger?: string;
  cancelTag?: string;
  exitTime?: number;
  param?: string;
  op?: '==' | '!=' | '>' | '>=' | '<' | '<=';
  value?: unknown;
}

export interface AnimTransitionDef {
  id?: string;
  from: string | string[];
  to: string;
  trigger?: string;
  cancelTag?: string;
  exitTime?: number;
  duration?: number;
  priority?: number;
  allowSelf?: boolean;
  conditions?: AnimTransitionCondition[];
}

export interface AnimStateDef {
  type?: 'clip' | 'blendTree';
  clip?: ClipDefinition;
  tree?: BlendTreeDefinition;
  blendTree?: BlendTreeDefinition;
  pose?: SemanticPoseObject | number[];
  duration?: number;
  loop?: boolean;
  speed?: number;
}

export interface AnimStateMachineDefinition {
  id?: string;
  initial?: string;
  profile?: string | RigProfile | RigProfileSpec;
  parameters?: Record<string, unknown>;
  states: Record<string, AnimStateDef>;
  transitions?: AnimTransitionDef[];
}

export interface AnimStateStepResult {
  state: string;
  stateTime: number;
  normalizedTime: number;
  duration: number;
  finished: boolean;
  inTransition: boolean;
  transitionProgress: number;
  channels: number[];
  rootMotion: RootMotionDelta;
  events: AnimationEvent[];
  cancelWindows: ActiveCancelWindow[];
  canCancel(tag?: string): boolean;
  solved: SolvedPose | null;
}

export interface AnimStateMachineInstance {
  readonly id: string;
  readonly profile: RigProfile;
  readonly state: string;
  readonly stateTime: number;
  readonly inTransition: boolean;
  readonly transitionHistory: Array<{ from: string; to: string; duration: number; reason: string }>;
  setParam(name: string, value: unknown): void;
  getParam(name: string): unknown;
  trigger(name: string): void;
  forceState(id: string, duration?: number): void;
  step(dt?: number, params?: Record<string, unknown> | null): AnimStateStepResult;
  reset(): void;
  dispose(): void;
}

export interface Retargeter {
  readonly source: RigProfile;
  readonly target: RigProfile;
  readonly sourceMetrics: ProfileMetrics;
  readonly targetMetrics: ProfileMetrics;
  readonly ratios: {
    readonly height: number;
    readonly leg: number;
    readonly hipStanding: number;
    readonly arm: number;
    readonly hipWidth: number;
    readonly shoulder: number;
  };
  retargetPose(pose: ArrayLike<number>, opts?: Record<string, number>): number[];
  retargetRootMotion(delta: Partial<RootMotionDelta>): RootMotionDelta;
  retargetClip(clipDef: ClipDefinition, opts?: Record<string, number>): ClipDefinition & {
    sourceProfile: string;
    targetProfile: string;
    scaleRatios: Record<string, number>;
  };
  retargetAndSolve(pose: ArrayLike<number>, prevSolved?: SolvedPose | null, dt?: number, opts?: Record<string, number>): SolvedPose;
}

export interface RigJoint {
  key: string;
  id: number;
  parent: number;
  rest: Vector3;
  point: number[];
  b?: Bone;
  i?: number;
  pos?: Vector3;
  q?: Quaternion;
  matrix?: Matrix4;
  inverse?: Matrix4;
  offset?: Vector3;
  template?: Vector3;
  fit?: [number, number, number];
}

export interface BuiltRig {
  map: Record<string, RigJoint>;
  bones: Record<string, RigJoint>;
  list: RigJoint[];
  spec: Record<string, unknown>;
  skeleton: Skeleton;
  top: Bone;
  set(name: string, pos: Vector3, q: Quaternion): RigJoint;
  link(name: string, q?: Quaternion | null): RigJoint;
  reference(): void;
  useLocalOnly(value: boolean): void;
  ensureLinks(): void;
  dispose(): void;
}

export const DEFAULT_RIG_PROFILE: RigProfile;
export const PILOT: RigProfile;
export const FORM_PROFILES: Readonly<Record<string, RigProfile>>;
export const FORM_SPECS: Readonly<Record<string, Record<string, unknown>>>;
export const CIRCULAR_CHANNELS: readonly number[];
export const DEFAULT_POSE_CHANNELS: readonly number[];
export const SWATCH_KEYS: readonly string[];
export const SIDES: readonly [-1, 1];
export const poses: Record<string, number[]>;
export const D: number;
export const motionStats: { clips: number; frames: number; steps: number[] };

export function computeProfileDimensions(rawForm: Record<string, unknown>): RigProfile;
export function listFormProfiles(): string[];
export function getFormProfile(id: string): RigProfile;
export function createRigProfile(spec?: RigProfileSpec | Record<string, unknown>): RigProfile;
export function resolveRigProfile(input?: string | RigProfile | RigProfileSpec | Record<string, unknown> | null): RigProfile;
export function getProfileMetrics(profile?: string | RigProfile | RigProfileSpec | null): ProfileMetrics;
export function createRetargeter(
  srcProfile: string | RigProfile | RigProfileSpec,
  dstProfile: string | RigProfile | RigProfileSpec,
  options?: { clampReach?: number; preserveGroundContact?: boolean },
): Retargeter;

export function rigMap(profile: string | Record<string, unknown>, options?: { addHandMarkers?: Function }): { map: Record<string, RigJoint>; list: RigJoint[]; spec: Record<string, unknown> };
export function buildRig(profile: string | Record<string, unknown>, grade?: unknown, options?: { addHandMarkers?: Function }): BuiltRig;
export function vectorFor(p: Record<string, unknown>, x: number, y: number, z: number): Vector3;

export function pose(name: string, b: number[], r: number[], l: number[], a: number[], o: number[]): void;
export function variant(name: string, original: string, changes: Record<number, number>): void;
export function curves(keys: number[][], circular?: number[]): (t: number) => number[];
export function compile(keys: Array<[number, string | number[], number?, number?]>): ((t: number) => SolvedPose) & { channels: (t: number) => number[] };
export function joint(base: Vector3, tip: Vector3, pole: Vector3, a: number, b: number, side?: number, prior?: Vector3 | null, dt?: number, floor?: number): Vector3;
export function orientRig(s: SolvedPose, before?: Record<string, Quaternion>, dt?: number): Record<string, Quaternion>;
export function solve(j: number[] & Record<string, unknown>, prev?: SolvedPose | null, dt?: number, withFrames?: boolean, profile?: RigProfile | null): SolvedPose;
export function resolveSample(c: { dur: number; channels: (t: number) => number[] }, t: number, inPlace?: boolean, profile?: RigProfile | null): SolvedPose;
export function clearSampleCache(): void;

export function encodeSemanticPose(input: SemanticPoseObject | ArrayLike<number>, fallback?: ArrayLike<number>): number[];
export function decodeSemanticPose(channels: ArrayLike<number>): SemanticPoseObject;
export function blendChannels(a: ArrayLike<number>, b: ArrayLike<number>, w: number): number[];
export function evaluateClip(
  clipDef: ClipDefinition,
  time: number,
  options?: { loop?: boolean; prevTime?: number; solve?: boolean; profile?: string | RigProfile | RigProfileSpec; prevSolved?: SolvedPose | null; dt?: number },
): ClipEvaluationResult;
export function createBlendTree(treeDef: BlendTreeDefinition): BlendTreeInstance;
export function createAnimStateMachine(
  smDef: AnimStateMachineDefinition,
  options?: { profile?: string | RigProfile | RigProfileSpec; solve?: boolean; clearTriggers?: boolean },
): AnimStateMachineInstance;

export function registerClothSolver(ClothSheetClass: (new (cfg: Record<string, unknown>) => unknown) | null): void;
export class GarmentCloth {
  constructor(rig: unknown, panels: Array<Record<string, unknown> & { geometry: BufferGeometry }>, options?: Record<string, unknown>);
  before(): void;
  reset(): void;
  update(pose: SolvedPose, actor?: Record<string, unknown>, dt?: number, time?: number): void;
  stats(): unknown[];
  dispose(): void;
}

export class InertialPose {
  last: number[] | null;
  mode: string | null;
  transition: unknown;
  apply(p: number[] & Record<string, unknown>, a: Record<string, unknown>, dt: number, x: number, z: number): void;
}

export class FootPlan {
  track: unknown;
  pose: unknown;
  apply(p: number[] & Record<string, unknown>, a: Record<string, unknown>, dt: number, x: number, z: number): void;
  capture(a: Record<string, unknown>, pose: SolvedPose, dt: number): void;
}

export class HumanoidAnimator {
  profile: RigProfile;
  constructor(options?: { profile?: RigProfile; idle?: number[]; layer?: unknown });
  reset(): void;
  sample(a: Record<string, unknown>, dt?: number, context?: Record<string, unknown>): SolvedPose;
}

export function setContactKernelHandle(handle: WasmKernelHandle | null): void;
export function getContactKernelHandle(): WasmKernelHandle | null;
export function createContactKernel(handle?: WasmKernelHandle | null): {
  readonly backend: 'wasm' | 'js';
  contactPlan(rig: BuiltRig, rows: unknown[]): Record<string, unknown>;
  deform(plan: Record<string, unknown>, side: number): void;
  contacts(plan: Record<string, unknown>, s: number, fit: boolean, elbow: Vector3, wrist: Vector3, forward: Vector3, tempPoint: Vector3): Float64Array;
};
export function contactPlan(rig: BuiltRig, rows: unknown[], handle?: WasmKernelHandle | null): Record<string, unknown>;
export function deformContactField(plan: Record<string, unknown>, side: number): void;
export function queryContacts(plan: Record<string, unknown>, s: number, fit: boolean, elbow: Vector3, wrist: Vector3, forward: Vector3, tempPoint: Vector3): Float64Array;
export function coatSamples(kit: Record<string, unknown>): unknown[][];
export function createClearanceAvoidance(rig: BuiltRig, samples: unknown[][], options?: { wasmHandle?: WasmKernelHandle | null }): Function;

export function buildLibrary(): { bank: Record<string, unknown>; buffer: Int16Array };
export function selectMotion(a: Record<string, unknown>, previous: unknown, input: { x: number; z: number }, exit?: unknown): void;
export function mixMotion(a: Record<string, unknown>, m: unknown): unknown;
export function applyMotion(a: Record<string, unknown>, p: number[]): number[];

export function createVariantRecipe(base: Record<string, unknown>, entry: Record<string, unknown>): Record<string, unknown>;
export function buildRoster(source: Record<string, Record<string, unknown>>, entries?: Array<Record<string, unknown>>): Record<string, Record<string, unknown>>;
export function applySwatchTint(part: Record<string, unknown>): void;
export function resolveHeadSize(source: Record<string, unknown>): Record<string, unknown>;
export function fitHeadJoint(p: Record<string, unknown>, q: number[]): number[];
export function fitHeadPieces(parts: Array<Record<string, unknown>>, spec: Record<string, unknown>, style?: number | null): void;

export function dispose(): void;


export * from './human/index.js'
