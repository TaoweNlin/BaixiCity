// Toolchain and workspace diagnostics for `arcforge2 doctor`.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { diagnostic, envelope } from './envelope.js';

const CLI_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_WORKSPACE_ROOT = path.resolve(CLI_ROOT, '..', '..');
const EXPECTED_KERNELS = ['stream', 'route', 'mesh-compiler', 'bake-tree', 'contact'];

function parseNodeVersion(ver) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(ver);
  if (!m) return { major: 0, minor: 0, patch: 0 };
  return { major: +m[1], minor: +m[2], patch: +m[3] };
}

function checkNode() {
  const version = process.version;
  const v = parseNodeVersion(version);
  const ok = v.major > 22 || (v.major === 22 && v.minor >= 12);
  return { ok, version, required: '>=22.12' };
}

function checkPython() {
  const candidates = [];
  if (process.env.PYTHON) candidates.push(process.env.PYTHON);
  candidates.push('python', 'python3');
  let foundBin = null;
  let version = null;
  let lzma = false;

  for (const bin of candidates) {
    const r = spawnSync(bin, ['-c', 'import sys,lzma;print(sys.version.split()[0]+"|lzma")'], {
      encoding: 'utf8',
      windowsHide: true
    });
    if (r.status === 0 && r.stdout) {
      const [ver, tag] = r.stdout.trim().split('|');
      foundBin = bin;
      version = ver;
      lzma = tag === 'lzma';
      break;
    }
    const rv = spawnSync(bin, ['-c', 'import sys;print(sys.version.split()[0])'], {
      encoding: 'utf8',
      windowsHide: true
    });
    if (rv.status === 0 && rv.stdout) {
      foundBin = bin;
      version = rv.stdout.trim();
      lzma = false;
      break;
    }
  }
  return {
    ok: Boolean(foundBin && lzma),
    optional: true,
    available: Boolean(foundBin),
    binary: foundBin,
    version,
    lzma
  };
}

function probeZig(bin, source) {
  try {
    const r = spawnSync(bin, ['version'], { encoding: 'utf8', windowsHide: true });
    if (r.status === 0 && r.stdout && r.stdout.trim()) {
      return {
        available: true,
        optional: true,
        source,
        path: bin,
        version: r.stdout.trim()
      };
    }
  } catch {
    // ignore missing binary
  }
  return null;
}

function checkZig(workspaceRoot) {
  const candidates = [];
  if (process.env.ZIG) {
    candidates.push({ bin: process.env.ZIG, source: 'env:ZIG' });
  }
  // Optional sibling toolchain probe (never bundled into runtime code).
  const siblingZig = path.resolve(workspaceRoot, '..', 'BaixiCity', 'output', 'toolchain', 'ziglang', 'zig.exe');
  if (fs.existsSync(siblingZig)) {
    candidates.push({ bin: siblingZig, source: 'local-toolchain' });
  }
  candidates.push({ bin: 'zig', source: 'PATH' });

  for (const c of candidates) {
    const hit = probeZig(c.bin, c.source);
    if (hit) return { ok: true, ...hit };
  }
  return {
    ok: true,
    available: false,
    optional: true,
    source: null,
    path: null,
    version: null,
    note: 'Zig missing — using verified prebuilt .wasm kernels'
  };
}

