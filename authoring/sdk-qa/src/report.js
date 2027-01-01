/**
 * Unified QA report builder and multi-auditor suite runner.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sha256Hex, stableId } from '@arcforge2/sdk-core';
import { auditCollisions } from './auditors/collisions.js';
import { auditFootSliding } from './auditors/foot-slide.js';
import { auditClipping } from './auditors/clipping.js';
import { auditReachability } from './auditors/reachability.js';
import { computeVisualDiff } from './auditors/visual-diff.js';
import { runBrowserQa } from './browser-runner.js';
import { assertValidQaReport } from './schema.js';

function normalizeDiagnostic(issue, defaultSeverity = 'error') {
  const severity = ['error', 'warning', 'info'].includes(issue?.severity)
    ? issue.severity
    : defaultSeverity;
  const out = {
    code: String(issue?.code ?? 'QA_ISSUE'),
    path: String(issue?.path ?? '/'),
    message: String(issue?.message ?? 'Unknown QA issue'),
    severity,
  };
  if (typeof issue?.hint === 'string') out.hint = issue.hint;
  if (issue?.data && typeof issue.data === 'object' && !Array.isArray(issue.data)) {
    out.data = issue.data;
  }
  return out;
}

/**
 * Create a single schema-valid QA check record.
 */
export function createCheck({
  id,
  category = 'custom',
  status = 'pass',
  message = '',
  durationMs = 0,
  metrics = {},
  issues = [],
}) {
  return {
    id: String(id),
    category,
    status,
    message: String(message),
    durationMs: Math.max(0, Number(durationMs) || 0),
    metrics: metrics && typeof metrics === 'object' ? metrics : {},
    issues: Array.isArray(issues) ? issues.map((i) => normalizeDiagnostic(i)) : [],
  };
}

/**
 * Assemble a complete, schema-validated QA report document.
 */
export function buildQaReport({
  reportId,
  label,
  target,
  seed,
  checks = [],
  metrics = {},
  artifacts = [],
  environment,
  errors = [],
  warnings = [],
  locks = [],
  overrides = {},
  createdAt,
} = {}) {
  const summary = { total: 0, passed: 0, failed: 0, warned: 0, skipped: 0 };
  const collectedErrors = errors.map((e) => normalizeDiagnostic(e, 'error'));
  const collectedWarnings = warnings.map((w) => normalizeDiagnostic(w, 'warning'));

  for (const ch of checks) {
    summary.total++;
    if (ch.status === 'pass') summary.passed++;
    else if (ch.status === 'fail') summary.failed++;
    else if (ch.status === 'warn') summary.warned++;
    else if (ch.status === 'skipped') summary.skipped++;

    for (const iss of ch.issues ?? []) {
      if (iss.severity === 'error') collectedErrors.push(iss);
      else if (iss.severity === 'warning') collectedWarnings.push(iss);
    }
  }

  let status = 'pass';
  if (summary.failed > 0 || collectedErrors.length > 0) status = 'fail';
  else if (summary.warned > 0) status = 'warn';
  else if (summary.total > 0 && summary.skipped === summary.total) status = 'skipped';

  const timestamp = createdAt ?? new Date().toISOString();
  const id = reportId ?? stableId('qar', { label: label ?? 'qa', target: target ?? '', checks: checks.length, seed: seed ?? 0 }, seed ?? 0);

  const report = {
    schemaVersion: '2.0.0',
    reportId: id,
    createdAt: timestamp,
    status,
    summary,
    checks,
    metrics: metrics && typeof metrics === 'object' ? metrics : {},
    artifacts: Array.isArray(artifacts) ? artifacts : [],
    environment: environment ?? {
      platform: os.platform(),
      arch: os.arch(),
      node: process.version,
      freeMemoryGiB: Number((os.freemem() / 1024 ** 3).toFixed(2)),
      totalMemoryGiB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    },
    errors: collectedErrors,
    warnings: collectedWarnings,
    ...(locks && locks.length > 0 ? { locks } : {}),
    ...(overrides && Object.keys(overrides).length > 0 ? { overrides } : {}),
  };
  if (typeof label === 'string') report.label = label;
  if (typeof target === 'string') report.target = target;
  if (Number.isInteger(seed)) report.seed = seed;

  return assertValidQaReport(report);
}

