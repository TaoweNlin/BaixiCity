import type { EngineDevice, ResourceTracker } from '@arcforge2/gpu';
import type { PassNode, PassContext } from '@arcforge2/render-graph';
import type { WaterPlaneSpec, WorldDataProvider } from '@arcforge2/types';

export interface WaveBand {
  readonly period: number;
  readonly peak: number;
  readonly start: number;
  readonly x: number;
  readonly z: number;
  readonly kx: number;
  readonly kz: number;
  readonly omega: number;
}

export const spectrum: ReadonlyArray<WaveBand>;
export function buildSwellWGSL(bands?: ReadonlyArray<WaveBand>): string;
export const swellWGSL: string;
export function windBands(
  seed: () => number,
  n: number
): { row(y: number): void; X: Float32Array; Z: Float32Array; H: Float32Array };

export interface SurveyDomain {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly pitch: number;
  start?: number;
  span?: number;
}

export interface SurveyLayout {
  domains: Array<SurveyDomain & { start: number; span: number }>;
  head: number;
  cells: number;
  side: number;
  atlasWidth: number;
  records: number;
}

export const DEFAULT_SURVEY_DOMAINS: ReadonlyArray<SurveyDomain>;
export function createSurveyLayout(
  domains?: ReadonlyArray<SurveyDomain>,
  options?: { cells?: number; atlasWidth?: number }
): SurveyLayout;
export const surveyLayout: SurveyLayout;
export function createBedWGSL(layout?: SurveyLayout): string;
export const bedWGSL: string;

export interface HydrographConfig {
  width: number;
  height: number;
  pitch: number;
  left: number;
  top: number;
}

export const DEFAULT_HYDROGRAPH: Readonly<HydrographConfig>;

export interface WaterSurfaceOptions {
  hydrograph?: Partial<HydrographConfig>;
  swellWGSL?: string;
  bedWGSL?: string;
  surveyLayout?: SurveyLayout;
  bathymetryHook?: string;
  tiled?: string;
  lightFunctions?: string;
  vectorTools?: string;
  wgsl?: string;
  coastZ?: number;
  noCache?: boolean;
}

export function createWaterSurfaceWGSL(options?: WaterSurfaceOptions): string;
export const tideSurface: string;
export function selectWater(
  mesh: any,
  material: any,
  options?: WaterSurfaceOptions
): {
  id: string;
  wgsl: string;
  params: number[];
  textures: unknown[];
  transparent: boolean;
  mode: number;
  shade: number;
} | null;

export function createBedSurvey(options?: { layout?: SurveyLayout; label?: string }): {
  add(
    root: any,
    opts?: {
      mode?: 'shore' | 'pier' | 'shelf';
      step?: number;
      water?: number;
      river?: boolean;
      filter?: (o: any) => boolean;
      range?: { start?: number; end?: number; at?: (x: number) => number };
    }
  ): any;
  finish(): any;
  stats: Record<string, any>;
  layout: SurveyLayout;
};
export function createChannelLevelSampler(mesh: any): (x: number) => number;
export function installBedSurvey(
  sources: Array<{
    root: any;
    mode?: string;
    step?: number;
    water?: number;
    river?: boolean;
    filter?: (o: any) => boolean;
    range?: object;
  }>,
  waterMeshes?: any[],
  options?: { layout?: SurveyLayout; label?: string }
): { texture: any; sections: Record<string, any> };

export function mirrorCoordinates(
  stream: Float32Array,
  start: number,
  geometry: any,
  stride?: number,
  kindAttr?: string,
  mirrorKindId?: number
): void;
export function reverseView(panel: WaterPlane, frame: any, mount: { eye: any; target: any; rearView?: boolean }): void;

export function waterSpan(minimum: number, altitude: number, projection: number): [number, number];
export function seesBelow(frame: any): boolean;

export interface PlanarIndirectCommands {
  buffer: GPUBuffer;
  batches: number;
  wordsPerBatch: number;
  instanceWord: number;
  refreshDebug?: (encoder: GPUCommandEncoder) => void;
}
export const planarConsumersWGSL: string;
export function planarMaskWGSL(wordsPerBatch: number, instanceWord: number): string;
export class PlanarConsumers {
  constructor(engineOrDevice: GPUDevice | EngineDevice, options?: {
    resources?: ResourceTracker; scope?: string; wordsPerBatch?: number; instanceWord?: number;
  });
  readonly encoded: number;
  encode(encoder: GPUCommandEncoder, targets: any, commands?: PlanarIndirectCommands | null, timer?: any): boolean;
  dispose(): void;
}

