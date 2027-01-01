// esbuild plugin: import source from './simulation.worker.js?worker-text'.
// Bundles each worker as a self-contained classic-script IIFE string that can
// be instantiated via Blob URL inside a single offline HTML file.
// Zero project-specific hardcodings; aliases, licenses, and guards are options.
import fs from 'node:fs';
import path from 'node:path';
import { build as bundle } from 'esbuild';
import { nativeOnly } from './native-only.js';
import { authoringGuard } from './authoring-guard.js';
import { offlineGuard } from './offline-guard.js';

export const WORKER_TEXT_NAMESPACE = 'arc-worker-text';

/**
 * Create an esbuild plugin that bundles `*.js?worker-text` imports into inline
 * IIFE string exports while enforcing WebGPU-only, authoring isolation, and
 * offline-only guards.
 */
export function workerText(options = {}) {
  const {
    onBundle,
    plugins = [],
    aliases = {},
    licenses = [],
    guard = true,
    nativeOnlyOptions = {},
    authoringGuardOptions = {},
    offlineGuardOptions = {},
    extraBannedPaths = []
  } = options;

  return {
    name: WORKER_TEXT_NAMESPACE,
    setup(build) {
      const parent = build.initialOptions;
      const cwd = parent.absWorkingDir || process.cwd();

      // Optional configurable module alias plugin (replaces legacy hardcodings).
      const aliasEntries = Object.entries(aliases);
      if (aliasEntries.length > 0) {
        build.onResolve({ filter: /.*/ }, args => {
          if (!args.path.startsWith('.') && !path.isAbsolute(args.path)) return null;
          const resolved = path.resolve(args.resolveDir || cwd, args.path);
          for (const [fromPath, toPath] of aliasEntries) {
            if (resolved === path.resolve(cwd, fromPath)) {
              return { path: path.resolve(cwd, toPath) };
            }
          }
          return null;
        });
      }

      build.onResolve({ filter: /\?worker-text$/ }, args => {
        const relative = args.path.slice(0, -'?worker-text'.length);
        if (!relative.startsWith('.') && !path.isAbsolute(relative)) {
          return {
            errors: [{ text: `[workerText] Expected a local worker source path: "${args.path}"` }]
          };
        }
        return {
          path: path.resolve(args.resolveDir || cwd, relative),
          namespace: WORKER_TEXT_NAMESPACE
        };
      });

      build.onLoad({ namespace: WORKER_TEXT_NAMESPACE, filter: /.*/ }, async args => {
        const workerPlugins = [];
        if (guard) {
          workerPlugins.push(
            authoringGuard(authoringGuardOptions),
            offlineGuard(offlineGuardOptions),
            nativeOnly(nativeOnlyOptions)
          );
        }
        workerPlugins.push(...plugins);

        const result = await bundle({
          absWorkingDir: cwd,
          entryPoints: [args.path],
          bundle: true,
          format: 'iife',
          platform: 'browser',
          target: parent.target ?? 'es2022',
          charset: parent.charset ?? 'utf8',
          minify: !!parent.minify,
          treeShaking: true,
          legalComments: 'none',
          write: false,
          outdir: '.virtual-worker',
          metafile: true,
          define: parent.define,
          alias: parent.alias,
          conditions: parent.conditions,
          resolveExtensions: parent.resolveExtensions,
          logLevel: 'silent',
          loader: {
            ...parent.loader,
            '.wgsl': 'text',
            '.wasm': 'binary',
            '.bin': 'binary',
            '.bytes': 'binary'
          },
          plugins: workerPlugins
        });

        const outputs = Object.values(result.metafile.outputs);
        if (result.outputFiles.length !== 1 || !result.outputFiles[0].path.endsWith('.js')) {
          throw new Error(`[workerText] Worker must bundle to one inline JS chunk: ${args.path}`);
        }
        if (outputs.some(x => x.imports.some(i => i.external && !i.path.startsWith('data:')))) {
          throw new Error(`[workerText] Offline worker cannot import external scripts: ${args.path}`);
        }

        let source = result.outputFiles[0].text;
        const inputs = Object.keys(result.metafile.inputs).map(p => p.replaceAll('\\', '/'));

        for (const rx of extraBannedPaths) {
          const hit = inputs.find(f => rx.test(f));
          if (hit) {
            throw new Error(`[workerText] Worker "${args.path}" referenced forbidden module "${hit}"`);
          }
        }

        // Optional caller-provided license banners keyed by worker path or predicate.
        for (const entry of licenses) {
          const match = typeof entry.match === 'function'
            ? entry.match(args.path, inputs)
            : entry.match instanceof RegExp
              ? entry.match.test(args.path)
              : path.resolve(cwd, String(entry.match)) === args.path;
          if (match && entry.file) {
            const licPath = path.resolve(cwd, entry.file);
            if (fs.existsSync(licPath)) {
              const text = fs.readFileSync(licPath, 'utf8');
              source = `/* ${text.replaceAll('*/', '* /')} */\n${source}`;
              inputs.push(path.relative(cwd, licPath).replaceAll('\\', '/'));
            }
          }
        }

        onBundle?.({
          path: args.path,
          inputs,
          bytes: result.outputFiles[0].contents.byteLength
        });

        return {
          loader: 'js',
          contents: `export default ${JSON.stringify(source)};`,
          watchFiles: inputs.map(x => path.resolve(cwd, x))
        };
      });
    }
  };
}

/**
 * Returns true only when a non-tree-shaken inline worker is actually emitted.
 * Prevents expanding CSP `worker-src blob:` unnecessarily.
 */
export function emitsWorker(metadata) {
  return Object.values(metadata?.outputs ?? {}).some(out =>
    Object.entries(out.inputs ?? {}).some(
      ([key, data]) => key.startsWith(`${WORKER_TEXT_NAMESPACE}:`) && data.bytesInOutput > 0
    )
  );
}
