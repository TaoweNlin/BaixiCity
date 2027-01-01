import { createMeshCompiler } from '@arcforge2/compiler';
import { createBakePreparer } from '@arcforge2/baker/prepare-simd';
import { createWasmRuntime } from '@arcforge2/wasm';
import { materializeSource } from './source.js';
import { completeAssembly } from './assembly.js';
import { compilePart } from './compose.js';
import { encodeBundle, unpackBundle } from './bundle.js';
import { assetKey, PageCache } from './cache.js';

let wasmRuntime;
let compiler;
let cache;
let preparer;
let cacheNamespace;
const pending = new Set();

/**
 * Handle a single SurfacePages compile/store/flush/reset request.
 * Works both inside a Web Worker (`self.onmessage`) and as a direct
 * main-thread fallback registered with `@arcforge2/workers` `WorkerPool`.
 */
export async function handleCompileRequest(data, transferOut = null) {
  const { type, id, settings } = data;
  if (type === 'store') {
    if (!cache) {
      cache = new PageCache({
        enabled: settings?.persist !== false,
        cacheNamespace: settings?.cacheNamespace,
      });
    }
    const task = cache.write(data.key, encodeBundle(data.key, data.bytes, data.geometry));
    pending.add(task);
    try {
      await task;
    } finally {
      pending.delete(task);
    }
    return { type, cache: await cache.stats() };
  }

  if (type === 'flush') {
    await Promise.allSettled([...pending]);
    return { type, cache: await cache?.stats() };
  }

  if (type === 'reset') {
    await cache?.close();
    cache = null;
    cacheNamespace = undefined;
    return { type };
  }

  if (type !== 'compile') {
    throw new Error('Invalid asset request');
  }

  if (!cache || cacheNamespace !== settings?.cacheNamespace) {
    await cache?.close();
    cacheNamespace = settings?.cacheNamespace;
    cache = new PageCache({
      enabled: settings?.persist !== false,
      cacheNamespace: settings?.cacheNamespace,
    });
  }

  const source = materializeSource(data.source);
  const key = await assetKey(source, settings).catch(() => null);
  if (key && settings.persist !== false) {
    const saved = await cache.read(key);
    if (saved) {
      try {
        const hit = unpackBundle(key, source, settings.size, saved);
        const { draw: g } = hit;
        if (transferOut) {
          for (const a of [hit.bytes, g.encoded, g.aliases, g.part, g.indexStream]) {
            if (a) transferOut.push(a.buffer);
          }
        }
        return { type, id, key, ...hit, cache: await cache.stats() };
      } catch {
        cache.hits--;
        cache.corrupt++;
      }
    }
  }

  const meshWasm = data.wasm?.meshCompiler ?? settings?.meshCompilerWasm;
  const treeWasm = data.wasm?.bakeTree ?? settings?.bakeTreeWasm;
  if (!compiler) {
    if (!meshWasm) throw new Error('compile.worker: missing mesh-compiler.wasm bytes');
    wasmRuntime ??= createWasmRuntime();
    const handle = await wasmRuntime.load({ id: 'mesh-compiler', bytes: meshWasm });
    compiler = await createMeshCompiler(handle);
  }
  const part = compilePart(compiler, source, settings.size);
  const { low, draw, info, settings: projection } = part;
  const { high } = completeAssembly(compiler, source, part, true);
  const clock = performance.now();
  if (!preparer) {
    if (!treeWasm) throw new Error('compile.worker: missing bake-tree.wasm bytes');
    wasmRuntime ??= createWasmRuntime();
    const handle = await wasmRuntime.load({ id: 'bake-tree', bytes: treeWasm });
    preparer = await createBakePreparer(handle);
  }
  const prepared = preparer.prepareBake(low, high, projection);
  info.treeBytes = preparer?.stats().memoryBytes || 0;
  info.treeMs = performance.now() - clock;
  info.depth = prepared?.depth;

  if (transferOut) {
    for (const t of [draw.encoded, draw.aliases, draw.part, draw.indexStream, prepared?.vertices, prepared?.faces, prepared?.nodes, prepared?.low]) {
      if (t) transferOut.push(t.buffer);
    }
  }
  return {
    type,
    id,
    key,
    draw,
    info,
    prepared,
    thicknessMax: projection.thicknessMax,
    cache: await cache.stats(),
  };
}

if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') {
  self.onmessage = async ({ data }) => {
    const { type, id } = data || {};
    try {
      const transfers = [];
      const payload = data?.payload ?? data;
      const result = await handleCompileRequest(payload, transfers);
      if (typeof data?.id === 'number' && data?.payload !== undefined) {
        self.postMessage({ id: data.id, result }, transfers);
      } else {
        self.postMessage(result, transfers);
      }
    } catch (error) {
      const message = String(error?.message || error);
      if (typeof data?.id === 'number' && data?.payload !== undefined) {
        self.postMessage({ id: data.id, error: message });
      } else {
        self.postMessage({ type, id, error: message });
      }
    }
  };
}