function checkNpmPackage(name, workspaceRoot) {
  const bases = [workspaceRoot, CLI_ROOT];
  for (const base of bases) {
    try {
      const req = createRequire(path.join(base, 'package.json'));
      const resolved = req.resolve(name);
      const pkgDir = path.dirname(resolved);
      // Walk up for package.json
      let dir = pkgDir;
      let version = null;
      let foundRoot = null;
      for (let i = 0; i < 4; i++) {
        const candidate = path.join(dir, 'package.json');
        if (fs.existsSync(candidate)) {
          const pj = JSON.parse(fs.readFileSync(candidate, 'utf8'));
          if (pj.name === name) {
            version = pj.version;
            foundRoot = dir;
            break;
          }
        }
        const parent = path.dirname(dir);
        if (parent === dir) break;
        dir = parent;
      }
      const extra = {};
      if (name === 'three' && foundRoot) {
        const corePath = path.join(foundRoot, 'build', 'three.core.js');
        extra.hasThreeCore = fs.existsSync(corePath);
      }
      return { ok: true, version, resolved, ...extra };
    } catch {
      // try next base
    }
  }
  return { ok: false, version: null, resolved: null };
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function checkWasmKernels(workspaceRoot) {
  const wasmDir = path.join(workspaceRoot, 'packages', 'wasm');
  const manifestPath = path.join(wasmDir, 'manifest.json');
  const kernelsDir = path.join(wasmDir, 'kernels');

  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      manifestPath,
      verifiedCount: 0,
      expectedCount: EXPECTED_KERNELS.length,
      kernels: EXPECTED_KERNELS.map(name => ({ name, ok: false, error: 'manifest.json missing' }))
    };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    return {
      ok: false,
      manifestPath,
      verifiedCount: 0,
      expectedCount: EXPECTED_KERNELS.length,
      kernels: [{ name: 'manifest', ok: false, error: err.message }]
    };
  }

  const entries = manifest.kernels ?? manifest;
  const results = [];
  for (const name of EXPECTED_KERNELS) {
    const meta = Array.isArray(entries)
      ? entries.find(k => (k.id ?? k.name) === name)
      : entries[name];
    if (!meta) {
      results.push({ name, ok: false, error: 'Missing from manifest.json' });
      continue;
    }
    const relFile = meta.wasm ?? meta.file ?? meta.path ?? `${name}.wasm`;
    const candidates = [
      path.resolve(wasmDir, relFile),
      path.join(kernelsDir, path.basename(relFile)),
      path.join(kernelsDir, `${name}.wasm`)
    ];
    const wasmPath = candidates.find(p => fs.existsSync(p));
    if (!wasmPath) {
      results.push({ name, ok: false, error: `Missing .wasm file (${relFile})` });
      continue;
    }
    try {
      const bytes = fs.readFileSync(wasmPath);
      const actualSha = sha256(bytes);
      const expectedSha = meta.sha256 ?? meta.wasmSha256 ?? null;
      const mod = new WebAssembly.Module(bytes);
      const importCount = WebAssembly.Module.imports(mod).length;
      const shaOk = !expectedSha || actualSha === expectedSha;
      const zeroImports = importCount === 0;
      const ok = shaOk && zeroImports;
      results.push({
        name,
        ok,
        bytes: bytes.length,
        sha256: actualSha,
        shaMatch: shaOk,
        importCount,
        zeroImports
      });
    } catch (err) {
      results.push({ name, ok: false, error: err.message });
    }
  }

  const verifiedCount = results.filter(k => k.ok).length;
  return {
    ok: verifiedCount === EXPECTED_KERNELS.length,
    manifestPath,
    verifiedCount,
    expectedCount: EXPECTED_KERNELS.length,
    kernels: results
  };
}

export function runDoctor(options = {}) {
  const workspaceRoot = path.resolve(options.workspaceRoot ?? DEFAULT_WORKSPACE_ROOT);
  const warnings = [];
  const errors = [];

  const node = checkNode();
  if (!node.ok) {
    errors.push(diagnostic('NODE_VERSION', `Node ${node.version} does not satisfy ${node.required}`));
  }

  const python = checkPython();
  if (!python.ok) {
    warnings.push(diagnostic('PYTHON_LZMA_UNAVAILABLE', 'Python 3 with lzma unavailable; builds will fall back to Node gzip', { severity: 'warning' }));
  }

  const zig = checkZig(workspaceRoot);
  if (!zig.available) {
    warnings.push(diagnostic('ZIG_OPTIONAL_MISSING', zig.note, { severity: 'warning' }));
  }

  const esbuild = checkNpmPackage('esbuild', workspaceRoot);
  if (!esbuild.ok) {
    errors.push(diagnostic('ESBUILD_MISSING', 'esbuild package not found'));
  }

  const three = checkNpmPackage('three', workspaceRoot);
  if (!three.ok) {
    errors.push(diagnostic('THREE_MISSING', 'three package not found'));
  }

  const wasm = checkWasmKernels(workspaceRoot);
  if (!wasm.ok) {
    errors.push(diagnostic('WASM_VERIFY_FAILED', `Verified ${wasm.verifiedCount}/${wasm.expectedCount} Wasm kernels`));
  }

  const data = {
    engine: 'ArcForge2',
    version: '2.1.0',
    workspaceRoot,
    node,
    python,
    zig,
    esbuild,
    three,
    wasm
  };

  return envelope('doctor', {
    ok: errors.length === 0,
    data,
    warnings,
    errors
  });
}
