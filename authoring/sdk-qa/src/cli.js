#!/usr/bin/env node
/**
 * @arcforge2/sdk-qa CLI (`arcforge2 qa <cmd>`).
 *
 * Commands:
 *   run          Run a QA config suite (or probe status if no config given)
 *   collisions   Audit OBB/AABB overlaps, mounted fixtures, roads/paths, and doorway clearances
 *   foot-slide   Audit cross-30/60/120Hz foot sliding, ground penetration, and knee flips
 *   clipping     Audit capsule/box/mesh interpenetration depths
 *   reachability Audit walkability & interior door reachability via route.wasm
 *   capture      Launch pointer-lock-free single-GPU WebGPU browser capture (or --dry-run / --probe)
 *   diff         Compute PSNR & SSIM between two PNG files (or diff two QA report snapshots)
 *   validate     Validate a QA report, config, or shots JSON file against Draft 2020-12 schema
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXIT_CODES,
  createIssue,
  diffDocs,
  errorEnvelope,
  formatEnvelope,
  okEnvelope,
} from '@arcforge2/sdk-core';
import { auditCollisions } from './auditors/collisions.js';
import { auditFootSliding } from './auditors/foot-slide.js';
import { auditClipping } from './auditors/clipping.js';
import { auditReachability } from './auditors/reachability.js';
import { computeVisualDiff } from './auditors/visual-diff.js';
import { probeBrowserRunner, runBrowserQa } from './browser-runner.js';
import { buildQaReport, createCheck, runQaSuite } from './report.js';
import { validateQaConfig, validateQaReport, validateQaShots } from './schema.js';

function parseFlags(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx >= 0) {
        flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
}

function writeOut(filePath, data) {
  const full = path.resolve(filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(data, null, 2), 'utf8');
}

function finish(envelope, exitCode, jsonMode) {
  return {
    envelope,
    exitCode,
    output: jsonMode ? formatEnvelope(envelope, true) : formatHuman(envelope),
  };
}

function formatHuman(env) {
  if (env.ok) {
    const summary = env.data?.summary ? ` (passed=${env.data.summary.passed}/${env.data.summary.total})` : '';
    return `[ok] ${env.command}${summary}`;
  }
  const lines = [`[fail] ${env.command}`];
  for (const e of env.errors ?? []) lines.push(`  - [${e.code}] ${e.path}: ${e.message}`);
  return lines.join('\n');
}

/**
 * Execute the `arcforge2 qa` CLI.
 * Returns `{ exitCode, envelope, output }` without terminating the host process.
 */
