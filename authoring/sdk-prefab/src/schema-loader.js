import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../schemas');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, name), 'utf8'));
}

export const PREFAB_SCHEMA = Object.freeze(loadJson('prefab.schema.json'));
export const VARIANT_SCHEMA = Object.freeze(loadJson('variant.schema.json'));
export const SOCKET_SCHEMA = Object.freeze(loadJson('socket.schema.json'));
export const BUNDLE_SCHEMA = Object.freeze(loadJson('bundle.schema.json'));

export const PREFAB_SCHEMAS = Object.freeze({
  prefab: PREFAB_SCHEMA,
  variant: VARIANT_SCHEMA,
  socket: SOCKET_SCHEMA,
  bundle: BUNDLE_SCHEMA,
});
