#!/usr/bin/env node
/**
 * Historical migration audit, kept separate from the local package checks.
 * Pass LAB17_I18N_ROOT, ARCFORGE_ROOT and XINGHUA_GAME_ROOT explicitly.
 * node scripts/audit-deps.mjs --json
 */

import fs from 'node:fs';
import path from 'node:path';

const LAB_ROOT = process.env.LAB17_I18N_ROOT;
const AF_ROOT = process.env.ARCFORGE_ROOT;
const XINGHUA_GAME_ROOT = process.env.XINGHUA_GAME_ROOT;

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'output', 'archives', 'tmp', 'release', '__pycache__']);
const CODE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts']);
const ALL_SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.wgsl', '.cpp', '.h', '.json', '.py']);
const ASSET_EXTS = new Set(['.webp', '.png', '.jpg', '.jpeg', '.wasm', '.glb', '.bin', '.hdr', '.exr']);

const GAME_DIRS = new Set(['actors', 'fleet', 'shops', 'metro', 'world', 'pipeline', 'effects', 'library', 'client', 'lab', 'studio', 'test', 'tests', 'tools', 'vendor']);
const ENGINE_LAYER_DIRS = new Set(['renderer', 'engine', 'pipeline', 'effects']);

function walk(dir, filterFn, results = []) {
  if (!fs.existsSync(dir)) return results;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const ent of entries) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(full, filterFn, results);
    } else if (ent.isFile() && (!filterFn || filterFn(full, ent.name))) {
      results.push(full);
    }
  }
  return results;
}

function toPosixRel(root, fullPath) {
  return path.relative(root, fullPath).replace(/\\/g, '/');
}

function topModule(rel) {
  const idx = rel.indexOf('/');
  return idx === -1 ? '(root)' : rel.slice(0, idx);
}

function subModule(rel) {
  const parts = rel.split('/');
  if (parts.length === 1) return '(root)';
  if (parts[0] === 'renderer' && parts.length >= 3) return `renderer/${parts[1]}`;
  if (parts[0] === 'engine' && parts.length >= 3) return `engine/${parts[1]}`;
  return parts[0];
}

function stripQuery(spec) {
  const q = spec.indexOf('?');
  return q === -1 ? { raw: spec, query: '' } : { raw: spec.slice(0, q), query: spec.slice(q) };
}

function resolveImport(root, fromFile, spec) {
  const { raw, query } = stripQuery(spec);
  if (!raw.startsWith('.') && !raw.startsWith('/')) {
    return { kind: 'external', resolved: raw, query };
  }
  const base = path.resolve(path.dirname(fromFile), raw);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.cjs`,
    `${base}.json`,
    path.join(base, 'index.js'),
    path.join(base, 'index.mjs'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      return { kind: 'local', resolved: toPosixRel(root, c), query };
    }
  }
  return { kind: 'unresolved', resolved: toPosixRel(root, base), query };
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

// Extract ES static imports, re-exports, dynamic imports, and CJS requires (ignoring // and /* */ comments via simple state machine)
function stripCommentsPreservingLines(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '/' && next === '/') {
      while (i < n && src[i] !== '\n') { out += ' '; i++; }
    } else if (ch === '/' && next === '*') {
      out += '  '; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        out += src[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < n) { out += '  '; i += 2; }
    } else if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      out += ch; i++;
      while (i < n) {
        const c = src[i];
        out += c;
        if (c === '\\') {
          i++;
          if (i < n) out += src[i];
        } else if (c === q) {
          i++;
          break;
        } else if (q === '`' && c === '$' && src[i + 1] === '{') {
          // leave inner template code readable enough for regexes
          out += src[i + 1]; i += 2;
          continue;
        }
        i++;
      }
    } else {
      out += ch; i++;
    }
  }
  return out;
}

