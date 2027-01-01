import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../schemas');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, name), 'utf8'));
}

export const RIG_PROFILE_SCHEMA = Object.freeze(loadJson('rig-profile.schema.json'));
export const POSE_SCHEMA = Object.freeze(loadJson('pose.schema.json'));
export const CLIP_SCHEMA = Object.freeze(loadJson('clip.schema.json'));
export const BLEND_TREE_SCHEMA = Object.freeze(loadJson('blend-tree.schema.json'));
export const STATE_MACHINE_SCHEMA = Object.freeze(loadJson('state-machine.schema.json'));
export const ACTIONSET_SCHEMA = Object.freeze(loadJson('actionset.schema.json'));

export const ANIMATION_SCHEMAS = Object.freeze({
  rigProfile: RIG_PROFILE_SCHEMA,
  pose: POSE_SCHEMA,
  clip: CLIP_SCHEMA,
  blendTree: BLEND_TREE_SCHEMA,
  stateMachine: STATE_MACHINE_SCHEMA,
  actionset: ACTIONSET_SCHEMA,
});
