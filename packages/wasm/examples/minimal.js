import fs from 'node:fs';
import manifest from '../manifest.json' with { type: 'json' };
import { createWasmRuntime } from '../src/index.js';

const runtime = createWasmRuntime();
for (const [id, entry] of Object.entries(manifest.kernels)) {
  const bytes = fs.readFileSync(new URL(`../${entry.binary}`, import.meta.url));
  const handle = await runtime.load({ id, bytes, expectedSha256: entry.sha256 });
  console.log(id, 'baseOffset=', handle.baseOffset, 'mem=', handle.memoryByteLength());
}
console.log('totalMemoryBytes=', runtime.totalMemoryBytes());
runtime.dispose();
