import { createWorkerPool } from '../src/index.js';

const pool = createWorkerPool({ maxConcurrency: 2 });
pool.register(
  'echo',
  'self.onmessage = (e) => self.postMessage({ id: e.data.id, result: e.data.payload * 2 });',
  async (x) => x * 2,
);

const result = await pool.run('echo', 21);
console.log({ result, stats: pool.stats(), degraded: pool.degradedWorkers });
pool.dispose();
