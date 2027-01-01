#!/usr/bin/env node
import { runCli } from '../src/cli.js';

runCli(process.argv.slice(2))
  .then(({ exitCode }) => {
    process.exitCode = exitCode;
  })
  .catch(err => {
    const wantsJson = process.argv.includes('--json');
    if (wantsJson) {
      process.stdout.write(JSON.stringify({
        ok: false,
        command: 'cli',
        data: null,
        warnings: [],
        errors: [{ code: 'UNCAUGHT_ERROR', path: '', message: err.message, severity: 'error' }]
      }, null, 2) + '\n');
    } else {
      process.stderr.write(`arcforge2: ${err.message}\n`);
    }
    process.exitCode = 1;
  });
