import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import {
  buildGame,
  bytes92,
  chars,
  checksum,
  compile,
  encode92,
  expandLZ,
  findPython,
  packFile,
  scanHtmlExternalUrls,
  buildCSP
} from '../src/index.js';

function makeTempDir(prefix = 'af2-bundler-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeProject(dir, { manifest, files = {} }) {
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'project.json'),
    JSON.stringify({
      id: 'test-app',
      title: 'Test App',
      entry: 'src/main.js',
      engine: '^2.0.0',
      strictWebGPU: true,
      ...manifest
    }, null, 2)
  );
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
}

test('Base92 encode/decode round-trip and HTML script safety', () => {
  assert.equal(chars.length, 92);
  assert.ok(!chars.includes('"'));
  assert.ok(!chars.includes('<'));
  assert.ok(!chars.includes('\\'));

  for (const len of [1, 2, 7, 13, 14, 15, 256, 4096]) {
    const raw = Buffer.alloc(len);
    for (let i = 0; i < len; i++) raw[i] = (i * 73 + 19) & 255;
    const encoded = encode92(raw);
    assert.ok(!/["<\\]/.test(encoded));
    const decoded = Buffer.from(bytes92(encoded, chars, raw.length));
    assert.deepEqual(decoded, raw);
  }
});

test('checksum is deterministic and detects single-byte changes', () => {
  const a = Buffer.from('ArcForge 2.0 WebGPU');
  const b = Buffer.from('ArcForge 2.0 WebGPV');
  assert.equal(checksum(a), checksum(Buffer.from(a)));
  assert.notEqual(checksum(a), checksum(b));
});

test('packFile emits strict minimal CSP without wasm or worker flags by default', () => {
  const { output, stats } = packFile({
    title: 'CSP Test',
    project: { id: 'csp-test', title: 'CSP Test', engine: '2.0.0' },
    source: 'console.log(1);',
    gzip: true
  });
  assert.equal(stats.codec, 'gzip');
  assert.equal(stats.wasm, false);
  assert.equal(stats.worker, false);
  assert.ok(stats.csp.includes("default-src 'none'"));
  assert.ok(stats.csp.includes("connect-src 'none'"));
  assert.ok(!stats.csp.includes('wasm-unsafe-eval'));
  assert.ok(!stats.csp.includes('worker-src blob:'));
  assert.ok(output.includes(`<meta name="arcforge2-checksum" content="${stats.checksum}">`));
  assert.ok(output.includes(`<meta name="arcforge2-sha256" content="${stats.rawSha256}">`));
  assert.equal(scanHtmlExternalUrls(output).length, 0);
});

test('packFile enables wasm-unsafe-eval only for real wasm magic headers', () => {
  const fakeWasm = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x00]);
  const { stats } = packFile({
    title: 'Wasm CSP Test',
    project: { id: 'wasm-test', title: 'Wasm CSP Test', engine: '2.0.0' },
    source: 'console.log(1);',
    assets: [['deadbeef', fakeWasm]],
    gzip: true
  });
  assert.equal(stats.wasm, true);
  assert.ok(stats.csp.includes("'wasm-unsafe-eval'"));
  assert.equal(buildCSP({ wasm: false, worker: true }).includes('worker-src blob:'), true);
});

test('packFile LZMA1 round-trips when Python lzma is available', { skip: !findPython() }, () => {
  const payload = 'console.log("ArcForge2 LZMA1 test ".repeat(100));';
  const { output, stats } = packFile({
    title: 'LZMA Test',
    project: { id: 'lzma-test', title: 'LZMA Test', engine: '2.0.0' },
    source: payload,
    lzma: true
  });
  assert.equal(stats.codec, 'LZMA1');
  assert.equal(stats.encoding, 'base92');
  assert.ok(output.includes(`content="${stats.checksum}"`));
  assert.equal(scanHtmlExternalUrls(output).length, 0);
});

