// Minimal programmatic example: register a custom command and run doctor.
import { createDefaultRegistry, runCli } from '../src/index.js';

const registry = createDefaultRegistry();
registry.register('ping', {
  summary: 'Sample plugin command',
  usage: 'arcforge2 ping [--json]',
  run: async () => ({
    ok: true,
    command: 'ping',
    data: { pong: true },
    warnings: [],
    errors: []
  })
});

await runCli(['ping', '--json'], { registry });
