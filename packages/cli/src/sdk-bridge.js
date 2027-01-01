// Lazy-loading bridge for all 7 Authoring SDK CLI entry points.
// IMPORTANT: Uses dynamic import() ONLY so runtime packages and bundler stay
// strictly isolated from authoring/*, and `@arcforge2/cli` has zero hard
// dependency on any `@arcforge2/sdk-*` package.
import { diagnostic, envelope } from './envelope.js';

export const SDK_COMMAND_SPECS = Object.freeze([
  Object.freeze({
    name: 'world',
    pkg: '@arcforge2/sdk-world/cli',
    exportName: 'runWorldCli',
    summary: 'Tier 1 World Editor SDK (terrain, roads, parcels, locks, collision/nav compile)',
    usage: 'arcforge2 world <init|patch|query|lock|unlock|regen|compile|diff|rollback|validate> [args] [--json]',
    load: () => import('@arcforge2/sdk-world/cli')
  }),
  Object.freeze({
    name: 'prefab',
    pkg: '@arcforge2/sdk-prefab/cli',
    exportName: 'runPrefabCli',
    summary: 'Tier 1 Prefab Editor SDK (AssetRegistry v2, variants, sockets, .arcasset pack)',
    usage: 'arcforge2 prefab <define|variant|compose|query|patch|delete|pack|validate|diff|rollback> [args] [--json]',
    load: () => import('@arcforge2/sdk-prefab/cli')
  }),
  Object.freeze({
    name: 'anim',
    pkg: '@arcforge2/sdk-animation/cli',
    exportName: 'runAnimCli',
    summary: 'Tier 1 Animation Editor SDK (RigProfile, clips, BlendTree, FSM, retarget, .mmdb)',
    usage: 'arcforge2 anim <rig|pose|clip|blend-tree|fsm|retarget|bake-mmdb|evaluate|validate|diff|rollback> [args] [--json]',
    load: () => import('@arcforge2/sdk-animation/cli')
  }),
  Object.freeze({
    name: 'qa',
    pkg: '@arcforge2/sdk-qa/cli',
    exportName: 'runQaCli',
    summary: 'Tier 1 Agent QA SDK (no Pointer Lock, single GPU browser, perf/physics/nav audits)',
    usage: 'arcforge2 qa <run|collisions|foot-slide|clipping|reachability|capture|diff|validate> [args] [--json]',
    load: () => import('@arcforge2/sdk-qa/cli')
  }),
  Object.freeze({
    name: 'vfx',
    pkg: '@arcforge2/sdk-vfx/cli',
    exportName: 'runVfxCli',
    summary: 'Tier 2 VFX Editor SDK (emitters, trails, force fields, timelines, validation)',
    usage: 'arcforge2 vfx <emitter|trail|force-field|timeline|compile|sample|validate|diff|rollback> [args] [--json]',
    load: () => import('@arcforge2/sdk-vfx/cli')
  }),
  Object.freeze({
    name: 'camera',
    pkg: '@arcforge2/sdk-camera/cli',
    exportName: 'runCameraCli',
    summary: 'Tier 2 Camera Editor SDK (spline tracks, shake presets, DoF/lens sequences)',
    usage: 'arcforge2 camera <track|shake|sequence|evaluate|compile|validate|diff|rollback> [args] [--json]',
    load: () => import('@arcforge2/sdk-camera/cli')
  }),
  Object.freeze({
    name: 'gameplay',
    pkg: '@arcforge2/sdk-gameplay/cli',
    exportName: 'runGameplayCli',
    summary: 'Tier 2 Gameplay Editor SDK (triggers, interactables, BT AI, skills, spawners, quests)',
    usage: 'arcforge2 gameplay <trigger|interactable|bt|skill|spawner|quest|simulate|compile|validate|diff|rollback> [args] [--json]',
    load: () => import('@arcforge2/sdk-gameplay/cli')
  })
]);

const SPEC_BY_NAME = new Map(SDK_COMMAND_SPECS.map(s => [s.name, s]));

export function getSdkCommandSpec(name) {
  return SPEC_BY_NAME.get(name) ?? null;
}

function isModuleMissingError(err) {
  const code = err?.code;
  return (
    code === 'ERR_MODULE_NOT_FOUND' ||
    code === 'MODULE_NOT_FOUND' ||
    code === 'ERR_PACKAGE_PATH_NOT_EXPORTED'
  );
}

function isEnvelopeLike(value) {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof value.ok === 'boolean' &&
    ('data' in value || 'errors' in value)
  );
}

