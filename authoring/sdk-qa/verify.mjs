#!/usr/bin/env node
/**
 * Self-verification script for @arcforge2/sdk-qa.
 * Runs minimal & full headless QA configs, validates schemas, tests PNG diff and browser safety probe.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { okEnvelope, errorEnvelope, formatEnvelope, EXIT_CODES } from '@arcforge2/sdk-core';
import {
  probeBrowserRunner,
  runQaSuite,
  validateQaConfig,
  validateQaReport,
  validateQaShots,
} from './src/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const jsonMode = process.argv.includes('--json');

async function main() {
  const issues = [];
  const results = {};

  const minCfgPath = path.join(HERE, 'examples', 'minimal', 'qa-config.json');
  const fullCfgPath = path.join(HERE, 'examples', 'full', 'qa-config.json');
  const shotsPath = path.join(HERE, 'examples', 'full', 'shots.json');

  const minCfg = JSON.parse(fs.readFileSync(minCfgPath, 'utf8'));
  const fullCfg = JSON.parse(fs.readFileSync(fullCfgPath, 'utf8'));
  const shotsDoc = JSON.parse(fs.readFileSync(shotsPath, 'utf8'));

  for (const [name, check] of [
    ['minimal.qa-config', validateQaConfig(minCfg)],
    ['full.qa-config', validateQaConfig(fullCfg)],
    ['full.shots', validateQaShots(shotsDoc)],
  ]) {
    if (!check.valid) issues.push(...check.issues.map((i) => ({ ...i, path: `${name}:${i.path}` })));
  }

  const minReport = await runQaSuite(minCfg, { baseDir: path.dirname(minCfgPath), skipBrowser: true });
  const minVal = validateQaReport(minReport);
  if (!minVal.valid) issues.push(...minVal.issues);
  if (minReport.status !== 'pass') issues.push(...minReport.errors);
  results.minimal = { status: minReport.status, summary: minReport.summary };

  const fullReport = await runQaSuite(fullCfg, { baseDir: path.dirname(fullCfgPath), skipBrowser: true });
  const fullVal = validateQaReport(fullReport);
  if (!fullVal.valid) issues.push(...fullVal.issues);
  if (fullReport.status !== 'pass') issues.push(...fullReport.errors);
  results.full = { status: fullReport.status, summary: fullReport.summary };

  const probe = probeBrowserRunner();
  results.browserProbe = {
    guardValid: probe.guard.valid,
    runnerScriptExists: probe.runnerScript.exists,
    pythonAvailable: probe.python.available,
    playwrightAvailable: probe.playwright.available,
    ffmpegAvailable: probe.ffmpeg.available,
    freeMemoryGiB: probe.memory.freeGiB,
    lockHeld: probe.lock.held,
  };

  if (!probe.guard.valid || !probe.runnerScript.exists) {
    issues.push({
      code: 'QA_GUARD_MISSING',
      path: 'browser-runner',
      message: 'no-pointer-lock.js guard or browser-runner.py missing/invalid',
      severity: 'error',
    });
  }

  const ok = issues.length === 0;
  const env = ok
    ? okEnvelope('sdk-qa verify', results)
    : errorEnvelope('sdk-qa verify', issues, [], results);

  if (jsonMode) {
    process.stdout.write(`${formatEnvelope(env, true)}\n`);
  } else {
    console.log(ok ? 'sdk-qa verify PASS' : 'sdk-qa verify FAIL', JSON.stringify(results));
  }
  process.exitCode = ok ? EXIT_CODES.OK : EXIT_CODES.ERROR;
}

main().catch((err) => {
  const env = errorEnvelope('sdk-qa verify', err);
  process.stdout.write(`${formatEnvelope(env, true)}\n`);
  process.exitCode = EXIT_CODES.ERROR;
});
