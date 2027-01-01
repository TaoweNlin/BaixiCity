/**
 * @arcforge2/controller — Input, Cameras (Chase/Shoulder), Combat & UI helpers
 */

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface HitResult {
  body?: unknown;
  t: number;
  point: Vec3Like;
  normal: Vec3Like;
}

export interface SlopeSample {
  pitch: number;
  bank: number;
}

export interface CollisionProbe {
  cast(from: Vec3Like, to: Vec3Like, opts?: { pad?: number; mask?: number; floor?: boolean }): HitResult | null;
  ray?(origin: Vec3Like, dir: Vec3Like, max?: number, opts?: { pad?: number; mask?: number; floor?: boolean }): HitResult | null;
  sampleFloor?(x: number, z: number, refY?: number): number;
  sampleSlope?(x: number, z: number, yaw: number, refY?: number): SlopeSample;
  sampleDeck?(x: number, z: number, refY?: number): number | null;
  hasUpcomingBoxes?: boolean;
  boxes?: unknown[];
  floor?: number;
}

export type CollisionProbeInput =
  | CollisionProbe
  | ((from: Vec3Like, to: Vec3Like, opts?: { pad?: number; mask?: number; floor?: boolean }) => HitResult | null)
  | null
  | undefined;

export function pointAt(origin: Vec3Like, dir: Vec3Like, t: number): Vec3Like;
export function distance3(a: Vec3Like, b: Vec3Like): number;
export function direction(a: Vec3Like, b: Vec3Like): Vec3Like;
export function raySphere(origin: Vec3Like, dir: Vec3Like, sphere: Vec3Like & { radius: number }, max?: number, radius?: number): HitResult | null;
export function createNullProbe(opts?: { floor?: number }): Required<Omit<CollisionProbe, 'boxes' | 'floor'>>;
export function normalizeCollisionProbe(probe: CollisionProbeInput): Required<Omit<CollisionProbe, 'boxes' | 'floor'>>;

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

export function stick(x: number, z: number, dead?: number): [number, number];
export function relativeMove(x: number, z: number, face: number, speed?: number): { x: number; z: number; face: number };

export interface ButtonSample {
  held: number;
  press: number;
  release: number;
}

export interface InputSample extends ButtonSample {
  x: number;
  z: number;
  dx: number;
  dy: number;
}

export class Buttons {
  inputs: Map<string, number>;
  held: number;
  down: number;
  up: number;
  constructor();
  set(source: string, bits: number): void;
  read(): ButtonSample;
  reset(): void;
}

export interface InputOptions {
  bindings?: Record<string, string | string[]>;
  enabled?: () => boolean;
  onBlur?: () => void;
  onDevice?: (device: 'keyboard' | 'pad' | 'touch') => void;
  sensitivity?: number;
  /** Defaults to `false`. Pointer Lock is never requested unless explicitly true. */
  allowPointerLock?: boolean;
}

export interface InputAttachOptions {
  stickZone?: any;
  knob?: any;
  buttons?: any[];
  /** Overrides instance `allowPointerLock` (still defaults to `false`). */
  allowPointerLock?: boolean;
  /** Only honored when `allowPointerLock` is `true`. */
  lock?: boolean;
  win?: any;
  doc?: any;
}

