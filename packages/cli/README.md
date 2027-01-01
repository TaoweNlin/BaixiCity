# @arcforge2/cli

Unified CLI (`arcforge2`) for ArcForge 2.0 WebGPU-only projects and Agent-Native Authoring SDKs.

All commands support `--json` machine-readable stdout following the standard envelope:
`{ ok, command, data, warnings, errors }`.

## Core Commands

| Command | Description |
| --- | --- |
| `arcforge2 doctor [--json]` | Checks Node `>=22.12`, Python 3 + `lzma`, Zig (optional: `ZIG`, local toolchain, `PATH`), `esbuild`, `three`, and all 5 `.wasm` kernel SHA-256 + zero-import checks. |
| `arcforge2 list [--json]` | Lists built-in project templates (`blank`, `webgpu`, `district`, `action`). |
| `arcforge2 create <dir> [--template blank\|webgpu\|district\|action] [--title <t>] [--id <id>] [--pin] [--json]` | Scaffolds a standalone project importing `@arcforge2/*` with zero absolute engine paths, zero authoring SDK runtime imports, and zero WebGL2 fallback code. |
| `arcforge2 check <dir> [--json]` | Validates `project.json`/`game.json`, entry point, authoring isolation, Node built-in exclusion, WebGL2 exclusion, and external URL exclusion. |
| `arcforge2 build <dir> [--gzip\|--lzma] [--out <path>] [--report <path>] [--debug] [--qa] [--json]` | Bundles into a self-contained single HTML file via `@arcforge2/bundler`. |

## Authoring SDK Commands (Lazy-Loaded via Dynamic `import()`)

`@arcforge2/cli` declares **zero** hard dependencies on `@arcforge2/sdk-*`. Each SDK namespace is dynamically imported from `@arcforge2/sdk-*/cli` only when invoked (`src/sdk-bridge.js`):

| Command | Package | Usage |
| --- | --- | --- |
| `world` | `@arcforge2/sdk-world/cli` | `arcforge2 world <init\|patch\|query\|lock\|unlock\|regen\|compile\|diff\|rollback\|validate> [args] [--json]` |
| `prefab` | `@arcforge2/sdk-prefab/cli` | `arcforge2 prefab <define\|variant\|compose\|query\|patch\|delete\|pack\|validate\|diff\|rollback> [args] [--json]` |
| `anim` | `@arcforge2/sdk-animation/cli` | `arcforge2 anim <rig\|pose\|clip\|blend-tree\|fsm\|retarget\|bake-mmdb\|evaluate\|validate\|diff\|rollback> [args] [--json]` |
| `qa` | `@arcforge2/sdk-qa/cli` | `arcforge2 qa <run\|collisions\|foot-slide\|clipping\|reachability\|capture\|diff\|validate> [args] [--json]` |
| `vfx` | `@arcforge2/sdk-vfx/cli` | `arcforge2 vfx <emitter\|trail\|force-field\|timeline\|compile\|sample\|validate\|diff\|rollback> [args] [--json]` |
| `camera` | `@arcforge2/sdk-camera/cli` | `arcforge2 camera <track\|shake\|sequence\|evaluate\|compile\|validate\|diff\|rollback> [args] [--json]` |
| `gameplay` | `@arcforge2/sdk-gameplay/cli` | `arcforge2 gameplay <trigger\|interactable\|bt\|skill\|spawner\|quest\|simulate\|compile\|validate\|diff\|rollback> [args] [--json]` |

SDK-specific flags (e.g. `--dry-run`, `--ops`, `--in`, `--out`, `--file`) are forwarded verbatim to the target SDK CLI handler, and responses are normalized into the unified `--json` envelope with clean non-zero exit codes on failure.
