import type { WasmRuntime, WorkerPool, WorkerTaskOptions } from '@arcforge2/types';

export const SURFACE_CLASS: Readonly<{
  BLOCKED: 0;
  OPEN: 1;
  ROAD: 2;
  CARRIAGEWAY: 3;
  SIDEWALK: 4;
  TRAIL: 5;
  TERRAIN: 6;
  BRIDGE_WALK: 7;
  BRIDGE_DECK: 8;
  PLATFORM: 9;
  PLAZA: 10;
  CROSSWALK: 11;
}>;

export const DEFAULT_MODE_COSTS: Readonly<{
  free: ReadonlyArray<number>;
  ride: ReadonlyArray<number>;
  drive: ReadonlyArray<number>;
}>;

export function resolveModeCosts(mode: string, modeCosts?: Record<string, ArrayLike<number>>): Uint8Array;

export interface Point2D {
  x: number;
  z: number;
}

export interface RoutePoint extends Point2D {
  surface: number;
  remaining: number;
}

export interface RouteResult {
  length: number;
  points: RoutePoint[];
  mode: string;
  startGap?: number;
  endGap?: number;
  duration?: number;
  visits: number;
  cells: number;
  regional?: boolean;
}

export interface WalkmapSurvey {
  boxes: Float32Array;
  rect: [number, number, number, number];
  unit: number;
  seed?: Point2D;
}

export interface WorldSurveySpec {
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  unit?: number;
  baseSurface?: number;
  zones?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface: number }>;
  cutouts?: Array<{ x: number; z: number; w: number; d: number; yaw?: number }>;
  roads?: Array<{
    points: Point2D[];
    width: number;
    walkWidth?: number;
    carriageRatio?: number;
    type?: string;
    junctions?: Array<{ s: number; half: number; pointAt(s: number): { x: number; z: number; yaw?: number } }>;
    length?: number;
  }>;
  trails?: Array<{ points: Point2D[]; width: number; surface?: number }>;
  corridors?: Array<{ points: Point2D[]; width: number; surface: number; advance?: number }>;
  bridges?: Array<{ x: number; z: number; width: number; deckWidth?: number; walkWidth?: number; length: number; yaw?: number }>;
  platforms?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface?: number }>;
  crosswalks?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface?: number }>;
  obstacles?: Array<{ x: number; z: number; y?: number; w: number; d: number; h: number; yaw?: number; id?: string; kind?: string; mask?: number }>;
  floorAt?: (x: number, z: number) => number;
  obstacleMargin?: (obs: any) => number;
  shouldIncludeObstacle?: (obs: any) => boolean;
  seed?: Point2D;
}

export function buildSurveyFromWorld(spec: WorldSurveySpec): WalkmapSurvey;

export interface DirectionsRouterOptions {
  wasmBytes: BufferSource;
  survey: WalkmapSurvey;
  seed?: Point2D | null;
  seeds?: Point2D[];
  pruneComponents?: boolean;
  modeCosts?: Record<string, ArrayLike<number>>;
  snapRadius?: number;
  expectedSha256?: string;
  runtime?: WasmRuntime;
}

export interface DirectionsRouter {
  solve(from: Point2D, to: Point2D, mode?: string): RouteResult | null;
  snap(x: number, z: number): number;
  at(x: number, z: number): number;
  readonly stats: {
    ms: number;
    w: number;
    h: number;
    nOpen: number;
    bytes: number;
    walls: number;
    seed: Point2D | null;
  };
  dispose(): void;
}

export function createDirectionsRouter(options: DirectionsRouterOptions): Promise<DirectionsRouter>;
export function directions(
  bytes: BufferSource,
  survey: WalkmapSurvey,
  options?: Omit<DirectionsRouterOptions, 'wasmBytes' | 'survey'>,
): Promise<DirectionsRouter>;

export interface RoadNode extends Point2D {
  [key: string]: any;
}

export interface RoadSegment {
  a: RoadNode;
  b: RoadNode;
  length?: number;
  w?: number;
  bend?: { arcLength?: number; n: number };
  at?: (s: number) => Point2D;
  surface?: number;
}

export interface RoadGateway {
  node: RoadNode;
  inner: Point2D;
  includeInner?: boolean;
}

export interface RoadNetworkPlan {
  roads: RoadSegment[];
  links?: RoadGateway[];
  edgeCost?: (length: number, width: number, mode: string, road?: RoadSegment) => number;
  isExternal?: (x: number, z: number) => boolean;
}

export interface RoadNetwork {
  solve(
    start: Point2D,
    dest: Point2D,
    mode?: string,
    localSolve?: ((from: Point2D, to: Point2D, mode: string) => RouteResult | null | Promise<RouteResult | null>) | null,
  ): Promise<RouteResult | null>;
  nearest(p: Point2D): { a: RoadNode; b: RoadNode; r: RoadSegment; t: number; x: number; z: number } | null;
  readonly nodeCount: number;
  readonly edgeCount: number;
  dispose(): void;
}

export function createRoadNetwork(plan: RoadNetworkPlan): RoadNetwork;

export function createDirectionsWorkerScript(): string;

export interface WorkerRouterOptions extends Omit<DirectionsRouterOptions, 'expectedSha256' | 'runtime'> {
  workerPool?: WorkerPool;
  workerId?: string;
}

export interface WorkerRouter {
  solve(from: Point2D, to: Point2D, mode?: string, opts?: WorkerTaskOptions): Promise<RouteResult | null>;
  readonly stats: Record<string, any> | null;
  readonly pool: WorkerPool;
  dispose(): void;
}

export function createWorkerRouter(options: WorkerRouterOptions): Promise<WorkerRouter>;
