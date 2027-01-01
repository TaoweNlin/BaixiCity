#!/usr/bin/env node
/**
 * ArcForge 2.1 Wasm SIMD Build & Verification Tool.
 *
 * Usage:
 *   node scripts/build-wasm.mjs --verify [--json]
 *   node scripts/build-wasm.mjs --rebuild [--json]
 *
 * Supply Zig through ZIG or PATH when rebuilding.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WASM_PKG = path.join(ROOT, 'packages', 'wasm');
const MANIFEST_PATH = path.join(WASM_PKG, 'manifest.json');

const args = new Set(process.argv.slice(2));
const mode = args.has('--rebuild') ? 'rebuild' : 'verify';
const jsonOut = args.has('--json');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function resolveZig() {
  const candidates = [];
  if (process.env.ZIG) candidates.push(process.env.ZIG);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const probe = spawnSync('zig', ['version'], { windowsHide: true, encoding: 'utf8' });
  if (!probe.error && probe.status === 0) return 'zig';
  return null;
}

function readManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

async function verifyAll(manifest) {
  const results = [];
  const errors = [];

  for (const [id, entry] of Object.entries(manifest.kernels)) {
    const binPath = path.join(WASM_PKG, entry.binary);
    if (!fs.existsSync(binPath)) {
      errors.push(`${id}: missing binary ${entry.binary}`);
      continue;
    }
    const bytes = fs.readFileSync(binPath);
    const actualHash = sha256(bytes);
    const actualBytes = bytes.byteLength;

    let importsCount = -1;
    let exportNames = [];
    try {
      const mod = await WebAssembly.compile(bytes);
      importsCount = WebAssembly.Module.imports(mod).length;
      exportNames = WebAssembly.Module.exports(mod)
        .filter((e) => e.kind === 'function')
        .map((e) => e.name);
    } catch (err) {
      errors.push(`${id}: WebAssembly.compile failed: ${err.message}`);
      continue;
    }

    const okSize = actualBytes === entry.bytes;
    const okHash = actualHash === entry.sha256;
    const okImports = importsCount === 0;
    const missingExports = entry.exports.filter((name) => !exportNames.includes(name));

    if (!okSize) errors.push(`${id}: byte size mismatch (expected ${entry.bytes}, got ${actualBytes})`);
    if (!okHash) errors.push(`${id}: SHA-256 mismatch (expected ${entry.sha256}, got ${actualHash})`);
    if (!okImports) errors.push(`${id}: expected 0 imports, got ${importsCount}`);
    if (missingExports.length) errors.push(`${id}: missing exports: ${missingExports.join(', ')}`);

    results.push({
      id,
      bytes: actualBytes,
      sha256: actualHash,
      imports: importsCount,
      exports: exportNames,
      ok: okSize && okHash && okImports && missingExports.length === 0,
    });
  }

  return { ok: errors.length === 0, mode: 'verify', kernels: results, errors };
}

async function rebuildAll(manifest) {
  const zig = resolveZig();
  if (!zig) {
    return {
      ok: false,
      mode: 'rebuild',
      kernels: [],
      errors: ['Zig compiler not found in ZIG or PATH'],
    };
  }

  const verProbe = spawnSync(zig, ['version'], { windowsHide: true, encoding: 'utf8' });
  const zigVersion = (verProbe.stdout || '').trim() || 'unknown';
  const cacheDir = path.join(ROOT, 'tmp', 'zig-cache');
  const localCacheDir = path.join(ROOT, 'tmp', 'zig-local');
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.mkdirSync(localCacheDir, { recursive: true });

  const env = {
    ...process.env,
    ZIG_GLOBAL_CACHE_DIR: cacheDir,
    ZIG_LOCAL_CACHE_DIR: localCacheDir,
  };

  const results = [];
  const errors = [];

  for (const [id, entry] of Object.entries(manifest.kernels)) {
    const srcPath = path.join(WASM_PKG, entry.source);
    const outPath = path.join(WASM_PKG, entry.binary);
    const flags = [
      'c++',
      '-target', 'wasm32-freestanding',
      '-nostdlib',
      '-nostdinc++',
      '-O3',
      '-msimd128',
      '-std=c++17',
      '-fno-rtti',
      '-fno-exceptions',
      '-fno-builtin',
      '-Wl,--no-entry',
      '-Wl,--export-memory',
      ...(entry.extraFlags || []),
      ...entry.exports.map((exp) => `-Wl,--export=${exp}`),
      '-Wl,--strip-all',
      '-o', outPath,
      srcPath,
    ];

    const task = spawnSync(zig, flags, {
      cwd: WASM_PKG,
      env,
      windowsHide: true,
      encoding: 'utf8',
    });

    if (task.error || task.status !== 0) {
      errors.push(`${id}: zig failed: ${task.error?.message || task.stderr || task.status}`);
      continue;
    }

    const bytes = fs.readFileSync(outPath);
    const mod = await WebAssembly.compile(bytes);
    const importsCount = WebAssembly.Module.imports(mod).length;
    if (importsCount !== 0) {
      errors.push(`${id}: rebuilt wasm has ${importsCount} unexpected imports`);
      continue;
    }

    const hash = sha256(bytes);
    entry.bytes = bytes.byteLength;
    entry.sha256 = hash;
    entry.imports = 0;

    results.push({ id, bytes: bytes.byteLength, sha256: hash, imports: 0, ok: true });
  }

  if (errors.length === 0) {
    manifest.compiler = `zig c++ ${zigVersion}`;
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  }

  return { ok: errors.length === 0, mode: 'rebuild', zig, zigVersion, kernels: results, errors };
}

const manifest = readManifest();
const report = mode === 'rebuild' ? await rebuildAll(manifest) : await verifyAll(manifest);

if (jsonOut) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`[build-wasm:${report.mode}] ${report.ok ? 'PASS' : 'FAIL'}`);
  for (const k of report.kernels) {
    console.log(`  ${k.ok ? 'OK  ' : 'FAIL'} ${k.id.padEnd(14)} ${String(k.bytes).padStart(6)} B  imports=${k.imports}  sha256=${k.sha256.slice(0, 12)}...`);
  }
  for (const e of report.errors) {
    console.error(`  ERROR: ${e}`);
  }
}

process.exit(report.ok ? 0 : 1);
