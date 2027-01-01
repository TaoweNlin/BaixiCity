import type { EngineDevice, ResourceTracker } from '@arcforge2/gpu';

export interface FrameSize {
  width: number;
  height: number;
}

export interface TransientTextureDesc {
  width: number | ((size: FrameSize) => number);
  height: number | ((size: FrameSize) => number);
  format: GPUTextureFormat;
  usage?: number;
  layers?: number;
  mips?: number;
}

export interface PassContext {
  readonly device: EngineDevice | { device: GPUDevice } | null;
  readonly encoder: GPUCommandEncoder;
  readonly frame: FrameState | null;
  readonly world: unknown;
  getTexture(id: string): GPUTexture | null;
  getView(id: string, desc?: GPUTextureViewDescriptor): GPUTextureView | null;
  getBuffer(id: string): GPUBuffer | null;
  stamp(name: string): GPURenderPassTimestampWrites | GPUComputePassTimestampWrites | undefined;
}

export interface PassNode {
  readonly id: string;
  readonly kind: 'render' | 'compute' | 'transfer';
  readonly reads?: ReadonlyArray<string>;
  readonly writes?: ReadonlyArray<string>;
  readonly creates?: Record<string, TransientTextureDesc>;
  readonly sideEffect?: boolean;
  enabled?(frame: FrameState): boolean;
  execute(ctx: PassContext): void;
  resize?(size: FrameSize, device: EngineDevice): void;
  dispose?(): void;
}

export interface TransientPoolStats {
  logicalCount: number;
  physicalCount: number;
  reusedCount: number;
  logicalBytes: number;
  physicalBytes: number;
  savedBytes: number;
}

export interface TransientAllocation {
  logicalId: string;
  physicalSlot: number;
  aliases: string[];
  firstPass: number;
  lastPass: number;
  bytes: number;
  spec: {
    width: number;
    height: number;
    format: GPUTextureFormat;
    layers: number;
    mips: number;
    usage: number;
  };
}

export class TransientPool {
  constructor(device: GPUDevice, opts?: { resources?: ResourceTracker | null; scope?: string });
  plan(
    lifetimes: ReadonlyArray<{ id: string; desc: TransientTextureDesc; first: number; last: number }>,
    size: FrameSize
  ): TransientPoolStats;
  getTexture(id: string): GPUTexture | null;
  getView(id: string, desc?: GPUTextureViewDescriptor): GPUTextureView | null;
  getAllocation(id: string): TransientAllocation | null;
  stats(): TransientPoolStats;
  release(): void;
  dispose(): void;
}

export interface CompiledGraph {
  size: FrameSize;
  order: string[];
  culled: string[];
  passes: PassNode[];
  lifetimes: Array<{ id: string; desc: TransientTextureDesc; first: number; last: number }>;
  pool: TransientPoolStats;
}

export class RenderGraph {
  readonly engine: EngineDevice | { device: GPUDevice } | null;
  readonly device: GPUDevice | null;
  readonly compiled: CompiledGraph | null;
  readonly transientPool: TransientPool | null;
  constructor(engine?: EngineDevice | { device: GPUDevice; resources?: ResourceTracker; timer?: unknown } | null);
  addPass(node: PassNode): this;
  removePass(id: string): this;
  hasPass(id: string): boolean;
  getPass(id: string): PassNode | null;
  importTexture(id: string, texture: GPUTexture): this;
  importBuffer(id: string, buffer: GPUBuffer): this;
  compile(size?: FrameSize, frame?: FrameState | null): CompiledGraph;
  execute(encoder: GPUCommandEncoder, frame?: FrameState | null, world?: unknown): void;
  inspectResource(id: string, desc?: GPUTextureViewDescriptor): GPUTextureView | null;
  inspectAllocation(id: string): TransientAllocation | null;
  dispose(): void;
}

export interface WeatherState {
  cloudCover: number;
  rainIntensity: number;
  wetness: number;
  windSpeed: number;
  windDirXZ: [number, number];
  umbrellaActive: number;
  covered: boolean;
  shelterTileOrigin: [number, number];
  shelterHeight: number;
  shelterTexture: GPUTexture | null;
}

