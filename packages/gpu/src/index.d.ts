export type ResourceKind = 'buffer' | 'texture' | 'target' | 'bindGroup' | 'pipeline' | 'querySet';

export const RESOURCE_KINDS: ReadonlyArray<ResourceKind>;

export interface ResourceBucketStats {
  count: number;
  bytes: number;
}

export interface ResourceBudgetUsage {
  usedBytes: number;
  peakBytes: number;
  budgetBytes: number;
  ratio: number;
  overBudget: boolean;
}

export interface ResourceStats {
  totalCount: number;
  totalBytes: number;
  peakBytes: number;
  budgetBytes: number;
  overBudget: boolean;
  byKind: Record<ResourceKind, ResourceBucketStats>;
  scopes: Record<string, number>;
  leakedOnLastReset: number;
}

export class ResourceTracker {
  setBudget(budgetBytes: number, onExceeded?: ((usage: ResourceBudgetUsage) => void) | null): void;
  budgetUsage(): ResourceBudgetUsage;
  track<T extends object>(kind: ResourceKind, resource: T, bytes?: number, scope?: string, label?: string): T;
  untrack(resource: object): boolean;
  release(resource: object | null | undefined): void;
  releaseScope(scope: string): number;
  countScope(scope?: string): number;
  disposeAll(): number;
  stats(): ResourceStats;
}

export interface FrameTimerSnapshot {
  measured: number;
  dropped: number;
  ms: Record<string, number>;
}

export interface FrameTimerOptions {
  slots?: number;
  maxSamples?: number;
  resources?: ResourceTracker | null;
}

export class FrameTimer {
  readonly available: boolean;
  readonly frames: number;
  readonly queued: number;
  readonly dropped: number;
  enabled: boolean;
  constructor(device: GPUDevice, count?: number, opts?: FrameTimerOptions);
  begin(): void;
  stamp(name: string): GPURenderPassTimestampWrites | GPUComputePassTimestampWrites | undefined;
  finish(encoder: GPUCommandEncoder): (() => void) | undefined;
  snapshot(): FrameTimerSnapshot | null;
  destroy(): void;
}

export interface PipelineCacheStats {
  renderCount: number;
  computeCount: number;
  pendingCount: number;
  hits: number;
  misses: number;
}

export class PipelineCache {
  constructor(device: GPUDevice, resources?: ResourceTracker | null);
  getOrCreateRender(key: string, desc: GPURenderPipelineDescriptor, warm?: boolean): GPURenderPipeline | Promise<GPURenderPipeline>;
  getOrCreateCompute(key: string, desc: GPUComputePipelineDescriptor, warm?: boolean): GPUComputePipeline | Promise<GPUComputePipeline>;
  hasRender(key: string): boolean;
  hasCompute(key: string): boolean;
  stats(): PipelineCacheStats;
  clear(): void;
  dispose(): void;
}

export type RenderProfileId = 'desktop-high' | 'desktop-medium' | 'mobile-high' | 'mobile-low';

export interface RenderProfile {
  readonly id: RenderProfileId;
  readonly isMobile: boolean;
  readonly quality: 'high' | 'medium' | 'low';
  readonly maxDpr: number;
  readonly renderScale: number;
  readonly maxCanvasPixels: number;
  readonly vramBudgetBytes: number;
  readonly shadowMapSize: number;
  readonly shadowCascades: number;
  readonly surfaceLibrarySize: number;
  readonly surfacePagePoolLayers: number;
  readonly bakerSize: number;
  readonly bakerBudget: number;
  readonly skyWidth: number;
  readonly solarMapSize: number;
  readonly maxAnisotropy: number;
  readonly instanceDensityScale: number;
  readonly maxTextureDimension2D: number;
  readonly maxTextureArrayLayers: number;
  readonly maxBufferSize: number;
  readonly maxStorageBuffersInVertexStage: number;
  readonly maxColorAttachmentBytesPerSample: number;
  readonly vertexStorageMode: 'full' | 'single' | 'none';
  readonly useIndirectDraw: boolean;
  readonly compactGBuffer: boolean;
  readonly post: Readonly<{
    taa: boolean;
    bloom: boolean;
    motionBlur: boolean;
    dof: boolean;
    ssgi: boolean;
    gtao: boolean;
    halfResEffects: boolean;
  }>;
  readonly water: Readonly<{
    reflections: 'ssr' | 'planar-half' | 'sky-only';
    caustics: boolean;
    foam: boolean;
  }>;
  readonly reasons: ReadonlyArray<string>;
}

