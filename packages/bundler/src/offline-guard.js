// Hard esbuild guard ensuring zero external network/CDN runtime dependencies
// in offline single-HTML builds.
const EXTERNAL_URL_RE = /^(?:https?:)?\/\//i;
const RUNTIME_URL_RE = /\b(?:fetch|importScripts)\s*\(\s*["'`]https?:\/\//i;

export function offlineGuard(options = {}) {
  const { enabled = true, allowExternal = false } = options;
  return {
    name: 'arcforge2-offline-guard',
    setup(build) {
      if (!enabled || allowExternal) return;

      build.onResolve({ filter: EXTERNAL_URL_RE }, args => ({
        errors: [{
          text: `[offlineGuard] External URL import "${args.path}" is forbidden in offline builds (from "${args.importer || '<entry>'}")`
        }]
      }));

      build.onEnd(result => {
        if (result.errors.length > 0) return;
        for (const meta of Object.values(result.metafile?.outputs ?? {})) {
          const bad = (meta.imports ?? []).filter(i => i.external && !i.path.startsWith('data:'));
          if (bad.length > 0) {
            throw new Error(`[offlineGuard] External imports forbidden in offline output: ${bad.map(i => i.path).join(', ')}`);
          }
        }
        for (const out of result.outputFiles ?? []) {
          if (!out.path.endsWith('.js')) continue;
          const m = RUNTIME_URL_RE.exec(out.text);
          if (m) {
            throw new Error(`[offlineGuard] External runtime URL fetch forbidden near: ${m[0]}`);
          }
        }
      });
    }
  };
}

/**
 * Scan emitted single-HTML string for forbidden runtime http:// or https:// fetches.
 * Ignores HTML comments and standard harmless XML namespace declarations.
 */
export function scanHtmlExternalUrls(html) {
  const stripped = String(html).replace(/<!--[\s\S]*?-->/g, '');
  const matches = [];
  const urlRe = /https?:\/\/[^\s"'`<>)]+/gi;
  const harmless = new Set([
    'http://www.w3.org/2000/svg',
    'http://www.w3.org/1999/xlink',
    'http://www.w3.org/1999/xhtml',
    'http://www.w3.org/1998/Math/MathML'
  ]);
  let m;
  while ((m = urlRe.exec(stripped)) !== null) {
    const url = m[0];
    if (harmless.has(url)) continue;
    matches.push({ url, index: m.index });
  }
  return matches;
}
