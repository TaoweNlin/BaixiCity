import type { Vector3, Matrix4, Quaternion } from 'three';
import type { ResourceTracker } from '@arcforge2/gpu';
import type { PassNode } from '@arcforge2/render-graph';

export type Vec3Tuple = [number, number, number];
export type ForceFieldKind = 'directional' | 'radial' | 'vortex' | 'curl' | 'drag';
export type VfxTrackKind = 'emitter' | 'trail' | 'forceField' | 'paramCurve' | 'event';

export interface Keyframe {
  t: number;
  v: number;
  interp?: 'linear' | 'smooth' | 'step';
}

export interface SocketBindingConfig {
  bone: string;
  offset: Vec3Tuple;
  followRotation: boolean;
}

export interface EmitterConfig {
  id: string;
  kind: number;
  rate: number;
  burst: number;
  life: [number, number];
  size: [number, number];
  aspect: number;
  speed: [number, number];
  spreadRad: number;
  direction: Vec3Tuple;
  color: Vec3Tuple;
  alpha: number;
  gravity: number;
  drag: number;
  heat: number;
  swirl: number;
  socket?: SocketBindingConfig;
  sizeCurve?: Keyframe[];
  alphaCurve?: Keyframe[];
  tags?: string[];
}

export interface TrailConfig {
  id: string;
  azimuthDeg: number;
  elevationDeg: number;
  bankDeg: number;
  fromDeg: number;
  toDeg: number;
  radius: number;
  center: Vec3Tuple;
  width: number;
  palette: number;
  duration: number;
  tailLag: number;
  release: number;
  lead: number;
  motes: boolean;
  moteDensity: number;
  refraction: number;
  socket?: SocketBindingConfig;
}

export interface ForceFieldConfig {
  id: string;
  kind: ForceFieldKind;
  origin: Vec3Tuple;
  axis: Vec3Tuple;
  strength: number;
  radius: number;
  falloff: number;
  frequency: number;
  phase: number;
  enabled: boolean;
}

export interface VfxTimelineClip {
  id: string;
  start: number;
  end: number;
  weight: number;
  payload: unknown;
}

export interface VfxTimelineTrack {
  id: string;
  kind: VfxTrackKind;
  targetId?: string;
  clips: VfxTimelineClip[];
  keyframes?: Keyframe[];
  enabled: boolean;
}

export interface VfxDiagnostic {
  code: string;
  path: string;
  message: string;
}

export interface VfxValidationResult {
  ok: boolean;
  errors: VfxDiagnostic[];
  warnings: VfxDiagnostic[];
}

export declare const FORCE_FIELD_KINDS: ReadonlyArray<ForceFieldKind>;
export declare const VFX_TRACK_KINDS: ReadonlyArray<VfxTrackKind>;

export declare function evaluateCurve(keyframes: ReadonlyArray<Keyframe>, t: number, fallback?: number): number;
export declare function normalizeEmitterConfig(raw?: Partial<EmitterConfig>): EmitterConfig;
export declare function normalizeTrailConfig(raw?: Partial<TrailConfig>): TrailConfig;
export declare function normalizeForceFieldConfig(raw?: Partial<ForceFieldConfig>): ForceFieldConfig;
export declare function sampleForceField(
  field: ForceFieldConfig,
  pos: ArrayLike<number>,
  time?: number,
  out?: Float32Array | number[],
  velocity?: ArrayLike<number> | null
): Float32Array | number[];
export declare function normalizeVfxTimelineTrack(raw?: Partial<VfxTimelineTrack>): VfxTimelineTrack;
export declare function sampleTimelineTrack(
  track: VfxTimelineTrack,
  time: number
): { activeClips: Array<{ id: string; start: number; end: number; u: number; weight: number; payload: unknown }>; value: number };
export declare function validateVfxDescriptor(
  kind: 'emitter' | 'trail' | 'forceField' | 'timeline',
  descriptor: unknown
): VfxValidationResult;

export interface VfxBudget {
  particles: number;
  spawn: number;
  sections: number;
  detail: number;
  rate: number;
}

