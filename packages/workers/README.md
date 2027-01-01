# @arcforge2/workers

Level 1 inline `?worker-text` / string Blob `WorkerPool` for ArcForge 2.0.

- Creates Workers from inline script strings via `Blob` URL and calls `URL.revokeObjectURL` immediately.
- Tracks crash/timeout cooldown (`degradedWorkers`) and routes work to the optional `fallbackHandler`.
- Enforces `maxConcurrency`, per-task `timeoutMs`, and `AbortSignal`.
- Zero `node:*` imports (offline single-HTML safe).
