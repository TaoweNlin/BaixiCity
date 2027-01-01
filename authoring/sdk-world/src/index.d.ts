import type { BuildDag, CliEnvelope } from '@arcforge2/sdk-core';

export type Vec2 = [number, number];
export type Ring = Vec2[];

export interface ObbBox {
  id: string;
  buildingId?: string;
  kind?: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  flags: number;
}

export function signedArea(ring: ReadonlyArray<Vec2>): number;
export function ensureWinding(ring: ReadonlyArray<Vec2>, ccw?: boolean): Ring;
export function polygonBounds(ring: ReadonlyArray<Vec2>): {
  minX: number; minZ: number; maxX: number; maxZ: number; cx: number; cz: number; w: number; d: number;
};
export function polygonCentroid(ring: ReadonlyArray<Vec2>): Vec2;
export function pointInPolygon(point: Vec2, ring: ReadonlyArray<Vec2>, holes?: ReadonlyArray<ReadonlyArray<Vec2>>): boolean;
export function clipPolygon(subjectRing: ReadonlyArray<Vec2>, clipRing: ReadonlyArray<Vec2>): Ring;
export function insetPolygon(ring: ReadonlyArray<Vec2>, distance: number, miterLimit?: number): Ring;
export function aabbOverlap(
  a: { minX: number; minZ: number; maxX: number; maxZ: number },
  b: { minX: number; minZ: number; maxX: number; maxZ: number },
  margin?: number,
): boolean;
export function obbCorners(obb: { x: number; z: number; w: number; d: number; yaw?: number }): Ring;
export function obbClearance(
  a: { x: number; z: number; w: number; d: number; yaw?: number },
  b: { x: number; z: number; w: number; d: number; yaw?: number },
): number;
export function obbOverlap(
  a: { x: number; z: number; w: number; d: number; yaw?: number },
  b: { x: number; z: number; w: number; d: number; yaw?: number },
  tolerance?: number,
): boolean;
export function subdivideParcel(parcelRing: ReadonlyArray<Vec2>, targetWidth: number, opts?: { setback?: number; gap?: number }): Ring[];
export function generateRoadRibbon(points: ReadonlyArray<Vec2>, width: number, sidewalkWidth?: number): {
  length: number;
  carriagewayRibbon: Ring;
  leftSidewalkRibbon: Ring;
  rightSidewalkRibbon: Ring;
  curbs: { left: Vec2[]; right: Vec2[] };
  segments: Array<{ index: number; x: number; z: number; length: number; yaw: number; width: number; sidewalkWidth: number }>;
};
export function sliceBuildingShell(building: Record<string, any>, groundAt?: (x: number, z: number) => number): {
  buildingId: string;
  walkIn: boolean;
  baseElevation: number;
  totalHeight: number;
  boxes: ObbBox[];
  wallSegments: ObbBox[];
  openings: Array<{ id: string; buildingId: string; edgeIndex: number; x: number; y: number; z: number; width: number; height: number; normal: Vec2; yaw: number }>;
  interiorFloor: Ring | null;
};

export class JsGeometryKernel {
  id: string;
  signedArea(ring: ReadonlyArray<Vec2>): number;
  ensureWinding(ring: ReadonlyArray<Vec2>, ccw?: boolean): Ring;
  polygonBounds(ring: ReadonlyArray<Vec2>): ReturnType<typeof polygonBounds>;
  polygonCentroid(ring: ReadonlyArray<Vec2>): Vec2;
  pointInPolygon(point: Vec2, ring: ReadonlyArray<Vec2>, holes?: ReadonlyArray<ReadonlyArray<Vec2>>): boolean;
  clipPolygon(subjectRing: ReadonlyArray<Vec2>, clipRing: ReadonlyArray<Vec2>): Ring;
  insetPolygon(ring: ReadonlyArray<Vec2>, distance: number, miterLimit?: number): Ring;
  aabbOverlap(a: { minX: number; minZ: number; maxX: number; maxZ: number }, b: { minX: number; minZ: number; maxX: number; maxZ: number }, margin?: number): boolean;
  obbCorners(obb: { x: number; z: number; w: number; d: number; yaw?: number }): Ring;
  obbClearance(a: { x: number; z: number; w: number; d: number; yaw?: number }, b: { x: number; z: number; w: number; d: number; yaw?: number }): number;
  obbOverlap(a: { x: number; z: number; w: number; d: number; yaw?: number }, b: { x: number; z: number; w: number; d: number; yaw?: number }, tolerance?: number): boolean;
  subdivideParcel(parcelRing: ReadonlyArray<Vec2>, targetWidth: number, opts?: { setback?: number; gap?: number }): Ring[];
  generateRoadRibbon(points: ReadonlyArray<Vec2>, width: number, sidewalkWidth?: number): ReturnType<typeof generateRoadRibbon>;
  sliceBuildingShell(building: Record<string, any>, groundAt?: (x: number, z: number) => number): ReturnType<typeof sliceBuildingShell>;
}

