# @arcforge2/wasm

Zero-import freestanding C++17 `wasm32-freestanding` SIMD runtime and all 5 locked kernels for ArcForge 2.0:

| Kernel | Source | Binary | Exports |
| --- | --- | --- | --- |
| `stream` | `kernels/stream.cpp` + `subd.h` | `kernels/stream.wasm` (8,682 B) | `base`, `pack`, `streams`, `visibility`, `instances`, `panels`, `expand`, `subd`, `fuse`, `compact`, `corners` |
| `route` | `kernels/route.cpp` | `kernels/route.wasm` (1,648 B) | `base`, `result`, `required`, `solve`, `expansions` |
| `mesh-compiler` | `kernels/mesh-compiler.cpp` + `subd.h` | `kernels/mesh-compiler.wasm` (10,700 B) | `lanes`, `base`, `required`, `begin`, `reduce`, `snapshot`, `frames` |
| `bake-tree` | `kernels/bake-tree.cpp` | `kernels/bake-tree.wasm` (2,495 B) | `base`, `lanes`, `construct` |
| `contact` | `kernels/contact.cpp` | `kernels/contact.wasm` (1,534 B) | `base`, `deform`, `contacts` |

## Guarantees

- **Zero external imports** asserted at load time (`WebAssembly.Module.imports(mod).length === 0`).
- **SHA-256 verification** against `manifest.json` using Web Crypto (browser- and Node-safe, zero `node:*` imports).
- **Safe `memory.grow()` view rebinding** via `handle.ensureCapacity(requiredBytes)` and `handle.views()`.
- **Decoupled `createStreamKernelAdapter`** replaces legacy hardcoded post-processors with caller-supplied `packPostProcessors` and `onBindExports` hooks.
- Rebuild or verify with `node scripts/build-wasm.mjs --verify` / `--rebuild`.
