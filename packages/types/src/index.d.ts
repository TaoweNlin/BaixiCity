/**
 * ArcForge 2.0 — Core IoC / DI Contracts & Shared Types
 * WebGPU-only. Zero business coupling.
 */

export const CONTRACT_VERSION: string;
export const RESOURCE_KINDS: readonly ResourceKind[];
export const PASS_KINDS: readonly PassKind[];
export const WASM_KERNEL_IDS: readonly WasmKernelId[];
export const DEBUG_VIEWS: Readonly<{
  NONE: 0;
  ALBEDO: 1;
  OCT_NORMAL: 2;
  SURFACE: 3;
  EMISSION: 4;
  DIRECT_AO: 5;
  FLOW: 6;
  DEPTH: 7;
  DIRECT_HDR: 8;
  BLOOM: 17;
}>;

export type DisposalFn = () => void;

export interface Lifecycle {
  init?(): void | Promise<void>;
  resize?(size: FrameSize): void;
  update?(dt: number, state?: FrameState): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Frame / Weather / Lens State
// ---------------------------------------------------------------------------

export interface FrameSize {
  width: number;
  height: number;
  dpr?: number;
}

export interface WeatherState {
  cloudCover: number;
  rainIntensity: number;
  wetness: number;
  windSpeed: number;
  windDirXZ: [number, number];
  umbrellaActive?: boolean;
  covered?: boolean;
  shelterTileOrigin?: [number, number];
  shelterTexture?: unknown;
}

export interface LensState {
  fovDeg: number;
  focalLengthMm: number;
  aperture: number;
  focusDistance: number;
  shutterAngleDeg: number;
  exposureBias: number;
  dofEnabled: boolean;
  motionBlurEnabled: boolean;
  rushAmount: number;
  near?: number;
  far?: number;
}

export interface FrameState {
  index: number;
  time: number;
  dt: number;
  size: FrameSize;
  sunDir: [number, number, number];
  sunColor: [number, number, number];
  sunElevation?: number;
  cameraPosition?: [number, number, number];
  cameraForward?: [number, number, number];
  viewMatrix?: ArrayLike<number>;
  projectionMatrix?: ArrayLike<number>;
  prevViewProjectionMatrix?: ArrayLike<number>;
  jitter?: [number, number];
  weather: WeatherState;
  lens: LensState;
  debugView?: DebugViewId | number;
  quality?: 'high' | 'medium' | 'low';
  flags?: Record<string, boolean | number | string>;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// 1. EngineDevice Contract (ARCHITECTURE.md §4.1)
// ---------------------------------------------------------------------------

export type RenderProfileId = 'desktop-high' | 'desktop-medium' | 'mobile-high' | 'mobile-low';

export interface EngineDeviceOptions {
  label?: string;
  measure?: boolean;
  requireIndirectFirstInstance?: boolean;
  profile?: RenderProfileId | 'auto';
  allowFallbackAdapter?: boolean;
  canvasCopySrc?: boolean;
  optionalFeatures?: ReadonlyArray<string>;
  alpha?: boolean;
  powerPreference?: 'low-power' | 'high-performance';
  onLost?: (info: { reason?: string; message?: string }) => void;
  onError?: (message: string) => void;
  errorLimit?: number;
}

export interface EngineCapabilities {
  vendor?: string;
  architecture?: string;
  device?: string;
  description?: string;
  isMobile?: boolean;
  tier?: RenderProfileId;
  vertexStorageMode?: 'full' | 'single' | 'none';
  supportsFullMaterialPipeline?: boolean;
  preferredFormat: string;
  enabledFeatures: ReadonlyArray<string>;
  hasTimestampQuery: boolean;
  hasIndirectFirstInstance: boolean;
  hasShaderF16?: boolean;
  hasAstc?: boolean;
  hasEtc2?: boolean;
  hasBc?: boolean;
  canvasCopySrc?: boolean;
  maxStorageBuffersInVertexStage: number;
  maxTextureDimension2D?: number;
  maxTextureArrayLayers: number;
  maxBufferSize: number;
}

export interface FrameTimer {
  readonly supported: boolean;
  beginFrame(index?: number): void;
  stamp(name: string): unknown | undefined;
  resolve(encoder: unknown): void;
  readback(): Promise<Record<string, number> | null>;
  lastTimings(): Record<string, number> | null;
  dispose(): void;
}

export interface EngineDevice {
  readonly device: any;
  readonly context: any;
  readonly format: string;
  readonly capabilities: EngineCapabilities;
  readonly errors: ReadonlyArray<string>;
  readonly generation: number;
  createShaderModule(label: string, code: string, opts?: { disableDerivativeUniformity?: boolean }): any;
  createBuffer(label: string, desc: any, initialData?: ArrayBufferView): any;
  createTexture(label: string, desc: any): any;
  createRenderPipelineAsyncOrSync(key: string, desc: any, warm: boolean): Promise<any> | any;
  readonly resources: ResourceTracker;
  readonly timer: FrameTimer;
  restore(): Promise<void>;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// 2. ResourceTracker Contract (ARCHITECTURE.md §4.2)
// ---------------------------------------------------------------------------

export type ResourceKind = 'buffer' | 'texture' | 'target' | 'bindGroup' | 'pipeline' | 'querySet';

export interface ResourceStats {
  totalBytes: number;
  byKind: Record<ResourceKind, { count: number; bytes: number }>;
  leakedOnLastReset: number;
}

export interface ResourceTracker {
  track<T>(kind: ResourceKind, resource: T, bytes: number, scope?: string, label?: string): T;
  release(resource: any): void;
  releaseScope(scope: string): void;
  stats(): ResourceStats;
  disposeAll(): void;
}

// ---------------------------------------------------------------------------
// 3. RenderGraph / PassNode Contract (ARCHITECTURE.md §4.3)
// ---------------------------------------------------------------------------

export type ResourceAccess = 'read' | 'write' | 'readwrite';
export type PassKind = 'render' | 'compute' | 'transfer';

export interface TransientTextureDesc {
  width: number | ((ctx: FrameSize) => number);
  height: number | ((ctx: FrameSize) => number);
  format: string;
  usage: number;
  layers?: number;
  mips?: number;
  label?: string;
}

export interface PassContext {
  readonly device: EngineDevice;
  readonly encoder: any;
  readonly frame: FrameState;
  readonly world: WorldDataProvider;
  getTexture(id: string): any;
  getView(id: string, desc?: any): any;
  getBuffer(id: string): any;
  stamp(name: string): any | undefined;
}

export interface PassNode {
  readonly id: string;
  readonly kind: PassKind;
  readonly reads?: ReadonlyArray<string>;
  readonly writes?: ReadonlyArray<string>;
  readonly creates?: Record<string, TransientTextureDesc>;
  readonly sideEffect?: boolean;
  enabled?(frame: FrameState): boolean;
  execute(ctx: PassContext): void;
  resize?(size: FrameSize, device: EngineDevice): void;
  dispose?(): void;
}

export interface CompiledGraph {
  readonly size: FrameSize;
  readonly orderedPasses: ReadonlyArray<PassNode>;
  readonly culledPassIds: ReadonlyArray<string>;
  readonly aliases: ReadonlyArray<{ resourceId: string; physicalId: string; firstPass: number; lastPass: number }>;
  readonly transientCount: number;
  readonly physicalCount: number;
}

export interface RenderGraph {
  addPass(node: PassNode): this;
  removePass(id: string): this;
  compile(size: FrameSize): CompiledGraph;
  execute(encoder: any, frame: FrameState, world: WorldDataProvider): void;
  inspectResource(id: string): any | null;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// 4. MaterialRegistry Contract (ARCHITECTURE.md §4.4)
// ---------------------------------------------------------------------------

export interface MaterialMatchContext {
  object?: unknown;
  material?: unknown;
  scene?: unknown;
  flags?: Record<string, unknown>;
}

export interface MaterialBindContext {
  device: EngineDevice;
  material: MaterialDescriptor;
  group?: any;
  textures?: ReadonlyArray<unknown>;
}

export interface MaterialDescriptor {
  id: string;
  wgsl: string;
  wgslDeps?: ReadonlyArray<string>;
  shade?: number;
  mode?: number;
  masks?: number;
  params?: ArrayLike<number>;
  textures?: ReadonlyArray<unknown>;
  transparent?: boolean;
  mirrorGlow?: boolean;
  customVertex?: string;
  /** Certify a rigid object-space surface with no implicit cutouts. Does not
   * bypass camera fades or temporal level-of-detail transitions. */
  rigidOpaque?: boolean;
  detailRecipe?: string;
  dynamic?(uniformData: Float32Array): void;
}

export interface MaterialPlugin {
  readonly id: string;
  readonly priority: number;
  match(object: unknown, material: unknown, context: MaterialMatchContext): MaterialDescriptor | null;
  wgslChunks?: Record<string, string>;
  onBind?(context: MaterialBindContext): void;
  dispose?(): void;
}

export interface MaterialRegistry {
  register(plugin: MaterialPlugin): DisposalFn;
  unregister(pluginId: string): void;
  resolve(object: unknown, material: unknown, context: MaterialMatchContext): MaterialDescriptor;
  registerChunk(name: string, wgsl: string): void;
  getChunk(name: string): string | undefined;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// 5. WorldDataProvider Contract (ARCHITECTURE.md §4.5)
// ---------------------------------------------------------------------------

export interface WorldBounds {
  min: [number, number, number];
  max: [number, number, number];
}

export interface LightSpec {
  id: string;
  kind: 'point' | 'spot' | 'area' | 'directional';
  position: [number, number, number];
  direction?: [number, number, number];
  color: [number, number, number];
  intensity: number;
  range?: number;
  angle?: number;
  size?: [number, number];
}

export interface WaterPlaneSpec {
  id: string;
  elevation: number;
  bounds: WorldBounds;
  visible?: boolean;
  farSpan?: number;
  isLongViewEstuary?: boolean;
}

export interface SolarProjectionSpec {
  originXZ: [number, number];
  spanXZ: [number, number];
  altitudeTop: number;
  altitudeSpan: number;
  coarseBoundsXZ?: [number, number, number, number];
}

export interface GIWorldInputs {
  root: unknown;
  contacts: unknown[];
  anchors: unknown[];
  proxies: unknown[];
  cells?: unknown[];
}

export interface WorldDataProvider {
  readonly id: string;
  readonly revision: number;
  sampleHeight(x: number, z: number): number;
  sampleEdgeGrade?(x: number, z: number): number;
  getProxyAABBs(): ReadonlyArray<{ min: [number, number, number]; max: [number, number, number]; kind?: string }>;
  getOccluderRoots?(): ReadonlyArray<unknown>;
  getDynamicLights(): ReadonlyArray<LightSpec>;
  getWaterPlanes(): ReadonlyArray<WaterPlaneSpec>;
  getWeatherState(): WeatherState;
  getSolarProjection(): SolarProjectionSpec;
  getGIWorldInputs(): GIWorldInputs;
  getProfileTable?(): Float32Array;
  getWindowLightTable?(): Float32Array;
  getSiteImprintTexture?(): unknown;
  getUndergrowthTexture?(): unknown;
  getDistortionActive?(): boolean;
  subscribe?(listener: (revision: number) => void): DisposalFn;
}

// ---------------------------------------------------------------------------
// 6. WorkerPool & WasmRuntime Contracts (ARCHITECTURE.md §4.6)
// ---------------------------------------------------------------------------

export type WasmKernelId = 'stream' | 'route' | 'mesh-compiler' | 'bake-tree' | 'contact' | (string & {});

export interface WasmKernelSpec {
  id: WasmKernelId;
  bytes: BufferSource;
  expectedSha256?: string;
}

export interface WasmKernelHandle {
  readonly id: WasmKernelId;
  readonly sha256: string;
  readonly byteLength: number;
  readonly module: WebAssembly.Module;
  readonly instance: WebAssembly.Instance;
  readonly exports: WebAssembly.Exports & { memory?: WebAssembly.Memory; base?: () => number };
  readonly baseOffset: number;
  memoryByteLength(): number;
  ensureCapacity(requiredBytes: number): {
    buffer: ArrayBuffer;
    f32: Float32Array;
    u32: Uint32Array;
    i32: Int32Array;
    u8: Uint8Array;
    i16: Int16Array;
    u16: Uint16Array;
    grew: boolean;
  };
  views(): {
    buffer: ArrayBuffer;
    f32: Float32Array;
    u32: Uint32Array;
    i32: Int32Array;
    u8: Uint8Array;
    i16: Int16Array;
    u16: Uint16Array;
  };
  dispose(): void;
}

export interface WasmRuntime {
  load(spec: WasmKernelSpec): Promise<WasmKernelHandle>;
  get(id: string): WasmKernelHandle | undefined;
  totalMemoryBytes(): number;
  dispose(): void;
}

export interface WorkerTaskOptions {
  transfer?: Transferable[];
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface WorkerPoolStats {
  active: number;
  queued: number;
  failed: number;
  fallbackRuns: number;
}

export interface WorkerPool {
  register(id: string, inlineScriptText: string, fallbackHandler?: (payload: unknown) => Promise<unknown>): void;
  run<TReq, TRes>(workerId: string, payload: TReq, opts?: WorkerTaskOptions): Promise<TRes>;
  readonly degradedWorkers: ReadonlyArray<string>;
  stats(): WorkerPoolStats;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// 7. Profiler & DebugInspector Contracts (ARCHITECTURE.md §4.7)
// ---------------------------------------------------------------------------

export type DebugViewId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 17;

export interface CpuFrameTimings {
  collectMs: number | null;
  encodeMs: number | null;
  submitMs: number | null;
  totalMs: number | null;
}

export interface ProfilerSnapshot {
  frameIndex: number;
  cpu: CpuFrameTimings;
  gpuPassMs: Record<string, number> | null;
  vram: ResourceStats | null;
  wasmBytes: number;
}

export interface Profiler {
  beginFrame(index: number): void;
  markCpu(phase: 'collect' | 'encode' | 'submit', ms: number): void;
  snapshot(): ProfilerSnapshot;
  dispose(): void;
}

export interface DebugInspector {
  setView(view: DebugViewId | number): void;
  getView(): DebugViewId | number;
  inspectResource(id: string): any | null;
  listResources(): ReadonlyArray<string>;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Runtime Validators & Factories
// ---------------------------------------------------------------------------

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function isWorldBounds(value: unknown): value is WorldBounds;
export function isFrameSize(value: unknown): value is FrameSize;
export function isResourceKind(kind: unknown): kind is ResourceKind;
export function createEmptyResourceStats(): ResourceStats;
export function createDefaultWeatherState(overrides?: Partial<WeatherState>): WeatherState;
export function createDefaultLensState(overrides?: Partial<LensState>): LensState;
export function validateWeatherState(value: unknown): ValidationResult;
export function validateLensState(value: unknown): ValidationResult;
export function validateSolarProjection(value: unknown): ValidationResult;
export function validateWaterPlaneSpec(value: unknown): ValidationResult;
export function validatePassNode(node: unknown): ValidationResult;
export function validateMaterialDescriptor(desc: unknown): ValidationResult;
export function validateWasmKernelSpec(spec: unknown): ValidationResult;
