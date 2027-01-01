// Argument parsing and core command execution for the `arcforge2` CLI.
import fs from 'node:fs';
import path from 'node:path';
import { buildGame, ENGINE_VERSION, writeOutput } from '@arcforge2/bundler';
import { createCommandRegistry, RESERVED_SDK_COMMANDS } from './registry.js';
import { runDoctor } from './doctor.js';
import { createProject, BUILTIN_TEMPLATES } from './scaffold.js';
import { checkProject } from './check.js';
import { diagnostic, envelope } from './envelope.js';
import { registerSdkCommands, SDK_COMMAND_SPECS } from './sdk-bridge.js';

const BOOLEAN_FLAGS = new Set(['json', 'gzip', 'lzma', 'debug', 'qa', 'pin', 'help', 'version']);
const VALUE_FLAGS = new Set(['out', 'report', 'template', 'title', 'id']);

export function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      positional.push(token);
      continue;
    }
    const key = token.slice(2);
    if (BOOLEAN_FLAGS.has(key)) {
      flags[key] = true;
    } else if (VALUE_FLAGS.has(key)) {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error(`Expected value for option --${key}`);
      }
      flags[key] = next;
      i++;
    } else {
      throw new Error(`Unknown option: ${token}`);
    }
  }
  return {
    cmd: positional[0] ?? null,
    args: positional.slice(1),
    flags
  };
}

export function createDefaultRegistry() {
  const registry = createCommandRegistry();

  registry.register('doctor', {
    summary: 'Check Node, Python/LZMA, Zig (optional), esbuild, three, and 5 Wasm kernels',
    usage: 'arcforge2 doctor [--json]',
    run: async (_args, flags) => runDoctor({ workspaceRoot: flags.workspaceRoot })
  });

  registry.register('list', {
    summary: 'List built-in project templates',
    usage: 'arcforge2 list [--json]',
    run: async () => envelope('list', { ok: true, data: { templates: BUILTIN_TEMPLATES } })
  });

  registry.register('create', {
    summary: 'Scaffold a standalone WebGPU-only project',
    usage: 'arcforge2 create <dir> [--template blank|webgpu|district|action] [--title <title>] [--id <id>] [--pin] [--json]',
    run: async (args, flags) => createProject(args[0], {
      template: flags.template ?? 'blank',
      title: flags.title,
      id: flags.id,
      pin: Boolean(flags.pin)
    })
  });

  registry.register('check', {
    summary: 'Validate project manifest, entry, and boundary isolation rules',
    usage: 'arcforge2 check <dir> [--json]',
    run: async args => checkProject(args[0] ?? '.')
  });

  registry.register('build', {
    summary: 'Bundle a project into a single offline self-extracting HTML file',
    usage: 'arcforge2 build <dir> [--gzip|--lzma] [--out <path>] [--report <path>] [--debug] [--qa] [--json]',
    run: async (args, flags) => {
      const target = args[0] ?? '.';
      if (flags.gzip && flags.lzma) {
        return envelope('build', {
          ok: false,
          errors: [diagnostic('CONFLICTING_FLAGS', 'Cannot specify both --gzip and --lzma')]
        });
      }
      try {
        const result = await buildGame(target, {
          gzip: Boolean(flags.gzip),
          lzma: Boolean(flags.lzma),
          debug: Boolean(flags.debug),
          qa: Boolean(flags.qa),
          out: flags.out,
          silent: Boolean(flags.json)
        });
        const report = {
          dest: result.dest,
          stats: result.stats,
          inputs: result.inputs
        };
        if (flags.report) {
          const reportPath = path.resolve(flags.report);
          writeOutput(reportPath, JSON.stringify(report, null, 2) + '\n');
        }
        return envelope('build', {
          ok: true,
          data: {
            dest: result.dest,
            projectId: result.project.publicData.id,
            title: result.project.publicData.title,
            stats: result.stats,
            inputsCount: result.inputs.length,
            ...(flags.report ? { reportPath: path.resolve(flags.report) } : {})
          }
        });
      } catch (err) {
        return envelope('build', {
          ok: false,
          errors: [diagnostic('BUILD_FAILED', err.message, { path: path.resolve(target) })]
        });
      }
    }
  });

  registerSdkCommands(registry);

  return registry;
}

export function formatHelp(registry) {
  const lines = [
    `ArcForge2 CLI v${ENGINE_VERSION}`,
    '',
    'Usage:',
    '  arcforge2 <command> [args] [--json]',
    '',
    'Core Commands:'
  ];
  const all = registry.list();
  for (const cmd of all.filter(c => c.group !== 'sdk')) {
    lines.push(`  ${cmd.usage.padEnd(64)} ${cmd.summary}`);
  }
  const sdkCmds = all.filter(c => c.group === 'sdk');
  if (sdkCmds.length > 0) {
    lines.push('', 'Authoring SDK Commands (lazy-loaded):');
    for (const cmd of sdkCmds) {
      lines.push(`  ${cmd.usage.padEnd(64)} ${cmd.summary}`);
    }
  }
  lines.push(
    '',
    `SDK namespaces: ${RESERVED_SDK_COMMANDS.join(', ')}`,
    'Flags: --json, --gzip, --lzma, --out <path>, --report <path>, --template <name>, --title <t>, --id <id>, --pin, --debug, --qa, --version, --help'
  );
  return lines.join('\n') + '\n';
}

