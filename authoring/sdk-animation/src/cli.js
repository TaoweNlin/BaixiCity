#!/usr/bin/env node
// @arcforge2/sdk-animation CLI
// Subcommands: rig, pose, clip, blend-tree, fsm, retarget, bake-mmdb, evaluate, validate, diff, rollback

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
import { AnimationProject } from './manager.js';
import { packMmdbBinary } from './mmdb.js';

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

function loadProject(filePath, flags) {
  const resolved = path.resolve(filePath);
  const storageDir = flags.history
    ? path.resolve(flags.history)
    : path.join(path.dirname(resolved), '.arcforge2-anim');
  const cacheFile = path.join(storageDir, 'build-dag.json');

  if (fs.existsSync(resolved)) {
    const actionset = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    return { project: new AnimationProject({ actionset, storageDir, cacheFile }), filePath: resolved };
  }
  return {
    project: new AnimationProject({
      id: flags.id ?? path.basename(resolved, '.json'),
      name: flags.name ?? path.basename(resolved, '.json'),
      seed: flags.seed !== undefined ? Number(flags.seed) : 1,
      storageDir,
      cacheFile,
    }),
    filePath: resolved,
  };
}

function saveProject(project, filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, project.serialize(), 'utf8');
}

function emit(envelope, jsonMode) {
  if (jsonMode) return formatEnvelope(envelope, true);
  if (envelope.ok) return `[anim:${envelope.command}] OK\n${JSON.stringify(envelope.data, null, 2)}`;
  const lines = envelope.errors.map((e) => `  [${e.code}] ${e.path || '/'}: ${e.message}`);
  return `[anim:${envelope.command}] FAILED\n${lines.join('\n')}`;
}

/**
 * Execute the Animation Editor SDK CLI programmatically.
 * @param {string[]} argv
 * @returns {Promise<{ exitCode: number; envelope: object; output: string }>}
 */
