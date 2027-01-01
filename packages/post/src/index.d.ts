import type { EngineDevice, ResourceTracker } from '@arcforge2/gpu';
import type { DebugInspector, DebugModeMeta, PassContext, PassNode, RenderGraph } from '@arcforge2/render-graph';

export function buildDepthRangeWGSL(initial: boolean): string;

export class DepthRange {
  d: any;
  steps: Array<{ prog: any; w: number; h: number; bind: any }>;
  constructor(engineOrDevice: GPUDevice | EngineDevice);
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any): void;
  encode(e: any, t: any, timer?: any): void;
  dispose(): void;
}

export function createHorizonShaders(chunks?: { viewHeader?: string; vectorTools?: string }): {
  screenData: string;
  integrate: string;
  combine: string;
};
export const screenData: string;
export const integrate: string;
export const combine: string;

export interface GlossHook {
  resize(t: any, f: any, sky: any, enclosure: any): void;
  encode(e: any, t: any, frame: any, timer?: any): void;
  restore?(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  dispose?(): void;
}

export class ScreenLight {
  d: any;
  bank: { regular: any };
  gloss: GlossHook | null;
  range: DepthRange;
  w: number;
  h: number;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    bank: { regular: any },
    options?: { gloss?: GlossHook; ownGloss?: boolean; wgslChunks?: { viewHeader?: string; vectorTools?: string } }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any, f: any, sky: any, probe: any, enclosure?: any): void;
  encode(e: any, t: any, frame: any, timer?: any): void;
  dispose(): void;
}

export function createTemporalWGSL(chunks?: { viewHeader?: string; vectorTools?: string }): string;
export const temporalWGSL: string;

export class Temporal {
  d: any;
  bank: { regular: any };
  pipe: any;
  result: any[];
  groups: any[];
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    bank: { regular: any },
    options?: { wgslChunks?: { viewHeader?: string; vectorTools?: string } }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any, f: any): void;
  encode(e: any, t: any, timer: any, frame: any): number;
  dispose(): void;
}

export function createBloomWGSL(viewHeader?: string): string;
export const bloomFilterWGSL: string;

export class Bloom {
  d: any;
  bank: { regular: any };
  stages: Array<{ inputs: any[]; w: number; h: number; pipe: any }>;
  view: any;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    bank: { regular: any },
    options?: { viewHeader?: string }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any, feeds: any[], uniform: any): any;
  encode(e: any, t: any, id: number, timer?: any): void;
  dispose(): void;
}

export const collectWGSL: string;
export function createReduceWGSL(viewHeader?: string): string;
export const reduceWGSL: string;

export class Meter {
  d: any;
  hist: any;
  buffer: any;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    options?: { resources?: ResourceTracker | null; scope?: string; viewHeader?: string }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  resize(t: any, f: any, feeds: any[]): void;
  encode(e: any, t: any, id: number, timer?: any): void;
  dispose(): void;
}

export const lensWGSL: string;

export interface GradeProfile {
  readonly sat: number;
  readonly balance: readonly [number, number, number];
  readonly lows: readonly [number, number, number];
  readonly highs: readonly [number, number, number];
  readonly black: readonly [number, number, number];
}

export const DEFAULT_GRADE_PROFILES: Readonly<Record<'day' | 'gold' | 'night', GradeProfile>>;
export function evaluateGradeTexel(
  dest: Uint8Array,
  offset: number,
  r: number,
  g: number,
  b: number,
  profile: GradeProfile
): void;
export function buildGradeVolumeData(profile: GradeProfile, n?: number): Uint8Array;

export class ColorVolume {
  d: any;
  views: Record<string, any>;
  textures: any[];
  readonly size: number;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    n?: number,
    options?: { profiles?: Record<string, GradeProfile>; resources?: ResourceTracker | null; scope?: string }
  );
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice): void;
  dispose(): void;
}