export async function runCli(argv, options = {}) {
  const registry = options.registry ?? createDefaultRegistry();
  const stdout = options.stdout ?? process.stdout;
  const stderr = options.stderr ?? process.stderr;

  // Allow Authoring SDK commands (and any rawArgs handler) to receive SDK-specific
  // flags (--dry-run, --ops, --file, --rig, etc.) without failing core parseArgs.
  const firstToken = argv[0];
  if (firstToken && !firstToken.startsWith('--')) {
    const preHandler = registry.get(firstToken);
    if (preHandler && (preHandler.group === 'sdk' || RESERVED_SDK_COMMANDS.includes(firstToken))) {
      const sdkArgs = argv.slice(1);
      const wantsJson = sdkArgs.includes('--json');
      const rawOut = await preHandler.run(sdkArgs, wantsJson ? { json: true } : {}, {
        registry,
        cwd: options.cwd ?? process.cwd()
      });
      const hasExplicitExit = rawOut && typeof rawOut === 'object' && 'result' in rawOut && typeof rawOut.exitCode === 'number';
      const res = hasExplicitExit ? rawOut.result : rawOut;
      const ok = Boolean(res?.ok);
      const exitCode = hasExplicitExit ? rawOut.exitCode : (ok ? 0 : 1);

      if (wantsJson) {
        stdout.write(JSON.stringify(res, null, 2) + '\n');
      } else if (ok) {
        stdout.write(JSON.stringify(res, null, 2) + '\n');
      } else {
        for (const e of res?.errors ?? []) {
          stderr.write(`arcforge2 ${firstToken} [${e.code}]: ${e.message}\n`);
        }
      }
      return { exitCode, result: res };
    }
  }

  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (err) {
    const wantsJson = argv.includes('--json');
    const res = envelope('parse', {
      ok: false,
      errors: [diagnostic('INVALID_ARGS', err.message)]
    });
    if (wantsJson) stdout.write(JSON.stringify(res, null, 2) + '\n');
    else stderr.write(`arcforge2: ${err.message}\n`);
    return { exitCode: 1, result: res };
  }

  const { cmd, args, flags } = parsed;

  if (flags.version || cmd === 'version') {
    const res = envelope('version', { ok: true, data: { version: ENGINE_VERSION } });
    if (flags.json) stdout.write(JSON.stringify(res, null, 2) + '\n');
    else stdout.write(`${ENGINE_VERSION}\n`);
    return { exitCode: 0, result: res };
  }

  if (!cmd || flags.help || cmd === 'help') {
    const helpText = formatHelp(registry);
    const res = envelope('help', {
      ok: true,
      data: {
        commands: registry.list(),
        reservedSdkCommands: RESERVED_SDK_COMMANDS,
        sdkPackages: SDK_COMMAND_SPECS.map(s => ({ command: s.name, package: s.pkg }))
      }
    });
    if (flags.json) stdout.write(JSON.stringify(res, null, 2) + '\n');
    else stdout.write(helpText);
    return { exitCode: 0, result: res };
  }

  const handler = registry.get(cmd);
  if (!handler) {
    const isReserved = RESERVED_SDK_COMMANDS.includes(cmd);
    const res = envelope(cmd, {
      ok: false,
      errors: [
        diagnostic(
          isReserved ? 'SDK_NOT_INSTALLED' : 'UNKNOWN_COMMAND',
          isReserved
            ? `Authoring SDK command "${cmd}" is not installed in this Wave 2A build`
            : `Unknown command "${cmd}"`,
          { hint: 'Run "arcforge2 --help" to list available commands' }
        )
      ]
    });
    if (flags.json) stdout.write(JSON.stringify(res, null, 2) + '\n');
    else stderr.write(`arcforge2: ${res.errors[0].message}\n`);
    return { exitCode: 1, result: res };
  }

  const res = await handler.run(args, flags, { registry });
  const ok = Boolean(res?.ok);

  if (flags.json) {
    stdout.write(JSON.stringify(res, null, 2) + '\n');
  } else if (ok) {
    if (cmd === 'doctor') {
      const d = res.data;
      stdout.write(`ArcForge2 ${d.version} | Node ${d.node.version} (${d.node.ok ? 'ok' : 'fail'})\n`);
      stdout.write(`Python: ${d.python.available ? d.python.version + (d.python.lzma ? ' (lzma ok)' : ' (no lzma)') : 'missing'}\n`);
      stdout.write(`Zig: ${d.zig.available ? `${d.zig.version} (${d.zig.path})` : 'missing (using prebuilt .wasm)'}\n`);
      stdout.write(`esbuild: ${d.esbuild.ok ? d.esbuild.version : 'missing'} | three: ${d.three.ok ? d.three.version : 'missing'}\n`);
      stdout.write(`Wasm kernels: ${d.wasm.verifiedCount}/${d.wasm.expectedCount} verified\n`);
    } else if (cmd === 'list') {
      for (const t of res.data.templates) {
        stdout.write(`${t.name.padEnd(10)} ${t.description}\n`);
      }
    } else if (cmd === 'create') {
      stdout.write(`[arcforge2] created ${res.data.dir} (${res.data.manifest.id})\n`);
    } else if (cmd === 'check') {
      stdout.write(`[arcforge2] check ok: ${res.data.id} (${res.data.filesScanned} files scanned)\n`);
    }
  } else {
    for (const e of res.errors ?? []) {
      stderr.write(`arcforge2 [${e.code}]: ${e.message}\n`);
    }
  }

  return { exitCode: ok ? 0 : 1, result: res };
}
