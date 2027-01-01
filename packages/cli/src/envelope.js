// Standard JSON response envelope matching ArcForge 2.0 ARCHITECTURE.md §8.2.

export function diagnostic(code, message, opts = {}) {
  return {
    code,
    path: opts.path ?? '',
    message,
    ...(opts.hint ? { hint: opts.hint } : {}),
    severity: opts.severity ?? 'error'
  };
}

export function envelope(command, { ok = true, data = null, warnings = [], errors = [] } = {}) {
  return {
    ok: Boolean(ok) && errors.length === 0,
    command,
    data,
    warnings,
    errors
  };
}
