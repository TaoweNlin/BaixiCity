/**
 * Headless WebGPU Browser QA Runner (Node.js wrapper around `browser-runner.py` / Playwright).
 *
 * Enforces ALL mandatory safety invariants:
 * - Free RAM gate (`>= 8 GiB` default, configurable for dry-run / probe tests).
 * - PID/lockfile single-GPU-browser mutex (never spawns >1 heavy GPU browser concurrently).
 * - Injects `no-pointer-lock.js` before first navigation and asserts `requestPointerLock === undefined`.
 * - Asserts `0` console/page/WebGPU errors and `0` external network requests on offline `file://` targets.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const NO_POINTER_LOCK_GUARD_PATH = path.join(HERE, 'no-pointer-lock.js');
export const BROWSER_RUNNER_SCRIPT_PATH = path.join(HERE, 'browser-runner.py');
export const DEFAULT_MIN_FREE_MEMORY_GIB = 8;
export const DEFAULT_LOCK_FILE = path.join(os.tmpdir(), 'arcforge2-gpu-browser.lock');

/**
 * Read the exact `no-pointer-lock.js` init script source injected into every test page.
 */
export function loadNoPointerLockGuard() {
  return fs.readFileSync(NO_POINTER_LOCK_GUARD_PATH, 'utf8');
}

/**
 * Check host available RAM against the minimum threshold (default 8 GiB).
 *
 * @param {{ minFreeMemoryGiB?: number; freeBytes?: number; totalBytes?: number }} [options]
 */
export function checkSystemMemory(options = {}) {
  const minFreeMemoryGiB = options.minFreeMemoryGiB !== undefined
    ? Number(options.minFreeMemoryGiB)
    : DEFAULT_MIN_FREE_MEMORY_GIB;
  const freeBytes = options.freeBytes !== undefined ? Number(options.freeBytes) : os.freemem();
  const totalBytes = options.totalBytes !== undefined ? Number(options.totalBytes) : os.totalmem();
  const freeGiB = freeBytes / (1024 ** 3);
  const totalGiB = totalBytes / (1024 ** 3);
  const ok = freeGiB >= minFreeMemoryGiB;
  return {
    ok,
    freeBytes,
    totalBytes,
    freeGiB: Number(freeGiB.toFixed(2)),
    totalGiB: Number(totalGiB.toFixed(2)),
    minFreeMemoryGiB,
    message: ok
      ? `Free RAM ${freeGiB.toFixed(2)} GiB meets threshold >= ${minFreeMemoryGiB} GiB`
      : `Insufficient free RAM: ${freeGiB.toFixed(2)} GiB < required ${minFreeMemoryGiB} GiB`,
  };
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    // EPERM means the process exists owned by another user
    return err && err.code === 'EPERM';
  }
}

