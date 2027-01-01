/**
 * @arcforge2/streaming — WebGPU Streaming, Culling, LOD & Virtual Ground/Asset Pages.
 *
 * **Capability honesty notice**:
 * - `SceneStreams`: **已完整实现** — GPU compute frustum/LOD culling, Hi-Z occlusion testing,
 *   Render Bundle reuse, `drawIndexedIndirect` batch planning, and automatic non-indirect
 *   `drawIndexed(..., firstInstance=0)` fallback when `capabilities.hasIndirectFirstInstance === false`.
 * - `GroundPages`: **已完整实现** — 4-LOD toroidal clipmap (128x128 + 2px gutter, 7x7 ring per LOD).
 * - `SurfacePages`: **已完整实现** — 16-layer asset atlas pool (default `layers = 16`),
 *   progressive GPU baker scheduling, LRU eviction, and IndexedDB persistence (`cacheNamespace`).
 * - General arbitrary-texture **Sparse Virtual Texturing (SVT) with GPU Mip Feedback**:
 *   **`未来规划`** (NOT implemented in this package).
 */

import type { EngineDevice, ResourceTracker, WorkerPool } from '@arcforge2/types';

export { CornerRelay, relayWGSL } from '@arcforge2/compiler';

// ---------------------------------------------------------------------------
// LOD / Indirect / Hi-Z WGSL & Helpers
// ---------------------------------------------------------------------------

export const packLOD: string;
export const screenOwnership: string;
export const sampleLOD: string;
export const selectLOD: string;
export const plantLOD: string;
export const instancesWGSL: string;
export const cullWGSL: string;
export const resetBatches: string;
export const groundBake: string;
export const readGround: string;

export interface IndirectBatchLike {
  index: number;
  n: number;
  start: number;
  length: number;
  shadows?: boolean;
  tide?: boolean;
  geo?: {
    count?: number;
    drawRangeOverride?: { start: number; length: number } | null;
  };
}

export interface DirectDrawArgs {
  indexCount: number;
  instanceCount: number;
  firstIndex: number;
  baseVertex: number;
  firstInstance: 0;
}

export function planBatches(groups: IndirectBatchLike[], holes: number[], data: Uint32Array): number;
export function resolveDirectDraw(batch: IndirectBatchLike, isShadow?: boolean, isTide?: boolean): DirectDrawArgs | null;

export interface PyramidMip {
  level: number;
  width: number;
  height: number;
}

export interface PyramidShape {
  width: number;
  height: number;
  levels: number;
  mips: PyramidMip[];
}

export function buildDepthReduceWGSL(initial: boolean): string;
export function computePyramidShape(width: number, height: number): PyramidShape;

export interface DepthRangeOptions {
  tracker?: ResourceTracker | null;
  scope?: string;
}