function readJsonRelative(baseDir, filePath) {
  const full = path.isAbsolute(filePath) ? filePath : path.resolve(baseDir, filePath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function hashArtifact(filePath, kind, label) {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  return {
    kind,
    path: filePath.replace(/\\/g, '/'),
    sha256: sha256Hex(buf),
    bytes: buf.byteLength,
    ...(label ? { label } : {}),
  };
}

/**
 * Execute all enabled auditors declared in a QA config object and return a unified QA report.
 */
export async function runQaSuite(config = {}, options = {}) {
  const baseDir = options.baseDir ?? process.cwd();
  const checks = [];
  const artifacts = [];
  const suiteMetrics = {};

  if (config.collisions) {
    const scene = config.collisions.scene
      ?? readJsonRelative(baseDir, config.collisions.scenePath);
    const res = auditCollisions(scene, config.collisions.rules ?? {});
    checks.push(createCheck({
      id: 'collisions',
      category: 'collisions',
      status: res.status,
      message: res.ok
        ? `0 collisions / door blockers across ${res.metrics.collidersChecked} colliders (${res.metrics.mountedCount} mounted fixture(s) allowed)`
        : `${res.issues.length} collision/clearance issue(s) found`,
      durationMs: res.durationMs,
      metrics: res.metrics,
      issues: res.issues,
    }));
    suiteMetrics.collisions = res.metrics;
  }

  if (config.footSlide) {
    const source = config.footSlide.poses
      ?? config.footSlide.clip
      ?? readJsonRelative(baseDir, config.footSlide.clipPath);
    const res = auditFootSliding(source, config.footSlide.spec ?? {});
    checks.push(createCheck({
      id: 'foot-slide',
      category: 'foot-slide',
      status: res.status,
      message: res.ok
        ? `Foot-slide passed across [${res.frameRates.join(', ')}]Hz (peak=${res.metrics.maxPeakSlipMM}mm)`
        : `${res.issues.length} foot-slide/grounding issue(s) found`,
      durationMs: res.durationMs,
      metrics: res.metrics,
      issues: res.issues,
    }));
    suiteMetrics.footSlide = res.metrics;
  }

  if (config.clipping) {
    const prims = config.clipping.primitives
      ?? readJsonRelative(baseDir, config.clipping.primitivesPath);
    const res = auditClipping(prims, config.clipping.options ?? {});
    checks.push(createCheck({
      id: 'clipping',
      category: 'clipping',
      status: res.status,
      message: res.ok
        ? `0 clipping penetrations across ${res.metrics.pairsChecked} pair(s) (peak=${res.metrics.peakDepth}m)`
        : `${res.metrics.penetrationCount} interpenetration(s) found (peak=${res.metrics.peakDepth}m)`,
      durationMs: res.durationMs,
      metrics: res.metrics,
      issues: res.issues,
    }));
    suiteMetrics.clipping = res.metrics;
  }

  if (config.reachability) {
    const navGrid = config.reachability.navGrid
      ?? readJsonRelative(baseDir, config.reachability.navGridPath);
    const res = await auditReachability(
      navGrid,
      config.reachability.queries ?? [],
      config.reachability.options ?? {},
    );
    checks.push(createCheck({
      id: 'reachability',
      category: 'reachability',
      status: res.status,
      message: res.ok
        ? `All ${res.metrics.queriesChecked} route.wasm reachability query/queries passed`
        : `${res.metrics.failedCount}/${res.metrics.queriesChecked} reachability query/queries failed`,
      durationMs: res.durationMs,
      metrics: res.metrics,
      issues: res.issues,
    }));
    suiteMetrics.reachability = res.metrics;
  }

  if (Array.isArray(config.visualDiff)) {
    for (let i = 0; i < config.visualDiff.length; i++) {
      const pair = config.visualDiff[i];
      const refPath = path.isAbsolute(pair.reference) ? pair.reference : path.resolve(baseDir, pair.reference);
      const candPath = path.isAbsolute(pair.candidate) ? pair.candidate : path.resolve(baseDir, pair.candidate);
      const res = computeVisualDiff(refPath, candPath, {
        minSsim: pair.minSsim,
        minPsnr: pair.minPsnr,
      });
      const id = pair.id ?? `visual-diff-${i}`;
      checks.push(createCheck({
        id,
        category: 'visual-diff',
        status: res.status,
        message: res.ok
          ? `Visual diff "${id}" passed (SSIM=${res.ssim}, PSNR=${res.psnr}dB)`
          : `Visual diff "${id}" failed (SSIM=${res.ssim}, PSNR=${res.psnr}dB)`,
        durationMs: res.durationMs,
        metrics: res.metrics,
        issues: res.issues,
      }));
    }
  }

  if (config.browser && config.browser.targetHtml && !options.skipBrowser) {
    const targetHtml = path.isAbsolute(config.browser.targetHtml)
      ? config.browser.targetHtml
      : path.resolve(baseDir, config.browser.targetHtml);
    const bRes = await runBrowserQa({
      ...config.browser,
      targetHtml,
    });
    checks.push(createCheck({
      id: 'browser',
      category: 'browser',
      status: bRes.ok ? 'pass' : 'fail',
      message: bRes.ok
        ? `WebGPU browser QA passed (pointerLockDisabled=${bRes.pointerLockDisabled}, errors=0, externalRequests=0)`
        : `WebGPU browser QA failed: ${bRes.issues.map((x) => x.message).join('; ')}`,
      durationMs: bRes.durationMs,
      metrics: bRes.metrics,
      issues: bRes.issues,
    }));
    suiteMetrics.browser = bRes.metrics;
    for (const art of bRes.artifacts ?? []) {
      const hashed = hashArtifact(art.path, art.kind, art.label);
      if (hashed) artifacts.push(hashed);
    }
  }

  return buildQaReport({
    label: config.label ?? 'qa-suite',
    target: config.target ?? config.browser?.targetHtml ?? 'headless',
    seed: config.seed,
    checks,
    metrics: suiteMetrics,
    artifacts,
  });
}
