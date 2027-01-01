// @arcforge2/sdk-animation — ArcForge 2.0 Tier 1 Headless Animation Editor SDK
// Built strictly on top of @arcforge2/animation (zero edits to skeleton/IK solvers).

export {
  RIG_PROFILE_SCHEMA,
  POSE_SCHEMA,
  CLIP_SCHEMA,
  BLEND_TREE_SCHEMA,
  STATE_MACHINE_SCHEMA,
  ACTIONSET_SCHEMA,
  ANIMATION_SCHEMAS,
} from './schema-loader.js';

export {
  MMDB_MAGIC,
  MMDB_VERSION,
  MMDB_STRIDE,
  MMDB_STEPS,
  bakeMmdb,
  queryMmdbNearest,
  packMmdbBinary,
  unpackMmdbBinary,
} from './mmdb.js';

export {
  ACTIONSET_VERSION,
  retarget,
  evaluate,
  AnimationProject,
  createAnimationProject,
} from './manager.js';

export { runAnimCli } from './cli.js';
