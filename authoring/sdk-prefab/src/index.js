// @arcforge2/sdk-prefab — ArcForge 2.0 Tier 1 Headless Prefab Editor SDK

export {
  PREFAB_SCHEMA,
  VARIANT_SCHEMA,
  SOCKET_SCHEMA,
  BUNDLE_SCHEMA,
  PREFAB_SCHEMAS,
} from './schema-loader.js';

export {
  DOORWAY_METRICS,
  ROOFTOP_UNIT_DIMENSIONS,
  computeDoorwayAperture,
  buildDoorwayRecipe,
  buildRooftopLayout,
  buildRoomRecipe,
  buildShopfrontRecipe,
  buildStreetPropRecipe,
  buildCharacterOutfitRecipe,
  generatePrefabGeometry,
  buildBinaryMeshPayload,
} from './recipes.js';

export {
  ARCASSET_MAGIC,
  ARCASSET_VERSION,
  packArcAsset,
  unpackArcAsset,
} from './packer.js';

export {
  REGISTRY_VERSION,
  AssetRegistryV2,
  createAssetRegistry,
} from './registry.js';

export { runPrefabCli } from './cli.js';
