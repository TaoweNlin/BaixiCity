import type { PassNode, ResourceTracker, SolarProjectionSpec, WeatherState } from '@arcforge2/types';

export const alphaBlend: Readonly<{
  color: { srcFactor: string; dstFactor: string };
  alpha: { srcFactor: string; dstFactor: string };
}>;
export const vectorTools: string;
export const defaultPhotometryWGSL: string;
export const defaultShadowDomainWGSL: string;
export function buildDefaultSolarCoordsWGSL(projection?: Partial<SolarProjectionSpec>): string;

export interface LightingGrade {
  readonly index: number;
  readonly sun: readonly [number, number, number];
  readonly fog: readonly [number, number, number];
  readonly density: number;
  readonly ambientSky: readonly [number, number, number];
  readonly ambientBounce: readonly [number, number, number];
  readonly ambientIntensity: number;
  readonly keyColor: readonly [number, number, number];
  readonly keyIntensity: number;
  readonly rimColor: readonly [number, number, number];
  readonly rimIntensity: number;
  readonly environmentIntensity: number;
}

export interface SolarState {
  grade: 'day' | 'dusk' | 'night';
  sunDir: [number, number, number];
  sunElevation: number;
  sunColor: [number, number, number];
  sunIntensity: number;
  fogColor: [number, number, number];
  fogDensity: number;
  ambientSky: [number, number, number];
  ambientBounce: [number, number, number];
  ambientIntensity: number;
  rimColor: [number, number, number];
  rimIntensity: number;
  environmentIntensity: number;
  evening: number;
  night: number;
}

export const DEFAULT_WEATHER_PRESETS: Readonly<Record<'clear' | 'overcast' | 'drizzle' | 'storm', Readonly<WeatherState>>>;
export const DEFAULT_LIGHTING_GRADES: Readonly<Record<'day' | 'dusk' | 'night', LightingGrade>>;
export function gradeOf(mode: unknown): 'day' | 'dusk' | 'night';

export class WeatherController {
  timeOfDay: number;
  cycleSpeed: number;
  grades: Record<'day' | 'dusk' | 'night', LightingGrade>;
  constructor(options?: {
    timeOfDay?: number;
    cycleSpeed?: number;
    preset?: 'clear' | 'overcast' | 'drizzle' | 'storm';
    weather?: Partial<WeatherState>;
    grades?: Record<'day' | 'dusk' | 'night', LightingGrade>;
    wetnessDryRate?: number;
    wetnessSoakRate?: number;
    latitudeRad?: number;
    azimuthOffsetRad?: number;
  });
  setWeather(spec: string | Partial<WeatherState>, opts?: { instant?: boolean; transitionRate?: number }): this;
  setGrade(mode: 'day' | 'dusk' | 'gold' | 'night' | number | boolean | null): this;
  setTimeOfDay(hours: number): this;
  update(dt?: number): WeatherState;
  getWeatherState(): WeatherState;
  getSolarState(): SolarState;
  applyToFrame(frame: Record<string, any>): { solar: SolarState; weather: WeatherState };
}

export const DEFAULT_CLOUD_DOMAIN: Readonly<{ originXZ: [number, number]; spanXZ: [number, number] }>;
export function createSunColumnsWGSL(
  textureBinding: number,
  motionBinding: number,
  samplerName: string,
  domain?: { originXZ: [number, number]; spanXZ: [number, number] }
): string;
export function sunColumns(
  textureBinding: number,
  motionBinding: number,
  samplerName: string,
  domain?: { originXZ: [number, number]; spanXZ: [number, number] }
): string;
export const conesWGSL: string;

export const atmosphereCommonWGSL: string;
export const transmittance: string;
export const skyView: string;
export const cloudAtlas: string;
export function stormCells(): Float32Array;
export const banks: string;
export const noiseVolume: string;
export const cloudLayer: string;
export const DEFAULT_CLOUD_SHADOW_BOUNDS: Readonly<{ originXZ: [number, number]; spanXZ: [number, number] }>;
export function createSunlightMapWGSL(bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] }): string;
export function createCloudFilterWGSL(bounds?: { originXZ?: [number, number]; spanXZ?: [number, number] }): string;
export const sunlightMap: string;
export const cloudFilter: string;
export const resolve: string;
export const seedLight: string;
export const probe: string;