export class Input extends Buttons {
  allowPointerLock: boolean;
  lockOnClick: boolean;
  locked: boolean;
  device: 'keyboard' | 'pad' | 'touch';
  sensitivity: number;
  actions: Record<string, number>;
  map: Record<string, number>;
  dx: number;
  dy: number;
  touchMove: [number, number];
  padMove: [number, number];
  padLook: [number, number];
  constructor(options?: InputOptions);
  deviceUsed(type: 'keyboard' | 'pad' | 'touch'): void;
  key(code: string, pressed: boolean, type?: 'keyboard' | 'pad' | 'touch'): void;
  look(dx: number, dy: number, device?: 'keyboard' | 'pad' | 'touch'): void;
  attach(canvas: any, options?: InputAttachOptions): this;
  releaseMouse(): void;
  lock(): boolean;
  unlock(): void;
  latchPad(pad?: any): void;
  poll(pad?: any): void;
  rumble(strength?: number, ms?: number): void;
  sample(dt?: number): InputSample;
  reset(): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Cameras
// ---------------------------------------------------------------------------

export function basis(yaw: number, pitch: number): { forward: Vec3Like; right: Vec3Like };

export interface ShoulderCameraOptions {
  yaw?: number;
  pitch?: number;
  side?: number;
  distance?: number;
  offset?: number;
  eye?: number;
  fov?: number;
  aimFov?: number;
  aimDistance?: number;
  padding?: number;
}

export interface ShoulderCameraSnapshot {
  position: Vec3Like;
  forward?: Vec3Like;
  yaw: number;
  pitch: number;
  viewYaw: number;
  viewPitch: number;
  lens: number;
  arm: number;
  side: number;
  focus: number;
  roll: number;
}

export class ShoulderCamera {
  yaw: number;
  pitch: number;
  side: number;
  shoulder: number;
  arm: number;
  focus: number;
  speed: number;
  roll: number;
  effects: boolean;
  position: Vec3Like | null;
  forward: Vec3Like;
  lens: number;
  constructor(options?: ShoulderCameraOptions);
  look(dx: number, dy: number, opts?: { invert?: boolean; sensitivity?: number }): void;
  swap(): void;
  impulse(strength?: number): void;
  land(speed: number): void;
  sample(alpha?: number): ShoulderCamera | ShoulderCameraSnapshot;
  update(probe: CollisionProbeInput, player: Vec3Like & { vx?: number; vz?: number }, dt: number, opts?: { focus?: boolean; sprint?: boolean; aspect?: number; eyeOffset?: number }): this;
  dispose(): void;
}

export interface AimTarget extends Vec3Like {
  radius: number;
  active?: boolean;
}

export interface AimTraceResult {
  origin: Vec3Like;
  point: Vec3Like;
  reticle: Vec3Like;
  target: AimTarget | null;
  selected: AimTarget | null;
  blocked: boolean;
  cover: unknown | null;
  distance: number;
}

export function traceAim(
  probe: CollisionProbeInput,
  cam: { position: Vec3Like; forward: Vec3Like },
  origin: Vec3Like,
  targets: ReadonlyArray<AimTarget>,
  opts?: { range?: number; pad?: number; mask?: number; filter?: (t: AimTarget) => boolean },
): AimTraceResult;

export interface CameraProfile {
  height: number;
  fov: number;
  minArm: number;
  maxArm: number;
  offset?: number;
  followRate?: number;
  followPitch?: number;
}

export interface ChaseCameraOptions {
  initialYaw?: number;
  initialPitch?: number;
  initialLength?: number;
  minPitch?: number;
  maxPitch?: number;
  probeRadius?: number;
  floorClearance?: number;
  reach?: number;
  momentum?: boolean;
  blur?: number;
  fov?: number;
  profiles?: Record<string, Partial<CameraProfile>>;
  avoidanceOffsets?: ReadonlyArray<[number, number]>;
}

export interface ChaseCameraActor {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  speed?: number;
  turn?: number;
  grounded?: boolean;
  status?: string;
  air?: {
    mode?: string;
    attached?: boolean;
    lineZ?: number;
    force?: number;
    boost?: number;
    bank?: number;
    wind?: {
      speed?: number;
      flash?: number;
      along?: number;
      command?: number;
      up?: number;
      dive?: number;
      vertical?: number;
      side?: number;
      cross?: number;
      pressure?: number;
    };
  };
}

export interface ChaseCameraView {
  yaw: number;
  pitch: number;
  length: number;
  actual: number;
  idle: number;
  profile: string | null;
  wing: Vec3Like[] | null;
  auto: number;
}

export class ChaseCamera {
  view: ChaseCameraView;
  constructor(cam: any, probe: CollisionProbeInput, options?: ChaseCameraOptions);
  setProbe(probe: CollisionProbeInput): void;
  reset(yaw?: number): void;
  read(dt: number, input: { dx?: number; dy?: number; dz?: number; manual?: boolean }, actor?: ChaseCameraActor, opts?: { photo?: boolean }): void;
  aim(dt: number, actor?: ChaseCameraActor, targetObj?: { visible?: boolean } | null, opts?: { photo?: boolean }): {
    position: Vec3Like;
    target: Vec3Like;
    arm: number;
    fov: number;
    roll: number;
  };
  dispose(): void;
}

export function createChaseCamera(cam: any, probe: CollisionProbeInput, options?: ChaseCameraOptions): ChaseCamera;

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------

export interface HitWindow {
  a: number;
  b: number;
  r: number;
  arc: number;
  power: number;
  breakPower: number;
  push: number;
  fly: number;
  kind: string;
  direction: number;
  offset: number;
}

export interface CancelWindow {
  name: string;
  start: number;
  end: number;
}

export interface MoveDescriptor {
  id: string;
  title: string;
  n: number;
  extra: number;
  anim: string;
  frames: Array<[number, number]>;
  drive: Array<[number, number, number]>;
  windows: HitWindow[];
  turn: number;
  step: number;
  evade: number;
  chain: number;
  block: number;
  blend: number;
  link?: string;
  warning?: boolean;
  flashLead?: number;
  cancelWindows?: CancelWindow[];
  [key: string]: unknown;
}

export function hit(
  a: number,
  b: number,
  r: number,
  arcDeg: number,
  power: number,
  breakPower: number,
  push?: number,
  fly?: number,
  kind?: string,
  direction?: number,
  offsetDeg?: number,
): HitWindow;

export function frameAt(move: MoveDescriptor, t: number): number;
export function displacement(move: MoveDescriptor, at: number): number;
export function swept(attacker: Vec3Like & { yaw?: number; size?: number }, target: Vec3Like & { radius?: number }, windowSpec: HitWindow, at: number): boolean;
export function inCancelWindow(move: MoveDescriptor | null | undefined, tick: number, channel: string): boolean;

export function createMoveLibrary(opts?: { followTime?: Record<string, number> }): {
  move(id: string, title: string, n: number, anim: string, frames: Array<[number, number]>, drive: Array<[number, number, number]>, windows: HitWindow[], spec?: Partial<MoveDescriptor>): void;
  finish(): Record<string, MoveDescriptor>;
};

export function bufferPress(intent: Record<string, number>, name: string, validFor: number): void;
export function advanceBuffer(intent: Record<string, number>): void;

export interface ComboSample {
  seq: number;
  id: string;
  tick: number;
  frame: number;
  distance: number;
}

export interface CombatHitEvent {
  sample: ComboSample;
  target: Vec3Like & { id: string | number; radius?: number };
  window: HitWindow;
  index: number;
}

export class ComboPlayer {
  entry: string;
  moves: Record<string, MoveDescriptor>;
  intent: Record<string, number>;
  seq: number;
  freeze: number;
  tick: number;
  current: MoveDescriptor | null;
  contacts: Set<string>;
  constructor(moves: Record<string, MoveDescriptor>, entry: string);
  press(buffer?: number): void;
  hitstop(frames: number): void;
  canCancel(channel?: string): boolean;
  begin(id: string): void;
  reset(): void;
  advance(actor: (Vec3Like & { yaw?: number; size?: number }) | null, targets?: Array<Vec3Like & { id: string | number; radius?: number }>, onHit?: (event: CombatHitEvent) => void): ComboSample | null;
  dispose(): void;
}

export function createParryRules(
  moves: Record<string, MoveDescriptor>,
  opts?: { leadFrames?: Record<string, number>; heavyKinds?: string[]; minimum?: number; maxAge?: number },
): {
  signal(enemy: any, hero: any): any | null;
  incoming(world: { units: any[] }, player: any): any | null;
  matchGuard(world: { tick: number; units: any[] }, player: any, ref: any): any | null;
  tagged(player: any, enemy: any, ix: number): boolean;
  readyForGuard(player: any): boolean;
  canArm(hero: any, cue: any): boolean;
};

// ---------------------------------------------------------------------------
// UI Helpers
// ---------------------------------------------------------------------------

export interface UIRootHandle {
  root: Element;
  one(selector: string): Element;
  ref(name: string): Element;
  text(name: string, value: string | number): void;
  all(selector: string): Element[];
  dispose(): void;
}

export function uiRoot(markup: string, host?: Element): UIRootHandle;
export function download(blob: Blob, filename: string): void;
export function toggleFullscreen(host?: Element): Promise<boolean | void>;

export function createControllerSystem(opts?: {
  bindings?: Record<string, string | string[]>;
  allowPointerLock?: boolean;
  cameraMode?: 'chase' | 'shoulder';
  camera?: any;
  probe?: CollisionProbeInput;
  cameraOptions?: ChaseCameraOptions | ShoulderCameraOptions;
}): {
  input: Input;
  camera: ChaseCamera | ShoulderCamera | null;
  dispose(): void;
};