export declare const limits: Readonly<{ low: VfxBudget; medium: VfxBudget; high: VfxBudget }>;
export declare const stride: number;
export declare const particleStride: number;
export declare function V(x?: number, y?: number, z?: number): Vector3;
export declare function sat(x: number): number;
export declare function smooth(a: number, b: number, x: number): number;
export declare function mix(a: number, b: number, x: number): number;

export declare class WindField {
  mean: Vector3;
  clock: number;
  gust: number;
  update(t: number, wind?: Vector3, strength?: number): void;
  sample(p: Vector3, out: Vector3, frequency?: number, phase?: number): Vector3;
}

export declare class Track {
  constructor(size?: number);
  pos: Vector3;
  vel: Vector3;
  acc: Vector3;
  radius: number;
  count: number;
  serial: number;
  h: number;
  clear(): void;
  put(p: Vector3, r: number, serial: number, dt: number): this;
  sample(age: number, out?: Vector3): Vector3;
}

export declare class SurfaceStream {
  vertices: Float32Array;
  indices: Uint16Array;
  count: number;
  indexCount: number;
  sheets: number;
  dropped: number;
  reset(budget: VfxBudget): void;
  begin(): void;
  section(
    p: Vector3,
    axis: Vector3,
    width: number,
    normal: Vector3,
    camber: number,
    t: number,
    color: ReadonlyArray<number>,
    opacity: number,
    refraction?: number,
    soft?: number,
    noise?: number,
    phase?: number
  ): void;
}

export declare class WakeMemory {
  visible: number;
  keep(fx: Effects, key: string, start: number, flow: Vector3, speed: number, lifetime: number): void;
  shed(fx: Effects): void;
  reset(): void;
}

export declare class Effects {
  constructor(profile?: 'low' | 'medium' | 'high');
  surface: SurfaceStream;
  wind: WindField;
  wakes: WakeMemory;
  queue: Float32Array;
  pending: number;
  time: number;
  dt: number;
  serial: number;
  epoch: number;
  visible: boolean;
  aliveUntil: number;
  budget: VfxBudget;
  readonly active: boolean;
  register(emitter: object): this;
  on(event: string, fn: (fx: Effects, payload: Record<string, unknown>) => void): () => void;
  signal(name: string, payload?: Record<string, unknown>): void;
  reset(): void;
  begin(dt: number, time: number, profile: string, wind?: Vector3, weather?: number): void;
  bind(id: string, position: Vector3, radius?: number): Track;
  get(id: string): Track | null;
  tick(data: object): void;
  random(): number;
  count(tag: string, perSecond: number): number;
  emit(
    p: Vector3,
    v: Vector3,
    radius: number,
    life: number,
    tint: ReadonlyArray<number>,
    alpha: number,
    kind?: number,
    gravity?: number,
    drag?: number,
    floor?: number,
    heat?: number,
    swirl?: number
  ): boolean;
  stats(): Record<string, unknown>;
}

export declare class SkeletonSurface {
  up: Vector3;
  right: Vector3;
  front: Vector3;
  hips: Vector3;
  wind: Vector3;
  lateral: [Vector3, Vector3];
  legs: [Vector3, Vector3];
  sample(fx: Effects, actor: object, pose: object, root: object): void;
}

export declare class SkinEnvelope {
  samples: number;
  applied: number;
  prepare(hero: object): void;
  update(hero: object): void;
  support(name: string, t: number, origin: Vector3, dir: Vector3, tangent: Vector3, fallback: number, contact?: Vector3): number;
}

export declare function contour(fx: Effects, id: string, list: ReadonlyArray<Track | null>, config: Record<string, unknown>): void;
export declare function trail(fx: Effects, track: Track | null, axis: Vector3, next: Vector3, flow: Vector3, opt: Record<string, unknown>): void;
export declare function ring(fx: Effects, center: Vector3, right: Vector3, up: Vector3, axis: Vector3, opt: Record<string, unknown>): void;