function extractImports(src) {
  const clean = stripCommentsPreservingLines(src);
  const imports = [];
  const staticRe = /^\s*(?:import|export)\s+(?:type\s+)?(?:[^;'"`]*?\s+from\s+)?(['"])([^'"\r\n]+)\1/gm;
  const sideEffectRe = /^\s*import\s+(['"])([^'"\r\n]+)\1/gm;
  const dynamicRe = /\bimport\s*\(\s*(['"`])([^'"`$\r\n]+)\1\s*\)/g;
  const requireRe = /\brequire\s*\(\s*(['"])([^'"\r\n]+)\1\s*\)/g;

  const seen = new Set();
  const push = (kind, spec, idx) => {
    if (!spec || spec.includes('\n') || spec.includes('\r')) return;
    const line = lineNumberAt(clean, idx);
    const key = `${kind}:${line}:${spec}`;
    if (seen.has(key)) return;
    seen.add(key);
    imports.push({ kind, spec, line });
  };

  let m;
  while ((m = staticRe.exec(clean)) !== null) {
    // Guard against matching across huge spans
    if (m[0].length > 500 || m[0].includes(';')) continue;
    const trimmed = m[0].trimStart();
    push(trimmed.startsWith('export') ? 're-export' : 'static', m[2], m.index);
  }
  while ((m = sideEffectRe.exec(clean)) !== null) {
    push('side-effect', m[2], m.index);
  }
  while ((m = dynamicRe.exec(clean)) !== null) {
    push('dynamic', m[2], m.index);
  }
  while ((m = requireRe.exec(clean)) !== null) {
    push('require', m[2], m.index);
  }
  return imports;
}

function findSCCs(nodes, adj) {
  let index = 0;
  const indices = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const stack = [];
  const sccs = [];

  // Iterative Tarjan would be safer for huge graphs, recursion is fine for <1500 files
  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const comp = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      if (comp.length > 1 || (adj.get(v) && adj.get(v).has(v))) {
        comp.sort();
        sccs.push(comp);
      }
    }
  }

  for (const v of nodes) {
    if (!indices.has(v)) strongConnect(v);
  }
  sccs.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
  return sccs;
}

function scanRepo(root, label) {
  const codeFiles = walk(root, (f) => CODE_EXTS.has(path.extname(f).toLowerCase()));
  const assetFiles = walk(root, (f) => ASSET_EXTS.has(path.extname(f).toLowerCase()));
  const jsonFiles = walk(root, (f) => path.extname(f).toLowerCase() === '.json');
  const cppFiles = walk(root, (f) => ['.cpp', '.h'].includes(path.extname(f).toLowerCase()));

  const matrix = {};
  const subMatrix = {};
  const fileAdj = new Map();
  const dirAdj = new Map();
  const reverseRenderer = [];
  const reverseEngine = [];
  const reversePipelineToGame = [];
  const workerImports = [];
  const externalImports = new Map();
  const unresolvedImports = [];

  const globalsSummary = {};
  const globalsDetails = {
    window: [], document: [], navigator: [], localStorage: [], sessionStorage: [],
    indexedDB: [], caches: [], globalThis: [], three: [], worker: [],
    meshName: [], matName: [], userData: [], frameMagic: [], matExtra: [],
  };

  const wgslFiles = [];
  const bindingHits = [];
  const gformatHits = [];
  const featureHits = [];
  const couplingHits = [];
  const dataUriAssets = [];
  const canvasTexHits = [];

  const globalPatterns = {
    window: /\bwindow\./g,
    document: /\bdocument\./g,
    navigator: /\bnavigator\./g,
    localStorage: /\blocalStorage\b/g,
    sessionStorage: /\bsessionStorage\b/g,
    indexedDB: /\bindexedDB\b/g,
    caches: /\bcaches\./g,
    globalThis: /\bglobalThis\b/g,
    three: /\bTHREE\./g,
    worker: /\bnew\s+Worker\s*\(/g,
    meshName: /\.name\b/g,
    matName: /material\.name\b|mat\.name\b/g,
    userData: /\.userData\b/g,
    frameMagic: /\bframe\.[a-zA-Z_]\w*/g,
    matExtra: /\.extra\b/g,
  };

  const cjkRe = /[\u4e00-\u9fff]{2,}/g;
  const domainTermsRe = /\b(?:baixi|白汐|杏花里|栖霞|观澜|临港|海湾|metro\/profiles|city\.district|district\.cells|selectHero|selectShop|selectVehicle|selectCar|selectRoad|qinglan|青岚|月汐|夜航)\b/gi;
  const bindingRe = /@group\((\d+)\)\s*@binding\((\d+)\)/g;
  const featureRe = /['"](indirect-first-instance|timestamp-query|shader-f16|depth-clip-control|texture-compression-[a-z0-9-]+|float32-filterable|bgra8unorm-storage|rg11b10ufloat-renderable|dual-source-blending|subgroups|clip-distances)['"]/g;
  const gformatRe = /\b(GFORMATS|depth32float|rgba16float|rgba8unorm|rg11b10ufloat|r32float|rg16float|rgb10a2unorm)\b/g;

  for (const file of codeFiles) {
    const rel = toPosixRel(root, file);
    const mod = topModule(rel);
    const smod = subModule(rel);
    let src;
    try {
      src = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }

    if (!fileAdj.has(rel)) fileAdj.set(rel, new Set());
    if (!dirAdj.has(mod)) dirAdj.set(mod, new Set());

    const imports = extractImports(src);
    for (const imp of imports) {
      const res = resolveImport(root, file, imp.spec);
      if (res.query) {
        workerImports.push({ from: rel, line: imp.line, spec: imp.spec, query: res.query, resolved: res.resolved });
      }
      if (res.kind === 'external') {
        externalImports.set(res.resolved, (externalImports.get(res.resolved) || 0) + 1);
        continue;
      }
      if (res.kind === 'unresolved') {
        unresolvedImports.push({ from: rel, line: imp.line, spec: imp.spec, kind: imp.kind });
        continue;
      }

      const toRel = res.resolved;
      const toMod = topModule(toRel);
      const toSMod = subModule(toRel);

      fileAdj.get(rel).add(toRel);
      if (mod !== toMod) {
        dirAdj.get(mod).add(toMod);
        matrix[mod] ??= {};
        matrix[mod][toMod] = (matrix[mod][toMod] || 0) + 1;
      }
      if (smod !== toSMod) {
        subMatrix[smod] ??= {};
        subMatrix[smod][toSMod] = (subMatrix[smod][toSMod] || 0) + 1;
      }

      if (mod === 'renderer' && GAME_DIRS.has(toMod)) {
        reverseRenderer.push({ from: rel, to: toRel, line: imp.line, kind: imp.kind, toMod });
      }
      if (mod === 'engine' && toMod !== 'engine' && toMod !== 'renderer') {
        reverseEngine.push({ from: rel, to: toRel, line: imp.line, kind: imp.kind, toMod });
      }
      if (mod === 'pipeline' && ['actors', 'fleet', 'shops', 'metro', 'world', 'client'].includes(toMod)) {
        reversePipelineToGame.push({ from: rel, to: toRel, line: imp.line, kind: imp.kind, toMod });
      }
    }

    // Track globals in renderer, engine, pipeline, effects (and worker/cache everywhere)
    const isCore = ENGINE_LAYER_DIRS.has(mod) || mod === 'vendor';
    const lines = src.split('\n');
    for (const [key, re] of Object.entries(globalPatterns)) {
      let count = 0;
      const matchLines = [];
      for (let li = 0; li < lines.length; li++) {
        re.lastIndex = 0;
        const hits = lines[li].match(re);
        if (hits) {
          count += hits.length;
          if (matchLines.length < 5) matchLines.push(li + 1);
        }
      }
      if (count > 0 && isCore) {
        globalsSummary[key] = (globalsSummary[key] || 0) + count;
        globalsDetails[key].push({ file: rel, count, lines: matchLines });
      }
    }

    // WGSL detection & template interpolation tracing
    const hasWgsl = src.includes('/* wgsl */') || rel.endsWith('.wgsl.js') || /@group\(\d+\)\s*@binding\(\d+\)/.test(src);
    if (hasWgsl && (isCore || mod === 'effects' || mod === 'actors' || mod === 'fleet' || mod === 'shops')) {
      const interpolations = [];
      const tmplRe = /\/\*\s*wgsl\s*\*\/\s*`([\s\S]*?)`/g;
      let tm;
      while ((tm = tmplRe.exec(src)) !== null) {
        const body = tm[1];
        const exprRe = /\$\{([^}]+)\}/g;
        let em;
        while ((em = exprRe.exec(body)) !== null) {
          const expr = em[1].trim();
          if (expr.length <= 80 && !interpolations.includes(expr)) interpolations.push(expr);
        }
      }
      wgslFiles.push({
        file: rel,
        wgslBlocks: (src.match(/\/\*\s*wgsl\s*\*\//g) || []).length,
        interpolations,
        hasGroupBinding: /@group\(\d+\)\s*@binding\(\d+\)/.test(src),
      });
    }

    // BindGroupLayout @group/@binding
    if (isCore) {
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        bindingRe.lastIndex = 0;
        let bm;
        while ((bm = bindingRe.exec(line)) !== null) {
          bindingHits.push({
            file: rel,
            line: li + 1,
            group: Number(bm[1]),
            binding: Number(bm[2]),
            snippet: line.trim().slice(0, 120),
          });
        }
        gformatRe.lastIndex = 0;
        if (gformatRe.test(line)) {
          gformatHits.push({ file: rel, line: li + 1, snippet: line.trim().slice(0, 120) });
        }
        featureRe.lastIndex = 0;
        let fm;
        while ((fm = featureRe.exec(line)) !== null) {
          featureHits.push({ file: rel, line: li + 1, feature: fm[1] });
        }
      }
    }

    // Business coupling inside core engine/renderer/pipeline/effects
    if (ENGINE_LAYER_DIRS.has(mod) && !rel.includes('README')) {
      let cjkCount = 0;
      const cjkSamples = [];
      const domainSamples = [];
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        // skip pure single-line comments to focus on string literals / code
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
        cjkRe.lastIndex = 0;
        const ch = line.match(cjkRe);
        if (ch) {
          cjkCount += ch.length;
          if (cjkSamples.length < 5) cjkSamples.push({ line: li + 1, matches: ch.slice(0, 4) });
        }
        domainTermsRe.lastIndex = 0;
        const dh = line.match(domainTermsRe);
        if (dh && domainSamples.length < 5) {
          domainSamples.push({ line: li + 1, matches: dh.slice(0, 4) });
        }
      }
      if (cjkCount > 0 || domainSamples.length > 0) {
        couplingHits.push({ file: rel, cjkCount, cjkSamples, domainSamples });
      }
    }

    // Embedded data URIs & Canvas/DataTexture caches
    if (/data:image\/(png|webp|jpeg|jpg|svg\+xml);base64,/i.test(src)) {
      dataUriAssets.push({ file: rel });
    }
    if (isCore && /\b(createElement\(['"]canvas['"]\)|OffscreenCanvas|DataTexture|CanvasTexture|ImageBitmap)\b/.test(src)) {
      canvasTexHits.push(rel);
    }
  }

  // SCCs (cycles) at file level & directory level
  const fileNodes = [...fileAdj.keys()].sort();
  const fileCycles = findSCCs(fileNodes, fileAdj);

  const dirNodes = [...dirAdj.keys()].sort();
  const dirCycles = findSCCs(dirNodes, dirAdj);

  // Summarize sub-module cycle counts (e.g. library <-> pipeline)
  const dirPairCycles = {};
  for (const scc of fileCycles) {
    const mods = [...new Set(scc.map(topModule))].sort();
    const key = mods.join(' <-> ');
    dirPairCycles[key] = (dirPairCycles[key] || 0) + 1;
  }

  // Direct mutual edges between top-level directories
  const mutualDirs = [];
  for (let i = 0; i < dirNodes.length; i++) {
    for (let j = i + 1; j < dirNodes.length; j++) {
      const a = dirNodes[i], b = dirNodes[j];
      const ab = matrix[a]?.[b] || 0;
      const ba = matrix[b]?.[a] || 0;
      if (ab > 0 && ba > 0) {
        mutualDirs.push({ pair: `${a} <-> ${b}`, aToB: ab, bToA: ba });
      }
    }
  }
  mutualDirs.sort((x, y) => (y.aToB + y.bToA) - (x.aToB + x.bToA));

  // Reverse import counts by target dir
  const reverseRendererByDir = {};
  for (const r of reverseRenderer) {
    reverseRendererByDir[r.toMod] = (reverseRendererByDir[r.toMod] || 0) + 1;
  }

  // Feature set
  const uniqueFeatures = {};
  for (const f of featureHits) {
    uniqueFeatures[f.feature] ??= new Set();
    uniqueFeatures[f.feature].add(`${f.file}:${f.line}`);
  }
  const featureSummary = Object.fromEntries(
    Object.entries(uniqueFeatures).map(([k, v]) => [k, [...v].sort()])
  );

  // Asset sizes
  const assetSummary = assetFiles.map((f) => ({
    file: toPosixRel(root, f),
    ext: path.extname(f).toLowerCase(),
    bytes: fs.statSync(f).size,
  }));
  const wasmAssets = assetSummary.filter((a) => a.ext === '.wasm');

  const cppSummary = cppFiles.map((f) => ({
    file: toPosixRel(root, f),
    bytes: fs.statSync(f).size,
  }));

  const couplingByMod = {};
  for (const c of couplingHits) {
    const m = topModule(c.file);
    couplingByMod[m] ??= { files: 0, cjkMatches: 0, domainFiles: 0 };
    couplingByMod[m].files++;
    couplingByMod[m].cjkMatches += c.cjkCount;
    if (c.domainSamples.length > 0) couplingByMod[m].domainFiles++;
  }

  return {
    label,
    root,
    counts: {
      codeFiles: codeFiles.length,
      jsonFiles: jsonFiles.length,
      assetFiles: assetFiles.length,
      wasmFiles: wasmAssets.length,
      cppFiles: cppSummary.length,
      reverseRendererImports: reverseRenderer.length,
      reverseEngineImports: reverseEngine.length,
      reversePipelineToGameImports: reversePipelineToGame.length,
      fileLevelSCCs: fileCycles.length,
      totalFilesInCycles: fileCycles.reduce((s, c) => s + c.length, 0),
      mutualDirPairs: mutualDirs.length,
      wgslFiles: wgslFiles.length,
      bindingDeclarations: bindingHits.length,
      workerQueryImports: workerImports.length,
      dataUriFiles: dataUriAssets.length,
      unresolvedImports: unresolvedImports.length,
      couplingFiles: couplingHits.length,
    },
    matrix,
    subMatrix,
    reverseRendererByDir,
    reverseRenderer,
    reverseEngine,
    reversePipelineToGame,
    mutualDirs,
    fileCycles,
    dirCycles,
    dirPairCycles,
    globalsSummary,
    globalsDetails,
    workerImports,
    externalImports: Object.fromEntries([...externalImports.entries()].sort((a, b) => b[1] - a[1])),
    unresolvedImports,
    wgslFiles,
    bindingHits,
    gformatHitsCount: gformatHits.length,
    featureSummary,
    couplingByMod,
    couplingTopFiles: [...couplingHits].sort((a, b) => b.cjkCount - a.cjkCount).slice(0, 30),
    wasmAssets,
    cppSummary,
    dataUriAssets,
    canvasTexHits,
    assetSummaryCountByExt: assetSummary.reduce((acc, a) => {
      acc[a.ext] = (acc[a.ext] || { count: 0, bytes: 0 });
      acc[a.ext].count++;
      acc[a.ext].bytes += a.bytes;
      return acc;
    }, {}),
  };
}

function scanAuthoringBoundary() {
  const targets = [
    { name: 'xinghua03/game/estuary', dir: path.join(XINGHUA_GAME_ROOT, 'estuary'), baseRoot: XINGHUA_GAME_ROOT },
    { name: 'xinghua03/game/shops/avenue', dir: path.join(XINGHUA_GAME_ROOT, 'shops', 'avenue'), baseRoot: XINGHUA_GAME_ROOT },
    { name: 'lab17-i18n/pipeline', dir: path.join(LAB_ROOT, 'pipeline'), baseRoot: LAB_ROOT },
    { name: 'ArcForge/studio', dir: path.join(AF_ROOT, 'studio'), baseRoot: AF_ROOT },
    { name: 'ArcForge/tools', dir: path.join(AF_ROOT, 'tools'), baseRoot: AF_ROOT },
  ];
  const results = [];
  for (const t of targets) {
    const files = walk(t.dir, (f) => CODE_EXTS.has(path.extname(f).toLowerCase()));
    const outTargets = {};
    const toolRefs = [];
    for (const f of files) {
      const rel = toPosixRel(t.baseRoot, f);
      let src;
      try { src = fs.readFileSync(f, 'utf8'); } catch { continue; }
      for (const imp of extractImports(src)) {
        const res = resolveImport(t.baseRoot, f, imp.spec);
        if (res.kind !== 'external') {
          const targetDir = topModule(res.resolved);
          const ownTop = topModule(rel);
          if (targetDir !== ownTop || t.name.includes('shops/avenue') && !res.resolved.startsWith('shops/avenue/')) {
            outTargets[targetDir] = (outTargets[targetDir] || 0) + 1;
          }
          if (/(^|\/)(tools|studio|test|tests|qa|verify|evidence)(\/|$)|\.worker\.js|worker-inline|\baudit\b/i.test(res.resolved)) {
            toolRefs.push({ from: rel, line: imp.line, to: res.resolved, kind: imp.kind });
          }
        }
      }
    }
    results.push({ name: t.name, codeFiles: files.length, outTargets, toolRefs });
  }
  return results;
}

function main() {
  if (![LAB_ROOT,AF_ROOT,XINGHUA_GAME_ROOT].every(value => value && fs.existsSync(value))) {
    console.error('Optional legacy comparison requires LAB17_I18N_ROOT, ARCFORGE_ROOT and XINGHUA_GAME_ROOT. Use npm run check:boundaries to check this project alone.');
    process.exitCode = 2;
    return;
  }
  const args = process.argv.slice(2);
  const wantJson = args.includes('--json');
  const sectionArg = args.find((a) => a.startsWith('--section='));
  const section = sectionArg ? sectionArg.split('=')[1] : null;

  const lab = scanRepo(LAB_ROOT, 'lab17-i18n');
  const af = scanRepo(AF_ROOT, 'ArcForge-1.0');
  const authoring = scanAuthoringBoundary();

  if (wantJson) {
    process.stdout.write(JSON.stringify({ generatedAt: new Date().toISOString(), lab, af, authoring }, null, 2) + '\n');
    return;
  }

  const show = (name) => !section || section === name;

  console.log('=== ArcForge 2.0 Read-Only Dependency Audit ===');
  console.log(`lab17-i18n: ${lab.root}`);
  console.log(`ArcForge:   ${af.root}`);
  console.log('');
  console.log('--- Summary Counts (lab17-i18n) ---');
  console.table(lab.counts);
  console.log('--- Summary Counts (ArcForge 1.0) ---');
  console.table(af.counts);

  if (show('reverse')) {
    console.log('\n--- Reverse Imports: renderer/ -> game dirs (by target) ---');
    console.table(lab.reverseRendererByDir);
    console.log(`Total renderer -> game imports: ${lab.reverseRenderer.length}`);
    for (const r of lab.reverseRenderer) {
      console.log(`  ${r.from}:${r.line} -> ${r.to} (${r.kind})`);
    }
    console.log(`\n--- Reverse Imports: engine/ -> non-engine/renderer (${lab.reverseEngine.length}) ---`);
    for (const r of lab.reverseEngine) {
      console.log(`  ${r.from}:${r.line} -> ${r.to} (${r.kind})`);
    }
    console.log(`\n--- ArcForge 1.0 engine/ -> non-engine (${af.reverseEngine.length}) ---`);
    for (const r of af.reverseEngine) {
      console.log(`  ${r.from}:${r.line} -> ${r.to} (${r.kind})`);
    }
  }

  if (show('cycles')) {
    console.log('\n--- Mutual Top-Level Directory Pairs (lab17-i18n) ---');
    for (const m of lab.mutualDirs) {
      console.log(`  ${m.pair}: ${m.aToB} / ${m.bToA}`);
    }
    console.log(`\n--- File-Level SCC Cycles (lab17-i18n): ${lab.fileCycles.length} ---`);
    for (const scc of lab.fileCycles) {
      console.log(`  [${scc.length}] ${scc.join(' <-> ')}`);
    }
  }

  if (show('globals')) {
    console.log('\n--- Implicit Globals in Core Layers (renderer/engine/pipeline/effects/vendor) ---');
    console.table(lab.globalsSummary);
    console.log('--- ArcForge 1.0 Implicit Globals ---');
    console.table(af.globalsSummary);
  }

  if (show('assets')) {
    console.log('\n--- Binary Assets by Ext (lab17-i18n) ---');
    console.table(lab.assetSummaryCountByExt);
    console.log('--- Wasm Binaries ---');
    console.table(lab.wasmAssets);
    console.log('--- C++/Header Kernel Sources ---');
    console.table(lab.cppSummary);
    console.log(`--- Worker Query Imports (${lab.workerImports.length}) ---`);
    for (const w of lab.workerImports) {
      console.log(`  ${w.from}:${w.line} -> ${w.spec}`);
    }
    console.log(`--- Embedded data:image URI Files (${lab.dataUriAssets.length}) ---`);
    for (const d of lab.dataUriAssets) console.log(`  ${d.file}`);
    console.log(`--- Canvas/DataTexture/OffscreenCanvas Files (${lab.canvasTexHits.length}) ---`);
    for (const f of lab.canvasTexHits.slice(0, 40)) console.log(`  ${f}`);
  }

  if (show('wgsl')) {
    console.log(`\n--- WGSL Modules (${lab.wgslFiles.length}) ---`);
    for (const w of lab.wgslFiles) {
      console.log(`  ${w.file} (blocks=${w.wgslBlocks}, bindings=${w.hasGroupBinding}) interpolations=[${w.interpolations.slice(0, 8).join(', ')}]`);
    }
  }

  if (show('bindings')) {
    console.log(`\n--- WebGPU @group/@binding Declarations (${lab.bindingHits.length}) ---`);
    const byFile = {};
    for (const b of lab.bindingHits) {
      byFile[b.file] ??= [];
      byFile[b.file].push(`g${b.group}b${b.binding}@${b.line}`);
    }
    for (const [f, list] of Object.entries(byFile)) {
      console.log(`  ${f}: ${list.join(', ')}`);
    }
    console.log('\n--- WebGPU Optional/Required Features Referenced ---');
    console.table(Object.fromEntries(Object.entries(lab.featureSummary).map(([k, v]) => [k, v.length])));
  }

  if (show('coupling')) {
    console.log('\n--- Business Coupling in Core Layers (by module) ---');
    console.table(lab.couplingByMod);
    console.log('--- Top 20 Files by CJK Matches ---');
    for (const c of lab.couplingTopFiles.slice(0, 20)) {
      console.log(`  ${c.file}: cjk=${c.cjkCount}, domainHits=${c.domainSamples.length}`);
    }
  }

  if (show('matrix')) {
    console.log('\n--- Top-Level Cross-Import Matrix (lab17-i18n) ---');
    console.table(lab.matrix);
  }

  if (show('authoring')) {
    console.log('\n--- Authoring-vs-Runtime Boundary Scan ---');
    for (const a of authoring) {
      console.log(`  ${a.name} (${a.codeFiles} code files) outTargets=${JSON.stringify(a.outTargets)} tool/qa/studioRefs=${a.toolRefs.length}`);
      for (const r of a.toolRefs.slice(0, 12)) {
        console.log(`    ${r.from}:${r.line} -> ${r.to} (${r.kind})`);
      }
    }
  }
}

main();
