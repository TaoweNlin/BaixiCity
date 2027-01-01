# `@arcforge2/sdk-prefab` API Reference

ArcForge 2.0 **Tier 1** Headless Prefab Editor SDK (Authoring-only — strictly excluded from runtime single-HTML bundles).

## Core Capabilities

- **`AssetRegistryV2`** — JSON Schema Draft 2020-12 validated registry with `extends` inheritance (cycle detection + deep field merging), named `variant` overrides, nested prefab `compose` (transform propagation for parts, colliders, sockets, interactions), LRU caching, CRUD + atomic batch `patch`, `locks[]`/`overrides` regeneration protection, `SnapshotHistory` (`diff`/`rollback`), and incremental `BuildDag`.
- **Parametric Recipes (`recipes.js`)** — Zero-Three.js deterministic builders: `shopfront` (including `walkIn: true` doorway slicing + interior room/counter/furniture + rooftop services), `doorway`, `room`, `street-prop` (`lamp`/`bench`/`planter`/`bollard`/`kiosk`/`signpost`/`bin`/`rack`), `character-outfit`, `rooftop`, `box`, `cylinder`.
- **Deterministic `.arcasset` Packer (`packer.js`)** — Canonical sorted JSON manifest + 4-byte aligned binary section table (`raw`, `deflate`, `delta-transpose-deflate`) + full-payload & per-section SHA-256 verification. Packing identical inputs twice produces byte-identical output.
- **CLI (`src/cli.js`, `runPrefabCli(argv)`)** — Subcommands: `define`, `variant`, `compose`, `query`, `patch`, `delete`, `pack`, `validate`, `diff`, `rollback` (`--json` envelope supported on all commands).

## JSON Schemas (`schemas/`)

- `prefab.schema.json`
- `variant.schema.json`
- `socket.schema.json`
- `bundle.schema.json`

## Quick Usage

```js
import { AssetRegistryV2, packArcAsset, unpackArcAsset } from '@arcforge2/sdk-prefab';

const reg = new AssetRegistryV2({ name: 'demo', seed: 42 });
reg.define({ id: 'shop.base', category: 'shopfront', recipe: { kind: 'shopfront', options: { walkIn: true } } });
reg.define({ id: 'shop.tea', extends: 'shop.base', materials: { accent: { baseColor: '#4c7c59' } } });
reg.variant({ id: 'shop.tea.night', base: 'shop.tea', materials: { glass: { emissive: '#ffd59a', emissiveIntensity: 1.2 } } });
const packed = await reg.pack(); // deterministic .arcasset Buffer with round-trip SHA-256 check
const unpacked = unpackArcAsset(packed.bytes);
```
