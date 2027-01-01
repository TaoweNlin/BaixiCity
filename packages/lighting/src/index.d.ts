import type { PassNode, ResourceTracker, SolarProjectionSpec, WorldDataProvider } from '@arcforge2/types';

export const vectorTools: string;
export const DEFAULT_CLOUD_SHADOW_DOMAIN: Readonly<{ originXZ: [number, number]; spanXZ: [number, number] }>;
export function buildSunColumnsWGSL(
  textureBinding: number,
  motionBinding: number,
  samplerName: string,
  domain?: { originXZ: [number, number]; spanXZ: [number, number] }
): string;
export const defaultFoliageLighting: string;
export const defaultGroundFieldWGSL: string;

export const shadowDomain: string;
export const maxLights: number;
export const tile: number;
export const maxPerTile: number;
export const lightData: string;
export const tiled: string;

export const ltcSize: number;
export function ltcFit(N?: number, samples?: number): Float32Array;
export function makeLTC(device: any, resources?: ResourceTracker | null, scope?: string): any;
export const ltcWGSL: string;
export const aperture: string;

export function indexRegions(geometry: any, cell?: number, coarseAfter?: number): Array<{ start: number; count: number; bounds: any; sphere: any }>;
export function sunBounds(
  sun: { x: number; y: number; z: number },
  cx: number,
  cz: number,
  width: number,
  altitudeCenter?: number,
  depthHalfSpan?: number
): ((sphere: any) => boolean) | null;
export function eachRun(sections: Array<{ start: number; count: number; sphere: any }>, see: (sphere: any) => boolean, emit: (start: number, count: number) => void): void;
export function finishSurface(geometry: any): void;

export function solarRoots(world: any): Set<any>;
export function districtOccluders(
  roots: Iterable<any>,
  opts?: { unit?: number; minFaceArea?: number; minTopY?: number }
): { xyz: Float32Array; ix: Uint32Array; pages: Array<{ sphere: any; start: number; count: number }>; instances: number } | null;

export interface Bounds2D {
  originXZ: [number, number];
  spanXZ: [number, number];
  maxHeight?: number;
}

export const DEFAULT_RELIEF_BOUNDS: Readonly<Required<Bounds2D>>;
export function createSurveySlopeWGSL(bounds?: Bounds2D): string;
export function createUplandLightWGSL(bounds?: Bounds2D): string;
export const surveySlope: string;
export const uplandLight: string;

export interface ResolvedSolarProjection {
  originXZ: [number, number];
  spanXZ: [number, number];
  altitudeTop: number;
  altitudeSpan: number;
  altitudeCenter: number;
  depthRange: number;
  coarseOriginXZ: [number, number];
  coarseMinXZ: [number, number];
  coarseSpanXZ: [number, number];
}

export const DEFAULT_SOLAR_PROJECTION: Readonly<SolarProjectionSpec & { altitudeCenter: number; depthRange: number }>;
export function resolveSolarProjection(spec?: Partial<SolarProjectionSpec & { altitudeCenter?: number; depthRange?: number }>): ResolvedSolarProjection;
export function createSolarCoordinatesWGSL(spec?: Partial<SolarProjectionSpec>): string;
export function createFarShadeWGSL(spec?: Partial<SolarProjectionSpec>, sizes?: readonly number[]): string;
export const coordinates: string;
export const farShade: string;

export class SolarMap {
  projection: ResolvedSolarProjection;
  view: any;
  cacheView: any;
  heightView: any;
  slopeView: any;
  counters: Record<string, any>;
  constructor(
    device: any,
    quality?: 'high' | 'medium' | 'low',
    opts?: {
      projection?: Partial<SolarProjectionSpec & { altitudeCenter?: number; depthRange?: number }>;
      world?: WorldDataProvider;
      resources?: ResourceTracker | null;
      scope?: string;
      sizes?: [number, number];
    }
  );
  bakeDistrict(world: any): void;
  forest(streams: any, forestSource: any): void;
  invalidate(): void;
  encode(encoder: any, streams: any, frame: any, world: any): void;
  dispose(): void;
}

