import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findPython, scanHtmlExternalUrls } from '@arcforge2/bundler';
import {
  createCommandRegistry,
  createDefaultRegistry,
  dispatchSdkCommand,
  registerSdkCommands,
  RESERVED_SDK_COMMANDS,
  runCli
} from '../src/index.js';

const CLI_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(CLI_ROOT, 'bin', 'arcforge2.mjs');
const WORKSPACE_ROOT = path.resolve(CLI_ROOT, '..', '..');
const BLANK_EXAMPLE = path.join(WORKSPACE_ROOT, 'examples', 'blank');

function runBin(args) {
  return spawnSync(process.execPath, [BIN, ...args], {
    encoding: 'utf8',
    windowsHide: true
  });
}

function makeTempDir(prefix = 'af2-cli-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function assertValidSingleHtml(htmlPath) {
  assert.ok(fs.existsSync(htmlPath), `Expected built HTML at ${htmlPath}`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<meta http-equiv="Content-Security-Policy"'));
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes('<meta name="arcforge2-checksum" content="'));
  assert.ok(html.includes('<meta name="arcforge2-sha256" content="'));
  const external = scanHtmlExternalUrls(html);
  assert.equal(external.length, 0, `Unexpected external URLs: ${external.map(e => e.url).join(', ')}`);
}

function assertValidEnvelope(payload, expectedCommand) {
  assert.equal(typeof payload.ok, 'boolean');
  assert.equal(typeof payload.command, 'string');
  if (expectedCommand) assert.equal(payload.command, expectedCommand);
  assert.ok('data' in payload);
  assert.ok(Array.isArray(payload.warnings));
  assert.ok(Array.isArray(payload.errors));
}

test('doctor --json reports valid structured toolchain status', () => {
  const r = runBin(['doctor', '--json']);
  const payload = JSON.parse(r.stdout);
  assertValidEnvelope(payload, 'doctor');
  assert.ok(payload.data);
  assert.equal(payload.data.node.ok, true);
  assert.equal(payload.data.esbuild.ok, true);
  assert.equal(payload.data.three.ok, true);
  assert.equal(typeof payload.data.python.lzma, 'boolean');
  assert.equal(typeof payload.data.zig.available, 'boolean');
  if (payload.data.zig.available) {
    assert.ok(payload.data.zig.path);
    assert.ok(payload.data.zig.version);
  }
  assert.equal(payload.data.wasm.expectedCount, 5);
  assert.equal(payload.data.wasm.verifiedCount, 5, `Expected 5 verified wasm kernels: ${JSON.stringify(payload.data.wasm)}`);
  assert.equal(r.status, 0);
});

test('list --json exposes all 4 templates and help lists all 7 SDK commands', () => {
  const listRes = runBin(['list', '--json']);
  assert.equal(listRes.status, 0);
  const listJson = JSON.parse(listRes.stdout);
  assertValidEnvelope(listJson, 'list');
  assert.equal(listJson.ok, true);
  const names = listJson.data.templates.map(t => t.name);
  for (const expected of ['blank', 'webgpu', 'district', 'action']) {
    assert.ok(names.includes(expected), `Missing template "${expected}"`);
  }

  const helpRes = runBin(['--help', '--json']);
  assert.equal(helpRes.status, 0);
  const helpJson = JSON.parse(helpRes.stdout);
  assertValidEnvelope(helpJson, 'help');
  const registeredNames = helpJson.data.commands.map(c => c.name);
  for (const sdkCmd of RESERVED_SDK_COMMANDS) {
    assert.ok(registeredNames.includes(sdkCmd), `Missing SDK command "${sdkCmd}" in default registry`);
  }
});

