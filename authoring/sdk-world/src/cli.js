#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  AuthoringStore,
  EXIT_CODES,
  SnapshotHistory,
  createIssue,
  errorEnvelope,
  formatEnvelope,
  okEnvelope,
  validateSchema,
} from '@arcforge2/sdk-core';
import {
  WORLD_SCHEMA,
  compileWorld,
  createWorldProject,
  generateDistrictFromIntent,
  queryWorld,
  regenerateWorld,
} from './compiler.js';

const BOOLEAN_FLAGS = new Set(['json', 'dry-run', 'verify-routes', 'force', 'walk-in', 'locked', 'help']);
const VALUE_FLAGS = new Set([
  'world', 'intent', 'ops', 'out', 'target', 'fields', 'reason',
  'kind', 'id', 'district', 'from', 'to', 'rev', 'label', 'seed', 'title',
]);

function parseCliArgs(argv) {
  const positional = [];
  const flags = {};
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
        throw new Error(`Expected value for flag --${key}`);
      }
      flags[key] = next;
      i++;
    } else {
      throw new Error(`Unknown flag: ${token}`);
    }
  }
  return { subcmd: positional[0] ?? 'help', rest: positional.slice(1), flags };
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
}

function writeJson(filePath, data) {
  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function snapshotStoreFor(worldPath) {
  const storageDir = path.join(path.dirname(path.resolve(worldPath)), '.arcforge2');
  return new SnapshotHistory({ storageDir });
}

/**
 * Programmatic entry point for the `@arcforge2/sdk-world` CLI.
 * Commands: init, patch, query, lock, unlock, regen, compile, diff, rollback, validate.
 *
 * @param {string[]} [argv=[]]
 * @returns {Promise<{ exitCode: number; envelope: any }>}
 */
export async function runWorldCli(argv = []) {
  let parsed;
  try {
    parsed = parseCliArgs(argv);
  } catch (err) {
    return {
      exitCode: EXIT_CODES.VALIDATION_ERROR,
      envelope: errorEnvelope('world', [createIssue('INVALID_ARGS', err.message)]),
    };
  }

  const { subcmd, rest, flags } = parsed;
  const cmdName = `world.${subcmd}`;
  const worldFile = flags.world ?? rest[0];

  try {
    switch (subcmd) {
      case 'help':
      case '--help': {
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope('world.help', {
            commands: ['init', 'patch', 'query', 'lock', 'unlock', 'regen', 'compile', 'diff', 'rollback', 'validate'],
            usage: 'arcforge2 world <cmd> [--world world.json] [--json]',
          }),
        };
      }

      case 'init': {
        const outPath = flags.out ?? rest[0] ?? 'world.json';
        const world = flags.intent
          ? generateDistrictFromIntent(readJson(flags.intent))
          : createWorldProject(
              generateDistrictFromIntent({
                version: '2.0',
                title: flags.title ?? 'New District',
                projectId: flags.id ?? 'new-district',
                seed: flags.seed ? (Number.isNaN(Number(flags.seed)) ? flags.seed : Number(flags.seed)) : 2026,
                districts: [{ id: 'main', purpose: 'commercial', targetShops: 3, walkInShops: 1, hasPlaza: true }],
              }),
            );
        writeJson(outPath, world);
        const snap = snapshotStoreFor(outPath).commit(world, { label: 'init' });
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, {
            out: path.resolve(outPath),
            worldId: world.id,
            buildings: world.buildings.length,
            walkInBuildings: world.buildings.filter((b) => b.walkIn).length,
            snapshotId: snap.shortId,
          }),
        };
      }

      case 'validate': {
        if (!worldFile) throw new Error('Missing world file path');
        const doc = readJson(worldFile);
        const res = validateSchema(doc, WORLD_SCHEMA);
        if (!res.valid) {
          return {
            exitCode: EXIT_CODES.VALIDATION_ERROR,
            envelope: errorEnvelope(cmdName, res.issues, [], { valid: false }),
          };
        }
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, {
            valid: true,
            worldId: doc.id,
            buildings: doc.buildings.length,
            roads: doc.roads.length,
            locks: (doc.locks ?? []).length,
          }),
        };
      }

      case 'query': {
        if (!worldFile) throw new Error('Missing world file path');
        const doc = readJson(worldFile);
        const items = queryWorld(doc, {
          kind: flags.kind,
          id: flags.id,
          districtId: flags.district,
          walkIn: flags['walk-in'] ? true : undefined,
          locked: flags.locked ? true : undefined,
        });
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, { count: items.length, items }),
        };
      }

      case 'patch': {
        if (!worldFile) throw new Error('Missing world file path');
        if (!flags.ops) throw new Error('Missing --ops <patch.json>');
        const doc = readJson(worldFile);
        const ops = readJson(flags.ops);
        const store = new AuthoringStore(doc, { schema: WORLD_SCHEMA, label: 'world' });
        const dryRun = Boolean(flags['dry-run']);
        const res = store.patch(ops, { dryRun });
        let snapshotId = null;
        if (!dryRun) {
          writeJson(worldFile, store.value);
          snapshotId = snapshotStoreFor(worldFile).commit(store.value, { label: flags.label ?? 'patch' }).shortId;
        }
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, {
            applied: res.applied,
            dryRun,
            snapshotId,
          }),
        };
      }

      case 'lock':
      case 'unlock': {
        if (!worldFile) throw new Error('Missing world file path');
        const target = flags.target ?? rest[1];
        if (!target) throw new Error(`Missing --target <entityId|/path> for ${subcmd}`);
        const doc = readJson(worldFile);
        const store = new AuthoringStore(doc, { schema: WORLD_SCHEMA, label: 'world' });
        const fields = flags.fields ? flags.fields.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        if (subcmd === 'lock') {
          store.lock(target, { fields, reason: flags.reason });
        } else {
          store.unlock(target, { fields });
        }
        writeJson(worldFile, store.value);
        const snap = snapshotStoreFor(worldFile).commit(store.value, { label: `${subcmd}:${target}` });
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, {
            target,
            locks: store.value.locks ?? [],
            snapshotId: snap.shortId,
          }),
        };
      }

      case 'regen': {
        if (!worldFile) throw new Error('Missing world file path');
        const baseDoc = readJson(worldFile);
        const nextDoc = flags.intent
          ? generateDistrictFromIntent(readJson(flags.intent))
          : createWorldProject({ ...baseDoc, seed: flags.seed ? Number(flags.seed) || flags.seed : baseDoc.seed });
        const merged = regenerateWorld(baseDoc, nextDoc);
        const outPath = flags.out ?? worldFile;
        writeJson(outPath, merged.doc);
        const snap = snapshotStoreFor(outPath).commit(merged.doc, { label: 'regen' });
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(
            cmdName,
            {
              out: path.resolve(outPath),
              preserved: merged.preserved,
              overridden: merged.overridden,
              snapshotId: snap.shortId,
            },
            merged.warnings.map((w) => createIssue('REGEN_WARNING', w, { severity: 'warning' })),
          ),
        };
      }

      case 'compile': {
        if (!worldFile) throw new Error('Missing world file path');
        const doc = readJson(worldFile);
        const outDir = path.resolve(flags.out ?? path.join(path.dirname(path.resolve(worldFile)), 'dist'));
        fs.mkdirSync(outDir, { recursive: true });
        const result = await compileWorld(doc, {
          verifyRoutes: Boolean(flags['verify-routes']),
          force: Boolean(flags.force),
        });
        fs.writeFileSync(path.join(outDir, 'world.colbin'), result.collision.bytes);
        fs.writeFileSync(path.join(outDir, 'world.navbin'), result.navigation.bytes);
        writeJson(path.join(outDir, 'chunk-manifest.json'), result.manifest);
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, {
            worldId: result.worldId,
            outDir,
            rebuilt: result.rebuilt,
            skipped: result.skipped,
            collision: result.collision.stats,
            colbinSha256: result.collision.sha256,
            navigation: result.navigation.stats,
            navbinSha256: result.navigation.sha256,
            routeChecks: result.navigation.routeChecks,
            sectors: result.manifest.sectors.length,
            bakeTasks: result.manifest.bakeTasks.length,
          }),
        };
      }

      case 'diff': {
        if (!worldFile) throw new Error('Missing world file path');
        if (!flags.from || !flags.to) throw new Error('Missing --from <revA> and --to <revB>');
        const hist = snapshotStoreFor(worldFile);
        const d = hist.diff(flags.from, flags.to);
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, d),
        };
      }

      case 'rollback': {
        if (!worldFile) throw new Error('Missing world file path');
        const rev = flags.rev ?? rest[1];
        if (!rev) throw new Error('Missing --rev <snapshotId>');
        const hist = snapshotStoreFor(worldFile);
        const rb = hist.rollback(rev);
        writeJson(worldFile, rb.doc);
        return {
          exitCode: EXIT_CODES.OK,
          envelope: okEnvelope(cmdName, { rolledBackTo: rb.id.slice(0, 12), worldId: rb.doc.id }),
        };
      }

      default:
        return {
          exitCode: EXIT_CODES.VALIDATION_ERROR,
          envelope: errorEnvelope(cmdName, [
            createIssue('UNKNOWN_COMMAND', `Unknown world subcommand: "${subcmd}"`, {
              hint: 'Use one of: init, patch, query, lock, unlock, regen, compile, diff, rollback, validate',
            }),
          ]),
        };
    }
  } catch (err) {
    const code = err.code === 'LOCK_CONFLICT'
      ? EXIT_CODES.LOCK_CONFLICT
      : err.code === 'SCHEMA_VALIDATION_ERROR'
        ? EXIT_CODES.VALIDATION_ERROR
        : err.code === 'NOT_FOUND'
          ? EXIT_CODES.NOT_FOUND
          : EXIT_CODES.ERROR;
    const issues = Array.isArray(err.issues)
      ? err.issues
      : [createIssue(err.code || 'WORLD_ERROR', err.message, { path: err.path ?? '' })];
    return {
      exitCode: code,
      envelope: errorEnvelope(cmdName, issues),
    };
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const argv = process.argv.slice(2);
  const { exitCode, envelope } = await runWorldCli(argv);
  if (argv.includes('--json')) {
    console.log(formatEnvelope(envelope));
  } else if (envelope.ok) {
    console.log(`[world:${envelope.command}] OK`, JSON.stringify(envelope.data));
  } else {
    console.error(`[world:${envelope.command}] FAIL:`, envelope.errors.map((e) => e.message).join('; '));
  }
  process.exit(exitCode);
}