export const DEFAULT_SKY_VIEW_BOUNDS: Readonly<{ originXZ: [number, number]; spanXZ: [number, number] }>;
export function createReliefWGSL(bounds?: { originXZ: [number, number]; spanXZ: [number, number] }): string;
export const reliefWGSL: string;

export const DEFAULT_TRANSFER_BOUNDS: Readonly<{ originXZ: [number, number]; spanXZ: [number, number]; floors: readonly number[] }>;
export const directionTable: Array<[number, number]>;
export function createBakeSkyWGSL(bounds?: { originXZ: [number, number]; spanXZ: [number, number]; floors?: readonly number[] }): string;
export function createSkyTransferWGSL(bounds?: { originXZ: [number, number]; spanXZ: [number, number]; floors?: readonly number[] }): string;
export const bakeSky: string;
export const skyTransferWGSL: string;

export class SkyTransfer {
  view: any;
  width: number;
  height: number;
  row: number;
  blend: number;
  constructor(
    device: any,
    atlas: any,
    sampler: any,
    quality?: 'high' | 'medium' | 'low',
    opts?: {
      bounds?: { originXZ: [number, number]; spanXZ: [number, number]; floors?: readonly number[] };
      resources?: ResourceTracker | null;
      scope?: string;
    }
  );
  encode(encoder: any, frame: any, timer: any, revision: number, busy?: boolean): void;
  stats(): Record<string, any>;
  dispose(): void;
}

export function createSkylineLightWGSL(opts?: { sunColumnsWGSL?: string | null; cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] } }): string;
export const skylineLight: string;

export class ContactLight {
  constructor(
    device: any,
    opts?: {
      maxCapsules?: number;
      footBonePattern?: RegExp;
      getSkeletonPose?: (skeleton: any) => any;
      resources?: ResourceTracker | null;
      scope?: string;
    }
  );
  resize(targets: any, frame: any): void;
  encode(encoder: any, targets: any, frame: any, timer: any, meshes?: any[]): number;
  dispose(): void;
}
export const contactAOShader: string;

export const tileCullingWGSL: string;
export const lightFunctions: string;
export function createDirectLightingWGSL(opts?: {
  foliageLighting?: string;
  groundFieldWGSL?: string;
  sunColumnsWGSL?: string | null;
  solarProjection?: Partial<SolarProjectionSpec>;
  cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] };
  sizes?: readonly number[];
}): string;
export const lighting: string;

export interface LightSummary {
  count: number;
  projectors: number;
  lanterns: number;
  neon: number;
  rectangles: number;
  tailbars: number;
  analyticCones: number;
  dropped: number;
}

export class DirectLight {
  solar: SolarMap;
  transfer: SkyTransfer;
  ltc: any;
  lights: any;
  grid: any;
  summary: LightSummary;
  constructor(
    device: any,
    quality?: 'high' | 'medium' | 'low',
    opts?: {
      resources?: ResourceTracker | null;
      scope?: string;
      world?: WorldDataProvider;
      solarProjection?: Partial<SolarProjectionSpec>;
      foliageLighting?: string | (() => string);
      groundFieldWGSL?: string;
      sunColumnsWGSL?: string | null;
      groundPages?: { view: any; tags: any; encode?: Function; dispose?: Function } | null;
      cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] };
    }
  );
  update(frame: any, world: any, pairs?: any[]): LightSummary;
  resize(targets: any, frame: any, sky: any): void;
  bake(encoder: any, frame: any, timer: any, world: any): void;
  encode(encoder: any, targets: any, timer: any): void;
  dispose(): void;
}

// Irradiance GI subsystem
export interface FlattenedBVH {
  nodes: Float32Array;
  surfaces: Float32Array;
  count: number;
  n: number;
  holes: number;
  tilted: number;
}

