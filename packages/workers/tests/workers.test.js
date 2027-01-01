import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerPool } from '../src/index.js';

function createFakeWorkerEnv({ mode = 'ok' } = {}) {
  const createdUrls = [];
  const revokedUrls = [];
  let terminated = 0;

  class FakeWorker {
    constructor(url) {
      this.url = url;
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg) {
      if (mode === 'ok') {
        setTimeout(() => this.onmessage?.({ data: { id: msg.id, result: msg.payload * 10 } }), 5);
      } else if (mode === 'crash') {
        setTimeout(() => this.onerror?.({ message: 'boom' }), 5);
      } else if (mode === 'hang') {
        // never reply
      }
    }
    terminate() {
      terminated++;
    }
  }

  const URLApi = {
    createObjectURL() {
      const u = `blob:fake-${createdUrls.length + 1}`;
      createdUrls.push(u);
      return u;
    },
    revokeObjectURL(u) {
      revokedUrls.push(u);
    },
  };

  return {
    WorkerCtor: FakeWorker,
    URLApi,
    createdUrls,
    revokedUrls,
    get terminated() { return terminated; },
  };
}

test('runs inline worker and revokes Blob URL immediately', async () => {
  const env = createFakeWorkerEnv({ mode: 'ok' });
  const pool = createWorkerPool({ WorkerCtor: env.WorkerCtor, URLApi: env.URLApi, maxConcurrency: 2 });
  pool.register('mul', '/* worker */');

  const [a, b, c] = await Promise.all([
    pool.run('mul', 2),
    pool.run('mul', 3),
    pool.run('mul', 4),
  ]);
  assert.deepEqual([a, b, c], [20, 30, 40]);
  assert.equal(env.createdUrls.length, 1);
  assert.deepEqual(env.revokedUrls, env.createdUrls);
  pool.dispose();
  assert.equal(env.terminated, 1);
});

test('falls back gracefully when Worker API is unavailable', async () => {
  const pool = createWorkerPool({ WorkerCtor: undefined });
  pool.register('sum', '/* worker */', async (xs) => xs.reduce((a, b) => a + b, 0));
  const out = await pool.run('sum', [1, 2, 3, 4]);
  assert.equal(out, 10);
  assert.equal(pool.stats().fallbackRuns, 1);
  pool.dispose();
});

test('crash enters cooldown and routes subsequent calls to fallback', async () => {
  let clock = 1000;
  const env = createFakeWorkerEnv({ mode: 'crash' });
  const pool = createWorkerPool({
    WorkerCtor: env.WorkerCtor,
    URLApi: env.URLApi,
    cooldownMs: 5000,
    now: () => clock,
  });
  pool.register('fragile', '/* worker */', async (v) => `fb:${v}`);

  await assert.rejects(() => pool.run('fragile', 'a'), /boom/);
  assert.deepEqual(pool.degradedWorkers, ['fragile']);

  const res = await pool.run('fragile', 'b');
  assert.equal(res, 'fb:b');
  assert.equal(pool.stats().fallbackRuns, 1);
  assert.ok(pool.stats().failed >= 1);

  clock += 6000;
  assert.deepEqual(pool.degradedWorkers, []);
  pool.dispose();
});

test('timeout terminates hung worker and marks degraded', async () => {
  const env = createFakeWorkerEnv({ mode: 'hang' });
  const pool = createWorkerPool({
    WorkerCtor: env.WorkerCtor,
    URLApi: env.URLApi,
    defaultTimeoutMs: 25,
    cooldownMs: 5000,
  });
  pool.register('hang', '/* worker */');

  await assert.rejects(() => pool.run('hang', 1), /timed out/);
  assert.equal(env.terminated, 1);
  assert.deepEqual(pool.degradedWorkers, ['hang']);
  pool.dispose();
});

test('abort signal cancels task before completion', async () => {
  const env = createFakeWorkerEnv({ mode: 'hang' });
  const pool = createWorkerPool({ WorkerCtor: env.WorkerCtor, URLApi: env.URLApi });
  pool.register('abortable', '/* worker */');

  const controller = new AbortController();
  const promise = pool.run('abortable', 1, { signal: controller.signal });
  setTimeout(() => controller.abort(), 10);
  await assert.rejects(() => promise, /aborted/);
  pool.dispose();
});

test('dispose rejects pending tasks and is idempotent', async () => {
  const env = createFakeWorkerEnv({ mode: 'hang' });
  const pool = createWorkerPool({ WorkerCtor: env.WorkerCtor, URLApi: env.URLApi });
  pool.register('p', '/* worker */');
  const pending = pool.run('p', 1);
  pool.dispose();
  pool.dispose();
  await assert.rejects(() => pending, /disposed/);
});