test('compile deduplicates identical binary assets in __arcforgeBinary', async () => {
  const dir = makeTempDir();
  try {
    const shared = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0xaa, 0xbb, 0xcc]);
    writeProject(dir, {
      files: {
        'src/a.bin': shared,
        'src/b.bin': shared,
        'src/main.js': `import a from './a.bin';\nimport b from './b.bin';\nwindow.__bins = [a.byteLength, b.byteLength];\n`
      }
    });
    const res = await compile(dir, { gzip: true });
    assert.equal(res.stats.dedupAssets, 1);
    assert.equal(res.stats.assets, shared.length);
    assert.equal(res.stats.codec, 'gzip');
    assert.equal(scanHtmlExternalUrls(res.output).length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('compile supports ?worker-text inline workers and toggles worker-src CSP accurately', async () => {
  const dirActive = makeTempDir('af2-wrk-on-');
  const dirShaken = makeTempDir('af2-wrk-off-');
  try {
    writeProject(dirActive, {
      files: {
        'src/job.worker.js': `self.onmessage = e => self.postMessage(e.data * 2);\n`,
        'src/main.js': `import src from './job.worker.js?worker-text';\nwindow.__wrk = src;\n`
      }
    });
    const active = await compile(dirActive, { gzip: true });
    assert.equal(active.stats.worker, true);
    assert.ok(active.stats.csp.includes('worker-src blob:'));

    writeProject(dirShaken, {
      files: {
        'src/job.worker.js': `self.onmessage = e => self.postMessage(e.data * 2);\n`,
        'src/main.js': `import _unused from './job.worker.js?worker-text';\nwindow.__ok = true;\n`
      }
    });
    const shaken = await compile(dirShaken, { gzip: true });
    assert.equal(shaken.stats.worker, false);
    assert.ok(!shaken.stats.csp.includes('worker-src blob:'));
  } finally {
    fs.rmSync(dirActive, { recursive: true, force: true });
    fs.rmSync(dirShaken, { recursive: true, force: true });
  }
});

test('authoringGuard rejects @arcforge2/sdk-world', async () => {
  const dir = makeTempDir();
  try {
    writeProject(dir, {
      files: {
        'src/main.js': `import { createWorld } from '@arcforge2/sdk-world';\nconsole.log(createWorld);\n`
      }
    });
    await assert.rejects(() => compile(dir, { gzip: true }), /authoringGuard.*@arcforge2\/sdk-world/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('authoringGuard rejects node:fs and bare fs/child_process imports', async () => {
  for (const spec of ['node:fs', 'fs', 'child_process', 'path']) {
    const dir = makeTempDir();
    try {
      writeProject(dir, {
        files: {
          'src/main.js': `import x from '${spec}';\nconsole.log(x);\n`
        }
      });
      await assert.rejects(() => compile(dir, { gzip: true }), /authoringGuard/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('authoringGuard rejects authoring/ and plan02/ relative imports', async () => {
  for (const spec of ['./authoring/helper.js', './plan02/gen.js', './tools/build.js', './studio/ui.js']) {
    const dir = makeTempDir();
    try {
      writeProject(dir, {
        files: {
          'src/main.js': `import x from '${spec}';\nconsole.log(x);\n`,
          [`src/${spec.slice(2)}`]: 'export default 1;\n'
        }
      });
      await assert.rejects(() => compile(dir, { gzip: true }), /authoringGuard/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('nativeOnly rejects WebGLRenderer, WebGL2RenderingContext, and legacy cel.js', async () => {
  const cases = [
    { name: 'WebGLRenderer', code: `const r = new WebGLRenderer();\nconsole.log(r);\n` },
    { name: 'WebGL2RenderingContext', code: `console.log(typeof WebGL2RenderingContext);\n` },
    { name: 'getContext-webgl2', code: `const gl = document.createElement('canvas').getContext('webgl2');\nconsole.log(gl);\n` }
  ];
  for (const c of cases) {
    const dir = makeTempDir();
    try {
      writeProject(dir, { files: { 'src/main.js': c.code } });
      await assert.rejects(() => compile(dir, { gzip: true }), /nativeOnly/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  const celDir = makeTempDir();
  try {
    writeProject(celDir, {
      files: {
        'src/engine/render/cel.js': 'export default 1;\n',
        'src/main.js': `import cel from './engine/render/cel.js';\nconsole.log(cel);\n`
      }
    });
    await assert.rejects(() => compile(celDir, { gzip: true }), /nativeOnly/);
  } finally {
    fs.rmSync(celDir, { recursive: true, force: true });
  }
});

test('offlineGuard rejects external URL imports and runtime fetches', async () => {
  const dir1 = makeTempDir();
  const dir2 = makeTempDir();
  try {
    writeProject(dir1, {
      files: { 'src/main.js': `import x from 'https://cdn.example.com/lib.js';\nconsole.log(x);\n` }
    });
    await assert.rejects(() => compile(dir1, { gzip: true }), /offlineGuard/);

    writeProject(dir2, {
      files: { 'src/main.js': `fetch('https://example.com/data.json').then(r => console.log(r));\n` }
    });
    await assert.rejects(() => compile(dir2, { gzip: true }), /offlineGuard/);
  } finally {
    fs.rmSync(dir1, { recursive: true, force: true });
    fs.rmSync(dir2, { recursive: true, force: true });
  }
});

test('buildGame writes self-contained .html and raw-lz/gzip guards stay intact', async () => {
  const dir = makeTempDir();
  try {
    writeProject(dir, {
      files: { 'src/main.js': `window.__hello = 'arcforge2';\n` }
    });
    const outPath = path.join(dir, 'dist', 'out.html');
    const res = await buildGame(dir, { gzip: true, out: outPath, silent: true });
    assert.equal(res.dest, outPath);
    assert.ok(fs.existsSync(outPath));
    const html = fs.readFileSync(outPath, 'utf8');
    assert.ok(html.startsWith('<!doctype html>'));
    assert.ok(html.includes('arcforge2-checksum'));
    assert.equal(scanHtmlExternalUrls(html).length, 0);
    // Sanity check invalid LZMA1 header rejection
    assert.throws(() => expandLZ(new Uint8Array([1, 2, 3, 4, 5]), 10, 3), /Corrupted LZMA1 header/);
    assert.ok(zlib.gzipSync(Buffer.from('ok')).length > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('LZMA1 bootstrap script executes cleanly in an isolated VM without free MAX_PAYLOAD_BYTES', async () => {
  const dir = makeTempDir();
  try {
    writeProject(dir, {
      files: { 'src/main.js': `window.__lzmaOk = 'arcforge2';\n` }
    });
    const outPath = path.join(dir, 'dist', 'lzma.html');
    const res = await buildGame(dir, { lzma: true, out: outPath, silent: true });
    assert.equal(res.stats.codec, 'LZMA1');
    const html = fs.readFileSync(outPath, 'utf8');
    const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(scriptMatches.length >= 1, 'Expected inline bootstrap <script>');
    const bootstrap = scriptMatches[scriptMatches.length - 1][1];
    let executed = '';
    const errors = [];
    const curtain = { querySelector: () => null, remove() {} };
    const sandbox = {
      TextDecoder,
      Uint8Array,
      Uint16Array,
      Number,
      Math,
      Error,
      window: {},
      console: { error: e => errors.push(e) },
      addEventListener() {},
      removeEventListener() {},
      requestAnimationFrame(fn) { fn(); },
      document: {
        currentScript: { remove() {} },
        head: { append() {} },
        body: {
          append(node) {
            if (node && typeof node.textContent === 'string') {
              executed = node.textContent;
              vm.runInContext(executed, ctx);
            }
          }
        },
        getElementById: id => (id === 'preflight' ? curtain : null),
        createElement: tag => ({ tagName: tag.toUpperCase(), textContent: '', innerHTML: '', content: {}, remove() {} })
      }
    };
    const ctx = vm.createContext(sandbox);
    await vm.runInContext(bootstrap, ctx);
    assert.equal(errors.length, 0, `Bootstrap threw: ${errors.map(String).join('; ')}`);
    assert.ok(executed.includes('arcforge2'), 'Expected decoded JS payload to execute');
    assert.equal(sandbox.window.__lzmaOk, 'arcforge2');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the single HTML validates the packed program and verbatim media before executing either', async t => {
  if (!findPython()) return t.skip('needs Python LZMA1');
  // Deterministic, incompressible fixture without any external file.
  const art = Buffer.alloc(292017);
  let u = 50713;
  for (let i = 0; i < art.length; i++) {
    u ^= u << 13; u ^= u >>> 17; u ^= u << 5;
    art[i] = u >>> 24;
  }
  const data = Buffer.alloc(413217, 42);
  const rows = [['art', art], ['z', data]];
  const pack = assets => packFile({
    title:'Harbor', assets, lzma:true,
    source:'window.selfTest = document.currentScript.__assets;'
  });
  const { output, stats } = pack(rows);
  assert.equal(stats.stored, art.length);
  assert.equal(stats.coreBytes + stats.stored, stats.raw);
  assert.equal(stats.storedAssets, 1);
  assert.equal(stats.corePacked + stats.stored, stats.packed);
  assert.equal(stats.codec, 'LZMA1');
  assert.equal(pack([...rows].reverse()).output === output, true);
  assert.equal(checksum(data,art), checksum(Buffer.concat([data,art])));
  const boot = [...output.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  const run = async code => {
    const errors = [];
    let observed;
    const context = vm.createContext({
      TextDecoder, Uint8Array, Uint16Array,
      console:{error:e=>errors.push(String(e))},
      addEventListener(){}, removeEventListener(){}, requestAnimationFrame(fn){fn()},
      document:{
        currentScript:{remove(){}},
        getElementById:()=>null,
        createElement:tag=>({tag,textContent:'',remove(){}}),
        body:{append(node){
          assert.equal(node.textContent,'window.selfTest = document.currentScript.__assets;');
          observed = node.__assets;
        }}
      }
    });
    await vm.runInContext(code, context);
    return {errors,observed};
  };
  const valid = await run(boot);
  assert.deepEqual(valid.errors,[]);
  assert.ok(Buffer.from(valid.observed.art).equals(art));
  assert.ok(Buffer.from(valid.observed.z).equals(data));
  const payload = /"[^"<\\]{1000,}"/.exec(boot);
  assert.ok(payload);
  const at = payload.index + payload[0].length - 59;
  const altered = boot.slice(0,at)+(boot[at]==='X'?'Y':'X')+boot.slice(at+1);
  const broken = await run(altered);
  assert.ok(broken.errors.some(e=>/checksum|Truncated/.test(e)));
  assert.equal(broken.observed,undefined);
});
