export interface BakeMeshInput {
  positions: Float32Array;
  indices?: Uint32Array | Uint16Array;
  normals?: Float32Array;
  uv?: Float32Array;
  cage?: Float32Array;
  tangents?: Float32Array;
  materials?: Uint32Array | Uint16Array | Uint8Array;
  colors?: Float32Array;
}

export interface BakePrepareOptions {
  palette?: Float32Array;
  bias?: number;
  projectionMax?: number;
  aoRadius?: number;
  thicknessMax?: number;
  matchMaterials?: boolean;
}

export interface BakePacket {
  nodes: Uint32Array;
  faces: Uint32Array;
  vertices: Float32Array;
  low: Float32Array;
  triangleCount: number;
  highCount: number;
  depth: number;
  extent: number;
  projectionMax: number;
  aoRadius: number;
  thicknessMax: number;
  bias: number;
  matchMaterials: boolean;
}

export interface ChartLayout {
  size: number;
  chart: number;
  pad: number;
  span: number;
  columns: number;
  capacity: number;
  texels: number;
}

export interface ResourceTrackerLike {
  track<T extends GPUBuffer | GPUTexture | GPUQuerySet>(
    kind: 'buffer' | 'texture' | 'target' | 'bindGroup' | 'pipeline' | 'querySet',
    resource: T,
    bytes: number,
    scope?: string,
    label?: string,
  ): T;
  release(resource: GPUBuffer | GPUTexture | GPUQuerySet): void;
  releaseScope(scope: string): void;
}

export interface EngineDeviceLike {
  device: GPUDevice;
  resources?: ResourceTrackerLike;
  createShaderModule?(label: string, code: string): GPUShaderModule;
}

export interface AssetBakerOptions {
  size?: number;
  chart?: 8 | 16 | 32;
  layers?: number;
  samples?: number;
  samplesPerStep?: number;
  budget?: number;
  seed?: number;
  tracker?: ResourceTrackerLike;
  scope?: string;
}

export interface BakeTicket {
  key: string;
  layer: number;
  chart: number;
  size: number;
  thicknessMax: number;
  params: Float32Array;
  version: number;
  ready: boolean;
  progress: number;
  invalidated: boolean;
  samples?: number;
  seed?: number;
  error?: unknown;
}

export interface AssetBakerStats {
  scheduled: number;
  submitted: number;
  completed: number;
  reused: number;
  adopted: number;
  invalidated: number;
  texels: number;
  sampleTexels: number;
  temporaryBytes: number;
  peakTemporaryBytes: number;
  failed: number;
  active: number;
  queued: number;
  pending: number;
  reserved: number;
  atlasBytes: number;
  disposed: boolean;
  lost: boolean;
}

export interface AssetBaker {
  readonly textures: GPUTexture[];
  readonly views: GPUTextureView[];
  readonly mipCount: number;
  readonly size: number;
  readonly layers: number;
  readonly chart: number;
  readonly budget: number;
  enqueue(key: string, packet: BakePacket, config?: { layer?: number; chart?: number; samples?: number; seed?: number; version?: number }): BakeTicket;
  adopt(key: string, config: { layer?: number; chart?: number; thicknessMax: number; version?: number }): BakeTicket;
  get(key: string): BakeTicket | undefined;
  invalidate(key: string): boolean;
  step(amount?: number, timestampWrites?: GPUComputePassTimestampWrites, frame?: { encoder?: GPUCommandEncoder; after?: Array<() => void> } | null): boolean;
  drain(): Promise<void>;
  stats(): AssetBakerStats;
  dispose(): void;
}

export interface BakePreparerStats {
  simd: boolean;
  count: number;
  workspaceBytes: number;
  memoryBytes: number;
}

export interface BakePreparer {
  prepareBake(low: BakeMeshInput, high?: BakeMeshInput, options?: BakePrepareOptions): BakePacket;
  stats(): BakePreparerStats;
  dispose(): void;
}

