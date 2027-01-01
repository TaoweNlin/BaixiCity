import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'schemas');

function loadSchema(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, `${name}.schema.json`), 'utf8'));
}

export const GAMEPLAY_SCHEMAS = Object.freeze({
  trigger: loadSchema('trigger'),
  interactable: loadSchema('interactable'),
  behaviorTree: loadSchema('behavior-tree'),
  skill: loadSchema('skill'),
  spawner: loadSchema('spawner'),
  quest: loadSchema('quest'),
  bundle: loadSchema('gameplay-bundle'),
});

export function getGameplaySchemaPath(name) {
  return path.join(SCHEMAS_DIR, `${name}.schema.json`);
}