export async function runAnimCli(argv = []) {
  const { positionals, flags } = parseArgs(argv);
  const sub = positionals[0] || 'help';
  const jsonMode = Boolean(flags.json);
  const command = `anim ${sub}`;

  if (sub === 'help' || flags.help) {
    const data = {
      commands: ['rig', 'pose', 'clip', 'blend-tree', 'fsm', 'retarget', 'bake-mmdb', 'evaluate', 'validate', 'diff', 'rollback'],
      usage: 'arcforge2 anim <command> --file <actionset.json> [options] [--json]',
    };
    const envelope = okEnvelope(command, data);
    return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
  }

  try {
    const fileArg = flags.file ?? positionals[1];
    if (!fileArg) throw new Error('Missing --file <actionset.json>');
    const { project, filePath } = loadProject(fileArg, flags);

    switch (sub) {
      case 'rig': {
        const spec = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = project.upsertRig(spec);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { id: spec.id, metrics: res.metrics, snapshotId: res.snapshotId });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'pose': {
        const id = flags.id ?? positionals[2];
        if (!id) throw new Error('Missing --id <poseId>');
        const pose = readJsonArg(flags.input ?? flags.data ?? positionals[3], 'input');
        const res = project.upsertPose(id, pose);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { id, channels: res.channels, snapshotId: res.snapshotId });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'clip': {
        const clip = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = project.upsertClip(clip);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { id: clip.id, duration: clip.duration, snapshotId: res.snapshotId });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'blend-tree': {
        const bt = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = project.upsertBlendTree(bt);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { id: bt.id, type: bt.type, snapshotId: res.snapshotId });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'fsm': {
        const sm = readJsonArg(flags.input ?? flags.data ?? positionals[2], 'input');
        const res = project.upsertStateMachine(sm);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { id: sm.id, initial: sm.initial, snapshotId: res.snapshotId });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'retarget': {
        const src = flags.src ?? flags.from;
        const dst = flags.dst ?? flags.to;
        if (!src || !dst) throw new Error('Missing --src <rigId|path> and --dst <rigId|path>');
        const srcSpec = fs.existsSync(path.resolve(src)) ? readJsonArg(src, 'src') : src;
        const dstSpec = fs.existsSync(path.resolve(dst)) ? readJsonArg(dst, 'dst') : dst;
        const retargeted = project.retargetTo(srcSpec, dstSpec);
        if (flags.out) {
          const outPath = path.resolve(flags.out);
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, JSON.stringify(retargeted, null, 2) + '\n', 'utf8');
        }
        const envelope = okEnvelope(command, {
          sourceProfile: retargeted.sourceProfile,
          targetProfile: retargeted.targetProfile,
          scaleRatios: retargeted.scaleRatios,
          clips: Object.keys(retargeted.clips ?? {}),
          ...(flags.out ? { out: path.resolve(flags.out) } : {}),
        });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'bake-mmdb': {
        const rigArg = flags.rig;
        const rigSpec = rigArg && fs.existsSync(path.resolve(rigArg)) ? readJsonArg(rigArg, 'rig') : rigArg;
        const baked = project.bakeMmdb(rigSpec, {
          ...(flags.fps ? { fps: Number(flags.fps) } : {}),
        });
        const packed = packMmdbBinary(baked);
        let outPath;
        if (flags.out) {
          outPath = path.resolve(flags.out);
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, packed.bytes);
        }
        const envelope = okEnvelope(command, {
          rigId: baked.bank.rigId,
          fps: baked.bank.fps,
          stride: baked.bank.stride,
          frames: baked.bank.count,
          clips: baked.bank.clips.length,
          sha256: packed.sha256,
          totalBytes: packed.bytes.length,
          ...(outPath ? { out: outPath } : {}),
        });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'evaluate': {
        const id = flags.id ?? positionals[2];
        if (!id) throw new Error('Missing --id <clip|blendTree|fsmId>');
        const time = Number(flags.time ?? flags.t ?? 0);
        const rigArg = flags.rig;
        const rigSpec = rigArg && fs.existsSync(path.resolve(rigArg)) ? readJsonArg(rigArg, 'rig') : rigArg;
        const params = flags.params ? readJsonArg(flags.params, 'params') : undefined;
        const triggers = flags.triggers ? readJsonArg(flags.triggers, 'triggers') : undefined;
        const res = project.evaluate(id, time, rigSpec, { params, triggers });
        const envelope = okEnvelope(command, {
          kind: res.kind,
          id: res.id,
          rigId: res.rigId,
          time: res.time,
          ...(res.state ? { state: res.state, inTransition: res.inTransition } : {}),
          channels: res.channels,
          rootMotion: res.rootMotion,
          events: res.events,
          cancelWindows: res.cancelWindows,
          grounding: res.grounding,
        });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'validate': {
        const check = project.validate();
        const warnings = check.issues.filter((i) => i.severity === 'warning');
        const errors = check.issues.filter((i) => i.severity !== 'warning');
        const envelope = check.valid
          ? okEnvelope(command, {
              valid: true,
              rigs: Object.keys(project.actionset.rigs).length,
              poses: Object.keys(project.actionset.poses).length,
              clips: Object.keys(project.actionset.clips).length,
              blendTrees: Object.keys(project.actionset.blendTrees).length,
              stateMachines: Object.keys(project.actionset.stateMachines).length,
            }, warnings)
          : errorEnvelope(command, errors, warnings, { valid: false });
        return {
          exitCode: check.valid ? EXIT_CODES.OK : EXIT_CODES.VALIDATION_ERROR,
          envelope,
          output: emit(envelope, jsonMode),
        };
      }

      case 'diff': {
        const result = project.diff(flags.from, flags.to);
        const envelope = okEnvelope(command, result);
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      case 'rollback': {
        const rev = flags.to ?? flags.rev ?? positionals[2];
        if (!rev) throw new Error('Missing --to <snapshotId>');
        const res = project.rollback(rev);
        saveProject(project, filePath);
        const envelope = okEnvelope(command, { rolledBackTo: res.id });
        return { exitCode: EXIT_CODES.OK, envelope, output: emit(envelope, jsonMode) };
      }

      default: {
        const envelope = errorEnvelope(command, createIssue('UNKNOWN_COMMAND', `Unknown anim subcommand "${sub}"`));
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
  runAnimCli(process.argv.slice(2)).then((res) => {
    const stream = res.exitCode === 0 ? process.stdout : process.stderr;
    stream.write(res.output + '\n');
    process.exit(res.exitCode);
  });
}
