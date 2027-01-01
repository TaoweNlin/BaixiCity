/**
 * JSON Schema loaders and validators for @arcforge2/sdk-qa.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertValid, validateSchema } from '@arcforge2/sdk-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMAS_DIR = path.resolve(HERE, '..', 'schemas');

const loadJson = (name) => JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, name), 'utf8'));

export const QA_REPORT_SCHEMA = Object.freeze(loadJson('qa-report.schema.json'));
export const QA_CONFIG_SCHEMA = Object.freeze(loadJson('qa-config.schema.json'));
export const QA_SHOTS_SCHEMA = Object.freeze(loadJson('qa-shots.schema.json'));

export function validateQaReport(report) {
  return validateSchema(report, QA_REPORT_SCHEMA, { rootSchema: QA_REPORT_SCHEMA });
}

export function assertValidQaReport(report) {
  return assertValid(report, QA_REPORT_SCHEMA, 'qa-report');
}

export function validateQaConfig(config) {
  return validateSchema(config, QA_CONFIG_SCHEMA, { rootSchema: QA_CONFIG_SCHEMA });
}

export function validateQaShots(shotsDoc) {
  return validateSchema(shotsDoc, QA_SHOTS_SCHEMA, { rootSchema: QA_SHOTS_SCHEMA });
}