for (const template of ['blank', 'webgpu', 'district', 'action']) {
  test(`scaffold template "${template}": create -> check -> build --gzip`, () => {
    const root = makeTempDir(`af2-tpl-${template}-`);
    const projectDir = path.join(root, `my-${template}`);
    const outGzip = path.join(root, `${template}-gzip.html`);
    const outLzma = path.join(root, `${template}-lzma.html`);
    const reportPath = path.join(root, `${template}.report.json`);
    try {
      const createRes = runBin(['create', projectDir, '--template', template, '--title', `Smoke ${template}`, '--json']);
      assert.equal(createRes.status, 0, createRes.stdout + createRes.stderr);
      const created = JSON.parse(createRes.stdout);
      assertValidEnvelope(created, 'create');
      assert.equal(created.ok, true);
      assert.equal(created.data.template, template);

      if (template === 'district') {
        assert.ok(fs.existsSync(path.join(projectDir, 'data', 'district.json')));
        assert.ok(fs.existsSync(path.join(projectDir, 'data', 'design-intent.json')));
      }
      if (template === 'action') {
        assert.ok(fs.existsSync(path.join(projectDir, 'data', 'actionset.json')));
      }

      const checkRes = runBin(['check', projectDir, '--json']);
      assert.equal(checkRes.status, 0, checkRes.stdout + checkRes.stderr);
      const checked = JSON.parse(checkRes.stdout);
      assertValidEnvelope(checked, 'check');
      assert.equal(checked.ok, true);

      const mainSrc = fs.readFileSync(path.join(projectDir, 'src', 'main.js'), 'utf8');
      assert.ok(!/[A-Za-z]:\\/.test(mainSrc), 'No absolute Windows paths allowed');
      assert.ok(!/BaixiCity|WebGLRenderer|@arcforge2\/sdk-/i.test(mainSrc), 'No domain/WebGL2/SDK leaks allowed');
      if (template === 'action') {
        assert.ok(mainSrc.includes('allowPointerLock: false'), 'Action template must disable Pointer Lock by default');
      }

      const gzRes = runBin(['build', projectDir, '--gzip', '--out', outGzip, '--report', reportPath, '--json']);
      assert.equal(gzRes.status, 0, gzRes.stdout + gzRes.stderr);
      const gzJson = JSON.parse(gzRes.stdout);
      assertValidEnvelope(gzJson, 'build');
      assert.equal(gzJson.ok, true);
      assert.equal(gzJson.data.stats.codec, 'gzip');
      assert.ok(fs.existsSync(reportPath));
      assertValidSingleHtml(outGzip);

      if (template === 'blank' && findPython()) {
        const lzRes = runBin(['build', projectDir, '--lzma', '--out', outLzma, '--json']);
        assert.equal(lzRes.status, 0, lzRes.stdout + lzRes.stderr);
        const lzJson = JSON.parse(lzRes.stdout);
        assertValidEnvelope(lzJson, 'build');
        assert.equal(lzJson.ok, true);
        assert.equal(lzJson.data.stats.codec, 'LZMA1');
        assertValidSingleHtml(outLzma);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

test('examples/blank passes check and builds cleanly in both --gzip and --lzma', () => {
  const tmpOut = makeTempDir('af2-blank-');
  const outGzip = path.join(tmpOut, 'blank-gzip.html');
  const outLzma = path.join(tmpOut, 'blank-lzma.html');
  try {
    const checkRes = runBin(['check', BLANK_EXAMPLE, '--json']);
    assert.equal(checkRes.status, 0, checkRes.stdout + checkRes.stderr);
    assert.equal(JSON.parse(checkRes.stdout).ok, true);

    const gzRes = runBin(['build', BLANK_EXAMPLE, '--gzip', '--out', outGzip, '--json']);
    assert.equal(gzRes.status, 0, gzRes.stdout + gzRes.stderr);
    const gzJson = JSON.parse(gzRes.stdout);
    assert.equal(gzJson.ok, true);
    assert.equal(gzJson.data.stats.codec, 'gzip');
    assertValidSingleHtml(outGzip);

    if (findPython()) {
      const lzRes = runBin(['build', BLANK_EXAMPLE, '--lzma', '--out', outLzma, '--json']);
      assert.equal(lzRes.status, 0, lzRes.stdout + lzRes.stderr);
      const lzJson = JSON.parse(lzRes.stdout);
      assert.equal(lzJson.ok, true);
      assert.equal(lzJson.data.stats.codec, 'LZMA1');
      assertValidSingleHtml(outLzma);
      assert.ok(lzJson.data.stats.packed <= gzJson.data.stats.packed, 'LZMA1 should compress <= gzip');
    }
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
});

test('check rejects authoring SDK import, WebGLRenderer, and absolute engine path', () => {
  const dir = makeTempDir();
  try {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'project.json'),
      JSON.stringify({ id: 'bad-app', title: 'Bad App', entry: 'src/main.js' })
    );
    fs.writeFileSync(
      path.join(dir, 'src', 'main.js'),
      [
        "import { world } from '@arcforge2/sdk-world';",
        "import core from 'X:\\\\fixture\\\\ArcForge2\\\\packages\\\\core\\\\src\\\\index.js';",
        'const r = new WebGLRenderer();',
        'console.log(world, core, r);'
      ].join('\n')
    );
    const res = runBin(['check', dir, '--json']);
    assert.notEqual(res.status, 0);
    const json = JSON.parse(res.stdout);
    assertValidEnvelope(json, 'check');
    assert.equal(json.ok, false);
    const codes = json.errors.map(e => e.code);
    assert.ok(codes.includes('AUTHORING_LEAK'));
    assert.ok(codes.includes('ABSOLUTE_ENGINE_PATH'));
    assert.ok(codes.includes('WEBGL_SIGNATURE'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('sdk-bridge forwards SDK-specific flags and normalizes envelopes and errors', async () => {
  const registry = createCommandRegistry();
  const loaders = {};
  for (const name of RESERVED_SDK_COMMANDS) {
    loaders[name] = async () => ({
      runCli: async args => {
        if (args.includes('--fail')) {
          return {
            exitCode: 2,
            result: {
              ok: false,
              command: name,
              data: null,
              warnings: [],
              errors: [{ code: 'SIMULATED_FAIL', path: '', message: 'boom', severity: 'error' }]
            }
          };
        }
        return {
          ok: true,
          command: name,
          data: { forwardedArgs: args },
          warnings: [],
          errors: []
        };
      }
    });
  }
  registerSdkCommands(registry, { loaders });

  for (const name of RESERVED_SDK_COMMANDS) {
    let captured = '';
    const { exitCode, result } = await runCli([name, 'validate', '--dry-run', '--ops', 'ops.json', '--json'], {
      registry,
      stdout: { write: s => { captured += s; } },
      stderr: { write: () => {} }
    });
    assert.equal(exitCode, 0);
    const parsed = JSON.parse(captured);
    assertValidEnvelope(parsed, name);
    assert.equal(result.ok, true);
    assert.deepEqual(parsed.data.forwardedArgs, ['validate', '--dry-run', '--ops', 'ops.json', '--json']);

    const fail = await runCli([name, 'validate', '--fail', '--json'], {
      registry,
      stdout: { write: () => {} },
      stderr: { write: () => {} }
    });
    assert.equal(fail.exitCode, 2);
    assert.equal(fail.result.ok, false);
    assert.equal(fail.result.errors[0].code, 'SIMULATED_FAIL');
  }

  const missing = await dispatchSdkCommand('world', ['--json'], {
    loader: async () => {
      const err = new Error('Cannot find module');
      err.code = 'ERR_MODULE_NOT_FOUND';
      throw err;
    }
  });
  assert.equal(missing.exitCode, 1);
  assertValidEnvelope(missing.result, 'world');
  assert.equal(missing.result.ok, false);
  assert.equal(missing.result.errors[0].code, 'SDK_NOT_INSTALLED');
});

test('all 7 reserved SDK commands dispatch through the real CLI binary with valid JSON envelopes', () => {
  for (const name of RESERVED_SDK_COMMANDS) {
    const res = runBin([name, '--help', '--json']);
    assert.ok(res.stdout.trim().length > 0, `Expected JSON stdout from "arcforge2 ${name} --help --json", stderr=${res.stderr}`);
    const payload = JSON.parse(res.stdout);
    assertValidEnvelope(payload);
    assert.equal(payload.ok, true, `Expected ok:true for "arcforge2 ${name} --help --json", got: ${res.stdout}`);
    assert.equal(res.status, 0, `Expected exit 0 for "arcforge2 ${name} --help --json", got ${res.status}`);
  }
});

test('command registry allows overriding default SDK subcommands', async () => {
  const registry = createDefaultRegistry();
  registry.register('world', {
    summary: 'Mock override world SDK',
    usage: 'arcforge2 world <cmd>',
    group: 'sdk',
    run: async args => ({
      ok: true,
      command: 'world',
      data: { args },
      warnings: [],
      errors: []
    })
  });
  let captured = '';
  const { exitCode, result } = await runCli(['world', 'inspect', '--json'], {
    registry,
    stdout: { write: s => { captured += s; } },
    stderr: { write: () => {} }
  });
  assert.equal(exitCode, 0);
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(captured).data.args, ['inspect', '--json']);
});