export class WaterPlane {
  device: any;
  uniform: any;
  params: any;
  values: Float32Array;
  opt: Float32Array;
  vp: any;
  view: any;
  planes: Float32Array;
  enabled: boolean;
  rear: boolean;
  w: number;
  h: number;
  activePlaneId: string | null;
  activeElevation: number;
  activeStrength: number;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    options?: { resources?: ResourceTracker | null; scope?: string }
  );
  restore(engineOrDevice?: GPUDevice | EngineDevice): void;
  resize(targets: any, frame: any): void;
  prepare(frame: any, world: WorldDataProvider | ReadonlyArray<WaterPlaneSpec> | { waters?: any[] }): void;
  encode(encoder: any, targets: any, timer?: any, streams?: any): void;
  dispose(): void;
}

export const traceSource: string;
export const tiltedBasis: string;
export function staticWorld(input?: any, options?: { classifyMaterial?: (m: any, col: any) => any }): any;
export function flatten(
  picks: any[],
  holes?: any[],
  fullRotation?: boolean
): { nodes: Float32Array; surfaces: Float32Array; count: number; n: number; holes: number; tilted: number };

export interface RadianceOptions {
  quality?: 'high' | 'medium' | 'low' | 'off';
  enableLow?: boolean;
  followQuality?: boolean;
  pitch?: number;
  span?: number;
  limit?: number;
  slices?: number;
  width?: number;
  groundY?: number | false;
  gain?: number;
  resources?: ResourceTracker | null;
  scope?: string;
  staticWorld?: typeof staticWorld;
  flatten?: typeof flatten;
  sunColumns?: typeof defaultSunColumns;
  solarProjection?: { originXZ?: [number, number]; spanXZ?: [number, number] };
}

export interface RadianceField {
  resize(t: any, frame: any, sky: any): void;
  setWorld(source: any, scene?: any): void;
  update(frame: any, world?: any): void;
  encode(encoder: any, frame: any, targets?: any, timer?: any): boolean;
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  readonly view: any;
  readonly texture: any;
  readonly uniform: any;
  reset(): void;
  stats(): Record<string, any>;
  diagnostics(): Promise<Array<{ type: string; line: number; message: string }>>;
  dispose(): void;
}

export function radianceWGSL(group?: number, binding?: number): string;
export function createRadiance(engineOrDevice: GPUDevice | EngineDevice, options?: RadianceOptions): RadianceField;

export const prefilterWGSL: string;
export function createReflectionShaders(chunks?: {
  viewHeader?: string;
  vectorTools?: string;
  lightFunctions?: string;
  traceSource?: string;
  radianceWGSL?: string | ((group?: number, binding?: number) => string);
}): { prefilter: string; trace: string; composite: string };

export class Gloss {
  d: any;
  bank: { regular: any };
  info: { frames: number; reuses: number; resets: number; bytes: number; history: boolean };
  w: number;
  h: number;
  temporal: boolean;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    bank: { regular: any },
    options?: { wgslChunks?: Record<string, any>; resources?: ResourceTracker | null; scope?: string }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any, f: any, sky: any, enclosure: any): void;
  stats(): { frames: number; reuses: number; resets: number; bytes: number; history: boolean };
  encode(e: any, t: any, f: any, timer?: any): void;
  dispose(): void;
}

export function createWaterPlanePass(
  waterPlane: WaterPlane,
  opts?: {
    id?: string;
    reads?: string[];
    writes?: string[];
    creates?: Record<string, any>;
    sideEffect?: boolean;
    enabled?: (frame: any) => boolean;
    getTargets?: (ctx: PassContext) => any;
    getDepthView?: (ctx: PassContext) => any;
    getStreams?: (ctx: PassContext) => any;
    resizeTargets?: (size: any, device: any) => any;
    prepare?: boolean;
    quality?: string;
    own?: boolean;
  }
): PassNode;

export function createRadiancePass(
  radiance: RadianceField,
  opts?: {
    id?: string;
    reads?: string[];
    writes?: string[];
    creates?: Record<string, any>;
    sideEffect?: boolean;
    enabled?: (frame: any) => boolean;
    getTargets?: (ctx: PassContext) => any;
    update?: boolean;
    own?: boolean;
  }
): PassNode;

export function createReflectionsPass(
  gloss: Gloss,
  opts?: {
    id?: string;
    reads?: string[];
    writes?: string[];
    sideEffect?: boolean;
    enabled?: (frame: any) => boolean;
    getTargets?: (ctx: PassContext) => any;
    own?: boolean;
  }
): PassNode;

export const defaultVectorTools: string;
export const defaultLightFunctions: string;
export function defaultSunColumns(
  textureBinding: number,
  motionBinding: number,
  samplerName?: string,
  projection?: { originXZ?: [number, number]; spanXZ?: [number, number] }
): string;
export const defaultTiled: string;
