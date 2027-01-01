/**
 * @arcforge2/vehicles — Optional kinematic/aerodynamic/hydrodynamic tri-mode vehicle plugin.
 *
 * @remarks
 * Pacejka multi-body tire dynamics & rigid-body suspension are **未来规划** (not implemented).
 * This package provides smooth kinematic ground steering, hydrodynamic hull transitions,
 * aerodynamic wing/flare altitude control, propulsion/slipstream/overdrive/surge/undertow
 * state samplers, and clean audio/VFX event hooks with zero direct `@arcforge2/vfx` coupling.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface VehicleSideStation {
  sign: number;
  jet: Vec3;
  aft: Vec3;
  tip: Vec3;
  edge: Vec3;
  fin: Vec3;
  fan: Vec3;
  pump: Vec3;
  bow: Vec3;
  hub: Vec3;
  A: Vec3;
  B: Vec3;
  rim: Vec3;
}

export interface VehicleFrame {
  o: Vec3;
  X: Vec3;
  Y: Vec3;
  Z: Vec3;
  side: VehicleSideStation[];
}

export interface VehiclePose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  turn: number;
}

export interface VehicleInput {
  fwd?: number;
  side?: number;
  brake?: boolean;
  sprint?: boolean;
  ascend?: boolean;
  descend?: boolean;
}

export type VehicleModeId = 0 | 1 | 2;
export type VehicleModeLabel = 'ground' | 'watercraft' | 'aircraft';

export const VEHICLE_MODES: Readonly<{ GROUND: 0; WATER: 1; AIR: 2 }>;
export const MODE_LABELS: ReadonlyArray<VehicleModeLabel>;
export const DEFAULT_WHEELBASE: number;

export function modeAxes(mode: VehicleModeId): { air: number; water: number };

export function sat(x: number): number;
export function soft(a: number, b: number, x: number): number;
export function lerp(a: number, b: number, t: number): number;
export function envelope(t: number, a: number, b: number, c: number, d: number): number;
export function seededUnit(i: number): number;
export function createVehicleFrame(origin?: Vec3): VehicleFrame;
export function updateFrameFromPose(frame: VehicleFrame, pose: Partial<VehiclePose> & { pitch?: number; roll?: number; water?: number; air?: number }): VehicleFrame;

export class ModeSequence {
  airDuration: number;
  surfaceDuration: number;
  target: VehicleModeId;
  source: VehicleModeId;
  t: number;
  duration: number;
  start: { air: number; water: number };
  end: { air: number; water: number };
  water: number;
  air: number;
  road: number;
  click: number;
  raise: number;
  locked: boolean;
  constructor(initialMode?: VehicleModeId, opts?: { airDuration?: number; surfaceDuration?: number });
  reset(mode?: VehicleModeId): void;
  select(mode: VehicleModeId): boolean;
  refresh(): void;
  advance(dt: number): boolean;
}

export interface MomentumProfile {
  groundMaxSpeed: number;
  waterMaxSpeed: number;
  shallowMaxSpeed: number;
  airMaxSpeed: number;
  boostSpeedScale: number;
  boostPowerScale: number;
  reverseGroundSpeed: number;
  reverseAirSpeed: number;
  basePower: number;
  airPowerBonus: number;
  waterPowerBonus: number;
  baseDrag: number;
  airDragBonus: number;
  reverseForce: number;
  brakeBaseForce: number;
  brakeAirBonus: number;
  stopEpsilon: number;
}

export const DEFAULT_MOMENTUM_PROFILE: Readonly<MomentumProfile>;

export function forwardSpeed(
  v: number,
  dt: number,
  seq: { air: number; water: number },
  mode: VehicleModeId,
  onWater: boolean,
  throttle: number,
  boost: boolean,
  braking: boolean,
  reverse: boolean,
  carry: number,
  profile?: MomentumProfile,
): number;

export function carryFraction(seq: { locked: boolean }, pending: boolean, settle: number): number;
export function flarePath(clearance: number, vertical: number, duration: number): (t: number) => number;

export function computeTurnRate(opts: {
  speed: number;
  turnInput: number;
  seq: { road: number; water: number; air: number };
  wheelbase?: number;
  maxRoadRate?: number;
}): number;

export function computeLeanAndPitch(opts: {
  speed: number;
  prevSpeed: number;
  dt: number;
  yawRate: number;
  turnInput: number;
  vertical: number;
  hit: number;
  time: number;
  seq: { water: number; air: number; click: number };
  grade?: { bank: number; pitch: number };
  plant?: number;
  mountSide?: number;
}): { targetRoll: number; targetPitch: number };

export function computeContactOffsets(seq: { water: number; air: number }, roll?: number): Array<[number, number, number, number, number]>;

export class HydroHull {
  waterLevel: number;
  readonly active: boolean;
  events: any[];
  constructor(opts?: { waterLevel?: number; maxEvents?: number; maxAge?: number });
  sampleBuoyancyWave(time: number, x: number, z: number): number;
  step(dt: number, frame: VehicleFrame, state: any, seq: ModeSequence): 'waterBreak' | 'tyreSplash' | null;
  sampleEffects(frame: VehicleFrame, state: any, time: number, burn?: number): { splashes: any[]; bowSpray: any | null; tau: number };
  clear(): void;
  dispose(): void;
}
export function createHydroHull(opts?: { waterLevel?: number; maxEvents?: number; maxAge?: number }): HydroHull;

export interface NozzleState {
  index: number;
  pistonScaleX: number;
  baseRotZ: number;
  baseOffset: Vec3;
  extensionX: number;
  extensionScale: Vec3;
  flameVisible: boolean;
  flameScaleX: number;
}

export class PropulsionSystem {
  nozzles: NozzleState[];
  constructor(opts?: { nozzleCount?: number });
  update(opts?: { air?: number; water?: number; power?: number; time?: number; unitScale?: number }): NozzleState[];
  getExhaustIntensity(opts?: { air?: number; water?: number; power?: number }): number;
  dispose(): void;
}
export function createPropulsionSystem(opts?: { nozzleCount?: number }): PropulsionSystem;

export class SlipstreamSampler {
  count: number;
  constructor(opts?: { capacity?: number; maxAge?: number; idleCutoff?: number });
  clear(): void;
  append(frame: VehicleFrame, state: any, dt: number): void;
  samplePath(sideIndex: number, isTip: boolean, frame: VehicleFrame, state: any, opts?: { time?: number; burn?: number }): Array<{ x: number; y: number; z: number; u: number; d: number; width: number; alpha: number }>;
  sampleAll(frame: VehicleFrame, state: any, opts?: { time?: number; burn?: number }): {
    count: number;
    leftJet: any[];
    rightJet: any[];
    leftTip: any[];
    rightTip: any[];
  };
  dispose(): void;
}
export function createSlipstreamSampler(opts?: { capacity?: number; maxAge?: number; idleCutoff?: number }): SlipstreamSampler;

export class OverdriveState {
  pulse: number;
  burn: number;
  thrust: number;
  constructor();
  triggerPulse(): void;
  step(dt: number, opts?: { boosting?: boolean; speed?: number; power?: number }): void;
  sampleShockFront(frame: VehicleFrame, state: any, time?: number): any;
  reset(): void;
  dispose(): void;
}
export function createOverdriveState(): OverdriveState;

export class SurgeTransition {
  sample(frame: VehicleFrame, state: any, seq: ModeSequence, opts?: { burn?: number; time?: number }): any;
  dispose(): void;
}
export function createSurgeTransition(): SurgeTransition;

export class UndertowTrail {
  constructor(opts?: { capacity?: number; waterLevel?: number; idleCutoff?: number });
  clear(): void;
  step(frame: VehicleFrame, state: any, dt: number): void;
  sampleRibbons(frame: VehicleFrame, state: any, opts?: { burn?: number; time?: number }): { ground: [any[], any[]]; water: [any[], any[]] };
  dispose(): void;
}
export function createUndertowTrail(opts?: { capacity?: number; waterLevel?: number; idleCutoff?: number }): UndertowTrail;

export class AeroWing {
  maxAltitude: number;
  takeoffClearance: number;
  safeClearance: number;
  descentThreshold: number;
  aimHigh: number;
  downTime: number;
  blockedTime: number;
  constructor(opts?: { maxAltitude?: number; takeoffClearance?: number; safeClearance?: number; descentThreshold?: number });
  reset(altitude?: number): void;
  articulation(air?: number, water?: number): {
    fold: number;
    sweep: number;
    wingLock: number;
    canopyOpen: number;
    hydroDeploy: number;
    flapSlide: number;
    noseBite: number;
  };
  stepAltitude(opts: { y: number; ground: number; dt: number; input: VehicleInput; boost: boolean; landing: VehicleModeId | null; sea: boolean; airBlend: number; vertical: number }): { y: number; vertical: number };
  dispose(): void;
}
export function createAeroWing(opts?: { maxAltitude?: number; takeoffClearance?: number; safeClearance?: number; descentThreshold?: number }): AeroWing;

export class GroundDrive {
  wheelbase: number;
  momentumProfile: MomentumProfile;
  constructor(opts?: { wheelbase?: number; momentumProfile?: MomentumProfile });
  reset(): void;
  step(opts: {
    speed: number;
    dt: number;
    seq: ModeSequence;
    desiredMode: VehicleModeId;
    onWater: boolean;
    input: VehicleInput;
    turnInput: number;
    pendingLanding: boolean;
    settleTime: number;
    rideWait?: boolean;
  }): {
    speed: number;
    yawRate: number;
    steerAngle: number;
    throttle: number;
    braking: boolean;
    reversing: boolean;
    boosting: boolean;
  };
  skimShore(opts: {
    x: number;
    z: number;
    y: number;
    speed: number;
    velocityYaw: number;
    waterLevel: number;
    isWater: (x: number, z: number) => boolean;
    sampleHeight: (x: number, z: number, refY?: number) => number;
    maxBank?: number;
  }): number;
  dispose(): void;
}
export function createGroundDrive(opts?: { wheelbase?: number; momentumProfile?: MomentumProfile }): GroundDrive;

export interface VehicleSurfaceProvider {
  sampleHeight?: (x: number, z: number, refY?: number) => number;
  isWater?: (x: number, z: number) => boolean;
  sampleTilt?: (x: number, z: number, yaw: number, refY?: number) => { pitch: number; bank: number };
  resolveCollision?: ((query: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    fromX: number;
    fromY: number;
    fromZ: number;
    seq: ModeSequence;
    roll: number;
    dt: number;
  }) => { x: number; y: number; z: number; collision?: boolean; above?: boolean; below?: boolean } | null) | null;
  probeApproach?: ((query: {
    x: number;
    z: number;
    y: number;
    yaw: number;
    speed: number;
    yawRate: number;
    seq: ModeSequence;
    flare: ((t: number) => number) | null;
  }) => number) | null;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number } | null;
}

export interface AudioEmitterState {
  kind: 'tri-mode-vehicle';
  mode: VehicleModeLabel;
  position: Vec3;
  velocity: Vec3;
  speed: number;
  signedSpeed: number;
  power: number;
  brake: number;
  boost: boolean;
  waterBlend: number;
  airBlend: number;
  onWater: boolean;
  altitude: number;
  transitionProgress: number;
}

export class TriModeVehicle {
  seq: ModeSequence;
  ground: GroundDrive;
  hydro: HydroHull;
  aero: AeroWing;
  propulsion: PropulsionSystem;
  slipstream: SlipstreamSampler;
  overdrive: OverdriveState;
  surge: SurgeTransition;
  undertow: UndertowTrail;
  frame: VehicleFrame;
  pose: VehiclePose;
  state: any;
  constructor(opts?: {
    surface?: VehicleSurfaceProvider;
    waterLevel?: number;
    waterline?: number;
    wheelbase?: number;
    momentumProfile?: MomentumProfile;
    initialMode?: VehicleModeId;
    initialPose?: Partial<VehiclePose>;
    onSound?: (ev: any) => void;
    onEffect?: (ev: any) => void;
    onNote?: (ev: any) => void;
  });
  on(event: 'sound' | 'effect' | 'note', listener: (payload: any) => void): () => void;
  reset(pose?: Partial<VehiclePose>, mode?: VehicleModeId): void;
  requestMode(mode: VehicleModeId): boolean;
  step(dt: number, input?: VehicleInput): { pose: VehiclePose; state: any; modeLabel: VehicleModeLabel; transition: any };
  getAudioEmitterState(): AudioEmitterState;
  getFxSnapshot(): any;
  getState(): { pose: VehiclePose; state: any; modeLabel: VehicleModeLabel; transition: any };
  dispose(): void;
}
export function createTriModeVehicle(opts?: ConstructorParameters<typeof TriModeVehicle>[0]): TriModeVehicle;
