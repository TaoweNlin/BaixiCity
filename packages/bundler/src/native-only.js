// Hard esbuild guard enforcing WebGPU-only runtime bundles.
// Rejects WebGL/WebGL2 fallback paths, legacy GLSL shader signatures,
// legacy WebGL render files (e.g. engine/render/cel.js), and full Three.js
// renderer builds (three.module.js / three.webgpu.js).
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);

export const BANNED_RENDER_PATH =
  /(?:^|\/)(?:three\.module(?:\.min)?\.js|three\.webgpu(?:\.min)?\.js|WebGLRenderer\.js|webgl(?:2)?(?:\.js)?|coverage-gl\.js|engine\/render\/cel\.js|portable-(?:land|shore|cuts)\.js|probe-footprint\.js|glsl|shutter\.js|pipeline\/view\.js)(?:$|\/)/i;

export const BANNED_WEBGL_SIGNATURES = [
  { name: 'webgl-context', pattern: /getContext\s*\(\s*["'` ](?:experimental-)?webgl2?\b/i },
  { name: 'webgl-context-class', pattern: /webglcontext(?:restored|lost)|WebGL[2]?RenderingContext/i },
  { name: 'glsl-builtin', pattern: /\b(?:gl_FragColor|gl_FragData|gl_Position|gl_VertexID|gl_InstanceID)\b/ },
  { name: 'glsl-sampler', pattern: /(?:\btexture2D|\btexture2DGradEXT|\btextureCube|\bgl_FragCoord)\s*[.(]/ },
  { name: 'three-webgl-renderer', pattern: /(?:\bnew\s+[\w.]*WebGL(?:Renderer|RenderTarget)|\bWebGLRenderer\b|\.onBeforeCompile\s*=)/ },
  { name: 'glsl-preprocessor', pattern: /(?:#version\s+300\s+es|#include\s*<\w+>|\bprecision\s+(?:lowp|mediump|highp)\s+float\s*;)/ }
];

const BANNED_SPECIFIER =
  /(?:^|\/)(?:WebGLRenderer|webgl2?|engine\/render\/cel)(?:\.js)?$/i;

function resolveThreeCore(fromDir) {
  try {
    const req = fromDir ? createRequire(path.join(fromDir, 'package.json')) : require;
    const entry = req.resolve('three');
    const core = path.join(path.dirname(entry), 'three.core.js');
    if (fs.existsSync(core)) return core;
  } catch {
    // Fallback to bundler's own resolution
  }
  try {
    const entry = require.resolve('three');
    const core = path.join(path.dirname(entry), 'three.core.js');
    if (fs.existsSync(core)) return core;
  } catch {
    // three not installed
  }
  return null;
}

export function checkProgramWebGPU(text, inputs = [], options = {}) {
  const {
    strict = true,
    extraBannedPaths = [],
    extraSignatures = []
  } = options;
  if (!strict) {
    return {
      bytes: Buffer.byteLength(text),
      sha256: createHash('sha256').update(text).digest('hex'),
      modules: inputs.length,
      checks: 0,
      strict: false
    };
  }
  const normalizedInputs = inputs.map(p => p.replaceAll('\\', '/'));
  const pathMatchers = [BANNED_RENDER_PATH, ...extraBannedPaths];
  const badPaths = normalizedInputs.filter(p => pathMatchers.some(rx => rx.test(p)));
  if (badPaths.length > 0) {
    const err = new Error(`[nativeOnly] Forbidden non-WebGPU rendering dependency: ${badPaths.join(', ')}`);
    err.code = 'NATIVE_ONLY_VIOLATION';
    throw err;
  }
  const sigs = [...BANNED_WEBGL_SIGNATURES, ...extraSignatures];
  for (const sig of sigs) {
    const pattern = sig instanceof RegExp ? sig : sig.pattern;
    const name = sig instanceof RegExp ? 'custom' : sig.name;
    const match = pattern.exec(text);
    if (match) {
      const snippet = text.slice(Math.max(0, match.index - 40), match.index + 64).replace(/\s+/g, ' ');
      const err = new Error(`[nativeOnly] Forbidden WebGL/GLSL reference (${name}) near: ${snippet}`);
      err.code = 'NATIVE_ONLY_VIOLATION';
      throw err;
    }
  }
  return {
    bytes: Buffer.byteLength(text),
    sha256: createHash('sha256').update(text).digest('hex'),
    modules: normalizedInputs.length,
    checks: sigs.length,
    strict: true
  };
}

/**
 * esbuild plugin enforcing WebGPU-only runtime output.
 * Resolves bare `three` imports to `three.core.js` (math/scene graph only, zero WebGLRenderer).
 */
export function nativeOnly(options = {}) {
  const {
    strict = true,
    resolveThreeCore: useThreeCore = true,
    onAudit,
    extraBannedPaths = [],
    extraSignatures = []
  } = typeof options === 'string' ? { label: options } : options;

  return {
    name: 'arcforge2-native-only',
    setup(build) {
      if (useThreeCore) {
        build.onResolve({ filter: /^three$/ }, args => {
          const core = resolveThreeCore(args.resolveDir || build.initialOptions.absWorkingDir);
          if (core) return { path: core };
          return null;
        });
      }

      if (strict) {
        build.onResolve({ filter: /.*/ }, args => {
          if (args.kind === 'entry-point') return null;
          const spec = args.path.replaceAll('\\', '/');
          if (BANNED_SPECIFIER.test(spec) || BANNED_RENDER_PATH.test(spec)) {
            return {
              errors: [{
                text: `[nativeOnly] Forbidden WebGL/legacy import "${args.path}" from "${args.importer || '<entry>'}"`
              }]
            };
          }
          return null;
        });
      }

      build.onEnd(result => {
        if (!strict || result.errors.length > 0) return;
        const inputs = Object.keys(result.metafile?.inputs ?? {});
        const jsOutputs = (result.outputFiles ?? []).filter(f => f.path.endsWith('.js'));
        const audits = [];
        for (const out of jsOutputs) {
          audits.push(checkProgramWebGPU(out.text, inputs, { strict, extraBannedPaths, extraSignatures }));
        }
        onAudit?.(audits);
      });
    }
  };
}
