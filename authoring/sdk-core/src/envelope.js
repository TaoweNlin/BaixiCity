/**
 * Standard exit codes for ArcForge 2.0 authoring CLIs.
 */
export const EXIT_CODES = Object.freeze({
  OK: 0,
  ERROR: 1,
  VALIDATION_ERROR: 2,
  NOT_FOUND: 3,
  LOCK_CONFLICT: 4,
  IO_ERROR: 5,
});

/**
 * Create a structured diagnostic issue matching ARCHITECTURE.md §8.2.
 * @param {string} code
 * @param {string} message
 * @param {{ path?: string; hint?: string; severity?: 'error' | 'warning' | 'info' }} [opts]
 */
export function createIssue(code, message, opts = {}) {
  const issue = {
    code: String(code || 'UNKNOWN'),
    path: opts.path ?? '',
    message: String(message || ''),
    severity: opts.severity ?? 'error',
  };
  if (opts.hint) issue.hint = String(opts.hint);
  return issue;
}

/**
 * Build a machine-readable success envelope.
 * @param {string} command
 * @param {unknown} [data=null]
 * @param {Array<ReturnType<typeof createIssue>>} [warnings=[]]
 */
export function okEnvelope(command, data = null, warnings = []) {
  return {
    ok: true,
    command: String(command || ''),
    data: data === undefined ? null : data,
    warnings: Array.isArray(warnings) ? warnings : [],
    errors: [],
  };
}

/**
 * Build a machine-readable error envelope.
 * @param {string} command
 * @param {Array<ReturnType<typeof createIssue>> | ReturnType<typeof createIssue> | string} errors
 * @param {Array<ReturnType<typeof createIssue>>} [warnings=[]]
 * @param {unknown} [data=null]
 */
export function errorEnvelope(command, errors, warnings = [], data = null) {
  const list = Array.isArray(errors) ? errors : [errors];
  const normalized = list.map((err) => {
    if (typeof err === 'string') return createIssue('ERROR', err);
    if (err instanceof Error) return createIssue(err.code || 'ERROR', err.message, { hint: err.hint });
    return createIssue(err?.code || 'ERROR', err?.message || String(err), {
      path: err?.path ?? '',
      hint: err?.hint,
      severity: err?.severity ?? 'error',
    });
  });
  return {
    ok: false,
    command: String(command || ''),
    data: data === undefined ? null : data,
    warnings: Array.isArray(warnings) ? warnings : [],
    errors: normalized,
  };
}

/**
 * Format an envelope as deterministic JSON string for CLI stdout.
 * @param {object} env
 * @param {boolean} [pretty=true]
 */
export function formatEnvelope(env, pretty = true) {
  return JSON.stringify(env, null, pretty ? 2 : 0);
}
