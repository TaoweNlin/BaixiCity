export const HZ: 60;
export const STEP: number;
export const TAU: number;

export function clamp(x: number, a: number, b: number): number;
export function lerp(a: number, b: number, t: number): number;
export function wrap(a: number): number;
export function dist(a: { x: number; z: number }, b: { x: number; z: number }): number;
export function aim(a: { x: number; z: number }, b: { x: number; z: number }): number;
export function turn(a: number, b: number, d: number): number;
export function smooth(x: number): number;
export function mixAngle(a: number, b: number, t: number): number;
export function damp(k: number, dt: number): number;
export function smoothstep(lo: number, hi: number, x: number): number;

export interface RngState {
  seed: number;
}
export interface Rng {
  next(): number;
  seed: number;
}
export function random(state: RngState): number;
export function rng(seed?: number): Rng;

export class Spring {
  frequency: number;
  damping: number;
  value: number;
  velocity: number;
  constructor(frequency?: number, damping?: number, value?: number);
  reset(v?: number): void;
  kick(impulse: number): void;
  advance(dt: number, target?: number): number;
}

export interface FixedClockOptions {
  hz?: number;
  maxSteps?: number;
  maxDelta?: number;
}
export class FixedClock {
  dt: number;
  maxSteps: number;
  maxDelta: number;
  tick: number;
  remainder: number;
  dropped: number;
  readonly alpha: number;
  constructor(options?: FixedClockOptions);
  reset(tick?: number): void;
  advance(seconds: number, callback: (dt: number, tick: number) => boolean | void, scale?: number): number;
}

export class Events {
  on<T = unknown>(type: string, listener: (data: T) => void): () => void;
  once<T = unknown>(type: string, listener: (data: T) => void): () => void;
  emit<T = unknown>(type: string, data?: T): void;
  clear(): void;
}

export class Scope {
  closed: boolean;
  defer(fn: () => void): () => void;
  use<T extends { dispose(): void }>(resource: T): T;
  listen(
    target: { addEventListener: Function; removeEventListener: Function },
    type: string,
    fn: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean,
  ): () => void;
  dispose(): void;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export function createMemoryStorage(): StorageAdapter;

export interface Store {
  read<T = unknown>(key: string, fallback?: T): T;
  write(key: string, value: unknown): boolean;
  remove(key: string): boolean;
}
export function createStore(id: string, version?: number, storage?: StorageAdapter | null): Store;

export interface SystemDef<TState = Record<string, unknown>> {
  id: string;
  requires?: string[];
  setup?(ctx: GameContext<TState>): (() => void) | void;
  frame?(ctx: GameContext<TState>, dt: number): void;
  fixed?(ctx: GameContext<TState>, dt: number, tick: number): void;
  render?(ctx: GameContext<TState>, alpha: number, dt: number): void;
}
export function orderSystems<T extends { id: string; requires?: string[] }>(systems: T[]): T[];

export interface GameOptions<TState = Record<string, unknown>> {
  id?: string;
  state?: TState;
  systems?: SystemDef<TState>[];
  seed?: number;
  clock?: FixedClockOptions;
  store?: Store;
  storage?: StorageAdapter | null;
  frames?: {
    requestAnimationFrame(cb: (ts: number) => void): number;
    cancelAnimationFrame(handle: number): void;
  };
}
export interface GameContext<TState = Record<string, unknown>> {
  readonly id: string;
  readonly state: TState;
  readonly scope: Scope;
  readonly clock: FixedClock;
  readonly events: Events;
  readonly random: Rng;
  readonly store: Store;
  timeScale: number;
  readonly running: boolean;
  readonly paused: boolean;
  start(): this;
  pause(value?: boolean): void;
  advance(seconds: number): this;
  stop(): void;
  dispose(): void;
}
export function createGame<TState = Record<string, unknown>>(options?: GameOptions<TState>): GameContext<TState>;

export class SceneDocument<T = unknown> {
  validate: (value: T) => T;
  limit: number;
  history: T[];
  future: T[];
  listeners: Set<(value: T) => void>;
  draft: T | null;
  value: T;
  constructor(value: T, validate?: (value: T) => T, limit?: number);
  checked(value: T): T;
  onChange(fn: (value: T) => void): () => void;
  notify(): void;
  begin(): void;
  change(edit: (draft: T) => void): void;
  replace(data: T): void;
  commit(): void;
  cancel(): void;
  undo(): boolean;
  redo(): boolean;
  serialize(): string;
}

export function valueIn(v: number, min: number, max: number, label: string): number;
export function uniqueIds<T extends { id: string }>(items: T[]): T[];
