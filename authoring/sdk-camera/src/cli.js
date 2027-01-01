#!/usr/bin/env node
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
import { createCameraProject, createEmptyCameraSequence } from './project.js';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq >= 0) flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      else {
        const key = tok.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else positionals.push(tok);
  }
  return { positionals, flags };
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadProject(projectPath) {
  const metaDir = projectPath
    ? path.join(path.dirname(path.resolve(projectPath)), '.arcforge2', 'camera-snapshots')
    : undefined;
  if (projectPath && fs.existsSync(projectPath)) {
    return createCameraProject(loadJson(projectPath), { storageDir: metaDir });
  }
  return createCameraProject(createEmptyCameraSequence(), { storageDir: metaDir });
}

function saveProject(project, projectPath) {
  if (!projectPath) return;
  fs.mkdirSync(path.dirname(path.resolve(projectPath)), { recursive: true });
  fs.writeFileSync(projectPath, project.serialize() + '\n', 'utf8');
}

function emit(envelope, asJson, stdout) {
  if (stdout) {
    stdout(asJson ? formatEnvelope(envelope) : (envelope.ok ? `OK ${envelope.command}` : `ERR ${envelope.command}: ${envelope.errors.map((e) => e.message).join('; ')}`));
  }
}

/**
 * Programmatic CLI entrypoint for `@arcforge2/sdk-camera`.
 * Subcommands: track, shake, sequence, evaluate, compile, validate, diff, rollback.
 */
