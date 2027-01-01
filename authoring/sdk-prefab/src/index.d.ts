export const REGISTRY_VERSION: 2;
export const ARCASSET_MAGIC: 'ARCA';
export const ARCASSET_VERSION: 1;

export const PREFAB_SCHEMA: Record<string, unknown>;
export const VARIANT_SCHEMA: Record<string, unknown>;
export const SOCKET_SCHEMA: Record<string, unknown>;
export const BUNDLE_SCHEMA: Record<string, unknown>;
export const PREFAB_SCHEMAS: Readonly<Record<string, Record<string, unknown>>>;

export const DOORWAY_METRICS: Readonly<{
  jamb: number;
  facing: number;
  recess: number;
  overlap: number;
  minClearWidth: number;
  minClearHeight: number;
}>;

export const ROOFTOP_UNIT_DIMENSIONS: Readonly<Record<string, readonly [number, number, number]>>;

export interface PrefabSocket {
  id: string;
  kind: string;
  slotType?: string;
  bone?: string;
  allowedTags?: string[];
  localTransform: {
    position: [number, number, number];
    rotation?: [number, number, number];
    scale?: [number, number, number];
  };
  meta?: Record<string, unknown>;
}

export interface PrefabCollider {
  id: string;
  shape: 'obb' | 'box' | 'capsule' | 'sphere';
  center: [number, number, number];
  size?: [number, number, number];
  radius?: number;
  height?: number;
  yaw?: number;
  layer?: string;
  trigger?: boolean;
}

export interface PrefabInteraction {
  id: string;
  action: string;
  label?: string;
  hint?: string;
  position: [number, number, number];
  yaw?: number;
  radius?: number;
  tags?: string[];
}

export interface MaterialSlotOverride {
  baseColor?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  textureRef?: string;
  family?: string;
}

export interface PrefabDefinition {
  id: string;
  name?: string;
  category?: string;
  origin?: string;
  extends?: string;
  description?: string;
  tags?: string[];
  levels?: number;
  seed?: number;
  params?: Record<string, unknown>;
  defaults?: Record<string, unknown>;
  recipe?: { kind: string; options?: Record<string, unknown> };
  composition?: Array<{
    path?: string;
    asset: string;
    at?: [number, number, number];
    yaw?: number;
    scale?: number;
    options?: Record<string, unknown>;
    overrides?: Record<string, unknown>;
  }>;
  sockets?: PrefabSocket[];
  colliders?: PrefabCollider[];
  interactions?: PrefabInteraction[];
  materials?: Record<string, MaterialSlotOverride>;
  palette?: Record<string, string>;
  meta?: Record<string, unknown>;
}

export interface VariantDefinition {
  id: string;
  base: string;
  name?: string;
  description?: string;
  tags?: string[];
  params?: Record<string, unknown>;
  palette?: Record<string, string>;
  materials?: Record<string, MaterialSlotOverride>;
  sockets?: PrefabSocket[];
  colliders?: PrefabCollider[];
  interactions?: PrefabInteraction[];
  overrides?: Record<string, unknown>;
}

export interface PrefabBundle {
  version: 2;
  name?: string;
  seed?: number;
  prefabs: Record<string, PrefabDefinition>;
  variants?: Record<string, VariantDefinition>;
  locks?: Array<{ targetId: string; fields?: string[]; reason?: string }>;
  overrides?: Record<string, unknown>;
}

export interface PackedArcAsset {
  bytes: Buffer;
  sha256: string;
  manifestSize: number;
  sectionCount: number;
  totalBytes: number;
  sections: Array<Record<string, unknown>>;
}

export function computeDoorwayAperture(openingWidth: number, metrics?: typeof DOORWAY_METRICS): {
  halfWidth: number;
  clearWidth: number;
  effectiveHalf: number;
  jamb: number;
  facing: number;
  recess: number;
};

