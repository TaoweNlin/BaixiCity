import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'schemas');

function loadSchema(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, `${name}.schema.json`), 'utf8'));
}

export const VFX_SCHEMAS = Object.freeze({
  emitter: loadSchema('emitter'),
  trail: loadSchema('trail'),
  forceField: loadSchema('force-field'),
  timeline: loadSchema('timeline'),
  bundle: loadSchema('vfx-bundle'),
});

export function getVfxSchemaPath(name) {
  return path.join(SCHEMAS_DIR, `${name}.schema.json`);
}