function normalizeEnvelope(commandName, value, fallbackExitCode = null) {
  if (value && typeof value === 'object' && typeof value.exitCode === 'number') {
    if ('envelope' in value && value.envelope !== undefined) {
      const inner = normalizeEnvelope(commandName, value.envelope, value.exitCode);
      return { exitCode: value.exitCode, result: inner.result };
    }
    if ('result' in value && value.result !== undefined) {
      const inner = normalizeEnvelope(commandName, value.result, value.exitCode);
      return { exitCode: value.exitCode, result: inner.result };
    }
  }
  if (isEnvelopeLike(value)) {
    const errors = Array.isArray(value.errors) ? value.errors : [];
    const warnings = Array.isArray(value.warnings) ? value.warnings : [];
    const ok = Boolean(value.ok) && errors.length === 0;
    return {
      exitCode: fallbackExitCode ?? (ok ? 0 : 1),
      result: {
        ok,
        command: value.command || commandName,
        data: value.data ?? null,
        warnings,
        errors
      }
    };
  }
  const ok = fallbackExitCode === null ? true : fallbackExitCode === 0;
  return {
    exitCode: fallbackExitCode ?? 0,
    result: envelope(commandName, { ok, data: value ?? null })
  };
}

function tryParseJsonEnvelope(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return isEnvelopeLike(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function dispatchSdkCommand(name, rawArgs = [], options = {}) {
  const spec = options.spec ?? getSdkCommandSpec(name);
  if (!spec) {
    return {
      exitCode: 1,
      result: envelope(name, {
        ok: false,
        errors: [diagnostic('UNKNOWN_COMMAND', `Unknown SDK command "${name}"`)]
      })
    };
  }

  let mod;
  try {
    const loader = options.loader ?? spec.load;
    mod = await loader();
  } catch (err) {
    const missing = isModuleMissingError(err);
    return {
      exitCode: 1,
      result: envelope(name, {
        ok: false,
        errors: [
          diagnostic(
            missing ? 'SDK_NOT_INSTALLED' : 'SDK_LOAD_FAILED',
            missing
              ? `Authoring SDK "${spec.pkg}" is not available: ${err.message}`
              : `Failed to load "${spec.pkg}": ${err.message}`,
            { hint: missing ? `Ensure ${spec.pkg} exists and exports "./cli"` : undefined }
          )
        ]
      })
    };
  }

  const handler =
    (spec.exportName && typeof mod?.[spec.exportName] === 'function' ? mod[spec.exportName] : null) ??
    mod?.runCli ??
    mod?.run ??
    (typeof mod?.default === 'function' ? mod.default : null);
  if (typeof handler !== 'function') {
    return {
      exitCode: 1,
      result: envelope(name, {
        ok: false,
        errors: [
          diagnostic(
            'SDK_INVALID_CLI',
            `Module "${spec.pkg}" does not export ${spec.exportName || 'runCli'}/runCli/run/default`
          )
        ]
      })
    };
  }

  const wantsJson = Boolean(options.json || rawArgs.includes('--json'));
  let capturedOut = '';
  let capturedErr = '';
  const captureStdout = chunk => { capturedOut += String(chunk); };
  const captureStderr = chunk => { capturedErr += String(chunk); };

  try {
    const rawResult = await handler(rawArgs, {
      command: name,
      json: wantsJson,
      flags: options.flags ?? (wantsJson ? { json: true } : {}),
      stdout: captureStdout,
      stderr: captureStderr,
      cwd: options.cwd ?? process.cwd()
    });

    if (rawResult !== undefined && rawResult !== null) {
      return normalizeEnvelope(name, rawResult);
    }

    const parsedOut = tryParseJsonEnvelope(capturedOut);
    if (parsedOut) {
      return normalizeEnvelope(name, parsedOut);
    }

    if (capturedErr.trim()) {
      return {
        exitCode: 1,
        result: envelope(name, {
          ok: false,
          data: capturedOut.trim() ? { output: capturedOut.trim() } : null,
          errors: [diagnostic('SDK_ERROR', capturedErr.trim())]
        })
      };
    }

    return {
      exitCode: 0,
      result: envelope(name, {
        ok: true,
        data: capturedOut.trim() ? { output: capturedOut.trim() } : null
      })
    };
  } catch (err) {
    return {
      exitCode: 1,
      result: envelope(name, {
        ok: false,
        errors: [diagnostic('SDK_EXEC_FAILED', err?.message || String(err))]
      })
    };
  }
}

export function registerSdkCommands(registry, options = {}) {
  for (const spec of SDK_COMMAND_SPECS) {
    registry.register(spec.name, {
      summary: spec.summary,
      usage: spec.usage,
      group: 'sdk',
      rawArgs: true,
      run: async (args, flags, ctx) => {
        const res = await dispatchSdkCommand(spec.name, args, {
          spec,
          flags,
          json: Boolean(flags?.json || args.includes('--json')),
          cwd: ctx?.cwd ?? options.cwd,
          loader: options.loaders?.[spec.name]
        });
        return res;
      }
    });
  }
  return registry;
}
