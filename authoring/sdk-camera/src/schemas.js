import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'schemas');

function loadSchema(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, `${name}.schema.json`), 'utf8'));
}

export const CAMERA_SCHEMAS = Object.freeze({
  track: loadSchema('track'),
  transition: loadSchema('transition'),
  shake: loadSchema('shake'),
  rigConfig: loadSchema('rig-config'),
  sequence: loadSchema('sequence'),
});

export function getCameraSchemaPath(name) {
  return path.join(SCHEMAS_DIR, `${name}.schema.json`);
}
