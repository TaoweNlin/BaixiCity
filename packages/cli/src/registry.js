// Extensible command registry so Stage 2C Authoring SDKs
// (world, prefab, anim, qa, vfx, camera, gameplay) plug in cleanly.

export const RESERVED_SDK_COMMANDS = Object.freeze([
  'world',
  'prefab',
  'anim',
  'qa',
  'vfx',
  'camera',
  'gameplay'
]);

export function createCommandRegistry() {
  const commands = new Map();

  function register(name, spec) {
    if (!name || typeof name !== 'string') {
      throw new Error('Command name must be a non-empty string');
    }
    if (!spec || typeof spec.run !== 'function') {
      throw new Error(`Command "${name}" must provide a run() function`);
    }
    commands.set(name, {
      name,
      summary: spec.summary ?? '',
      usage: spec.usage ?? `arcforge2 ${name}`,
      group: spec.group ?? 'core',
      rawArgs: Boolean(spec.rawArgs),
      run: spec.run
    });
    return registry;
  }

  function get(name) {
    return commands.get(name) ?? null;
  }

  function has(name) {
    return commands.has(name);
  }

  function list() {
    return [...commands.values()].map(({ run: _run, ...meta }) => meta);
  }

  function unregister(name) {
    return commands.delete(name);
  }

  const registry = { register, get, has, list, unregister };
  return registry;
}
