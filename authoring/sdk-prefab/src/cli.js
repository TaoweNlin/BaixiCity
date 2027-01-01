#!/usr/bin/env node
// @arcforge2/sdk-prefab CLI
// Subcommands: define, variant, compose, query, patch, delete, pack, validate, diff, rollback

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  EXIT_CODES,
  createIssue,
  errorEnvelope,
  formatEnvelope,
  okEnvelope,
} from '@arcforge2/sdk-core';
import { AssetRegistryV2 } from './registry.js';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { positionals, flags };
}

function readJsonArg(value, label) {
  if (!value || value === true) throw new Error(`Missing JSON or file path for --${label}`);
  if (typeof value === 'string' && (value.trim().startsWith('{') || value.trim().startsWith('['))) {
    return JSON.parse(value);
  }
  return JSON.parse(fs.readFileSync(path.resolve(value), 'utf8'));
}

function loadRegistry(filePath, flags) {
  const resolved = path.resolve(filePath);
  const storageDir = flags.history
    ? path.resolve(flags.history)
    : path.join(path.dirname(resolved), '.arcforge2-prefab');
  const cacheFile = path.join(storageDir, 'build-dag.json');

  if (fs.existsSync(resolved)) {
    const bundle = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    return { registry: new AssetRegistryV2({ bundle, storageDir, cacheFile }), filePath: resolved };
  }
  return {
    registry: new AssetRegistryV2({
      name: flags.name ?? path.basename(resolved, '.json'),
      seed: flags.seed !== undefined ? Number(flags.seed) : 1,
      storageDir,
      cacheFile,
    }),
    filePath: resolved,
  };
}

function saveRegistry(registry, filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, registry.serialize(), 'utf8');
}

function emit(envelope, jsonMode) {
  if (jsonMode) {
    return formatEnvelope(envelope, true);
  }
  if (envelope.ok) {
    return `[prefab:${envelope.command}] OK\n${JSON.stringify(envelope.data, null, 2)}`;
  }
  const lines = envelope.errors.map((e) => `  [${e.code}] ${e.path || '/'}: ${e.message}`);
  return `[prefab:${envelope.command}] FAILED\n${lines.join('\n')}`;
}

/**
 * Execute the Prefab Editor SDK CLI programmatically.
 * @param {string[]} argv
 * @returns {Promise<{ exitCode: number; envelope: object; output: string }>}
 */
export async function runPrefabCli(argv = []) {
  const { positionals, flags } = parseArgs(argv);
  const sub = positionals[0] || 'help';
  const jsonMode = Boolean(flags.json);
  const command = `prefab ${sub}`;

  if (sub === 'help' || flags.help) {
    const data = {
      commands: ['define', 'variant', 'compose', 'query', 'patch', 'delete', 'pack', 'validate', 'diff', 'rollback'],
      usage: 'arcforge2 prefab <command> --file <bundle.json> [options] [--json]',
    };
    const envelope = okEnvelope(command, data);
    return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
  }

  try {
    const fileArg = flags.file ?? positionals[1];
    if (!fileArg && sub !== 'validate') {
      throw new Error('Missing --file <bundle.json>');
    }
    const targetFile = flags.file ?? positionals[1];
    const { registry, filePath } = loadRegistry(targetFile, flags);

    switch (sub) {
      case 'define': {
        const def = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = registry.define(def);
        saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, res);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'variant': {
        const def = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = registry.variant(def);
        saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, res);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'compose': {
        const id = flags.id ?? positionals[2];
        if (!id) throw new Error('Missing --id <compositeId>');
        const children = readJsonArg(flags.children ?? flags.input ?? positionals[3], 'children');
        const res = registry.compose(id, children, {
          name: flags.name ?? id,
          ...(flags.category ? { category: flags.category } : {}),
        });
        saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, res);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'query': {
        const items = registry.query({
          ...(flags.kind ? { kind: flags.kind } : {}),
          ...(flags.category ? { category: flags.category } : {}),
          ...(flags.tag ? { tag: flags.tag } : {}),
          ...(flags.search ? { search: flags.search } : {}),
        });
        const envelope = okEnvelope(command, { count: items.length, items });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'patch': {
        const ops = readJsonArg(flags.ops ?? flags.input ?? positionals[2], 'ops');
        const dryRun = Boolean(flags['dry-run']);
        const res = registry.patch(ops, { dryRun });
        if (!dryRun) saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, { applied: res.applied, dryRun });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'delete': {
        const id = flags.id ?? positionals[2];
        if (!id) throw new Error('Missing --id <prefabOrVariantId>');
        const res = registry.remove(id);
        saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, res);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'pack': {
        const packed = await registry.pack({ force: Boolean(flags.force) });
        const outPath = flags.out
          ? path.resolve(flags.out)
          : filePath.replace(/\.json$/i, '') + '.arcasset';
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, packed.bytes);
        const envelope = okEnvelope(command, {
          out: outPath,
          sha256: packed.sha256,
          totalBytes: packed.totalBytes,
          manifestSize: packed.manifestSize,
          sectionCount: packed.sectionCount,
          rebuilt: packed.rebuilt,
          skipped: packed.skipped,
        });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'validate': {
        const check = registry.validate();
        const envelope = check.valid
          ? okEnvelope(command, {
              valid: true,
              prefabs: Object.keys(registry.bundle.prefabs).length,
              variants: Object.keys(registry.bundle.variants).length,
            })
          : errorEnvelope(command, check.issues, [], { valid: false });
        return {
          exitCode: check.valid ? EXIT_CODES.OK : EXIT_CODES.VALIDATION_ERROR,
          envelope,
          output: emit(envelope, jsonMode),
        };
      }

      case 'diff': {
        const result = registry.diff(flags.from, flags.to);
        const envelope = okEnvelope(command, result);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'rollback': {
        const rev = flags.to ?? flags.rev ?? positionals[2];
        if (!rev) throw new Error('Missing --to <snapshotId>');
        const res = registry.rollback(rev);
        saveRegistry(registry, filePath);
        const envelope = okEnvelope(command, { rolledBackTo: res.id });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      default: {
        const envelope = errorEnvelope(command, createIssue('UNKNOWN_COMMAND', `Unknown prefab subcommand "${sub}"`));
        return { exitCode: EXIT_CODES.ERROR, envelope, output: emit(envelope, jsonMode) };
      }
    }
  } catch (err) {
    const code = err.code === 'LOCK_CONFLICT'
      ? EXIT_CODES.LOCK_CONFLICT
      : err.code === 'NOT_FOUND'
        ? EXIT_CODES.NOT_FOUND
        : err.code === 'SCHEMA_VALIDATION_ERROR'
          ? EXIT_CODES.VALIDATION_ERROR
          : EXIT_CODES.ERROR;
    const issues = Array.isArray(err.issues)
      ? err.issues
      : [createIssue(err.code || 'ERROR', err.message)];
    const envelope = errorEnvelope(command, issues);
    return { exitCode: code, envelope, output: emit(envelope, jsonMode) };
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  runPrefabCli(process.argv.slice(2)).then((res) => {
    const stream = res.exitCode === 0 ? process.stdout : process.stderr;
    stream.write(res.output + '\n');
    process.exit(res.exitCode);
  });
}