export const exposureState: { damp: { value: number }; clock: { value: number } };
export function clampUnit(u: number): number;
export function smoothRamp(t: number): number;
export function linearToSRGB(x: number): number;
export function srgbToLinear(x: number): number;
export function toneShoulder(x: number): number;
export function applyExposureAndTone(
  rgb: readonly [number, number, number],
  exposureEV?: number,
  opts?: { outputSrgb?: boolean }
): [number, number, number];
export function computeLocalStop(
  localLogLum: number,
  opts?: { night?: number; evening?: number; adaptStrength?: number }
): number;

export interface FinishPreset {
  readonly label: string;
  readonly repeat: number;
  readonly tint: number;
  readonly baseRough: number;
  readonly metal: number;
  readonly relief: number;
}
export const FINISH_PRESETS: Readonly<Record<string, FinishPreset>>;

export const DISPLAY_DEBUG_MODES: ReadonlyArray<DebugModeMeta>;
export function createDisplayWGSL(chunks?: {
  viewHeader?: string;
  vectorTools?: string;
  lens?: string;
  /** Optional gradeLinear(rgb: vec3f, pixel: vec2i, uv: vec2f) -> vec3f shader, after metering and before the LUT. */
  linearGrade?: string;
}): string;
export const toneWGSL: string;

export class Display {
  d: any;
  format: string;
  bank: { regular: any };
  inspector: DebugInspector | null;
  pipeline: any;
  tints: ColorVolume;
  glare: Bloom;
  meter: Meter;
  groups: Record<string, any[]>;
  constructor(
    engineOrDevice: GPUDevice | EngineDevice,
    fmt: string,
    bank: { regular: any },
    options?: {
      inspector?: DebugInspector | null;
      resources?: ResourceTracker | null;
      lutSize?: number;
      profiles?: Record<string, GradeProfile>;
      wgslChunks?: { viewHeader?: string; vectorTools?: string; lens?: string };
      scope?: string;
    }
  );
  setDebugInspector(inspector: DebugInspector | null): this;
  resolveDebugView(frame: any): number;
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice, nextFormat?: string): void;
  resize(t: any, f: any): void;
  encode(e: any, t: any, canvas: any, timer: any, frame: any, current?: number): void;
  dispose(): void;
}

export interface PostPassOptions {
  id?: string;
  reads?: string[];
  writes?: string[];
  creates?: Record<string, any>;
  sideEffect?: boolean;
  enabled?: (frame: any) => boolean;
  getTargets?: (ctx: PassContext) => any;
  getCanvasView?: (ctx: PassContext) => any;
  getCurrentIndex?: (ctx: PassContext) => number;
  onResult?: (index: number, ctx: PassContext) => void;
  own?: boolean;
}

export function createScreenLightPass(screenLight: ScreenLight, opts?: PostPassOptions): PassNode;
export function createTemporalPass(temporal: Temporal, opts?: PostPassOptions): PassNode;
export function createDisplayPass(display: Display, opts?: PostPassOptions): PassNode;

export interface PostStack {
  screenLight: ScreenLight;
  temporal: Temporal;
  display: Display;
  passes: {
    screenLight: PassNode;
    temporal: PassNode;
    display: PassNode;
  };
  register(graph: RenderGraph): RenderGraph;
  setDebugInspector(inspector: DebugInspector | null): void;
  resize(t: any, f: any, sky: any, probe: any, enclosure?: any): void;
  restore(nextEngineOrDevice?: GPUDevice | EngineDevice, nextFormat?: string): void;
  dispose(): void;
}

export function createPostStack(
  engineOrDevice: GPUDevice | EngineDevice,
  format: string,
  bank: { regular: any },
  options?: {
    gloss?: GlossHook;
    ownGloss?: boolean;
    inspector?: DebugInspector | null;
    resources?: ResourceTracker | null;
    lutSize?: number;
    profiles?: Record<string, GradeProfile>;
    wgslChunks?: { viewHeader?: string; vectorTools?: string; lens?: string };
    scope?: string;
    screenLightPass?: PostPassOptions;
    temporalPass?: PostPassOptions;
    displayPass?: PostPassOptions;
  }
): PostStack;

export const defaultVectorTools: string;