export async function runQaCli(argv = []) {
  const { positionals, flags } = parseFlags(argv);
  const sub = positionals[0] ?? 'help';
  const jsonMode = Boolean(flags.json);
  const cmdName = `qa ${sub}`;

  try {
    if (sub === 'help' || flags.help) {
      return finish(
        okEnvelope(cmdName, {
          commands: ['run', 'collisions', 'foot-slide', 'clipping', 'reachability', 'capture', 'diff', 'validate'],
          flags: ['--json', '--out <file>', '--config <file>', '--probe', '--dry-run', '--skip-browser', '--min-ssim', '--min-psnr'],
        }),
        EXIT_CODES.OK,
        jsonMode,
      );
    }

    if (sub === 'run') {
      const cfgPath = flags.config ?? positionals[1];
      if (!cfgPath) {
        const probe = probeBrowserRunner();
        const report = buildQaReport({
          label: 'qa-probe',
          target: 'host-environment',
          checks: [
            createCheck({
              id: 'environment-probe',
              category: 'safety',
              status: probe.guard.valid && probe.runnerScript.exists ? 'pass' : 'fail',
              message: probe.ok
                ? 'Host QA environment ready (Playwright, Python, guard script, RAM gate OK)'
                : 'Host QA probe completed with warnings/missing prerequisites',
              metrics: {
                freeMemoryGiB: probe.memory.freeGiB,
                minFreeMemoryGiB: probe.memory.minFreeMemoryGiB,
                pythonAvailable: probe.python.available,
                playwrightAvailable: probe.playwright.available,
                ffmpegAvailable: probe.ffmpeg.available,
                guardValid: probe.guard.valid,
                lockHeld: probe.lock.held,
              },
            }),
          ],
        });
        if (flags.out) writeOut(flags.out, report);
        return finish(okEnvelope(cmdName, { probe, report }), EXIT_CODES.OK, jsonMode);
      }

      const fullCfg = path.resolve(cfgPath);
      const cfg = readJson(fullCfg);
      const validation = validateQaConfig(cfg);
      if (!validation.valid) {
        return finish(errorEnvelope(cmdName, validation.issues), EXIT_CODES.VALIDATION_ERROR, jsonMode);
      }
      const report = await runQaSuite(cfg, {
        baseDir: path.dirname(fullCfg),
        skipBrowser: Boolean(flags['skip-browser']),
      });
      if (flags.out) writeOut(flags.out, report);
      return finish(
        report.status === 'fail'
          ? errorEnvelope(cmdName, report.errors, report.warnings, report)
          : okEnvelope(cmdName, report, report.warnings),
        report.status === 'fail' ? EXIT_CODES.ERROR : EXIT_CODES.OK,
        jsonMode,
      );
    }

    if (sub === 'collisions') {
      const scenePath = positionals[1] ?? flags.scene;
      if (!scenePath) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa collisions <scene.json> [--rules <rules.json>]')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      const scene = readJson(scenePath);
      const rules = flags.rules ? readJson(flags.rules) : {};
      const res = auditCollisions(scene, rules);
      const report = buildQaReport({
        label: 'collisions',
        target: scenePath,
        checks: [createCheck({ id: 'collisions', category: 'collisions', status: res.status, message: res.ok ? 'Passed' : `${res.issues.length} issue(s)`, durationMs: res.durationMs, metrics: res.metrics, issues: res.issues })],
        metrics: { collisions: res.metrics },
      });
      if (flags.out) writeOut(flags.out, report);
      return finish(
        res.ok ? okEnvelope(cmdName, { result: res, report }) : errorEnvelope(cmdName, res.issues, [], { result: res, report }),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'foot-slide') {
      const inputPath = positionals[1] ?? flags.input;
      if (!inputPath) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa foot-slide <poses-or-clip.json> [--spec <spec.json>]')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      const input = readJson(inputPath);
      const spec = flags.spec ? readJson(flags.spec) : {};
      const res = auditFootSliding(input.poses ?? input.clip ?? input, { ...input.spec, ...spec });
      const report = buildQaReport({
        label: 'foot-slide',
        target: inputPath,
        checks: [createCheck({ id: 'foot-slide', category: 'foot-slide', status: res.status, message: res.ok ? 'Passed' : `${res.issues.length} issue(s)`, durationMs: res.durationMs, metrics: res.metrics, issues: res.issues })],
        metrics: { footSlide: res.metrics },
      });
      if (flags.out) writeOut(flags.out, report);
      return finish(
        res.ok ? okEnvelope(cmdName, { result: res, report }) : errorEnvelope(cmdName, res.issues, [], { result: res, report }),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'clipping') {
      const inputPath = positionals[1] ?? flags.input;
      if (!inputPath) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa clipping <primitives.json> [--options <opts.json>]')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      const input = readJson(inputPath);
      const opts = flags.options ? readJson(flags.options) : {};
      const res = auditClipping(input.primitives ?? input, opts);
      const report = buildQaReport({
        label: 'clipping',
        target: inputPath,
        checks: [createCheck({ id: 'clipping', category: 'clipping', status: res.status, message: res.ok ? 'Passed' : `${res.issues.length} issue(s)`, durationMs: res.durationMs, metrics: res.metrics, issues: res.issues })],
        metrics: { clipping: res.metrics },
      });
      if (flags.out) writeOut(flags.out, report);
      return finish(
        res.ok ? okEnvelope(cmdName, { result: res, report }) : errorEnvelope(cmdName, res.issues, [], { result: res, report }),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'reachability') {
      const inputPath = positionals[1] ?? flags.input;
      if (!inputPath) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa reachability <nav.json> [--queries <queries.json>]')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      const input = readJson(inputPath);
      const queries = flags.queries ? readJson(flags.queries) : (input.queries ?? []);
      const navGrid = input.navGrid ?? input;
      const res = await auditReachability(navGrid, queries, input.options ?? {});
      const report = buildQaReport({
        label: 'reachability',
        target: inputPath,
        checks: [createCheck({ id: 'reachability', category: 'reachability', status: res.status, message: res.ok ? 'Passed' : `${res.issues.length} issue(s)`, durationMs: res.durationMs, metrics: res.metrics, issues: res.issues })],
        metrics: { reachability: res.metrics },
      });
      if (flags.out) writeOut(flags.out, report);
      return finish(
        res.ok ? okEnvelope(cmdName, { result: res, report }) : errorEnvelope(cmdName, res.issues, [], { result: res, report }),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'capture') {
      const targetHtml = positionals[1] ?? flags.target;
      if (flags.probe || flags['dry-run'] || !targetHtml) {
        const probe = probeBrowserRunner({ minFreeMemoryGiB: flags['min-ram'] !== undefined ? Number(flags['min-ram']) : undefined });
        if (!targetHtml && !flags.probe && !flags['dry-run']) {
          return finish(
            errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa capture <target.html> [--shots shots.json] [--out dir] [--probe]'), [], probe),
            EXIT_CODES.VALIDATION_ERROR,
            jsonMode,
          );
        }
        return finish(okEnvelope(cmdName, { dryRun: true, probe }), EXIT_CODES.OK, jsonMode);
      }

      let shots = [];
      if (flags.shots) {
        const shotsDoc = readJson(flags.shots);
        const v = validateQaShots(shotsDoc);
        if (!v.valid) {
          return finish(errorEnvelope(cmdName, v.issues), EXIT_CODES.VALIDATION_ERROR, jsonMode);
        }
        shots = shotsDoc.shots;
      }

      const res = await runBrowserQa({
        targetHtml,
        outDir: flags.out,
        shots,
        frames: flags.frames !== undefined ? Number(flags.frames) : 0,
        fps: flags.fps !== undefined ? Number(flags.fps) : 30,
        encodeVideo: Boolean(flags.video),
        minFreeMemoryGiB: flags['min-ram'] !== undefined ? Number(flags['min-ram']) : undefined,
        allowLowMemory: Boolean(flags['allow-low-memory']),
      });
      const report = buildQaReport({
        label: 'capture',
        target: targetHtml,
        checks: [createCheck({ id: 'browser', category: 'browser', status: res.ok ? 'pass' : 'fail', message: res.ok ? 'Capture OK' : 'Capture failed', durationMs: res.durationMs, metrics: res.metrics, issues: res.issues })],
        metrics: { browser: res.metrics },
        artifacts: res.artifacts,
      });
      return finish(
        res.ok ? okEnvelope(cmdName, { result: res, report }) : errorEnvelope(cmdName, res.issues, [], { result: res, report }),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'diff') {
      const fileA = positionals[1];
      const fileB = positionals[2];
      if (!fileA || !fileB) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa diff <a.png|reportA.json> <b.png|reportB.json>')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      if (fileA.endsWith('.json') && fileB.endsWith('.json')) {
        const diff = diffDocs(readJson(fileA), readJson(fileB));
        return finish(okEnvelope(cmdName, diff), EXIT_CODES.OK, jsonMode);
      }
      const res = computeVisualDiff(path.resolve(fileA), path.resolve(fileB), {
        minSsim: flags['min-ssim'] !== undefined ? Number(flags['min-ssim']) : undefined,
        minPsnr: flags['min-psnr'] !== undefined ? Number(flags['min-psnr']) : undefined,
      });
      return finish(
        res.ok ? okEnvelope(cmdName, res) : errorEnvelope(cmdName, res.issues, [], res),
        res.ok ? EXIT_CODES.OK : EXIT_CODES.ERROR,
        jsonMode,
      );
    }

    if (sub === 'validate') {
      const filePath = positionals[1];
      if (!filePath) {
        return finish(
          errorEnvelope(cmdName, createIssue('QA_MISSING_ARG', 'Usage: qa validate <file.json> [--kind report|config|shots]')),
          EXIT_CODES.VALIDATION_ERROR,
          jsonMode,
        );
      }
      const doc = readJson(filePath);
      const kind = flags.kind ?? (doc.shots ? 'shots' : doc.summary && doc.checks ? 'report' : 'config');
      const v = kind === 'report' ? validateQaReport(doc) : kind === 'shots' ? validateQaShots(doc) : validateQaConfig(doc);
      if (v.valid) {
        return finish(okEnvelope(cmdName, { kind, valid: true, file: filePath }), EXIT_CODES.OK, jsonMode);
      }
      return finish(errorEnvelope(cmdName, v.issues, [], { kind, valid: false, file: filePath }), EXIT_CODES.VALIDATION_ERROR, jsonMode);
    }

    return finish(
      errorEnvelope(cmdName, createIssue('QA_UNKNOWN_COMMAND', `Unknown qa command: "${sub}"`, { hint: 'Use: run, collisions, foot-slide, clipping, reachability, capture, diff, validate' })),
      EXIT_CODES.VALIDATION_ERROR,
      jsonMode,
    );
  } catch (err) {
    return finish(errorEnvelope(cmdName, err), EXIT_CODES.ERROR, jsonMode);
  }
}

// Standalone execution guard
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runQaCli(process.argv.slice(2)).then((res) => {
    process.stdout.write(`${res.output}\n`);
    process.exitCode = res.exitCode;
  });
}