export interface SkySystem {
  encode(encoder: any, frame?: Record<string, any>): boolean;
  dispose(): void;
  stats(): Record<string, any>;
  setWeather(changes?: { coverage?: number; cloudCover?: number; windSpeed?: number; exposure?: number; iblLimit?: number }): void;
  invalidate(): void;
  readonly texture: any;
  readonly view: any;
  readonly irradiance: any;
  readonly irradianceView: any;
  readonly sunView: any;
  readonly cloudMotion: any;
  readonly sampler: any;
  readonly maxMip: number;
  readonly width: number;
  readonly height: number;
  diagnostics(): Promise<Array<{ type: string; message: string; line: number; column: number }>>;
}

export function createSky(
  device: any,
  options?: {
    quality?: 'high' | 'medium' | 'low';
    width?: number;
    maxMip?: number;
    irradianceWidth?: number;
    cloudWidth?: number;
    label?: string;
    coverage?: number;
    windSpeed?: number;
    exposure?: number;
    iblLimit?: number;
    sunRadius?: number;
    updateScale?: number;
    animate?: boolean;
    splitPasses?: boolean;
    /** Tighter conservative bounds, default on for 4096-wide clouds. */
    tightCloudBounds?: boolean;
    /** Interleave the independent sun and ambient visibility samples. */
    pairedSkyLight?: boolean;
    /** Branchless atlas channel selection with the original border value. */
    gatherSkyAtlas?: boolean;
    cloudBounds?: { originXZ: [number, number]; spanXZ: [number, number] };
    resources?: ResourceTracker | null;
    scope?: string;
  }
): SkySystem;

export function createAirVolumeWGSL(opts?: Record<string, any>): string;
export function createAirResolveWGSL(opts?: Record<string, any>): string;

export class Air {
  volume: any;
  w: number;
  h: number;
  slices: number;
  bytes: number;
  constructor(
    device: any,
    bank: { regular: any },
    opts?: {
      resources?: ResourceTracker | null;
      scope?: string;
      solarProjection?: Partial<SolarProjectionSpec>;
      cloudDomain?: { originXZ: [number, number]; spanXZ: [number, number] };
      photometryWGSL?: string;
      shadowDomainWGSL?: string;
      solarCoordsWGSL?: string;
      sunColumnsWGSL?: string;
    }
  );
  resize(targets: any, frame: any, lights: any, sky: any): void;
  encode(encoder: any, targets: any, frame: any, timer: any): void;
  dispose(): void;
}

export const rainWGSL: string;
export class Precipitation {
  texture: any;
  view: any;
  total: number;
  constructor(device: any, opts?: { resources?: ResourceTracker | null; scope?: string });
  resize(targets: any, frame: any): void;
  prepare(world: any, frame: any): void;
  encode(encoder: any, targets: any, frame: any, timer: any): void;
  dispose(): void;
}

export function createSkyPass(
  sky: SkySystem,
  opts?: { id?: string; weatherController?: WeatherController; ownsResource?: boolean; sideEffect?: boolean; reads?: string[]; writes?: string[]; enabled?: (frame: any) => boolean }
): PassNode;
export function createRainPass(
  precipitation: Precipitation,
  opts?: { id?: string; getTargets?: (ctx: any) => any; targets?: any; ownsResource?: boolean; sideEffect?: boolean; reads?: string[]; writes?: string[]; enabled?: (frame: any) => boolean }
): PassNode;
export function createAirVolumePass(
  air: Air,
  opts?: { id?: string; getTargets?: (ctx: any) => any; targets?: any; ownsResource?: boolean; sideEffect?: boolean; reads?: string[]; writes?: string[]; enabled?: (frame: any) => boolean }
): PassNode;