export declare class BodyFlow { reset(): void; tick(fx: Effects, input: object): void; }
export declare class Compression { reset(): void; tick(fx: Effects, q: object): void; }
export declare class JetWake { tick(fx: Effects, input: object): void; }
export declare class Soar { reset(): void; tick(fx: Effects, q: object): void; }
export declare class Pendulum { reset(): void; tick(fx: Effects, q: object): void; }
export declare class ContactEffects { reset(): void; touch(fx: Effects, hit: object): void; tick(fx: Effects, q: object): void; }
export declare const groundTypes: Readonly<Record<string, { rgb: number[]; mist: number; pieces: number; power: number; life: number }>>;
export declare class TraversalEffects extends Effects {
  constructor(quality?: 'low' | 'medium' | 'high');
  rig: SkeletonSurface;
  skin: SkinEnvelope;
  advance(dt: number, time: number, quality: string, state: object): void;
}

export declare const particleBaseWGSL: string;
export declare const particleIntegrateWGSL: string;
export declare const particleOutputWGSL: string;
export declare const ribbonSurfaceWGSL: string;
export declare const particleSpritesWGSL: string;

export interface VfxGpuOptions {
  tracker?: ResourceTracker | null;
  scope?: string;
}

export declare class NativeEffects {
  constructor(device: GPUDevice, opts?: VfxGpuOptions);
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  upload(fx: Effects): number;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown, fx: Effects): void;
  stats(): { submitted: number; tick: number; slots: number; resources: number; disposed: boolean };
  dispose(): void;
}

export declare const SPRAY_RATE: number;
export declare const SPRAY_RING: number;
export declare const SPRAY_HISTORY: number;
export declare const SPRAY_HEADER: number;
export declare const SPRAY_STRIDE: number;
export declare const DEFAULT_AXLE_SPECS: Readonly<Record<string, ReadonlyArray<number>>>;
export declare const highCount: number;
export declare const mediumCount: number;
export declare const trafficCount: number;
export declare const sprayWGSL: string;

export declare class SprayTracks {
  constructor(maxTraffic?: number, opts?: { axles?: Record<string, ReadonlyArray<number>> });
  data: Float32Array;
  revision: number;
  mainWheels: number;
  cars: number;
  bytes: number;
  reset(): void;
  collect(world: unknown, frame: unknown, actor: unknown): boolean;
}

export interface TyreSprayHandle {
  resize(targets: object, frame: object): void;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown, world: unknown, actor: unknown): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  dispose(): void;
  stats(): {
    active: boolean;
    passes: number;
    emitters: number;
    traffic: number;
    instances: number;
    triangles: number;
    uploadedBytes: number;
    storageBytes: number;
    revision: number;
    disposed: boolean;
  };
  tracks: SprayTracks;
}

export declare function createTyreSpray(
  device: GPUDevice,
  opts?: VfxGpuOptions & { maxTraffic?: number; axles?: Record<string, ReadonlyArray<number>> }
): TyreSprayHandle;

export interface ArcPlane {
  name: string;
  A: Vector3;
  B: Vector3;
  N: Vector3;
  C: Vector3;
  radius: number;
  from: number;
  to: number;
  width: number;
  tint: number;
}

export interface ArcSample {
  plane: ArcPlane;
  head: number;
  tail: number;
  power: number;
  phase: number;
  tint: number;
  width: number;
  refraction?: number;
}

export declare function createArcLibrary(
  designs: Record<string, ReadonlyArray<number>>,
  timing?: Record<string, (u: number) => ReadonlyArray<number>>
): {
  planes: Record<string, ArcPlane>;
  arcAt(d: ReadonlyArray<number>, t: number): ArcSample | null;
};
export declare function pointAt(arc: ArcSample, u: number, out?: Vector3, radius?: number): Vector3;

export declare const BEAM_INSTANCE_STRIDE: number;
export declare class Beams {
  constructor(capacity?: number);
  buffer: Float32Array;
  activeCount: number;
  emit(from: Vector3, to: Vector3, time: number, opts?: { life?: number; color?: number | ReadonlyArray<number>; width?: number }): boolean;
  tick(time: number): number;
  clear(): void;
  dispose(): void;
}
export declare function burst(
  pool: { add: (...args: unknown[]) => void },
  point: { x: number; y: number; z: number },
  time: number,
  opts?: { amount?: number; seed?: number; scale?: number; hot?: boolean }
): void;