export function buildDoorwayRecipe(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildRooftopLayout(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildRoomRecipe(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildShopfrontRecipe(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildStreetPropRecipe(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildCharacterOutfitRecipe(options?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function generatePrefabGeometry(recipe: { kind: string; options?: Record<string, unknown> }, params?: Record<string, unknown>, seed?: number): Record<string, unknown>;
export function buildBinaryMeshPayload(geometry: Record<string, unknown>): { positions: Float32Array; indices: Uint32Array };

export function packArcAsset(
  input: { manifest: Record<string, unknown>; sections?: Array<{ name: string; kind?: string; data: Buffer | ArrayBufferView | Record<string, unknown> }> },
  options?: { compress?: boolean; verify?: boolean },
): PackedArcAsset;

export function unpackArcAsset(input: Buffer | Uint8Array): {
  version: number;
  flags: number;
  sha256: string;
  manifest: Record<string, unknown>;
  sectionTable: Array<Record<string, unknown>>;
  sections: Record<string, { kind: string; encoding: string; rawSize: number; packedSize: number; sha256: string; bytes: Buffer }>;
};

export class AssetRegistryV2 {
  constructor(options?: {
    bundle?: PrefabBundle;
    name?: string;
    seed?: number;
    capacity?: number;
    storageDir?: string;
    cacheFile?: string;
  });
  readonly bundle: PrefabBundle;
  define(prefabDef: PrefabDefinition, opts?: { respectLocks?: boolean }): { prefab: PrefabDefinition; snapshotId: string };
  variant(variantDef: VariantDefinition, opts?: { respectLocks?: boolean }): { variant: VariantDefinition; snapshotId: string };
  compose(id: string, children: Array<string | Record<string, unknown>>, meta?: Record<string, unknown>): { prefab: PrefabDefinition; snapshotId: string };
  has(id: string): boolean;
  get(id: string): PrefabDefinition | VariantDefinition | null;
  remove(id: string, opts?: { respectLocks?: boolean }): { deleted: string; kind: 'prefab' | 'variant'; snapshotId: string };
  patch(ops: Array<Record<string, unknown>>, opts?: { dryRun?: boolean; respectLocks?: boolean; label?: string }): Record<string, unknown>;
  lock(targetIdOrPath: string, opts?: { fields?: string[]; reason?: string }): Record<string, unknown>;
  unlock(targetIdOrPath: string, opts?: { fields?: string[] }): Record<string, unknown>;
  regen(nextBundle: PrefabBundle, opts?: { locks?: Array<Record<string, unknown>>; overrides?: Record<string, unknown> }): Record<string, unknown>;
  query(filter?: { kind?: string; category?: string; tag?: string; extends?: string; search?: string; includeVariants?: boolean }): Array<Record<string, unknown>>;
  resolve(id: string): Record<string, unknown>;
  resolveVariant(variantId: string): Record<string, unknown>;
  buildGeometry(id: string, options?: Record<string, unknown>, seedOverride?: number): Record<string, unknown>;
  build(opts?: { force?: boolean }): Promise<{ order: string[]; rebuilt: string[]; skipped: string[]; hashes: Record<string, string>; outputs: Record<string, unknown> }>;
  pack(opts?: { force?: boolean }): Promise<PackedArcAsset & { rebuilt: string[]; skipped: string[]; hashes: Record<string, string> }>;
  validate(): { valid: boolean; issues: Array<{ code: string; path: string; message: string; severity: string }> };
  diff(snapshotA?: string, snapshotB?: string): Record<string, unknown>;
  rollback(snapshotId: string): { id: string; doc: PrefabBundle };
  serialize(): string;
}

export function createAssetRegistry(options?: Record<string, unknown>): AssetRegistryV2;

export function runPrefabCli(argv?: string[]): Promise<{
  exitCode: number;
  envelope: { ok: boolean; command: string; data: unknown; warnings: unknown[]; errors: unknown[] };
  output: string;
}>;
