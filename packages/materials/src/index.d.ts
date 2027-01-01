import type {
  DisposalFn,
  MaterialDescriptor,
  MaterialMatchContext,
  MaterialPlugin,
  MaterialRegistry as MaterialRegistryContract,
  PassNode,
} from '@arcforge2/types';
import type { ResourceTracker, TextureBank } from '@arcforge2/gpu';
import type { FormBakerOptions } from '@arcforge2/baker';

export interface ProceduralRecipe {
  readonly id: number;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly h: number;
  readonly warp: number;
}

export const recipes: ReadonlyArray<ProceduralRecipe>;
export function recipeId(name: string): number;
export const metricWGSL: string;
export const buildCode: string;
export const filterCode: string;
export function surfaceWGSL(group?: number, firstBinding?: number, sampler?: string, surfaceFx?: boolean): string;
export function intersectHeightWGSL(prefix: string): string;
export const finishProfiles: ReadonlyArray<ReadonlyArray<number>>;

export interface SurfaceLibraryOptions {
  size?: number;
  seed?: number;
  relief?: number;
  wear?: number;
  contrast?: number;
  tracker?: ResourceTracker | null;
  scope?: string;
}

export interface SurfaceLibraryStats {
  size: number;
  seed: number;
  count: number;
  levels: number;
  bytes: number;
  relief: number;
  wear: number;
  contrast: number;
  channels: number;
  format: string;
  dispatches: number;
  disposed: boolean;
}

export interface SurfaceLibrary {
  readonly textures: GPUTexture[];
  readonly views: GPUTextureView[];
  stats(): SurfaceLibraryStats;
  dispose(): void;
}

export function createSurfaceLibrary(
  deviceOrEngine: GPUDevice | { device: GPUDevice; resources?: ResourceTracker },
  options?: SurfaceLibraryOptions,
): SurfaceLibrary;

export const WGSL_HOOK_SLOTS: ReadonlyArray<string>;

export interface WgslChunkSegment {
  name: string;
  source: string;
  startLine: number;
  endLine: number;
}

export interface WgslAssemblyResult {
  code: string;
  chunks: string[];
  missing: string[];
  usedDefaults: string[];
  sourceMap: WgslChunkSegment[];
  resolveLine(line: number): { name: string; source: string; localLine: number } | null;
}

export class WgslAssembler {
  constructor(options?: { installDefaultHooks?: boolean });
  registerChunk(name: string, wgsl: string, meta?: { deps?: ReadonlyArray<string>; source?: string }): this;
  unregisterChunk(name: string): boolean;
  hasChunk(name: string): boolean;
  getChunk(name: string, opts?: { includeDefault?: boolean }): string | undefined;
  setDefaultHook(slot: string, wgsl: string): this;
  listChunks(): string[];
  listHooks(): string[];
  resolveHook(
    slot: string,
    opts?: { strict?: boolean; overrides?: Record<string, string> },
  ): { code: string; source: string; isDefault: boolean };
  assemble(
    chunkNames: ReadonlyArray<string>,
    opts?: {
      body?: string;
      bodySource?: string;
      strict?: boolean;
      overrides?: Record<string, string>;
    },
  ): WgslAssemblyResult;
  expandHooks(
    template: string,
    opts?: { strict?: boolean; overrides?: Record<string, string> },
  ): { code: string; usedDefaults: string[]; missing: string[] };
  clear(): void;
}

export function createWgslAssembler(options?: { installDefaultHooks?: boolean }): WgslAssembler;

export class MaterialRegistry implements MaterialRegistryContract {
  readonly assembler: WgslAssembler;
  constructor(options?: { assembler?: WgslAssembler; includeStandard?: boolean });
  register(plugin: MaterialPlugin): DisposalFn;
  registerFamily(
    id: string,
    match: MaterialPlugin['match'],
    opts?: {
      priority?: number;
      wgslChunks?: Record<string, string>;
      onBind?: MaterialPlugin['onBind'];
      dispose?: () => void;
    },
  ): DisposalFn;
  registerMatcher(id: string, priority: number, matcherFn: MaterialPlugin['match']): DisposalFn;
  unregister(pluginId: string): boolean;
  registerChunk(name: string, wgsl: string, meta?: { deps?: ReadonlyArray<string>; source?: string }): void;
  getChunk(name: string): string | undefined;
  list(): Array<{ id: string; priority: number; chunks: string[] }>;
  resolve(object: unknown, material: unknown, context?: MaterialMatchContext): MaterialDescriptor;
  clear(opts?: { keepStandard?: boolean }): void;
  dispose(): void;
}

export function createMaterialRegistry(options?: { assembler?: WgslAssembler; includeStandard?: boolean }): MaterialRegistry;

export const GFORMATS: ReadonlyArray<GPUTextureFormat>;
export const alphaBlend: GPUBlendState;
export const addBlend: GPUBlendState;
export const standardWGSL: string;
export const neonWGSL: string;
export const walkGlassWGSL: string;
export function resolveBasicMaterial(material: unknown): MaterialDescriptor;
export function createStandardPlugin(): MaterialPlugin;