export class PythonShapelySidecarKernel extends JsGeometryKernel {
  constructor(opts?: { pythonBin?: string; sidecarScript?: string; timeoutMs?: number; fallbackKernel?: JsGeometryKernel });
  isAvailable(): { available: boolean; reason?: string; shapelyVersion?: string };
  invokeIr(op: string, payload: Record<string, unknown>): unknown;
}

export const COLBIN_MAGIC: number;
export const NAVBIN_MAGIC: number;
export const BINARY_VERSION: number;
export function loadRouteWasmBytes(): Uint8Array;
export function encodeColbin(boxes: ReadonlyArray<Partial<ObbBox> & { x: number; z: number; w: number; h: number; d: number }>): { bytes: Uint8Array; sha256: string; count: number };
export function decodeColbin(bytes: Uint8Array): { version: number; count: number; boxes: ObbBox[] };
export function encodeNavbin(survey: { rect: [number, number, number, number]; unit: number; boxes: ArrayLike<number>; seed?: { x: number; z: number } }): { bytes: Uint8Array; sha256: string; boxCount: number };
export function decodeNavbin(bytes: Uint8Array): { version: number; boxCount: number; rect: [number, number, number, number]; unit: number; boxes: Float32Array; seed?: { x: number; z: number } };

export const WORLD_SCHEMA: Record<string, unknown>;
export const CHUNK_MANIFEST_SCHEMA: Record<string, unknown>;
export function sampleTerrainHeight(terrain: Record<string, any>, x: number, z: number): number;
export function generateDistrictFromIntent(inputIntent: Record<string, any>, opts?: { kernel?: JsGeometryKernel }): Record<string, any>;
export function createWorldProject(spec: Record<string, any>): Record<string, any>;
export function compileTrafficLanes(world: Record<string, any>): Array<Record<string, any>>;
export function partitionStreamingSectors(world: Record<string, any>, opts?: { sectorSize?: number; lodDistances?: [number, number, number] }): {
  sectorSize: number;
  lodDistances: [number, number, number];
  sectors: Array<Record<string, any>>;
};
export function compileCollision(world: Record<string, any>, kernel?: JsGeometryKernel): {
  shells: Array<ReturnType<typeof sliceBuildingShell>>;
  boxes: ObbBox[];
  colbinBytes: Uint8Array;
  colbinSha256: string;
  stats: Record<string, number>;
};
export function compileNavigation(world: Record<string, any>, collision: { boxes: ObbBox[]; shells?: any[] }, opts?: { verifyRoutes?: boolean; wasmBytes?: Uint8Array }): Promise<{
  survey: { boxes: Float32Array; rect: [number, number, number, number]; unit: number; seed?: { x: number; z: number } };
  navbinBytes: Uint8Array;
  navbinSha256: string;
  routeChecks: Array<{ buildingId: string; reachable: boolean; length: number | null; startGap: number | null; endGap: number | null; pointsCount: number }>;
  stats: Record<string, unknown>;
}>;
export function buildBakeManifest(world: Record<string, any>, sectorPack: ReturnType<typeof partitionStreamingSectors>, hashes: { collision?: string; navigation?: string }): Record<string, any>;
export function createWorldBuildDag(opts?: { kernel?: JsGeometryKernel; dag?: BuildDag; verifyRoutes?: boolean }): BuildDag;
export function compileWorld(world: Record<string, any>, opts?: { kernel?: JsGeometryKernel; dag?: BuildDag; verifyRoutes?: boolean; force?: boolean }): Promise<Record<string, any>>;
export function regenerateWorld(baseWorld: Record<string, any>, nextWorld: Record<string, any>): {
  doc: Record<string, any>;
  preserved: Array<Record<string, any>>;
  overridden: Array<Record<string, any>>;
  warnings: string[];
};
export function queryWorld(world: Record<string, any>, filter?: { kind?: string; id?: string; districtId?: string; walkIn?: boolean; locked?: boolean }): Array<{ kind: string; locked: boolean; item: Record<string, any> }>;
export function runWorldCli(argv?: string[]): Promise<{ exitCode: number; envelope: CliEnvelope }>;
