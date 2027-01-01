# @arcforge2/bundler

Offline single-HTML bundler for ArcForge 2.0 WebGPU-only applications.

## Features

- **esbuild bundling** with tree shaking, minification, WGSL text loading (`.wgsl`), and deterministic metafile inspection.
- **Three hard guard plugins**:
  - `nativeOnly`: resolves `three` to `three.core.js` and rejects WebGL/WebGL2 fallback paths (`WebGLRenderer`, `WebGL2RenderingContext`, `getContext('webgl')`, legacy `engine/render/cel.js`, GLSL signatures).
  - `authoringGuard`: hard-fails builds if runtime code imports `authoring/*`, `@arcforge2/sdk-*`, `tools/`, `studio/`, `plan02/`, or Node built-ins (`node:*`, `fs`, `child_process`, `path`, etc.).
  - `offlineGuard`: rejects external URLs/CDN imports and scans emitted HTML for forbidden runtime `http://`/`https://` references.
- **Inline `?worker-text` plugin**: bundles local worker modules into self-contained classic IIFE strings with zero project-specific hardcodings; CSP `worker-src blob:` is enabled only when a worker survives tree shaking.
- **`__arcforgeBinary` deduplicated asset section**: SHA-256 keyed binary payload for `.wasm`, `.glb`, `.bin`, `.arcasset`, `.colbin`, `.navbin`, `.mmdb`, and `.skin.js` preconditioner output.
- **LZMA1 / gzip + Base92 self-extracting HTML**: compresses with Python 3 `lzma` (raw LZMA1, `preset=6|EXTREME`, 4 MiB dictionary) or falls back to Node `zlib.gzipSync` (`--gzip`), encodes with HTML-script-safe Base92 (13/14-bit), embeds Adler-32 checksum + SHA-256 metadata, and emits a minimal-privilege CSP.

## Usage

```js
import { buildGame } from '@arcforge2/bundler';

const result = await buildGame('./examples/blank', {
  gzip: false,
  out: './dist/blank.html'
});
console.log(result.stats.codec, result.stats.html, result.stats.csp);
```

## Guard Plugins

```js
import { nativeOnly, authoringGuard, offlineGuard, workerText } from '@arcforge2/bundler';
```