export const PROFILE_IDS: ReadonlyArray<RenderProfileId>;
export const RENDER_PROFILES: Readonly<Record<RenderProfileId, RenderProfile>>;
export function detectEnvironment(env?: Record<string, unknown>): Readonly<Record<string, unknown>>;
export function negotiateProfile(adapter: GPUAdapter | null | undefined, opts?: { profile?: string; readUrlProfile?: boolean; env?: Record<string, unknown> }): RenderProfile;
export function computeCanvasSize(profile: Partial<RenderProfile> | null | undefined, cssWidth: number, cssHeight: number, rawDpr?: number, maxTextureDimension2D?: number): { width: number; height: number; effectiveDpr: number; scaleFactor: number };
export function canUseVertexStorage(deviceOrEngine: unknown, requiredSlots?: number): boolean;

export interface EngineDeviceOptions {
  label?: string;
  measure?: boolean;
  requireIndirectFirstInstance?: boolean;
  minStorageBuffersInVertexStage?: number;
  requireMinStorageBuffers?: boolean;
  allowFallbackAdapter?: boolean;
  optionalFeatures?: ReadonlyArray<string>;
  canvasCopySrc?: boolean;
  profile?: RenderProfileId | 'auto';
  readUrlProfile?: boolean;
  env?: Record<string, unknown>;
  onVramBudgetExceeded?: (usage: ResourceBudgetUsage) => void;
  checkSecureContext?: boolean;
  alpha?: boolean;
  powerPreference?: GPUPowerPreference;
  timerQueryCount?: number;
  errorLimit?: number;
  gpu?: GPU;
  scene?: unknown;
  camera?: unknown;
  options?: Record<string, unknown>;
  onLost?: (info: GPUDeviceLostInfo, generation: number) => void;
  onRestore?: (engine: EngineDevice, generation: number) => void;
  onError?: (message: string) => void;
  onWarning?: (message: string) => void;
}

export interface EngineCapabilities {
  readonly vendor: string;
  readonly architecture: string;
  readonly device: string;
  readonly description: string;
  readonly isMobile: boolean;
  readonly tier: RenderProfileId;
  readonly vertexStorageMode: 'full' | 'single' | 'none';
  readonly supportsFullMaterialPipeline: boolean;
  readonly preferredFormat: GPUTextureFormat;
  readonly enabledFeatures: ReadonlyArray<string>;
  readonly hasTimestampQuery: boolean;
  readonly hasIndirectFirstInstance: boolean;
  readonly hasShaderF16: boolean;
  readonly hasRg11b10ufloatRenderable: boolean;
  readonly hasAstc: boolean;
  readonly hasEtc2: boolean;
  readonly hasBc: boolean;
  readonly hasFloat32Filterable: boolean;
  readonly canvasCopySrc: boolean;
  readonly maxStorageBuffersInVertexStage: number;
  readonly maxTextureDimension2D: number;
  readonly maxTextureArrayLayers: number;
  readonly maxBufferSize: number;
  readonly maxStorageBufferBindingSize: number;
  readonly maxColorAttachments: number;
  readonly maxColorAttachmentBytesPerSample: number;
  readonly maxComputeInvocationsPerWorkgroup: number;
  readonly storageBuffersWarning: boolean;
}

export class EngineDevice {
  readonly device: GPUDevice;
  readonly context: GPUCanvasContext | null;
  readonly format: GPUTextureFormat;
  readonly capabilities: EngineCapabilities;
  readonly profile: RenderProfile;
  readonly vramBudgetBytes: number;
  readonly errors: ReadonlyArray<string>;
  readonly generation: number;
  readonly disposed: boolean;
  readonly resources: ResourceTracker;
  readonly timer: FrameTimer;
  readonly pipelines: PipelineCache;
  scene: unknown;
  camera: unknown;
  options: Record<string, unknown>;