export declare function computeSignalMetrics(
  view: { w: number; h: number },
  span: number,
  q: { age: number; left: number; charge: number; heavy?: boolean },
  armed: boolean,
  primary: boolean,
  calm: boolean
): Record<string, unknown>;
export declare function computeClashMetrics(
  view: { w: number; h: number; opts?: { shake?: boolean; cinematic?: boolean } },
  age: number,
  e: { heavy?: boolean; n?: number }
): Record<string, unknown>;
export declare function drawSignal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  view: { w: number; h: number },
  span: number,
  q: { age: number; left: number; charge: number; heavy?: boolean },
  armed: boolean,
  enabled: boolean,
  primary: boolean,
  calm: boolean
): void;
export declare function drawClash(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  view: { w: number; h: number; opts?: { shake?: boolean; cinematic?: boolean } },
  age: number,
  e: { heavy?: boolean; n?: number }
): void;

export declare const combatParticleBaseWGSL: string;
export declare const combatParticleComputeWGSL: string;
export declare const combatParticleRenderWGSL: string;
export declare const COMBAT_PARTICLE_STRIDE: number;
export declare const DEFAULT_COMBAT_CAPACITY: number;
export declare const PARTICLE_TYPES: Readonly<Record<string, number>>;
export declare const PARTICLE_TYPE_NAMES: ReadonlyArray<string>;

export declare class CombatParticles {
  constructor(device: GPUDevice, opts?: VfxGpuOptions & { capacity?: number; softFade?: number });
  data: Float32Array;
  count: number;
  capacity: number;
  end: number;
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  clear(): void;
  add(t: number, kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, w: number, h: number, rad: number, color: ReadonlyArray<number>, g?: number): void;
  setForceField(field: ForceFieldConfig | null): void;
  emitFromConfig(config: EmitterConfig, origin: Vec3Tuple | Vector3, clock: number, seed?: number): number;
  emit(e: Record<string, unknown>, clock: number, quality?: string, density?: number): void;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown, time?: number): void;
  stats(): { capacity: number; active: number; totalEmitted: number; batches: number; bytes: number; disposed: boolean };
  dispose(): void;
}
export declare function createCombatParticles(
  device: GPUDevice,
  opts?: VfxGpuOptions & { capacity?: number; softFade?: number }
): CombatParticles;

export declare const slashTrailWGSL: string;
export declare const slashMotesWGSL: string;
export declare const ARC_UNIFORM_FLOATS: number;
export declare const DEFAULT_ARC_SEGMENTS: number;
export declare const DEFAULT_ARC_MOTE_COUNT: number;
export declare function buildArcSectorGeometry(segments?: number): {
  vertices: Float32Array;
  indices: Uint16Array;
  indexCount: number;
  layers: number;
  segments: number;
};
export declare function buildArcMoteSeeds(count?: number): Float32Array;

export declare class SlashTrail {
  constructor(device: GPUDevice, opts?: VfxGpuOptions & { segments?: number; maxArcs?: number; moteCount?: number });
  active: ArcSample[];
  focus: Vector3;
  power: number;
  tint: number;
  density: number;
  uniformData: Float32Array[];
  moteInstanceCounts: Int32Array;
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  sample(
    actor: { x?: number; y?: number; z?: number; yaw?: number; size?: number; player?: boolean },
    defs: ReadonlyArray<ReadonlyArray<number>>,
    k: number,
    arcAt: (d: ReadonlyArray<number>, t: number) => ArcSample | null,
    on?: boolean,
    quality?: number
  ): number;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown): void;
  stats(): { activeArcs: number; maxArcs: number; segments: number; moteCapacity: number; batches: number; bytes: number; disposed: boolean };
  dispose(): void;
}
export declare function createSlashTrail(
  device: GPUDevice,
  opts?: VfxGpuOptions & { segments?: number; maxArcs?: number; moteCount?: number }
): SlashTrail;

export declare const skinWakeCaptureWGSL: string;
export declare const skinWakeCompositeWGSL: string;

export declare class SkinHistory {
  constructor(jointCount: number, maxSamples?: number);
  count: number;
  length: number;
  reset(): void;
  capture(avatar: { rig: { world: Matrix4[]; skeleton?: { boneInverses?: Matrix4[] } }; root: { position: Vector3; quaternion: Quaternion; scale?: Vector3 }; pose?: { base?: Vector3 } }, t: number): void;
  sample(at: number, stream: Float32Array, offset: number, centerOut?: Vector3): boolean;
}