export async function runCameraCli(argv = process.argv.slice(2), io = {}) {
  const stdout = io.stdout ?? ((line) => console.log(line));
  const { positionals, flags } = parseArgs(argv);
  const sub = positionals[0] ?? 'help';
  const asJson = Boolean(flags.json || flags.j);
  const cmdName = `camera ${sub}`;
  const projectPath = typeof flags.project === 'string' ? flags.project : typeof flags.file === 'string' ? flags.file : null;

  try {
    if (sub === 'help' || sub === '--help') {
      const env = okEnvelope(cmdName, {
        commands: ['track', 'shake', 'sequence', 'evaluate', 'compile', 'validate', 'diff', 'rollback'],
      });
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.OK, envelope: env };
    }

    const project = loadProject(projectPath);

    if (sub === 'track' || sub === 'shake') {
      const op = positionals[1] ?? 'list';
      const col = sub === 'track' ? 'tracks' : 'shakes';
      const upsertFn = sub === 'track' ? 'upsertTrack' : 'upsertShake';
      const removeFn = sub === 'track' ? 'removeTrack' : 'removeShake';

      if (op === 'list') {
        const env = okEnvelope(cmdName, { items: project.doc[col] ?? [] });
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.OK, envelope: env };
      }
      if (op === 'add' || op === 'upsert' || op === 'set') {
        const raw = typeof flags.data === 'string'
          ? JSON.parse(flags.data)
          : typeof flags.input === 'string'
            ? loadJson(flags.input)
            : null;
        if (!raw) {
          const env = errorEnvelope(cmdName, createIssue('MISSING_INPUT', 'Provide --data <json> or --input <file>.'));
          emit(env, asJson, stdout);
          return { exitCode: EXIT_CODES.VALIDATION_ERROR, envelope: env };
        }
        const item = project[upsertFn](raw);
        if (!flags['dry-run']) {
          project.commit(`${sub}:${item.id}`);
          saveProject(project, projectPath);
        }
        const env = okEnvelope(cmdName, { item, dryRun: Boolean(flags['dry-run']) });
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.OK, envelope: env };
      }
      if (op === 'remove' || op === 'delete') {
        const id = typeof flags.id === 'string' ? flags.id : positionals[2];
        if (!id) {
          const env = errorEnvelope(cmdName, createIssue('MISSING_ID', 'Provide --id <id>.'));
          emit(env, asJson, stdout);
          return { exitCode: EXIT_CODES.VALIDATION_ERROR, envelope: env };
        }
        const removed = project[removeFn](id);
        if (!flags['dry-run']) {
          project.commit(`remove:${sub}:${id}`);
          saveProject(project, projectPath);
        }
        const env = okEnvelope(cmdName, { id, removed });
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.OK, envelope: env };
      }
      const env = errorEnvelope(cmdName, createIssue('UNKNOWN_OP', `Unknown ${sub} operation "${op}".`));
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.ERROR, envelope: env };
    }

    if (sub === 'sequence') {
      const op = positionals[1] ?? 'info';
      if (op === 'info' || op === 'inspect') {
        const env = okEnvelope(cmdName, {
          id: project.doc.id,
          duration: project.doc.duration,
          tracks: (project.doc.tracks ?? []).length,
          transitions: (project.doc.transitions ?? []).length,
          shakes: (project.doc.shakes ?? []).length,
          rigs: (project.doc.rigs ?? []).length,
          shots: (project.doc.shots ?? []).length,
        });
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.OK, envelope: env };
      }
      if (op === 'init') {
        const id = typeof flags.id === 'string' ? flags.id : 'camera-sequence';
        const seq = createEmptyCameraSequence({ id, duration: Number(flags.duration ?? 0) });
        const fresh = createCameraProject(seq);
        saveProject(fresh, projectPath);
        const env = okEnvelope(cmdName, { id: fresh.doc.id, duration: fresh.doc.duration });
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.OK, envelope: env };
      }
      const env = errorEnvelope(cmdName, createIssue('UNKNOWN_OP', `Unknown sequence operation "${op}".`));
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.ERROR, envelope: env };
    }

    if (sub === 'evaluate') {
      const t = Number(flags.time ?? flags.t ?? 0);
      const state = project.evaluate(t);
      const env = okEnvelope(cmdName, state);
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.OK, envelope: env };
    }

    if (sub === 'validate') {
      const res = project.validate();
      const env = res.ok
        ? okEnvelope(cmdName, { valid: true, id: project.doc.id }, res.warnings)
        : errorEnvelope(cmdName, res.errors, res.warnings, { valid: false, id: project.doc.id });
      emit(env, asJson, stdout);
      return { exitCode: res.ok ? EXIT_CODES.OK : EXIT_CODES.VALIDATION_ERROR, envelope: env };
    }

    if (sub === 'compile') {
      const compiled = await project.compile({ force: Boolean(flags.force) });
      if (typeof flags.out === 'string') {
        fs.mkdirSync(path.dirname(path.resolve(flags.out)), { recursive: true });
        fs.writeFileSync(flags.out, JSON.stringify(compiled.manifest, null, 2) + '\n', 'utf8');
      }
      const env = okEnvelope(cmdName, {
        id: compiled.manifest.id,
        sha256: compiled.manifest.sha256,
        rebuilt: compiled.rebuilt,
        skipped: compiled.skipped,
      }, compiled.warnings);
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.OK, envelope: env };
    }

    if (sub === 'diff') {
      const snaps = project.snapshots();
      const revA = typeof flags.from === 'string' ? flags.from : positionals[1] ?? snaps[0]?.id;
      const revB = typeof flags.to === 'string' ? flags.to : positionals[2];
      if (!revA) {
        const env = errorEnvelope(cmdName, createIssue('NO_SNAPSHOT', 'No snapshot available to diff.'));
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.NOT_FOUND, envelope: env };
      }
      const delta = project.diff(revA, revB);
      const env = okEnvelope(cmdName, delta);
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.OK, envelope: env };
    }

    if (sub === 'rollback') {
      const rev = typeof flags.rev === 'string' ? flags.rev : positionals[1];
      if (!rev) {
        const env = errorEnvelope(cmdName, createIssue('MISSING_REV', 'Provide --rev <snapshotId>.'));
        emit(env, asJson, stdout);
        return { exitCode: EXIT_CODES.VALIDATION_ERROR, envelope: env };
      }
      const rolled = project.rollback(rev);
      saveProject(project, projectPath);
      const env = okEnvelope(cmdName, { rolledBackTo: rolled.id, id: rolled.doc.id });
      emit(env, asJson, stdout);
      return { exitCode: EXIT_CODES.OK, envelope: env };
    }

    const env = errorEnvelope(cmdName, createIssue('UNKNOWN_COMMAND', `Unknown camera command "${sub}".`));
    emit(env, asJson, stdout);
    return { exitCode: EXIT_CODES.ERROR, envelope: env };
  } catch (err) {
    const env = errorEnvelope(cmdName, err);
    emit(env, asJson, stdout);
    return { exitCode: EXIT_CODES.ERROR, envelope: env };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCameraCli(process.argv.slice(2)).then((res) => {
    process.exitCode = res.exitCode;
  });
}