  static create(canvas: HTMLCanvasElement | null, opts?: EngineDeviceOptions): Promise<EngineDevice>;
  clearErrors(): void;
  computeCanvasSize(cssWidth: number, cssHeight: number, rawDpr?: number): { width: number; height: number; effectiveDpr: number; scaleFactor: number };
  createShaderModule(label: string, code: string, opts?: { disableDerivativeUniformity?: boolean }): GPUShaderModule;
  createBuffer(label: string, desc: GPUBufferDescriptor, initialData?: ArrayBufferView, scope?: string): GPUBuffer;
  createTexture(label: string, desc: GPUTextureDescriptor, scope?: string): GPUTexture;
  createRenderPipelineAsyncOrSync(key: string, desc: GPURenderPipelineDescriptor, warm?: boolean): GPURenderPipeline | Promise<GPURenderPipeline>;
  restore(): Promise<void>;
  dispose(): void;
}

export function openDevice(canvas: HTMLCanvasElement | null, opts?: EngineDeviceOptions): Promise<EngineDevice>;

export const GFORMATS: ReadonlyArray<GPUTextureFormat>;
export const COMPACT_GFORMATS: ReadonlyArray<GPUTextureFormat>;
export const GBUFFER_CHANNELS: ReadonlyArray<'base' | 'normal' | 'emission' | 'flow'>;

export interface TargetsOptions {
  resources?: ResourceTracker | null;
  scope?: string;
  profile?: Partial<RenderProfile> | null;
  compact?: boolean;
  halfResIndirect?: boolean;
}

export class Targets {
  readonly w: number;
  readonly h: number;
  readonly bytes: number;
  readonly scope: string;
  readonly compact: boolean;
  readonly halfResIndirect: boolean;
  readonly gbuf: GPUTextureView[];
  readonly base: GPUTextureView;
  readonly normal: GPUTextureView;
  readonly emission: GPUTextureView;
  readonly flow: GPUTextureView | null;
  readonly depth: GPUTextureView;
  readonly direct: GPUTextureView;
  readonly indirect: GPUTextureView;
  readonly main: GPUTextureView;
  constructor(device: GPUDevice, width: number, height: number, opts?: TargetsOptions);
  add(name: string, format: GPUTextureFormat, opts?: TextureOptions, width?: number, height?: number): GPUTextureView;
  dispose(): void;
}

export interface RawTextureDescriptor {
  id?: string | number;
  name?: string;
  version?: number;
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray | Float32Array;
  srgb?: boolean;
  flipY?: boolean;
  generateMipmaps?: boolean;
}

export class TextureBank {
  readonly rep: GPUSampler;
  readonly edge: GPUSampler;
  readonly regular: GPUSampler;
  readonly white: GPUTexture;
  readonly fallback: GPUTextureView;
  readonly bytes: number;
  readonly items: Map<unknown, unknown>;
  constructor(device: GPUDevice, opts?: { resources?: ResourceTracker | null; maxAnisotropy?: number; maxTextureDimension?: number; profile?: Partial<RenderProfile> | null });
  get(map: RawTextureDescriptor | Record<string, unknown> | null | undefined): GPUTextureView;
  prepare(encoder: GPUCommandEncoder): void;
  release(map: unknown): void;
  dispose(): void;
}

export const screenVtx: string;
export function shader(
  device: GPUDevice,
  label: string,
  code: string,
  opts?: { disableDerivativeUniformity?: boolean; onError?: (message: string) => void }
): GPUShaderModule;

export const FORMAT_BYTES_PER_PIXEL: Readonly<Record<string, number>>;
export function estimateTextureBytes(width: number, height: number, format: string, layers?: number, levels?: number): number;
export function fixed(device: GPUDevice, label: string, data: ArrayBufferView, usage: number): GPUBuffer;
export function upload(device: GPUDevice, label: string, size: number, type?: number): GPUBuffer;
export function set(device: GPUDevice, layout: GPUBindGroupLayout, values: ReadonlyArray<unknown>, label?: string): GPUBindGroup;
export function passColor(view: GPUTextureView, clearValue?: [number, number, number, number] | null): GPURenderPassColorAttachment;
export function passDepth(view: GPUTextureView, value?: number | null): GPURenderPassDepthStencilAttachment;
export function dispatch(pass: GPUComputePassEncoder, w: number, h?: number, x?: number, y?: number, z?: number): void;
export function triangle(device: GPUDevice, label: string, code: string, format: GPUTextureFormat, layout?: GPUPipelineLayout | 'auto', opts?: Record<string, unknown>): GPURenderPipeline;
export function kernel(device: GPUDevice, label: string, code: string, entryPoint?: string, layout?: GPUPipelineLayout | 'auto'): GPUComputePipeline;