export interface WasmKernelSource {
  get?(id: string): { exports: Record<string, unknown>; memory?: WebAssembly.Memory } | undefined;
  exports?: Record<string, unknown>;
  instance?: WebAssembly.Instance;
}

export function chartLayout(size: number, chart: number): ChartLayout;
export function chartVertex(index: number, size: number, chart: number): [number, number];
export const octahedral: string;
export function bakeWGSL(group?: number, firstBinding?: number, sampler?: string): string;

export const bakeJob: string;
export const bakeRecord: string;
export const traceWGSL: string;
export const paddingWGSL: string;
export const mipWGSL: string;
export function mipPixels(layout: ChartLayout, count: number, level: number): number;

export function prepareBake(low: BakeMeshInput, high?: BakeMeshInput, options?: BakePrepareOptions): BakePacket;
export function assembleBake(
  low: BakeMeshInput,
  high: BakeMeshInput,
  options: BakePrepareOptions,
  build: (mesh: unknown) => { nodes: Uint32Array; order: Uint32Array; depth: number },
): BakePacket;
export function createBakePreparer(
  wasmSource: WasmKernelSource | WebAssembly.Module | BufferSource,
): Promise<BakePreparer>;
export function createAssetBaker(
  deviceOrEngine: GPUDevice | EngineDeviceLike,
  options?: AssetBakerOptions,
): AssetBaker;

export type ProfileTableEntry =
  | readonly [number, number, number, number, ...number[]]
  | readonly [number, number]
  | { halfJamb: number; halfSpandrel: number };

export const DEFAULT_FORM_SECTIONS: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>>;
export const DEFAULT_PROFILE_TABLE: ReadonlyArray<readonly [number, number, number, number]>;

export interface BakeSectionsOptions {
  sections?: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>>;
  profileTable?: ReadonlyArray<ProfileTableEntry> | Float32Array;
  width?: number;
  height?: number;
  subsamples?: number;
}

export interface BakedSectionsResult {
  data: Uint8Array;
  width: number;
  height: number;
  sections: number;
  profileCount: number;
  samples: number;
  controls: number;
  scratch: number;
}

export interface FormBakerOptions extends BakeSectionsOptions {
  levels?: number;
  tracker?: ResourceTrackerLike;
  scope?: string;
}

export interface FormBakerBank {
  pending: GPUTexture[];
  bytes?: number;
}

export interface FormBaker {
  readonly view: GPUTextureView;
  readonly profileCount: number;
  dispose(): void;
  stats(): {
    width: number;
    height: number;
    levels: number;
    bytes: number;
    sections: number;
    profileCount: number;
    samples: number;
    controls: number;
    uploadBytes: number;
    peakArrayBytes: number;
    temporaryBytes: number;
    bakeMs: number;
    refs: number;
    stamper: { uploads: number; vertices: number; ms: number; peakArrayBytes: number };
  };
}

export function bakeSections(options?: BakeSectionsOptions): BakedSectionsResult;
export function createFormBaker(
  deviceOrEngine: GPUDevice | EngineDeviceLike,
  bank: FormBakerBank,
  options?: FormBakerOptions,
): FormBaker;
export function stampVehicle(
  stream: Float32Array,
  start: number,
  geometry: { attributes?: Record<string, { count: number; array: ArrayLike<number>; getX?(i: number): number; getY?(i: number): number; getZ?(i: number): number }>; index?: { array: ArrayLike<number> } },
  stride?: number,
  options?: { tagAttribute?: string; isMetal?: (tag: number) => boolean },
): number;
export function formTag(
  object: unknown,
  material: unknown,
  desc: { id?: string; transparent?: boolean; customVertex?: unknown; earth?: boolean; params?: ArrayLike<number> },
  options?: { classify?: (object: unknown, material: unknown, desc: unknown) => number | undefined },
): number;
export function buildFormWGSL(options?: { profileCount?: number; group?: number; binding?: number; sampler?: string }): string;
export const formWGSL: string;