export function flatten(picks: any[], holes?: any[], fullRotation?: boolean): FlattenedBVH;
export function staticWorld(input?: any, opts?: { waterMaterialNames?: Set<string>; materialClassifier?: (mat: any, color: any) => any }): {
  list: any[];
  regions: any[];
  anchors: any[];
  local(x: number, y: number, z: number, range: number, limit: number): { picks: any[]; holes: any[]; rejected: number };
};
export const tiltedBasis: string;

export const qualityLevels: Readonly<Record<'high' | 'medium' | 'low', any>>;
export function tuning(options?: Record<string, any>): any;
export function stride(count: number): number;
export class Lattice {
  c: any;
  origin: [number, number, number];
  epoch: number;
  readonly remaining: number;
  constructor(config: any);
  slot(x: number, y: number, z: number): number;
  scroll(x: number, y: number, z: number, reset?: boolean): number;
  batch(changed?: any[], relight?: boolean): number;
}

export const worldStride: number;
export const worldHeader: number;
export const DEFAULT_WORLD_LATTICE_BOUNDS: Readonly<{ originXZ: [number, number]; spanXZ: [number, number] }>;
export class WorldLattice {
  params: Float32Array;
  control: Int32Array;
  count: number;
  capacity: number;
  active: boolean;
  updated: number;
  layers: any[];
  jobs: Int32Array;
  constructor(quality?: 'high' | 'medium' | 'low', bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] });
  update(eye: { x: number; y: number; z: number }, enable: boolean, reset: boolean, refresh?: boolean, relight?: any[]): number;
  stats(): Record<string, any>;
}

export const directions: string;
export const bytesPerProbe: number;
export const irradianceSharedWGSL: string;
export const irradianceGeometryWGSL: string;
export const irradianceLocalLightsWGSL: string;
export function createTraceWGSL(opts?: { sunColumnsWGSL?: string | null; cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] } }): string;
export const irradianceTraceWGSL: string;
export function createRegionalWGSL(bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] }): string;
export const irradianceRegionalWGSL: string;
export function createRegionalTraceWGSL(opts?: {
  bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] };
  solarProjection?: Partial<SolarProjectionSpec>;
  sunColumnsWGSL?: string | null;
  cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] };
  groundCutout?: { west: number; east: number; north: number; south: number } | null;
}): string;
export const irradianceRegionalTraceWGSL: string;
export function createInterpolateWGSL(bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] }): string;
export const irradianceInterpolateWGSL: string;
export function createGatherWGSL(bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] }): string;
export const irradianceGatherWGSL: string;

export interface IrradianceSystem {
  resize(targets: any, frame: any, sky: any): void;
  setWorld(geometry?: any): void;
  update(frame: any, world: any): void;
  encode(encoder: any, frame: any, targets: any, timer: any): void;
  reset(): void;
  stats(): Record<string, any>;
  dispose(): void;
  readonly field: { buffer: any; uniform: any; readonly enabled: boolean };
  readonly worldControl: any;
  readonly world: any;
  readonly view: any;
  readonly texture: any;
}

export function createIrradiance(device: any, options?: Record<string, any>): IrradianceSystem;

// RenderGraph PassNode factories
export function createSolarMapPass(solarMap: SolarMap, opts?: Record<string, any>): PassNode;
export function createShadowCascadePass(opts?: { id?: string; renderCascades?: (ctx: any) => void; enabled?: (frame: any) => boolean; sideEffect?: boolean; reads?: string[]; writes?: string[]; dispose?: () => void }): PassNode;
export function createDirectLightingPass(directLight: DirectLight, opts?: Record<string, any>): PassNode;
export function createIrradiancePass(irradiance: IrradianceSystem, opts?: Record<string, any>): PassNode;
export function createContactShadowPass(contactLight: ContactLight, opts?: Record<string, any>): PassNode;
