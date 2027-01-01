// ArcForge 2.1 offline single-HTML build pipeline.
// Combines esbuild bundling, tree shaking, minification, WebGPU-only +
// authoring isolation + offline guards, inline ?worker-text bundling,
// SHA-256 deduplicated __arcforgeBinary asset section, WGSL text bundling,
// Python LZMA1 (with Node gzip fallback), and Base92 self-extracting HTML.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { nativeOnly } from './native-only.js';
import { authoringGuard } from './authoring-guard.js';
import { offlineGuard, scanHtmlExternalUrls } from './offline-guard.js';
import { workerText, emitsWorker } from './worker-inline.js';

const require = createRequire(import.meta.url);
const meshPack = require('./pack/mesh-pack.cjs');
const ship = require('./pack/ship.cjs');

export const BUNDLER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_WORKSPACE_ROOT = path.resolve(BUNDLER_ROOT, '..', '..');
export const ENGINE_VERSION = readJSONSafe(path.join(BUNDLER_ROOT, 'package.json'))?.version ?? '2.1.0';

function readJSONSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

export function readJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new Error(`${file}: ${err.message}`);
  }
}

export const sha256 = data => createHash('sha256').update(data).digest('hex');

export function compatible(range, version = ENGINE_VERSION) {
  if (!range || range === '*' || range === 'workspace:*') return true;
  const m = /^(\^?)(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (!m) return false;
  const [major, minor, patch] = version.split('.').map(Number);
  const [, op, a, b, c] = m;
  if (!op) return range === version;
  if (major !== +a || (!major && minor !== +b) || (!major && !minor && patch !== +c)) return false;
  return minor > +b || (minor === +b && patch >= +c);
}

export function readManifestFile(dir) {
  const projectJson = path.join(dir, 'project.json');
  const gameJson = path.join(dir, 'game.json');
  if (fs.existsSync(projectJson)) return { file: projectJson, kind: 'project.json' };
  if (fs.existsSync(gameJson)) return { file: gameJson, kind: 'game.json' };
  throw new Error(`Missing project.json or game.json in ${dir}`);
}

export function readProject(dir, { checkVersion = true } = {}) {
  const absDir = path.resolve(dir);
  const { file, kind } = readManifestFile(absDir);
  const data = readJSON(file);
  const {
    id,
    title,
    entry = 'src/main.js',
    engine = `^${ENGINE_VERSION}`,
    output = `${id}.html`,
    scene,
    css,
    body,
    strictWebGPU = true
  } = data;

  if (typeof id !== 'string' || !/^[a-z][a-z0-9._-]{0,79}$/.test(id)) {
    throw new Error(`Invalid project id "${id}" in ${kind}`);
  }
  if (!title || typeof title !== 'string') {
    throw new Error(`Missing project title in ${kind}`);
  }
  if (checkVersion && !compatible(engine)) {
    throw new Error(`Project requires engine ${engine}, installed ${ENGINE_VERSION}`);
  }
  if (!/^[^<>:"/\\|?*\x00-\x1F]+\.html$/i.test(output)) {
    throw new Error(`Invalid output HTML filename "${output}"`);
  }

  const resolveLocal = rel => {
    if (typeof rel !== 'string' || path.isAbsolute(rel)) {
      throw new Error(`Expected project-local relative path, got: ${rel}`);
    }
    const target = path.resolve(absDir, rel);
    const relative = path.relative(absDir, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error(`Path escapes project directory: ${rel}`);
    }
    return target;
  };

  const sceneData = scene ? readJSON(resolveLocal(scene)) : {};
  return {
    dir: absDir,
    manifestFile: file,
    manifestKind: kind,
    entry: resolveLocal(entry),
    cssFile: css ? resolveLocal(css) : null,
    bodyFile: body ? resolveLocal(body) : null,
    output,
    strictWebGPU: strictWebGPU !== false,
    manifest: data,
    publicData: { id, title, engine: ENGINE_VERSION, scene: sceneData }
  };
}

function resolveExportEntry(pkgDir, pkgJson, subpath) {
  const key = subpath ? `./${subpath}` : '.';
  const exportsField = pkgJson.exports;
  if (exportsField && typeof exportsField === 'object' && Object.hasOwn(exportsField, key)) {
    const entry = exportsField[key];
    if (typeof entry === 'string') return path.resolve(pkgDir, entry);
    if (entry && typeof entry === 'object') {
      const picked = entry.browser ?? entry.import ?? entry.default;
      if (typeof picked === 'string') return path.resolve(pkgDir, picked);
    }
  }
  if (!subpath && typeof pkgJson.module === 'string') return path.resolve(pkgDir, pkgJson.module);
  if (!subpath && typeof pkgJson.main === 'string') return path.resolve(pkgDir, pkgJson.main);
  if (!subpath) return path.resolve(pkgDir, 'src/index.js');
  return null;
}

function workspacePackagesPlugin(workspaceRoot) {
  const packagesDir = path.join(workspaceRoot, 'packages');
  return {
    name: 'arcforge2-workspace-resolve',
    setup(build) {
      build.onResolve({ filter: /^@arcforge2\// }, args => {
        if (args.path.startsWith('@arcforge2/sdk-')) return null;
        if (args.path === '@arcforge2/project') return null;
        if (args.path === '@arcforge2/standalone') return null;
        const rest = args.path.slice('@arcforge2/'.length);
        const slash = rest.indexOf('/');
        const pkgName = slash === -1 ? rest : rest.slice(0, slash);
        const subpath = slash === -1 ? '' : rest.slice(slash + 1);
        const pkgDir = path.join(packagesDir, pkgName);
        const pkgJson = readJSONSafe(path.join(pkgDir, 'package.json'));
        if (!pkgJson) return null;
        const resolved = resolveExportEntry(pkgDir, pkgJson, subpath);
        if (resolved && fs.existsSync(resolved)) return { path: resolved };
        return {
          errors: [{ text: `Cannot resolve export "${args.path}" in ${pkgDir}` }]
        };
      });
    }
  };
}

function findThreeLicense(projectDir, workspaceRoot) {
  const candidates = [projectDir, workspaceRoot, BUNDLER_ROOT];
  for (const base of candidates) {
    try {
      const req = createRequire(path.join(base, 'package.json'));
      const entry = req.resolve('three');
      const root = path.resolve(path.dirname(entry), '..');
      const lic = path.join(root, 'LICENSE');
      if (fs.existsSync(lic)) return fs.readFileSync(lic, 'utf8');
    } catch {
      // continue searching
    }
  }
  return '';
}

function assetsPlugin(assets, embedded, workspaceRoot) {
  const save = bytes => {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
    const key = sha256(buf).slice(0, 24);
    if (!assets.has(key)) assets.set(key, buf);
    return `__arcforgeBinary[${JSON.stringify(key)}]`;
  };

  return {
    name: 'arcforge2-assets',
    setup(build) {
      if (embedded) {
        build.onResolve({ filter: /^@arcforge2\/standalone$/ }, () => ({
          namespace: 'arc-binary',
          path: 'standalone'
        }));
        build.onLoad({ filter: /.*/, namespace: 'arc-binary' }, () => ({
          loader: 'js',
          contents: `export default ${save(embedded)};`
        }));
      }

      build.onResolve({ filter: /^@arcforge2\/project$/ }, () => ({
        namespace: 'arc-project',
        path: 'project'
      }));
      build.onLoad({ filter: /.*/, namespace: 'arc-project' }, () => ({
        loader: 'js',
        contents: "export default JSON.parse(document.getElementById('arc-project')?.textContent || '{}');"
      }));

      workspacePackagesPlugin(workspaceRoot).setup(build);

      build.onLoad({ filter: /\.skin\.js$/i }, args => {
        const source = fs.readFileSync(args.path, 'utf8');
        const layoutMatch = source.match(/^export const layout=(.*);/m);
        const skinMatch = source.match(/^export const skin=(.*);/m);
        if (!layoutMatch || !skinMatch) {
          throw new Error(`Invalid .skin.js format in ${args.path}`);
        }
        const layout = JSON.parse(layoutMatch[1]);
        const raw = Buffer.from(JSON.parse(skinMatch[1]), 'base64');
        const packed = meshPack.encodeSkin(layout, raw);
        const contents =
          `${meshPack.unpackSource()}\n` +
          `export const layout=${JSON.stringify(layout)};\n` +
          `export const skin=decodeSkin(layout,${save(packed)});`;
        return { loader: 'js', contents };
      });

      build.onLoad({ filter: /\.(glb|bin|wasm|bytes|ktx2|hdr|arcasset|colbin|navbin|mmdb)$/i }, args => ({
        loader: 'js',
        contents: `export default ${save(fs.readFileSync(args.path))};`
      }));
    }
  };
}

export function writeOutput(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}

export async function compile(dir, options = {}) {
  const {
    gzip = false,
    lzma = false,
    debug = false,
    qa = false,
    embedded = null,
    strictWebGPU,
    authoringGuard: enableAuthoringGuard = true,
    offlineGuard: enableOfflineGuard = true,
    workspaceRoot = DEFAULT_WORKSPACE_ROOT,
    workerOptions = {},
    nativeOnlyOptions = {},
    authoringGuardOptions = {},
    offlineGuardOptions = {},
    plugins = [],
    checkVersion = true,
    extraLicence = ''
  } = options;

  const project = readProject(dir, { checkVersion });
  if (!fs.existsSync(project.entry)) {
    throw new Error(`Project entry file not found: ${project.entry}`);
  }

  const useStrictWebGPU = strictWebGPU ?? project.strictWebGPU;
  const assets = new Map();
  const workerInputs = new Set();
  const webgpuAudits = [];

  const resolvedPlugins = [
    authoringGuard({ enabled: enableAuthoringGuard, ...authoringGuardOptions }),
    offlineGuard({ enabled: enableOfflineGuard, ...offlineGuardOptions }),
    nativeOnly({
      strict: useStrictWebGPU,
      onAudit: audits => webgpuAudits.push(...audits),
      ...nativeOnlyOptions
    }),
    workerText({
      ...workerOptions,
      guard: true,
      nativeOnlyOptions: { strict: useStrictWebGPU, ...nativeOnlyOptions, ...workerOptions.nativeOnlyOptions },
      authoringGuardOptions: { enabled: enableAuthoringGuard, ...authoringGuardOptions, ...workerOptions.authoringGuardOptions },
      offlineGuardOptions: { enabled: enableOfflineGuard, ...offlineGuardOptions, ...workerOptions.offlineGuardOptions },
      onBundle: w => {
        for (const p of w.inputs) workerInputs.add(p);
        workerOptions.onBundle?.(w);
      }
    }),
    assetsPlugin(assets, embedded, workspaceRoot),
    ...plugins
  ];

  const result = await esbuild({
    absWorkingDir: project.dir,
    entryPoints: [project.entry],
    bundle: true,
    format: 'iife',
    outdir: '.arcforge2-virtual',
    platform: 'browser',
    target: 'es2022',
    write: false,
    metafile: true,
    minify: !debug,
    charset: 'utf8',
    treeShaking: true,
    logLevel: 'silent',
    legalComments: 'none',
    define: {
      __ARC_VERSION__: JSON.stringify(ENGINE_VERSION),
      __ARC_DEBUG__: String(!!debug),
      __ARC_QA__: String(!!qa)
    },
    plugins: resolvedPlugins,
    loader: {
      '.wgsl': 'text',
      '.html': 'text',
      '.svg': 'dataurl',
      '.png': 'dataurl',
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.webp': 'dataurl',
      '.avif': 'dataurl',
      '.woff2': 'dataurl',
      '.mp3': 'dataurl',
      '.ogg': 'dataurl',
      '.wav': 'dataurl',
      '.webm': 'dataurl'
    }
  });

  const getFile = ext => result.outputFiles.find(o => o.path.endsWith(ext))?.text || '';
  const code = getFile('.js');
  const css = (project.cssFile ? fs.readFileSync(project.cssFile, 'utf8') : '') + getFile('.css');
  const body = project.bodyFile ? fs.readFileSync(project.bodyFile, 'utf8') : '';
  if (!code) throw new Error('Bundled entry produced empty JavaScript output');

  const worker = emitsWorker(result.metafile);
  const inputs = [
    ...new Set([
      ...Object.keys(result.metafile.inputs),
      ...Array.from(workerInputs).sort()
    ])
  ].map(f => f.replaceAll('\\', '/'));

  const usesThree = inputs.some(f => /three[\\/]build[\\/]three\./i.test(f));
  const licences = [];
  if (usesThree) {
    const threeLic = findThreeLicense(project.dir, workspaceRoot);
    if (threeLic) licences.push(`Three.js\n${threeLic}`);
  }
  if (extraLicence) licences.push(extraLicence);

  const included = [...assets.entries()].filter(([id]) => code.includes(id));
  const program = included.length > 0
    ? `((__arcforgeBinary)=>{\n${code}\n})(document.currentScript.__assets);`
    : code;

  const { output, stats } = ship.packFile({
    title: project.publicData.title,
    project: project.publicData,
    version: ENGINE_VERSION,
    css,
    body,
    source: program,
    assets: included,
    licence: licences.join('\n\n'),
    gzip,
    lzma,
    studio: !!embedded,
    worker
  });

  if (enableOfflineGuard) {
    const externalUrls = scanHtmlExternalUrls(output);
    if (externalUrls.length > 0) {
      throw new Error(
        `[offlineGuard] Emitted HTML contains forbidden external URL(s): ${externalUrls.map(u => u.url).join(', ')}`
      );
    }
  }

  return {
    output,
    project,
    stats: {
      ...stats,
      sha256: sha256(output),
      modules: inputs.length,
      dedupAssets: included.length,
      qa: !!qa,
      strictWebGPU: useStrictWebGPU,
      webgpuAudits
    },
    inputs
  };
}

export async function buildGame(dir, options = {}) {
  const result = await compile(dir, options);
  const { project, output, stats } = result;
  const dest = options.out
    ? path.resolve(options.out)
    : path.join(project.dir, 'dist', project.output);
  if (!/\.html$/i.test(dest) || dest === project.entry) {
    throw new Error(`Expected .html output file, got: ${dest}`);
  }
  writeOutput(dest, output);
  if (!options.silent) {
    console.log(
      `[arcforge2] ${dest}  ${(stats.html / 1024).toFixed(1)} KiB  ${stats.codec}  ${stats.sha256.slice(0, 12)}`
    );
  }
  return { ...result, dest };
}