export const vectorTools: string;
export const geometryFormat: Readonly<Record<0 | 1 | 4, GPUVertexBufferLayout[]>>;
export function metadata(geometry: unknown): 0 | 1 | 4;
export function assembleWorldProgram(
  assembler: WgslAssembler | undefined,
  meta: 0 | 1 | 4,
  detail?: boolean,
  opts?: { strict?: boolean; overrides?: Record<string, string> },
): string;
export function assembleGBufferOutput(
  assembler: WgslAssembler | undefined,
  detail?: boolean,
  opts?: { strict?: boolean; overrides?: Record<string, string> },
): string;
export function assembleClearOutput(
  assembler: WgslAssembler | undefined,
  opts?: { strict?: boolean; overrides?: Record<string, string> },
): string;
export const tideOutput: string;
export const worldWGSL: Readonly<Record<0 | 1 | 4, string>>;
export const detailedWorld: Readonly<Record<0 | 1 | 4, string>>;
export const gbufferOutput: string;
export const detailedGBuffer: string;
export const clearOutput: string;

export function surfaceRecipe(
  desc: MaterialDescriptor & { earth?: boolean },
  material: unknown,
  extraRecipeMap?: Record<string, string>,
): number;
export const detailBindings: string;
export const detailVertex: string;
export const detailFinish: string;

export const packLOD: string;
export const screenOwnership: string;
export const sampleLOD: string;
export const selectLOD: string;
export const plantLOD: string;
export const weathering: string;

export const stoneCells: number;
export const aggregatePitch: Readonly<{ coarse: number; fine: number }>;
export const roadRepeat: Readonly<{ coarse: number; fine: number }>;
export const ringOffsets: ReadonlyArray<number>;
export const treadHalfGauge: number;
export const matterWGSL: string;

export interface MaterialLayouts {
  world: GPUBindGroupLayout;
  material: GPUBindGroupLayout;
  clear: GPUBindGroupLayout;
  detail: GPUBindGroupLayout;
  opaqueLayout: GPUPipelineLayout;
  clearLayout: GPUPipelineLayout;
  detailedLayout: GPUPipelineLayout;
}

export function createMaterialLayouts(device: GPUDevice): MaterialLayouts;
export { createMaterialLayouts as layouts };

export interface MaterialsOptions {
  registry?: MaterialRegistry;
  product?: boolean;
  detail?: boolean;
  rocks?: { views?: any[]; soil?: any[]; crownView?: any; dispose?: () => void } | null;
  sward?: any;
  undergrowthTexture?: any;
  facadeTableData?: Float32Array | (() => Float32Array);
  formOptions?: FormBakerOptions;
  tracker?: ResourceTracker | null;
  scope?: string;
  strictHooks?: boolean;
}

export class Materials {
  readonly d: GPUDevice;
  readonly bank: TextureBank;
  readonly layout: MaterialLayouts;
  readonly registry: MaterialRegistry;
  readonly disposed: boolean;
  readonly generation: number;
  constructor(
    deviceOrEngine: GPUDevice | { device: GPUDevice; resources?: ResourceTracker; generation?: number },
    bank: TextureBank,
    layout: MaterialLayouts,
    options?: MaterialsOptions,
  );
  pipeline(key: string, build: () => GPURenderPipelineDescriptor): { order: number; pipe: GPURenderPipeline | null; failure?: string };
  make(desc: MaterialDescriptor, material: unknown, culled: GPUCullMode, clear: boolean, channels: 0 | 1 | 4): Record<string, any>;
  prime(root: unknown, mirror?: boolean): void;
  ready(): Promise<void>;
  resolve(object: unknown, material: unknown): Record<string, any>;
  prepare(tide?: unknown): void;
  recreate(nextDevice: GPUDevice, nextLayout: MaterialLayouts, nextBank: TextureBank, nextFacadeTableData?: Float32Array): void;
  disposeResourcesOnly(): void;
  dispose(): void;
}

// Opt-in decoupled plugins
export function createArchPlugins(options?: Record<string, any>): MaterialPlugin[];
export function createMetroPlugin(options?: Record<string, any>): MaterialPlugin;
export function createTowerPlugin(options?: Record<string, any>): MaterialPlugin;
export function createEnamelPlugin(options?: Record<string, any>): MaterialPlugin;
export function createPavementPlugin(options?: Record<string, any>): MaterialPlugin;
export function createMineralPlugin(options?: Record<string, any>): MaterialPlugin;
export class MineralBank {
  readonly views: GPUTextureView[];
  readonly soil: GPUTextureView[];
  readonly crownView: GPUTextureView;
  constructor(device: GPUDevice, bank: TextureBank, size?: number, tracker?: ResourceTracker | null);
  dispose(): void;
}
export function curtainData(options?: Record<string, any>): Float32Array;

export function createCharacterRenderer(deviceOrEngine: any, options?: Record<string, any>): any;
export function createCharacterPass(options?: Record<string, any>): PassNode;
export function createCharacterMaterialPlugin(options?: Record<string, any>): MaterialPlugin;

export function createFoliagePlugin(options?: Record<string, any>): MaterialPlugin;
export function createEcologyPlugin(options?: Record<string, any>): MaterialPlugin;
export function createFountainPlugin(options?: Record<string, any>): MaterialPlugin;
export function createLandPlugin(options?: Record<string, any>): MaterialPlugin;
export function createVehiclePlugin(options?: Record<string, any>): MaterialPlugin;
