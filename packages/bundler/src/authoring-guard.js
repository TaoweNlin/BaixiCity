// Hard esbuild guard enforcing strict Authoring-vs-Runtime physical isolation.
// Fails the build if any runtime bundle imports authoring/*, @arcforge2/sdk-*,
// tools/, studio/, plan02/, or Node.js built-in modules (node:*, fs, path, etc.).
import path from 'node:path';

export const NODE_BUILTINS = Object.freeze([
  'assert',
  'async_hooks',
  'buffer',
  'child_process',
  'cluster',
  'console',
  'constants',
  'crypto',
  'dgram',
  'diagnostics_channel',
  'dns',
  'domain',
  'events',
  'fs',
  'http',
  'http2',
  'https',
  'inspector',
  'module',
  'net',
  'os',
  'path',
  'perf_hooks',
  'process',
  'punycode',
  'querystring',
  'readline',
  'repl',
  'sqlite',
  'stream',
  'string_decoder',
  'sys',
  'timers',
  'tls',
  'trace_events',
  'tty',
  'url',
  'util',
  'v8',
  'vm',
  'wasi',
  'worker_threads',
  'zlib'
]);

const NODE_BUILTIN_SET = new Set(NODE_BUILTINS);

export const BANNED_AUTHORING_PACKAGE_RE = /^(?:@arcforge2\/sdk-|sdk-)/i;
export const BANNED_AUTHORING_PATH_RE = /(?:^|\/)(?:authoring|tools|studio|plan02)(?:\/|$)/i;

export function isBannedNodeBuiltin(specifier) {
  if (typeof specifier !== 'string') return false;
  if (specifier.startsWith('node:')) return true;
  const root = specifier.split('/')[0];
  return NODE_BUILTIN_SET.has(root);
}

export function classifyAuthoringViolation(specifier, resolvedPath = '') {
  if (isBannedNodeBuiltin(specifier)) {
    return { kind: 'node-builtin', detail: `Node built-in module "${specifier}" is forbidden in runtime bundles` };
  }
  if (BANNED_AUTHORING_PACKAGE_RE.test(specifier)) {
    return { kind: 'authoring-sdk', detail: `Authoring SDK package "${specifier}" is forbidden in runtime bundles` };
  }
  const normSpec = String(specifier).replaceAll('\\', '/');
  if (BANNED_AUTHORING_PATH_RE.test(normSpec)) {
    return { kind: 'authoring-path', detail: `Authoring/tooling path "${specifier}" is forbidden in runtime bundles` };
  }
  if (resolvedPath) {
    const normRes = String(resolvedPath).replaceAll('\\', '/');
    if (BANNED_AUTHORING_PATH_RE.test(normRes)) {
      return { kind: 'authoring-path', detail: `Resolved authoring/tooling file "${normRes}" is forbidden in runtime bundles` };
    }
    if (/(?:^|\/)@arcforge2\/sdk-/i.test(normRes)) {
      return { kind: 'authoring-sdk', detail: `Resolved authoring SDK file "${normRes}" is forbidden in runtime bundles` };
    }
  }
  return null;
}

/**
 * esbuild plugin that hard-fails builds when authoring/tooling or Node built-in
 * modules leak into a runtime game bundle.
 */
export function authoringGuard(options = {}) {
  const {
    enabled = true,
    allowPatterns = [],
    extraBannedPackages = [],
    extraBannedPaths = []
  } = options;

  const isAllowed = value => {
    const norm = String(value).replaceAll('\\', '/');
    return allowPatterns.some(rx => rx.test(norm));
  };

  return {
    name: 'arcforge2-authoring-guard',
    setup(build) {
      if (!enabled) return;
      const cwd = build.initialOptions.absWorkingDir || process.cwd();

      build.onResolve({ filter: /.*/ }, args => {
        if (args.kind === 'entry-point') return null;
        const spec = args.path;
        if (isAllowed(spec)) return null;

        let resolvedCandidate = '';
        if (spec.startsWith('.') || path.isAbsolute(spec)) {
          resolvedCandidate = path.resolve(args.resolveDir || cwd, spec);
        }

        const violation = classifyAuthoringViolation(spec, resolvedCandidate);
        if (violation) {
          return {
            errors: [{
              text: `[authoringGuard] ${violation.detail} (imported by "${args.importer || '<entry>'}")`
            }]
          };
        }

        for (const rx of extraBannedPackages) {
          if (rx.test(spec)) {
            return {
              errors: [{
                text: `[authoringGuard] Forbidden package "${spec}" (imported by "${args.importer || '<entry>'}")`
              }]
            };
          }
        }
        return null;
      });

      build.onEnd(result => {
        if (result.errors.length > 0) return;
        const inputs = Object.keys(result.metafile?.inputs ?? {});
        for (const input of inputs) {
          // Skip virtual esbuild namespaces such as arc-worker-text:
          const colonIdx = input.indexOf(':');
          const clean = colonIdx > 1 && !/^[a-zA-Z]:[\\/]/.test(input) ? input.slice(colonIdx + 1) : input;
          const norm = clean.replaceAll('\\', '/');
          if (isAllowed(norm)) continue;
          const abs = path.isAbsolute(clean) ? norm : path.resolve(cwd, clean).replaceAll('\\', '/');
          const violation = classifyAuthoringViolation('', norm) || classifyAuthoringViolation('', abs);
          if (violation) {
            throw new Error(`[authoringGuard] ${violation.detail}`);
          }
          for (const rx of extraBannedPaths) {
            if (rx.test(norm) || rx.test(abs)) {
              throw new Error(`[authoringGuard] Forbidden module path "${norm}" in runtime bundle`);
            }
          }
        }
      });
    }
  };
}
