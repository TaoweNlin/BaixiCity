export interface TrafficStations {
  length: number;
  step: number;
  size: number;
  x: ArrayLike<number>;
  z: ArrayLike<number>;
  heading: ArrayLike<number>;
  curvature: ArrayLike<number>;
  safe: ArrayLike<number>;
  gradeSamples: {rise: ArrayLike<number>; pitch: ArrayLike<number>; roll: ArrayLike<number>};
}
export interface TrafficPoint {x: number; y: number; z: number; yaw: number}
export interface TrafficPose extends TrafficPoint {k: number; cap: number; pitch: number; roll: number}
export class TrafficRibbon {
  constructor(path: TrafficStations);
  readonly length: number;
  readonly step: number;
  readonly last: number;
  readonly data: Float64Array;
  sample<T extends object>(s: number, output: T, pose?: true): T & TrafficPose;
  sample<T extends object>(s: number, output: T, pose: false): T & TrafficPoint;
}
/** Insert ascending indices with signed 32-bit keys. One-based tokens,
 * zero denotes end. Match keys[token] before using token - 1. */
export class TrafficIndex {
  constructor(capacity: number);
  readonly keys: Int32Array;
  readonly next: Uint32Array;
  clear(): void;
  insert(key: number, index: number): void;
  first(key: number): number;
}

export interface TrafficObstacle {
  x: number; z: number; y?: number; radius?: number; halfLength?: number; status?: string;
}
export interface TrafficGate {
  cell: string | number;
  wait: number; pass: number; s: number; priority: number;
  floor?: number; major?: boolean; dx?: boolean; passive?: boolean; hand?: string | null;
  conflicts: Map<TrafficGate, { first: number; last: number }>;
}
export interface TrafficRoute {
  length: number; size: number; step: number; gates: TrafficGate[];
  next(s: number, prior?: TrafficGate | null): TrafficGate | null;
}
export interface TrafficCar extends TrafficPose {
  id: number; ribbon: TrafficRibbon; path: TrafficRoute;
  root: { visible: boolean }; max: number; radius: number; halfLength: number;
  s: number; speed: number; accel: number; stopped: number; safe: number;
  stop?: number; dist: number; hash: number; gate: TrafficGate | null; priority: TrafficGate | null;
  updateAt: number; brake: boolean; forced: boolean; signal: string | null;
  state: string; node: number; laneCursor?: Float64Array;
}
export interface TrafficQueue {
  gates: TrafficGate[]; owners: TrafficCar[]; score: number;
  chosen: TrafficCar | null; waiter?: TrafficCar | null; next?: TrafficCar | null;
}
export interface TrafficKernel {
  /** A false result leaves the current tick for the host's JS controller. */
  step(dt: number, clock: number, viewer: TrafficObstacle, pedestrians?: TrafficObstacle[],
    blockers?: TrafficObstacle[], external?: TrafficObstacle[]): boolean;
  /** Rebind the current subset of the initial fleet after a density or state edit. */
  sync(): boolean;
  /** Detach the arena and restore JS interpolation cursors at the last published tick. */
  retire(): void;
  readonly stats: { arenaBytes: number; sharedBytes: number; steps: number };
}
/** Fixed periodic roads, sorted junctions and a stable roster. Returns null
 * when the model is unsupported or SIMD Wasm is unavailable. */
export function createTrafficKernel(model: {
  cars: TrafficCar[]; local: TrafficCar[]; groups: Map<string | number, TrafficQueue>; tick?: number;
}, options: {
  /** Station mode uses one gate per station. Intervals use sorted gates and a 1.7 m continuation window. */
  routeMode(route: TrafficRoute): 'intervals' | 'stations' | null;
  signalAt(clock: number, output: { ns?: string; ew?: string }): void;
  ignoreViewer?(viewer: TrafficObstacle): boolean;
  capacity?: number;
  /** Transfer ribbon storage into the fixed arena. Leave false for ribbons shared by independent controllers. */
  shareRibbons?: boolean;
}): TrafficKernel | null;
