import { revision } from './source.js';

export const DEFAULT_CACHE_NAMESPACE = 'arcforge2.surface-pages.1';

const maxRecords = 72;
const storeName = 'surfaces';
const budget = 15 * 1024 * 1024;
const maxTotalBytes = 68 * 1024 * 1024;

const lowerHex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, '0')).join('');
async function digest(bytes) {
  return lowerHex(await globalThis.crypto.subtle.digest('SHA-256', bytes));
}

export async function assetKey(packet, settings) {
  const arrays = [...Object.values(packet.mesh), ...Object.values(packet.assembly || {}).filter(ArrayBuffer.isView)];
  const fields = await Promise.all(arrays.map((b) => (b ? digest(b) : '-')));
  const recipe = [
    revision,
    settings.seed,
    settings.engine,
    settings.size,
    settings.samples,
    packet.kind,
    +packet.partial,
    fields,
  ].join('/');
  return digest(new TextEncoder().encode(recipe));
}

export function activeArea(size, chart, charts) {
  if (![8, 16, 32].includes(chart) || chart > size || size > 4096 || (size & (size - 1)) ||
      !Number.isInteger(charts) || charts < 1 || charts > (size / chart) ** 2) {
    throw new RangeError('Invalid relief page shape');
  }
  const h = Math.ceil((charts * chart) / size) * chart;
  const series = [];
  let bytes = 0;
  for (let plane = 0; plane < 3; plane++) {
    for (let mip = 0, step = 1; step <= chart; mip++, step *= 2) {
      const width = size / step;
      const height = h / step;
      const bytesPerRow = Math.ceil(width / 64) * 256;
      series.push({ plane, mip, width, height, offset: bytes, bytesPerRow });
      bytes += height * bytesPerRow;
    }
  }
  return { series, bytes };
}

async function transform(data, mode, max) {
  const pipe = new Blob([data]).stream().pipeThrough(mode);
  const reader = pipe.getReader();
  const chunks = [];
  let bytes = 0;
  for (;;) {
    const v = await reader.read();
    if (v.done) break;
    bytes += v.value.byteLength;
    if (bytes > max) {
      await reader.cancel();
      throw new Error('Invalid page size');
    }
    chunks.push(v.value);
  }
  const out = new Uint8Array(bytes);
  let cursor = 0;
  for (const b of chunks) {
    out.set(b, cursor);
    cursor += b.byteLength;
  }
  return out;
}

export async function encodePage(data) {
  const checksum = await digest(data);
  const bytes = await transform(data, new CompressionStream('deflate'), budget * 2);
  return { bytes, checksum, stamp: Date.now(), revision, length: data.byteLength };
}

export async function decodePage(row, size = row?.length) {
  if (
    !Number.isSafeInteger(size) || size < 1 || !row || row.revision !== revision ||
    !row.bytes || row.bytes.byteLength > budget * 2 || size > budget
  ) {
    return undefined;
  }
  try {
    const result = await transform(row.bytes, new DecompressionStream('deflate'), size);
    if (result.byteLength === size && (await digest(result)) === row.checksum) return result;
  } catch {
    return undefined;
  }
  return undefined;
}

const until = (p, ms) => new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), ms);
  p.then(
    (r) => { clearTimeout(timer); resolve(r); },
    () => { clearTimeout(timer); resolve(null); },
  );
});

function openDB(namespace, idb = globalThis.indexedDB) {
  if (!idb || typeof idb.open !== 'function') return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const r = idb.open(namespace, 2);
    r.onupgradeneeded = () => {
      const o = r.result.objectStoreNames.contains(storeName)
        ? r.transaction.objectStore(storeName)
        : r.result.createObjectStore(storeName);
      if (!o.indexNames.contains('budget')) o.createIndex('budget', ['stamp', 'weight']);
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close();
      resolve(r.result);
    };
    r.onerror = () => reject(r.error);
    r.onblocked = () => resolve(null);
  });
}

/**
 * IndexedDB persistence cache for compiled SurfacePages bundles.
 * Uses configurable `cacheNamespace` (default `'arcforge2.surface-pages.1'`).
 */
export class PageCache {
  /**
   * @param {boolean | { enabled?: boolean, cacheNamespace?: string, indexedDB?: IDBFactory }} [optionsOrEnabled=true]
   */
  constructor(optionsOrEnabled = true) {
    const opts = typeof optionsOrEnabled === 'boolean'
      ? { enabled: optionsOrEnabled }
      : (optionsOrEnabled || {});
    this.namespace = opts.cacheNamespace || DEFAULT_CACHE_NAMESPACE;
    const enabled = opts.enabled !== false;
    const idb = opts.indexedDB ?? globalThis.indexedDB;
    const supported = enabled && Boolean(idb) &&
      typeof globalThis.CompressionStream === 'function' &&
      typeof globalThis.DecompressionStream === 'function' &&
      Boolean(globalThis.crypto?.subtle);
    this.db = supported ? until(openDB(this.namespace, idb), 550) : Promise.resolve(null);
    this.used = 0;
    this.hits = 0;
    this.saved = 0;
    this.reads = 0;
    this.corrupt = 0;
    this.failures = 0;
  }

  async read(key, expected) {
    const db = await this.db;
    if (!db) return undefined;
    this.reads++;
    const row = await until(
      new Promise((resolve, reject) => {
        const r = db.transaction(storeName).objectStore(storeName).get(key);
        r.onsuccess = () => resolve(r.result);
        r.onerror = reject;
      }),
      85,
    );
    if (!row) return undefined;
    const bytes = await decodePage(row, expected);
    if (bytes) this.hits++;
    else this.corrupt++;
    return bytes;
  }

  async write(key, source) {
    const db = await this.db;
    if (!db) return;
    try {
      const record = await encodePage(source);
      const ok = await until(
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readwrite');
          const s = tx.objectStore(storeName);
          tx.oncomplete = () => resolve(true);
          tx.onabort = tx.onerror = reject;
          record.weight = record.bytes.byteLength;
          s.put(record, key);
          let total = 0;
          let number = 0;
          const cur = s.index('budget').openKeyCursor(null, 'prev');
          cur.onsuccess = () => {
            const q = cur.result;
            if (!q) return;
            total += q.key[1];
            number++;
            if (number > maxRecords || total > maxTotalBytes) s.delete(q.primaryKey);
            q.continue();
          };
        }),
        1800,
      );
      if (!ok) throw new Error('Cache unavailable');
      this.saved++;
      this.used += record.bytes.byteLength;
    } catch {
      this.failures++;
    }
  }

  async stats() {
    return {
      namespace: this.namespace,
      enabled: !!(await this.db),
      reads: this.reads,
      hits: this.hits,
      saved: this.saved,
      stored: this.used,
      invalid: this.corrupt,
      failed: this.failures,
    };
  }

  async close() {
    (await this.db)?.close();
  }
}
