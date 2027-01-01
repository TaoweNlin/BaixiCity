# Working on Baixi City

[Build guide](docs/deployment.md) · [Technology map](docs/technology.md) · [Game overview](README.md)

Run commands in the repository root. Start with `npm ci`. The current game targets WebGPU. Keep the renderer, asset library and city content separable, and preserve the standalone HTML path.

## Pick a change

| Change | Start here | Quick check |
| --- | --- | --- |
| Add props to the starting street | [Xinghua Lane](game/estuary/xinghua/) and [street assets](assets/street/) | Compare the entrance, a turn past the storefronts and the night view. |
| Change a movement or pose | [Character kit](assets/character/) and [animation](packages/animation/src/) | Check start, stop, contact and the transition to flight or cover. |
| Design a commission | [Authoring notes](game/contracts/README.md) and [catalog](game/contracts/catalog.js) | Start, interrupt, resume, finish and re-import a save. |
| Change a visual effect | [VFX](packages/vfx/src/) and [city adapter](game/effects/) | Check side and rear views, fast turns and near-camera clipping. |
| Add an interface string | [Locale tables](game/client/locale/) | Keep storage IDs stable. Check the menu, transition and HUD in both languages. |
| Change the public site | [Site source](site/) and [catalog](site/catalog.js) | Run `npm run site` after building the game. Check mobile and desktop. |

`npm run build:fast` creates a gzip preview. `npm run build:assets` creates the separate kit viewer. `npm run build` compiles a distribution file with the release compression settings.

## Checks

```sh
npm run check:boundaries
npm run check:game
npm run wasm:verify
npm run verify:edition
npm test
node --no-maglev --test --test-concurrency=2 "packages/*/tests/*.test.js" "authoring/*/tests/*.test.js"
npm run build:site
```

The source includes compiled modules so a normal build has no native compiler prerequisite. For kernel development use [the Wasm instructions](packages/wasm/README.md), Zig 0.14.1 and `npm run wasm:rebuild`. Review both the C++ source and generated binary changes.

### Browser checks

For the optional browser harness, install Python Playwright and a desktop Chrome build with functioning WebGPU. Run one GPU test at a time. The wrapper checks available memory, serializes the sessions and prevents pointer capture in the test page.

```sh
python -m pip install playwright
node --no-maglev qa/safe.mjs qa/publication.py --game --all-films
node --no-maglev qa/safe.mjs qa/shots21.py dist/BaixiCity-19.6.html public-review --release
```

The first command after installation serves a local project subpath, opens the website, tests gallery navigation, plays the clips and checks a fresh English WebGPU launch. The second opens the standalone file with networking disabled and exercises the city, commissions panel, harbor deployment, shooting and return. Generated evidence stays in `output/`. The three legacy fixture directories under `output/` contain tracked test source used by combat checks.

For performance comparisons, use a fixed route and report resolution, preset, GPU, browser, native frame time and whether interpolation was on. The [benchmark](qa/bench21.py) has extra local profiling dependencies. Keep recordings separate from performance runs.

## Pull requests

Describe the user-visible change, the reproducer and the checks run. Attach comparable captures for visual changes. Keep private saves, recordings of unrelated applications, credentials, local paths, dependency folders and generated builds out of commits. Include asset provenance and only submit content that can be distributed under the [project license](LICENSE).
