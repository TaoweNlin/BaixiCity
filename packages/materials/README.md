# `@arcforge2/materials`

WebGPU-only material system for ArcForge 2.0:

- **Procedural Compute PBR Library (`src/procedural/`)**: 10 periodic base materials (`asphalt`, `tile`, `concrete`, `cladding`, `metal`, `bark`, `leaf`, `cloth`, `leather`, `rubber`) and two finish layers (`inclusions`, `patina`) generated into `rgba8unorm` `2d-array` textures with slope-variance mip filtering and optional `ResourceTracker` lifecycle tracking.
- **Priority-ordered `MaterialRegistry` (`src/registry.js`)**: Replaces hardcoded material dispatch tables and locale-specific material names with `register`, `registerFamily`, `registerMatcher`, `unregister`, `resolve`, `clear`, and `list`.
- **Named WGSL Chunk Assembler (`src/wgsl-assembler.js`)**: Topological chunk expansion, deduplication, line-offset source mapping, and neutral default hook slots (`vertex.wind`, `surface.visibility`, `lighting.tiled`, `lighting.radiance`, `lighting.trace`, `lighting.foliage`, `geometry.instances`).
- **Core Standard Surfaces & Pipeline Runtime (`src/standard.js`, `src/mesh-wgsl.js`, `src/detail-pass.js`, `src/surfaces.js`)**: Wired to `@arcforge2/gpu` (`abi`, `buffers`, `shader`, `ResourceTracker`) and `@arcforge2/baker` (`createFormBaker`, `bakeWGSL`, `formWGSL`), with zero reverse imports into sibling Level 3 packages.
- **Opt-in Decoupled Plugins (`src/plugins/*`)**: Tree-shakeable subpath exports for:
  - `@arcforge2/materials/plugins/arch` (16 architectural/terrain modules)
  - `@arcforge2/materials/plugins/character` (15 NPR character modules + `createCharacterPass` `PassNode`)
  - `@arcforge2/materials/plugins/foliage`
  - `@arcforge2/materials/plugins/ecology`
  - `@arcforge2/materials/plugins/fountain`
  - `@arcforge2/materials/plugins/land`
  - `@arcforge2/materials/plugins/vehicle`

## Verification

```bash
node --test packages/materials/tests/*.test.js
node packages/materials/examples/minimal.js
node scripts/check-boundaries.mjs --strict
```