function readLockInfo(lockFile) {
  try {
    const raw = fs.readFileSync(lockFile, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Acquire an exclusive PID/lockfile mutex ensuring at most one heavy GPU browser runs at a time.
 * Automatically reclaims stale locks whose owning PID is no longer alive or past `staleMs`.
 *
 * @param {{ lockFile?: string; pid?: number; label?: string; staleMs?: number }} [options]
 */
export function acquireBrowserLock(options = {}) {
  const lockFile = path.resolve(options.lockFile ?? DEFAULT_LOCK_FILE);
  const pid = options.pid ?? process.pid;
  const label = String(options.label ?? 'arcforge2-qa');
  const staleMs = Number(options.staleMs ?? 10 * 60 * 1000);
  const token = `${pid}-${Date.now()}-${randomBytes(6).toString('hex')}`;

  fs.mkdirSync(path.dirname(lockFile), { recursive: true });

  const tryCreate = () => {
    const fd = fs.openSync(lockFile, 'wx');
    const payload = {
      pid,
      token,
      label,
      host: os.hostname(),
      acquiredAt: new Date().toISOString(),
      acquiredAtMs: Date.now(),
    };
    fs.writeFileSync(fd, JSON.stringify(payload, null, 2), 'utf8');
    fs.closeSync(fd);
    return { lockFile, ...payload, released: false };
  };

  try {
    return tryCreate();
  } catch (err) {
    if (err?.code !== 'EEXIST') throw err;
  }

  // Inspect existing lock to detect stale dead-PID lock vs live concurrent browser
  const existing = readLockInfo(lockFile);
  const ageMs = existing?.acquiredAtMs ? Date.now() - Number(existing.acquiredAtMs) : Infinity;
  const alive = existing?.pid ? isPidAlive(Number(existing.pid)) : false;

  if (!alive || ageMs > staleMs) {
    try {
      fs.unlinkSync(lockFile);
    } catch (unlinkErr) {
      if (unlinkErr?.code !== 'ENOENT') throw unlinkErr;
    }
    return tryCreate();
  }

  const busyErr = new Error(
    `Single-GPU-browser mutex is held by live PID ${existing.pid} (${existing.label ?? 'unknown'}) at ${lockFile}`,
  );
  busyErr.code = 'QA_BROWSER_LOCK_BUSY';
  busyErr.holder = existing;
  throw busyErr;
}

/**
 * Release a previously acquired GPU browser lockfile.
 * Safe and idempotent; verifies ownership token when provided so a caller never unlinks another holder's lock.
 *
 * @param {{ lockFile: string; token?: string; released?: boolean } | string} lockOrPath
 */
export function releaseBrowserLock(lockOrPath) {
  if (!lockOrPath) return false;
  const isObj = typeof lockOrPath === 'object';
  const lockFile = path.resolve(isObj ? lockOrPath.lockFile : lockOrPath);
  const expectedToken = isObj ? lockOrPath.token : null;

  if (!fs.existsSync(lockFile)) {
    if (isObj) lockOrPath.released = true;
    return false;
  }

  if (expectedToken) {
    const info = readLockInfo(lockFile);
    if (info && info.token && info.token !== expectedToken) {
      return false;
    }
  }

  try {
    fs.unlinkSync(lockFile);
    if (isObj) lockOrPath.released = true;
    return true;
  } catch (err) {
    if (err?.code === 'ENOENT') {
      if (isObj) lockOrPath.released = true;
      return false;
    }
    throw err;
  }
}

/**
 * Execute an async function while holding the single-GPU-browser mutex.
 */
export async function withBrowserLock(fn, options = {}) {
  const lock = acquireBrowserLock(options);
  try {
    return await fn(lock);
  } finally {
    releaseBrowserLock(lock);
  }
}

/**
 * Build the Python subprocess command and config payload for invoking `browser-runner.py`.
 */
export function buildBrowserRunnerCommand(options = {}) {
  const pythonBin = options.pythonBin ?? 'python';
  const configPath = path.resolve(options.configPath ?? path.join(os.tmpdir(), 'arcforge2-qa-browser-config.json'));
  const guardPath = path.resolve(options.guardPath ?? NO_POINTER_LOCK_GUARD_PATH);
  const scriptPath = path.resolve(options.scriptPath ?? BROWSER_RUNNER_SCRIPT_PATH);

  return {
    command: pythonBin,
    args: [scriptPath, configPath],
    configPath,
    guardPath,
    scriptPath,
    payload: {
      targetHtml: options.targetHtml ? path.resolve(options.targetHtml) : '',
      outDir: options.outDir ? path.resolve(options.outDir) : path.resolve('./qa-out'),
      guardPath,
      width: Number(options.width ?? 1280),
      height: Number(options.height ?? 720),
      timeoutMs: Number(options.timeoutMs ?? 45000),
      settleMs: Number(options.settleMs ?? 250),
      offline: options.offline !== false,
      shots: Array.isArray(options.shots) ? options.shots : [],
      frames: Number(options.frames ?? 0),
      fps: Number(options.fps ?? 30),
      encodeVideo: Boolean(options.encodeVideo),
      ...(options.channel ? { channel: options.channel } : {}),
    },
  };
}

/**
 * Probe host prerequisites for the headless WebGPU browser runner WITHOUT launching a browser.
 */
export function probeBrowserRunner(options = {}) {
  const pythonBin = options.pythonBin ?? 'python';
  const mem = checkSystemMemory({ minFreeMemoryGiB: options.minFreeMemoryGiB });
  const guardExists = fs.existsSync(NO_POINTER_LOCK_GUARD_PATH);
  const guardSource = guardExists ? loadNoPointerLockGuard() : '';
  const guardValid = guardSource.includes('requestPointerLock') && guardSource.includes('configurable: false');
  const scriptExists = fs.existsSync(BROWSER_RUNNER_SCRIPT_PATH);

  let pythonVersion = null;
  let playwrightAvailable = false;
  let ffmpegPath = null;

  try {
    const pyCheck = spawnSync(pythonBin, ['--version'], { encoding: 'utf8', timeout: 5000 });
    if (pyCheck.status === 0) {
      pythonVersion = (pyCheck.stdout || pyCheck.stderr).trim();
      const pwCheck = spawnSync(pythonBin, ['-c', 'import playwright; print("ok")'], { encoding: 'utf8', timeout: 10000 });
      playwrightAvailable = pwCheck.status === 0 && (pwCheck.stdout || '').includes('ok');
    }
  } catch {
    // python unavailable
  }

  try {
    const ffCheck = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['ffmpeg'], { encoding: 'utf8', timeout: 5000 });
    if (ffCheck.status === 0) {
      ffmpegPath = (ffCheck.stdout || '').split(/\r?\n/).find(Boolean)?.trim() ?? null;
    }
  } catch {
    // ffmpeg optional
  }

  const lockFile = path.resolve(options.lockFile ?? DEFAULT_LOCK_FILE);
  const lockInfo = fs.existsSync(lockFile) ? readLockInfo(lockFile) : null;
  const lockHeld = Boolean(lockInfo?.pid && isPidAlive(Number(lockInfo.pid)));

  return {
    ok: guardValid && scriptExists && Boolean(pythonVersion) && playwrightAvailable && mem.ok,
    python: { bin: pythonBin, version: pythonVersion, available: Boolean(pythonVersion) },
    playwright: { available: playwrightAvailable },
    ffmpeg: { available: Boolean(ffmpegPath), path: ffmpegPath },
    guard: { path: NO_POINTER_LOCK_GUARD_PATH, exists: guardExists, valid: guardValid },
    runnerScript: { path: BROWSER_RUNNER_SCRIPT_PATH, exists: scriptExists },
    memory: mem,
    lock: { file: lockFile, held: lockHeld, holder: lockHeld ? lockInfo : null },
  };
}

/**
 * Execute the headless WebGPU browser QA runner enforcing:
 * 1. RAM gate (`>= minFreeMemoryGiB`, default 8 GiB unless `allowLowMemory: true`)
 * 2. Exclusive PID/lockfile single-GPU-browser mutex
 * 3. `no-pointer-lock.js` injection + verification before navigation
 * 4. Zero console/page/WebGPU errors and zero external network requests
 */
export async function runBrowserQa(options = {}) {
  const t0 = performance.now();
  const issues = [];

  if (!options.targetHtml) {
    throw new TypeError('runBrowserQa requires options.targetHtml');
  }

  const mem = checkSystemMemory({ minFreeMemoryGiB: options.minFreeMemoryGiB });
  if (!mem.ok && !options.allowLowMemory) {
    issues.push({
      code: 'QA_LOW_MEMORY',
      path: 'environment/memory',
      message: mem.message,
      hint: 'Free memory to >= 8 GiB or pass allowLowMemory: true only for controlled dry-runs.',
      severity: 'error',
    });
    return {
      ok: false,
      pointerLockDisabled: false,
      memory: mem,
      consoleErrors: [],
      pageErrors: [],
      webgpuErrors: [],
      externalRequests: [],
      artifacts: [],
      telemetry: {},
      metrics: { freeMemoryGiB: mem.freeGiB, minFreeMemoryGiB: mem.minFreeMemoryGiB },
      durationMs: Number((performance.now() - t0).toFixed(3)),
      issues,
    };
  }

  return withBrowserLock(async () => {
    const outDir = path.resolve(options.outDir ?? path.join(os.tmpdir(), `arcforge2-qa-${Date.now()}`));
    fs.mkdirSync(outDir, { recursive: true });
    const configPath = path.join(outDir, 'browser-runner.config.json');
    const cmd = buildBrowserRunnerCommand({ ...options, outDir, configPath });
    fs.writeFileSync(configPath, JSON.stringify(cmd.payload, null, 2), 'utf8');

    const proc = spawnSync(cmd.command, cmd.args, {
      encoding: 'utf8',
      timeout: Number(options.processTimeoutMs ?? 120000),
      maxBuffer: 10 * 1024 * 1024,
    });

    if (proc.error) {
      issues.push({
        code: 'QA_BROWSER_SPAWN_ERROR',
        path: 'browser',
        message: `Failed to spawn Python Playwright runner: ${proc.error.message}`,
        severity: 'error',
      });
      return {
        ok: false,
        pointerLockDisabled: false,
        memory: mem,
        consoleErrors: [],
        pageErrors: [],
        webgpuErrors: [],
        externalRequests: [],
        artifacts: [],
        telemetry: {},
        metrics: { freeMemoryGiB: mem.freeGiB },
        durationMs: Number((performance.now() - t0).toFixed(3)),
        issues,
      };
    }

    const stdout = (proc.stdout || '').trim();
    const lastLine = stdout.split(/\r?\n/).filter(Boolean).pop() ?? '';
    let parsed = null;
    try {
      parsed = JSON.parse(lastLine);
    } catch {
      issues.push({
        code: 'QA_BROWSER_BAD_OUTPUT',
        path: 'browser',
        message: `Browser runner returned non-JSON output (exit=${proc.status}): ${(proc.stderr || stdout).slice(0, 400)}`,
        severity: 'error',
      });
      return {
        ok: false,
        pointerLockDisabled: false,
        memory: mem,
        consoleErrors: [],
        pageErrors: [],
        webgpuErrors: [],
        externalRequests: [],
        artifacts: [],
        telemetry: {},
        metrics: { freeMemoryGiB: mem.freeGiB },
        durationMs: Number((performance.now() - t0).toFixed(3)),
        issues,
      };
    }

    if (!parsed.pointerLockDisabled) {
      issues.push({
        code: 'QA_POINTER_LOCK_NOT_DISABLED',
        path: 'browser/pointerLock',
        message: 'Element.prototype.requestPointerLock was not safely disabled before navigation.',
        severity: 'error',
      });
    }
    for (const err of parsed.consoleErrors ?? []) {
      issues.push({ code: 'QA_CONSOLE_ERROR', path: 'browser/console', message: err, severity: 'error' });
    }
    for (const err of parsed.pageErrors ?? []) {
      issues.push({ code: 'QA_PAGE_ERROR', path: 'browser/page', message: err, severity: 'error' });
    }
    for (const err of parsed.webgpuErrors ?? []) {
      issues.push({ code: 'QA_WEBGPU_ERROR', path: 'browser/webgpu', message: err, severity: 'error' });
    }
    for (const url of parsed.externalRequests ?? []) {
      issues.push({
        code: 'QA_EXTERNAL_REQUEST',
        path: 'browser/network',
        message: `Blocked external network request on offline target: ${url}`,
        severity: 'error',
      });
    }

    const ok = Boolean(parsed.ok && issues.length === 0);
    return {
      ok,
      pointerLockDisabled: Boolean(parsed.pointerLockDisabled),
      memory: mem,
      consoleErrors: parsed.consoleErrors ?? [],
      pageErrors: parsed.pageErrors ?? [],
      webgpuErrors: parsed.webgpuErrors ?? [],
      externalRequests: parsed.externalRequests ?? [],
      artifacts: parsed.artifacts ?? [],
      telemetry: parsed.telemetry ?? {},
      metrics: {
        freeMemoryGiB: mem.freeGiB,
        consoleErrorCount: (parsed.consoleErrors ?? []).length,
        pageErrorCount: (parsed.pageErrors ?? []).length,
        webgpuErrorCount: (parsed.webgpuErrors ?? []).length,
        externalRequestCount: (parsed.externalRequests ?? []).length,
        artifactCount: (parsed.artifacts ?? []).length,
        pointerLockDisabled: Boolean(parsed.pointerLockDisabled),
      },
      durationMs: Number((performance.now() - t0).toFixed(3)),
      issues,
    };
  }, {
    lockFile: options.lockFile,
    label: options.lockLabel ?? path.basename(options.targetHtml),
    staleMs: options.lockStaleMs,
  });
}