export declare class SkinWake {
  constructor(device: GPUDevice, opts?: VfxGpuOptions & { jointCount?: number; atlasSize?: number; maxColumns?: number; tint?: Vec3Tuple });
  history: SkinHistory;
  active: boolean;
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  capture(avatar: object, t: number): void;
  prepare(camera: { position?: Vector3; matrixWorldInverse?: Matrix4; projectionMatrix?: Matrix4 }, t: number, low?: boolean, calm?: boolean): boolean;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown, meshes?: ReadonlyArray<object> | null): void;
  clear(): void;
  stats(): { jointCount: number; historyLength: number; atlasSize: number; maxColumns: number; active: boolean; batches: number; bytes: number; disposed: boolean };
  dispose(): void;
}
export declare function createSkinWake(
  device: GPUDevice,
  opts?: VfxGpuOptions & { jointCount?: number; atlasSize?: number; maxColumns?: number; tint?: Vec3Tuple }
): SkinWake;

export declare const footfallsWGSL: string;
export declare const DEFAULT_FOOTFALL_CAPACITY: number;
export declare const FOOTFALL_STRIDE: number;
export declare class Footfalls {
  constructor(device: GPUDevice, opts?: VfxGpuOptions & { capacity?: number; softFade?: number; tint?: Vec3Tuple });
  data: Float32Array;
  end: number;
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  emitStep(x: number, y: number, z: number, yaw: number, speed: number, time: number, brake?: boolean): void;
  tick(actor: object, state: object, pose: object, time: number, enabled?: boolean, quality?: number): { speed: number; side: number; brake: boolean } | undefined;
  encode(encoder: GPUCommandEncoder, targets: object, frame: object, timer: unknown, time?: number): void;
  stats(): { capacity: number; end: number; batches: number; bytes: number; disposed: boolean };
  dispose(): void;
}
export declare function createFootfalls(
  device: GPUDevice,
  opts?: VfxGpuOptions & { capacity?: number; softFade?: number; tint?: Vec3Tuple }
): Footfalls;

export interface VfxPassOptions {
  id?: string;
  reads?: ReadonlyArray<string>;
  writes?: ReadonlyArray<string>;
  creates?: Record<string, unknown>;
  sideEffect?: boolean;
  enabled?: (frame: unknown) => boolean;
  own?: boolean;
  getTargets?: (ctx: unknown) => object;
}

export declare function createNativeEffectsPass(nativeEffects: NativeEffects, opts?: VfxPassOptions & { effects?: Effects; getEffects?: (ctx: unknown) => Effects }): PassNode;
export declare function createTyreSprayPass(tyreSpray: TyreSprayHandle, opts?: VfxPassOptions & { actor?: unknown; getActor?: (ctx: unknown) => unknown }): PassNode;
export declare function createCombatParticlesPass(combatParticles: CombatParticles, opts?: VfxPassOptions & { getTime?: (ctx: unknown) => number }): PassNode;
export declare function createSlashTrailPass(slashTrail: SlashTrail, opts?: VfxPassOptions): PassNode;
export declare function createSkinWakePass(skinWake: SkinWake, opts?: VfxPassOptions & { meshes?: ReadonlyArray<object>; getMeshes?: (ctx: unknown) => ReadonlyArray<object> }): PassNode;
export declare function createFootfallsPass(footfalls: Footfalls, opts?: VfxPassOptions & { getTime?: (ctx: unknown) => number }): PassNode;

export interface VfxStack {
  nativeEffects: NativeEffects;
  tyreSpray: TyreSprayHandle;
  combatParticles: CombatParticles;
  slashTrail: SlashTrail;
  skinWake: SkinWake;
  footfalls: Footfalls;
  resize(targets: object, frame: object): void;
  restore(newDevice: GPUDevice, targets?: object | null, frame?: object | null): void;
  dispose(): void;
  stats(): Record<string, unknown>;
}
export declare function createVfxStack(
  device: GPUDevice,
  opts?: VfxGpuOptions & {
    maxTraffic?: number;
    axles?: Record<string, ReadonlyArray<number>>;
    combatCapacity?: number;
    maxArcs?: number;
    jointCount?: number;
    footfallCapacity?: number;
  }
): VfxStack;