export class DepthRange {
  readonly shape: PyramidShape | null;
  readonly disposed: boolean;
  constructor(deviceOrEngine: GPUDevice | EngineDevice, options?: DepthRangeOptions);
  resize(targets: { w: number; h: number; depth: GPUTextureView; add?: Function; rangeTex?: GPUTexture; range?: GPUTextureView }): PyramidShape;
  encode(encoder: GPUCommandEncoder, targets?: unknown, timer?: { stamp?(name: string): unknown } | null): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Scene Traversal & GPU-driven SceneStreams
// ---------------------------------------------------------------------------

export function fixedInstances(group: any): void;
export function sealDrawPage<T extends object>(group:T):T;
export function unsealDrawPage<T extends object>(group:T):T;
export const pagedCullWGSL: string;
export function residentPalette(skeleton: any, pose: any): void;
export interface ArrivalCell<T=any> {
  x:number; z:number; radius:number; base:number; high:number; mid:number; advance?:number;
  reach?:number; versions:(T|null|undefined)[]; run?:unknown; make:(level:number)=>T;
}
export type ArrivalVariant<C extends ArrivalCell=ArrivalCell> = {cell:C;level:number;edge:number;gap:number};
export function planArrival<C extends ArrivalCell>(cells:Iterable<C>,eye:{x:number;z:number},options?:{
  travel?:number;scale?:number;lead?:number;margin?:number;accept?:(cell:C)=>boolean
}):ArrivalVariant<C>[];
export function primeArrival<C extends ArrivalCell>(plan:readonly ArrivalVariant<C>[],options?:{
  build?:(cell:C,level:number)=>ReturnType<C['make']>;prime?:(value:ReturnType<C['make']>,item:ArrivalVariant<C>)=>void;
  admit?:(item:ArrivalVariant<C>)=>boolean;signal?:AbortSignal;limit?:number;clock?:()=>number;
  sliceMs?:number;yieldMain?:()=>Promise<unknown>
}):Promise<{planned:number;completed:number;peak:number;ms:number;cancelled:boolean}>;
export function prefetchGeometry(streams:SceneStreams,roots:Iterable<any>,options?:{
  maxBytes?:number; maxInstances?:number; sliceMs?:number;
  signal?:AbortSignal;yieldMain?:()=>Promise<void>
}):Promise<{geometries:number;vertices:number;instances:number;bytes:number;candidates:number;cancelled:boolean;ms:number}>;
export function createDrawVisitor(options?:{ joints?:string; resident?:string; pose?:string }):typeof visitFrame;
export function visitFrame(scene: any, camera: any, accept: (node: any) => void, deferCrowd?: boolean, batch?: (children:any[], group:any) => void): void;
export function disposeObjectTree(root: any): void;

export const geometryFormat: Readonly<Record<0 | 1 | 4, readonly unknown[]>>;
export function metadata(geometry: any): 0 | 1 | 4;
export function blockSize(count: number): number;

export interface SceneStreamsOptions {
  bench?: boolean;
  indirect?: boolean;
  tracker?: ResourceTracker | null;
  scope?: string;
  visitFrame?: typeof visitFrame;
  onBeforeCollect?: (scene: any, frame: any) => void;
  bundleLabel?: string;
  /** Initial counts in elements. No quality or visibility limits. */
  reserve?:{instances?:number;visibleSlots?:number;batches?:number;transforms?:number};
  residentPages?: boolean;
  validatePages?: boolean;
  residentFrames?:number;
  packetMasks?:boolean;
  indexRanges?:boolean;
  multiDraw?:boolean;
}

export class SceneStreams {
  readonly useIndirect: boolean;
  readonly drawPath: 'indirect' | 'direct';
  readonly disposed: boolean;
  bundleEpoch: number;
  assets: SurfacePages | null;
  debug: boolean;
  constructor(
    deviceOrEngine: GPUDevice | EngineDevice,
    pack: any,
    materials: any,
    actor: any,
    layout: GPUBindGroupLayout,
    optionsOrBench?: boolean | SceneStreamsOptions,
  );
  resources(geometry: any): any;
  release(item: any): void;
  register(object: any, count: number): any;
  collect(scene: any, frame: any, targets: any): void;
  configure(frame: any): void;
  encode(encoder: GPUCommandEncoder, timer?: { stamp?(name: string): unknown } | null): void;
  planarCommands(): { buffer: GPUBuffer; batches: number; wordsPerBatch: 25; instanceWord: 21; refreshDebug(encoder:GPUCommandEncoder):void } | null;
  sample(): void;
  draw(pass: any, which: 'opaque' | 'shadow' | 'tide' | 'shell' | 'clear', layer?: number): void;
  record(pass: any, which: 'opaque' | 'shadow' | 'tide' | 'shell' | 'clear', layer?: number, groups?: any[]): void;
  stats(): Record<string, any>;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// GroundPages — 4-LOD Toroidal Ground Clipmap
// ---------------------------------------------------------------------------

export const groundLayout: Readonly<{
  size: number;
  pad: number;
  side: number;
  levels: number;
  span: number;
  burst: number;
  blockers: number;
}>;
export const groundPageBytes: number;
export function pageAt(x: number, z: number, lod: number): number;
export function tileWorld(x: number, z: number, lod: number): [number, number, number];

export interface FlattenedBvh {
  nodes: Float32Array;
  surfaces: Float32Array;
  count: number;
  n: number;
  holes: number;
  tilted: number;
}

export function flattenBvh(picks: any[], holes?: any[], fullRotation?: boolean): FlattenedBvh;

export interface GroundJob {
  x: number;
  z: number;
  lod: number;
  slot: number;
  rank: number;
}

export class PageRing {
  readonly slots: Array<GroundJob | null>;
  readonly table: Float32Array;
  readonly queue: GroundJob[];
  active: number;
  launches: number;
  recycles: number;
  resets: number;
  frame: number;
  date: number;
  speed: number;
  constructor();
  reset(): void;
  predict(x: number, y: number, z: number, dt: number, dx: number, dz: number): void;
  next(batchSize: number): GroundJob[];
}

export interface GroundPagesOptions {
  tracker?: ResourceTracker | null;
  scope?: string;
  flatten?: (picks: any[]) => FlattenedBvh;
  queryLocal?: (world: any, cx: number, cy: number, cz: number, radius: number, limit: number) => { picks: any[] };
}

/**
 * **4-LOD toroidal clipmap** for procedural ground micro-relief and directional
 * contact AO. Does NOT implement general arbitrary-texture SVT (`未来规划`).
 */
export class GroundPages {
  readonly ring: PageRing;
  readonly texture: GPUTexture | null;
  readonly view: GPUTextureView | null;
  readonly tags: GPUBuffer | null;
  readonly disposed: boolean;
  constructor(deviceOrEngine: GPUDevice | EngineDevice, options?: GroundPagesOptions);
  geometry(world: any, job: GroundJob): FlattenedBvh | null;
  encode(encoder: GPUCommandEncoder, frame: any, timer: any, world: any, sky: any, busy?: boolean): void;
  stats(): Record<string, any>;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Generic SectorStreamer (Frustum + Distance + Hysteresis LOD)
// ---------------------------------------------------------------------------

export interface BandSpan {
  word: number;
  flags: number;
}

export const fitUnit: (x: number) => number;
export function reveal(t: number): number;
export function setBand(out: BandSpan, start: number, end: number, far?: boolean, tree?: boolean): BandSpan;
export function band(start: number, end: number, far?: boolean, tree?: boolean): BandSpan;
export function handoff(root: any, weight: number, cap?: number): void;
export function lotBand(span: BandSpan, remaining: number, centre: number): BandSpan;
export function occupy(root: any, span: BandSpan): void;
export function edgePad(range: number, seed: number): number;
export function radial(root: any, x: number, z: number, range: number, blend?: number): (ax: number, az: number, minDistance?: number) => boolean;
export function finishSteps<T>(iterator: Generator<unknown, T, unknown>): T;
export function staged<T>(steps: (level: number) => Generator<unknown, T, unknown>): ((level: number) => T) & { steps: typeof steps };

export class Approach {
  readonly stats: { started: number; completed: number; resumed: number; dropped: number; pending: number; ms: number; maxStep: number };
  constructor();
  begin(dx: number, dz: number, dt: number, cut: boolean, low: boolean): void;
  consider(cell: any, level: number, x: number, z: number, distance: number, threshold: number): void;
  drop(cell: any): void;
  clear(): void;
  demand(cell: any, level: number): any;
  tick(serial: number, busy: boolean): void;
}

export interface SectorDescriptor {
  id: string;
  x: number;
  y?: number;
  z: number;
  radius?: number;
  reach?: number;
  high?: number;
  mid?: number;
  base?: number;
  make?: ((level: number) => any) & { steps?: (level: number) => Generator<any, any, any> };
  object?: any;
  run?: (active: any, dt: number, clock: number, viewer: any, night: number, distance: number) => void;
  evict?: boolean;
  skyline?: boolean;
  solar?: boolean;
}

export interface SectorStreamerOptions {
  hysteresisNear?: number;
  hysteresisMid?: number;
  evictAfterFrames?: number;
  evictMargin?: number;
  disposeObject?: (root: any) => void;
}

export class SectorStreamer {
  readonly approach: Approach;
  readonly cells: any[];
  readonly stats: Record<string, any>;
  constructor(scene: any, options?: SectorStreamerOptions);
  add(desc: SectorDescriptor): any;
  static(object: any, opts: Partial<SectorDescriptor> & { x: number; z: number }): any;
  rebuild(): void;
  activate(cell: any, level: number): void;
  prepare(camera: any, viewer: { x: number; z: number }, pack?: any, quality?: 'high' | 'medium' | 'low'): Record<string, any>;
  update(dt: number, clock: number, viewer: any, night: number): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// SurfacePages — 16-Layer Asset Atlas Pool (NOT arbitrary-texture SVT)
// ---------------------------------------------------------------------------

export const DEFAULT_CACHE_NAMESPACE: 'arcforge2.surface-pages.1';
export const revision: string;
export const assetKinds: Readonly<Record<string, { rank: number; radius: number; reach: number; cage: number; error: number; offset: number }>>;

export function assetKind(g: any, o: any, m: any, classify?: ((g: any, o: any, m: any) => string) | null): string;
export function snapshot(g: any, kind: string): any;
export function materializeSource(snap: any): any;
export function captureSource(g: any, kind: string, existing?: any): any;
export function sourceBuffers(source: any): ArrayBuffer[];
export function buildIndices(original: ArrayLike<number> | null | undefined, packet: any): Uint16Array | Uint32Array;
export function rolledCap(steps?: number): { positions: Float32Array; normals: Float32Array; indices: Uint32Array; materials: Uint32Array };
export function combineLevels(data: any, source: any, size?: number): { low: any; draw: any };
export function compilePart(compiler: any, packet: any, size?: number): any;
export function completeAssembly(compiler: any, packet: any, bake: any, needsRays: boolean): any;

export interface ActiveAreaResult {
  series: Array<{ plane: number; mip: number; width: number; height: number; offset: number; bytesPerRow: number }>;
  bytes: number;
}
export function activeArea(size: number, chart: number, charts: number): ActiveAreaResult;
export function assetKey(packet: any, settings: any): Promise<string>;
export function encodePage(data: Uint8Array): Promise<{ bytes: Uint8Array; checksum: string; stamp: number; revision: string; length: number }>;
export function decodePage(row: any, size?: number): Promise<Uint8Array | undefined>;

export interface PageCacheOptions {
  enabled?: boolean;
  cacheNamespace?: string;
  indexedDB?: IDBFactory;
}

export class PageCache {
  readonly namespace: string;
  used: number;
  hits: number;
  saved: number;
  reads: number;
  corrupt: number;
  failures: number;
  constructor(optionsOrEnabled?: boolean | PageCacheOptions);
  read(key: string, expected?: number): Promise<Uint8Array | undefined>;
  write(key: string, source: Uint8Array): Promise<void>;
  stats(): Promise<{ namespace: string; enabled: boolean; reads: number; hits: number; saved: number; stored: number; invalid: number; failed: number }>;
  close(): Promise<void>;
}

export function encodeBundle(key: string, pixels: Uint8Array, geometry: any): Uint8Array;
export function unpackBundle(key: string, source: any, size: number, buffer: Uint8Array): any;

export class AssetFocus {
  serial: number;
  speed: number;
  cut: boolean;
  constructor();
  begin(frame: any): void;
  bound(o: any): number;
  touch(entry: any, o: any): void;
}
export function chooseRange(ranges: Array<{ error: number; offset: number }>, pixels: number, previous?: number): number;
export function pickVictim(entries: Iterable<any>, serial: number, incoming: number): any | null;
export function pageGain(t: number): number;

export function installPages(device: GPUDevice, baker: any, layer: number, chart: number, faces: number, data: Uint8Array): number;
export function storePages(device: GPUDevice, baker: any, layer: number, chart: number, faces: number): Promise<Uint8Array>;
export function handleCompileRequest(data: any, transferOut?: Transferable[] | null): Promise<any>;

export interface SurfacePagesOptions {
  layers?: number;
  size?: number;
  samples?: number;
  seed?: number;
  persist?: boolean;
  cacheNamespace?: string;
  geometryBytes?: number;
  library?: { views: GPUTextureView[]; stats?: () => any; dispose?: () => void };
  workerPool?: WorkerPool;
  workerScript?: string;
  workerFallback?: (payload: any) => Promise<any>;
  meshCompilerWasm?: BufferSource;
  bakeTreeWasm?: BufferSource;
  classify?: (g: any, o: any, m: any) => string;
  tracker?: ResourceTracker | null;
  scope?: string;
}

/**
 * **16-layer asset atlas pool** (default `layers = 16`) with progressive GPU
 * baking, LRU eviction, and configurable IndexedDB `cacheNamespace`.
 *
 * General arbitrary-texture **Sparse Virtual Texturing (SVT) with GPU Mip
 * Feedback** is **`未来规划`** and is NOT implemented here.
 */
export class SurfacePages {
  readonly settings: {
    size: number;
    samples: number;
    seed: number;
    layers: number;
    persist: boolean;
    cacheNamespace: string;
    engine: number;
  };
  readonly owners: Array<any | null>;
  readonly neutral: GPUBindGroup | null;
  readonly done: boolean;
  constructor(deviceOrEngine: GPUDevice | EngineDevice, layout: GPUBindGroupLayout, streams: any, options?: SurfacePagesOptions);
  registerWorker(scriptText: string, fallbackHandler?: ((payload: any) => Promise<any>) | null): void;
  add(source: any, object: any, material: any): void;
  record(encoder: GPUCommandEncoder): void;
  submitted(): void;
  begin(frame: any): void;
  touch(entry: any, object: any): void;
  submit(entry: any): void;
  failure(entry: any, error: unknown): void;
  retire(entry: any): void;
  remove(source: any): void;
  invalidate(source: any): void;
  select(): void;
  receive(entry: any, serial: number, timer?: any): void;
  persist(page: any): void;
  flush(): Promise<Record<string, any>>;
  update(frame: any): void;
  stats(): Record<string, any>;
  dispose(): void;
}