export interface LensState {
  scopeActive: boolean;
  params: Float32Array;
  posts: Float32Array | null;
  sight: Float32Array | null;
  blur: number;
  run: number;
  boost: number;
  distortion: boolean;
  pressure: number;
  burst: number;
  airX: number;
  airY: number;
}

export interface GradeSpec {
  readonly index: number;
  readonly sun: Readonly<[number, number, number]>;
  readonly fog: number | Readonly<[number, number, number]>;
  readonly density: number;
  readonly key: Readonly<[number | Readonly<[number, number, number]>, number]>;
  readonly sky: Readonly<[number, number, number]>;
  readonly bounce: Readonly<[number, number, number]>;
  readonly defaultWet: number;
}

export const DEFAULT_GRADES: Readonly<Record<'day' | 'gold' | 'night', GradeSpec>>;
export function gradeNameOf(mode: string | number | boolean): 'day' | 'gold' | 'night';
export function createWeatherState(overrides?: Partial<WeatherState>): WeatherState;
export function createLensState(overrides?: Partial<LensState>): LensState;
export function makeShadowMatrix(
  direction: [number, number, number] | { x: number; y: number; z: number },
  focus: [number, number, number] | { x: number; y: number; z: number },
  size: number,
  resolution: number
): Float32Array;
export function extractFrustumPlanes(vp: Float32Array | { elements: ArrayLike<number> }): Float32Array;

export class FrameState {
  readonly device: GPUDevice | null;
  readonly camera: unknown;
  readonly data: Float32Array;
  readonly uniform: GPUBuffer | null;
  readonly vp: Float32Array;
  readonly invVP: Float32Array;
  readonly prevVP: Float32Array;
  readonly view: Float32Array;
  readonly proj: Float32Array;
  readonly invProj: Float32Array;
  readonly cascades: Float32Array[];
  readonly planes: Float32Array[];
  weather: WeatherState;
  lens: LensState;
  frameIndex: number;
  time: number;
  dt: number;
  width: number;
  height: number;
  night: number;
  evening: number;
  grade: string;
  history: boolean;
  jitter: [number, number];
  previousJitter: [number, number];
  constructor(
    device: GPUDevice | null,
    cam: unknown,
    settings?: Record<string, unknown>,
    quality?: string,
    opts?: { grades?: Record<string, GradeSpec>; resources?: ResourceTracker | null }
  );
  switchTime(mode: string | number | boolean): 'day' | 'gold' | 'night';
  setWeather(weatherState: Partial<WeatherState>): this;
  setLens(lensState: Partial<LensState>): this;
  reset(): void;
  prepare(width: number, height: number, clock: number, shadowSize?: number, actor?: { x?: number; y?: number; z?: number; yaw?: number; status?: string; pilot?: boolean; cabin?: boolean } | null): void;
  end(): void;
  dispose(): void;
}

export interface DebugModeMeta {
  readonly id: number;
  readonly name: string;
  readonly label: string;
}

export const DEBUG_MODES: ReadonlyArray<DebugModeMeta>;

export class DebugInspector {
  readonly mode: number;
  constructor(graph: RenderGraph);
  setMode(modeId: number): this;
  listModes(): ReadonlyArray<DebugModeMeta>;
  getModeMeta(modeId?: number): DebugModeMeta;
  inspectResource(resourceId: string, desc?: GPUTextureViewDescriptor): GPUTextureView | null;
  inspectAllocation(resourceId: string): TransientAllocation | null;
  stats(): {
    compiled: boolean;
    mode: DebugModeMeta;
    inspectedResource: string | null;
    activePasses: string[];
    culledPasses: string[];
    pool: TransientPoolStats | null;
  };
}

export const DEFAULT_PASS_IDS: ReadonlyArray<string>;
export interface DefaultPassSlot {
  execute(ctx: PassContext): void;
  enabled?(frame: FrameState): boolean;
  resize?(size: FrameSize, device: EngineDevice): void;
  dispose?(): void;
  sideEffect?: boolean;
}
export function registerDefaultPipeline(graph: RenderGraph, slots?: Record<string, DefaultPassSlot>): string[];
