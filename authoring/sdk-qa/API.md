# `@arcforge2/sdk-qa` API Reference

Tier 1 Agent QA SDK for **ArcForge 2.0**. Strictly authoring/QA tooling — forbidden from runtime single-HTML bundles by `@arcforge2/bundler`'s `authoringGuard()`.

## Exports

### Pure-Node Headless Auditors

| Function | Purpose |
| --- | --- |
| `auditCollisions(scene, rules?)` | OBB/AABB overlap detection, mounted-fixture distinction (`mounted: true`, `attachTo`, `fixture` tags vs illegal prop/wall collisions), doorway threshold clearance, road lane & pedestrian route checks, idle actor & anchor approach clearance. |
| `auditFootSliding(poses, spec?)` | Cross-30/60/120Hz foot contact drift (mean/p95/peak/planted slip in mm), ground penetration, knee hyperextension & knee flip checks directly on evaluated `@arcforge2/animation` poses OR JSON clips/FSMs. |
| `auditClipping(primitives, options?)` | Exact capsule-capsule segment distance, capsule-OBB signed distance, and triangle mesh-mesh intersection & penetration depth checks. |
| `auditReachability(navGrid, queries?, options?)` | Walkability and exterior-to-interior door reachability backed by `@arcforge2/navigation` (`createDirectionsRouter` + `buildSurveyFromWorld`) and locked `route.wasm`. |
| `computeVisualDiff(imgA, imgB, options?)` | Real ITU-R BT.709 luminance SSIM (windowed), PSNR (dB), MSE, RMSE, MAE, max channel diff, changed pixel ratio, and optional RGBA diff buffer on raw buffers or PNG files. |
| `decodePng` / `encodePng` / `readPngFile` / `writePngFile` | Pure-Node 8-bit PNG codec built on `node:zlib` (supports filter types 0–4 and color types 0/2/4/6). |

### Pointer-Lock-Free Single-GPU WebGPU Browser Runner

| Export | Purpose |
| --- | --- |
| `loadNoPointerLockGuard()` | Returns `src/no-pointer-lock.js` source that locks `Element.prototype.requestPointerLock` to `undefined` (`writable: false, configurable: false`). |
| `checkSystemMemory({ minFreeMemoryGiB = 8 })` | Checks host free RAM (`os.freemem()`) before spawning a browser. |
| `acquireBrowserLock(opts?)` / `releaseBrowserLock(lock)` / `withBrowserLock(fn, opts?)` | Atomic PID/lockfile mutex (`wx`) enforcing at most 1 heavy GPU browser concurrently, with dead-PID stale lock reclamation. |
| `probeBrowserRunner(opts?)` | Non-invasive probe of Python, Playwright, ffmpeg, guard script, free RAM, and lock status without launching a browser. |
| `buildBrowserRunnerCommand(opts)` | Builds subprocess args and JSON config payload for `src/browser-runner.py`. |
| `runBrowserQa(opts)` | Executes Playwright WebGPU runner under RAM gate + browser mutex, verifies `requestPointerLock === undefined` on `about:blank` before target navigation, asserts 0 console/page/WebGPU errors and 0 external requests on offline `file://` targets, captures screenshots / frame sequences / optional MP4 / `window.__ARC_QA__` telemetry JSON. |

### Schemas, Reports & History

- `QA_REPORT_SCHEMA` (`schemas/qa-report.schema.json`, Draft 2020-12)
- `QA_CONFIG_SCHEMA` (`schemas/qa-config.schema.json`, Draft 2020-12)
- `QA_SHOTS_SCHEMA` (`schemas/qa-shots.schema.json`, Draft 2020-12)
- `validateQaReport` / `assertValidQaReport` / `validateQaConfig` / `validateQaShots`
- `createCheck` / `buildQaReport` / `runQaSuite`
- `QaReportStore` — CRUD (`upsertCheck`, `removeCheck`, `getCheck`, `listChecks`), atomic `patch`, `lock`/`unlock` protection, `commitReport`, content-addressed `listSnapshots`/`diff`/`rollback`, `undo`/`redo`.

## CLI (`@arcforge2/sdk-qa/cli`)

Exports `runQaCli(argv)` returning `{ exitCode, envelope, output }`.

Commands:
- `run [--config <file>] [--skip-browser] [--out <report.json>] [--json]`
- `collisions <scene.json> [--rules <rules.json>] [--out <report.json>] [--json]`
- `foot-slide <poses-or-clip.json> [--spec <spec.json>] [--out <report.json>] [--json]`
- `clipping <primitives.json> [--options <opts.json>] [--out <report.json>] [--json]`
- `reachability <nav.json> [--queries <queries.json>] [--out <report.json>] [--json]`
- `capture <target.html> [--shots <shots.json>] [--out <dir>] [--frames <n>] [--fps <n>] [--video] [--probe] [--dry-run] [--json]`
- `diff <a.png|reportA.json> <b.png|reportB.json> [--min-ssim <n>] [--min-psnr <n>] [--json]`
- `validate <file.json> [--kind report|config|shots] [--json]`

## Known Limitations

- The headless WebGPU browser runner wraps Python Playwright (`src/browser-runner.py`); optional MP4 video encoding requires `ffmpeg` on `PATH`.
- `computeVisualDiff` decodes 8-bit non-interlaced PNGs (color types 0, 2, 4, 6).
- Mesh-vs-mesh clipping uses AABB broad-phase + Möller–Trumbore edge-triangle crossing depth estimation (not full GJK/EPA convex manifold penetration).
