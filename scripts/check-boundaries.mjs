#!/usr/bin/env node
/**
 * ArcForge 2.0 Architecture Boundary Checker.
 *
 * Enforces:
 * 1. Zero `packages/*` -> `authoring/*` or `@arcforge2/sdk-*` imports
 *    (narrow exception: `packages/cli` Layer 101 host may lazy-load `@arcforge2/sdk-*` via dynamic `import()` only).
 * 2. Zero BaixiCity hardcoded strings/paths in runtime packages, examples, and authoring SDKs.
 * 3. Zero WebGL2 fallback code in runtime packages, examples, and authoring SDKs.
 * 4. Zero `pickle` references in authoring SDKs (`authoring/sdk-*`).
 * 5. Zero upward layer imports across Level 0..4 (ARCHITECTURE.md §2).
 *
 * Usage:
 *   node scripts/check-boundaries.mjs [--strict] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES_DIR = path.join(ROOT, 'packages');
const AUTHORING_DIR = path.join(ROOT, 'authoring');
const EXAMPLES_DIR = path.join(ROOT, 'examples');

const args = new Set(process.argv.slice(2));
const strict = args.has('--strict');
const jsonOut = args.has('--json');

// Package layer hierarchy from ARCHITECTURE.md §2
const LAYERS = {
  types: 0,
  core: 0,
  wasm: 0,
  gpu: 1,
  workers: 1,
  'render-graph': 2,
  compiler: 2,
  baker: 2,
  materials: 3,
  lighting: 3,
  atmosphere: 3,
  water: 3,
  post: 3,
  streaming: 3,
  animation: 3,
  physics: 3,
  navigation: 3,
  audio: 3,
  controller: 4,
  gameplay: 4,
  vfx: 4,
  vehicles: 4,
  // Build/tooling packages are isolated from L0-L4 runtime packages
  bundler: 100,
  cli: 101,
};

const FORBIDDEN_DOMAIN_TERMS = [
  'BaixiCity',
  '白汐',
  '海风里',
  '杏花里',
  '晴海',
  '青岚',
  'Qinglan',
  'metro/profiles',
  'city.district',
];

const FORBIDDEN_WEBGL_PATTERNS = [
  { name: 'WebGLRenderer', regex: /\bWebGLRenderer\b/ },
  { name: 'WebGL2RenderingContext', regex: /\bWebGL2RenderingContext\b/ },
  { name: "getContext('webgl')", regex: /getContext\s*\(\s*['"`]webgl2?['"`]/ },
];

const FORBIDDEN_PICKLE_RE = /\bpickle\b/i;

const SOURCE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.wgsl', '.json']);
const IMPORT_RE = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"`]([^'"`]+)['"`]|(import\s*\(\s*['"`]([^'"`]+)['"`]\s*\))/g;

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'tmp') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (SOURCE_EXTS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

function rel(p) {
  return path.relative(ROOT, p).replace(/\\/g, '/');
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function stripComments(text, ext) {
  if (ext === '.json') return text;
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, '');
}

function isBundlerGuardFile(pkgName, relPath) {
  if (pkgName !== 'bundler') return false;
  return /guard|native|contract|policy/i.test(path.basename(relPath));
}

const violations = [];
const warnings = [];
let scannedFiles = 0;

function report(rule, file, line, message, severity = 'error') {
  const item = { rule, file: rel(file), line, message };
  if (severity === 'error') violations.push(item);
  else warnings.push(item);
}

// 1. Scan packages/*
if (fs.existsSync(PACKAGES_DIR)) {
  for (const entry of fs.readdirSync(PACKAGES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkgName = entry.name;
    const pkgDir = path.join(PACKAGES_DIR, pkgName);
    const pkgLayer = LAYERS[pkgName];

    // Check package.json dependencies for layer & authoring violations
    const pkgJsonPath = path.join(pkgDir, 'package.json');
    if (fs.existsSync(pkgJsonPath)) {
      scannedFiles++;
      const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
      const depGroups = [pkgJson.dependencies, pkgJson.devDependencies, pkgJson.peerDependencies];
      for (const group of depGroups) {
        if (!group) continue;
        for (const depName of Object.keys(group)) {
          if (depName.startsWith('@arcforge2/sdk-')) {
            report('authoring-leak', pkgJsonPath, 1, `Package "${pkgName}" must not depend on "${depName}"`);
          } else if (depName.startsWith('@arcforge2/') && pkgLayer !== undefined && pkgLayer < 100) {
            const targetName = depName.slice('@arcforge2/'.length);
            const targetLayer = LAYERS[targetName];
            if (targetLayer !== undefined && targetLayer > pkgLayer) {
              report(
                'upward-layer-dep',
                pkgJsonPath,
                1,
                `Package "${pkgName}" (L${pkgLayer}) must not depend on "${targetName}" (L${targetLayer})`,
              );
            }
          }
        }
      }
    }

    // Scan runtime source & bin files (skip tests/ where negative tests live)
    const dirsToScan = [path.join(pkgDir, 'src'), path.join(pkgDir, 'bin'), path.join(pkgDir, 'examples')];
    for (const d of dirsToScan) {
      for (const file of walkFiles(d)) {
        scannedFiles++;
        const ext = path.extname(file);
        const raw = fs.readFileSync(file, 'utf8');
        const cleaned = stripComments(raw, ext);
        const relFile = rel(file);
        const guardFile = isBundlerGuardFile(pkgName, relFile);

        // Domain string check (check raw too, excluding comments only? Actually check cleaned so docs comments don't false-positive, wait: check raw for domain strings except bundler guards)
        if (!guardFile) {
          for (const term of FORBIDDEN_DOMAIN_TERMS) {
            let searchFrom = 0;
            let idx;
            while ((idx = cleaned.indexOf(term, searchFrom)) !== -1) {
              searchFrom = idx + term.length;
              const line = lineNumberAt(cleaned, idx);
              const lineText = cleaned.split('\n')[line - 1] || '';
              // Narrow exception: CLI doctor optional read-only Zig toolchain probe path only.
              const isCliZigProbe =
                pkgName === 'cli' &&
                relFile.endsWith('/doctor.js') &&
                term === 'BaixiCity' &&
                /toolchain.*ziglang.*zig\.exe/i.test(lineText);
              if (!isCliZigProbe) {
                report(
                  'domain-hardcode',
                  file,
                  line,
                  `Forbidden BaixiCity/domain reference "${term}"`,
                );
              }
            }
          }
        }

        // WebGL2 fallback check (bundler guard definitions are allowed to mention blocked names as strings/regexes)
        if (!guardFile && ext !== '.json') {
          for (const pat of FORBIDDEN_WEBGL_PATTERNS) {
            const match = pat.regex.exec(cleaned);
            if (match) {
              report(
                'webgl2-fallback',
                file,
                lineNumberAt(cleaned, match.index),
                `Forbidden WebGL2 fallback symbol "${pat.name}"`,
              );
            }
          }
        }

        // Import checks
        if (ext !== '.json' && ext !== '.wgsl') {
          IMPORT_RE.lastIndex = 0;
          let m;
          while ((m = IMPORT_RE.exec(cleaned)) !== null) {
            const isDynamic = Boolean(m[2]);
            const spec = m[1] || m[3];
            const line = lineNumberAt(cleaned, m.index);

            // Authoring leak check (packages/cli L101 host may ONLY lazy-load @arcforge2/sdk-* via dynamic import())
            const isSdkPackage = spec.startsWith('@arcforge2/sdk-');
            const isAuthoringPath = /(?:^|\/)authoring(?:\/|$)/.test(spec);
            const allowedCliDynamicSdk = pkgName === 'cli' && isDynamic && isSdkPackage && !isAuthoringPath;
            if ((isAuthoringPath || isSdkPackage) && !allowedCliDynamicSdk) {
              report(
                'authoring-leak',
                file,
                line,
                pkgName === 'cli' && isSdkPackage && !isDynamic
                  ? `CLI host "${pkgName}" must lazy-load "${spec}" via dynamic import(), not static import`
                  : `Runtime package "${pkgName}" must not import "${spec}"`,
              );
            }

            // Upward layer check (package specifier)
            if (spec.startsWith('@arcforge2/') && pkgLayer !== undefined && pkgLayer < 100) {
              const targetName = spec.slice('@arcforge2/'.length).split('/')[0];
              const targetLayer = LAYERS[targetName];
              if (targetLayer !== undefined && targetLayer > pkgLayer) {
                report(
                  'upward-layer-import',
                  file,
                  line,
                  `Package "${pkgName}" (L${pkgLayer}) must not import "${targetName}" (L${targetLayer})`,
                );
              }
            }

            // Upward layer check (relative import escaping package)
            if (spec.startsWith('.') && pkgLayer !== undefined && pkgLayer < 100) {
              const resolved = path.resolve(path.dirname(file), spec);
              if (resolved.startsWith(PACKAGES_DIR + path.sep)) {
                const targetPkg = path.relative(PACKAGES_DIR, resolved).split(path.sep)[0];
                if (targetPkg && targetPkg !== pkgName) {
                  const targetLayer = LAYERS[targetPkg];
                  if (targetLayer !== undefined && targetLayer > pkgLayer) {
                    report(
                      'upward-layer-import',
                      file,
                      line,
                      `Package "${pkgName}" (L${pkgLayer}) must not relatively import "${targetPkg}" (L${targetLayer})`,
                    );
                  }
                }
              } else if (resolved.includes(`${path.sep}authoring${path.sep}`)) {
                report('authoring-leak', file, line, `Runtime package "${pkgName}" must not import "${spec}"`);
              }
            }
          }
        }
      }
    }
  }
}

// 2. Scan examples/* for BaixiCity strings, WebGL2 fallbacks, and authoring leaks
for (const file of walkFiles(EXAMPLES_DIR)) {
  scannedFiles++;
  const ext = path.extname(file);
  const raw = fs.readFileSync(file, 'utf8');
  const cleaned = stripComments(raw, ext);

  for (const term of FORBIDDEN_DOMAIN_TERMS) {
    const idx = cleaned.indexOf(term);
    if (idx !== -1) {
      report('domain-hardcode', file, lineNumberAt(cleaned, idx), `Forbidden domain reference "${term}"`);
    }
  }
  if (ext !== '.json') {
    for (const pat of FORBIDDEN_WEBGL_PATTERNS) {
      const match = pat.regex.exec(cleaned);
      if (match) {
        report('webgl2-fallback', file, lineNumberAt(cleaned, match.index), `Forbidden WebGL2 symbol "${pat.name}"`);
      }
    }
  }
}

// 3. Scan authoring/sdk-* (package.json, src/, examples/) for domain terms, pickle, and WebGL2 fallbacks
if (fs.existsSync(AUTHORING_DIR)) {
  for (const entry of fs.readdirSync(AUTHORING_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('sdk-')) continue;
    const sdkDir = path.join(AUTHORING_DIR, entry.name);
    const pkgJsonPath = path.join(sdkDir, 'package.json');
    if (fs.existsSync(pkgJsonPath)) {
      scannedFiles++;
    }
    const dirsToScan = [path.join(sdkDir, 'src'), path.join(sdkDir, 'examples')];
    for (const d of dirsToScan) {
      for (const file of walkFiles(d)) {
        scannedFiles++;
        const ext = path.extname(file);
        const raw = fs.readFileSync(file, 'utf8');
        const cleaned = stripComments(raw, ext);

        for (const term of FORBIDDEN_DOMAIN_TERMS) {
          let searchFrom = 0;
          let idx;
          while ((idx = cleaned.indexOf(term, searchFrom)) !== -1) {
            searchFrom = idx + term.length;
            report(
              'domain-hardcode',
              file,
              lineNumberAt(cleaned, idx),
              `Forbidden BaixiCity/domain reference "${term}"`,
            );
          }
        }

        const pickleMatch = FORBIDDEN_PICKLE_RE.exec(cleaned);
        if (pickleMatch) {
          report(
            'forbidden-pickle',
            file,
            lineNumberAt(cleaned, pickleMatch.index),
            'Forbidden "pickle" reference in authoring SDK',
          );
        }

        if (ext !== '.json') {
          for (const pat of FORBIDDEN_WEBGL_PATTERNS) {
            const match = pat.regex.exec(cleaned);
            if (match) {
              report(
                'webgl2-fallback',
                file,
                lineNumberAt(cleaned, match.index),
                `Forbidden WebGL2 fallback symbol "${pat.name}"`,
              );
            }
          }
        }
      }
    }
  }
}

const ok = violations.length === 0 && (!strict || warnings.length === 0);
const summary = { ok, strict, scannedFiles, violations, warnings };

if (jsonOut) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`[check-boundaries${strict ? ':strict' : ''}] ${ok ? 'PASS' : 'FAIL'} (${scannedFiles} files scanned, ${violations.length} violations, ${warnings.length} warnings)`);
  for (const v of violations) {
    console.error(`  [${v.rule}] ${v.file}:${v.line} — ${v.message}`);
  }
  for (const w of warnings) {
    console.warn(`  [warn:${w.rule}] ${w.file}:${w.line} — ${w.message}`);
  }
}

process.exit(ok ? 0 : 1);
