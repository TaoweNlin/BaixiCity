# @arcforge2/core

Zero-coupling Level 0 core runtime extracted from ArcForge 1.0:

- `FixedClock` — bounded-accumulator fixed-timestep simulation clock
- `Events` — lightweight typed pub/sub event bus
- `Scope` — LIFO deterministic resource & listener cleanup container
- `createStore` / `createMemoryStorage` — versioned JSON store with injected storage adapter (no bare `localStorage` access)
- `orderSystems` — topological dependency sorter with cycle detection
- `createGame` — deterministic simulation/frame/render lifecycle runner
- `math` — `clamp`, `lerp`, `wrap`, `dist`, `aim`, `turn`, `smooth`, `mixAngle`, `damp`, `smoothstep`, `rng`
- `Spring` — closed-form damped harmonic oscillator
- `SceneDocument` / `valueIn` / `uniqueIds` — transactional undo/redo JSON document model

Zero dependencies, browser- and Node-safe.