export interface TextureOptions {
  levels?: number;
  layers?: number;
  store?: boolean;
  render?: boolean;
  upload?: boolean;
  copy?: boolean;
  sample?: boolean;
}
export function tex(device: GPUDevice, label: string, width: number, height: number, format?: GPUTextureFormat, opts?: TextureOptions): GPUTexture;

export const frameFloats: number;
export const materialFloats: number;
export const VIEW_OFFSETS: Readonly<{
  vp: 0;
  invVP: 16;
  prevVP: 32;
  view: 48;
  proj: 64;
  invProj: 80;
  shadow0: 96;
  shadow1: 112;
  shadow2: 128;
  eye: 144;
  sun: 148;
  key: 152;
  sky: 156;
  bounce: 160;
  haze: 164;
  screen: 168;
  clock: 172;
  jitter: 176;
  clip: 180;
  flags: 184;
  post: 188;
  sweep: 192;
  posts: 216;
  weather: 224;
  rainTile: 228;
  lens: 232;
  travel: 236;
  airstream: 240;
  sight: 244;
  optics: 248;
  surfaceFX: 252;
}>;
export const viewHeader: string;
export const surfaceHeader: string;
export const shelterWGSL: string;
export const clipUV: string;
export const unproject: string;

export type Vec3Like = { x: number; y: number; z: number } | ArrayLike<number>;
export type ColorLike = { r: number; g: number; b: number } | Vec3Like;
export type Mat4Like = { toArray(out: Float32Array, offset?: number): Float32Array } | { elements: ArrayLike<number> } | ArrayLike<number>;

export class FrameUniformWriter {
  readonly data: Float32Array;
  readonly buffer: Float32Array;
  readonly byteLength: number;
  constructor(data?: Float32Array);
  setViewMatrices(mats: { vp?: Mat4Like; invVP?: Mat4Like; prevVP?: Mat4Like; view?: Mat4Like; proj?: Mat4Like; invProj?: Mat4Like }): this;
  setShadowCascades(cascades: ReadonlyArray<Mat4Like | null | undefined>): this;
  setEye(position: Vec3Like, airDensity?: number): this;
  setSun(direction: Vec3Like, bloomStrength?: number): this;
  setKeyLight(color: ColorLike, adapt?: number): this;
  setSkyAmbient(color: ColorLike, colorGrade?: number): this;
  setBounceAmbient(color: ColorLike, sharpen?: number): this;
  setHaze(color: ColorLike, density?: number): this;
  setScreen(width: number, height: number): this;
  setClock(seconds: number, night: number, evening: number, frameIndex: number): this;
  setJitter(currX: number, currY: number, prevX: number, prevY: number): this;
  setClip(near: number, far: number, dt: number, historyOk: boolean): this;
  setFlags(wet: number, shadows: boolean, ao: boolean, gi: boolean): this;
  setWetness(wet: number): this;
  setPost(exposure: number, reflections: boolean, bloom: boolean, debug?: number): this;
  clearSweep(): this;
  rotateSweepHistory(): this;
  snapSweepHistory(): this;
  setSweepCapsule(slotIndex: number, x: number, y: number, z: number, radius: number): this;
  getSweepCapsule(slotIndex: number): [number, number, number, number];
  setPosts(values: ArrayLike<number> | null | undefined): this;
  setWeather(rain: number, wet: number, cloud: number, umbrella?: number): this;
  setRainTile(originX: number, originZ: number, shelterHeight: number, covered?: boolean): this;
  clearWeather(): this;
  setLens(values: ArrayLike<number> | null | undefined): this;
  setTravel(blur?: number, run?: number, boost?: number, distortion?: boolean): this;
  setAirstream(pressure?: number, burst?: number, airX?: number, airY?: number): this;
  setSight(values: { toArray(out: Float32Array, offset: number): void } | ArrayLike<number> | null | undefined): this;
  setSurfaceFX(parallax?: boolean, layers?: boolean, localShadows?: boolean): this;
  setOptics(forms?: boolean, transfer?: boolean, virtualGround?: boolean, worldGI?: boolean): this;
  applyCloudDimming(cloudCover: number, opts?: { night?: boolean; evening?: boolean }): this;
}
