# Inside Baixi City 19.6

[Home](../README.md) · [World](#world) · [Rendering](#rendering) · [Animation](#animation) · [Gameplay](#gameplay) · [Audio and interface](#audio-and-interface) · [Performance](#performance) · [Deployment](deployment.md)

A walk from Qinghai Books to the harbor crosses several systems. The pavement and shopfronts can be compiled in advance. Window reflections need the current view. A passerby might reuse a jacket mesh, but must keep a separate walking phase and foot contacts. This guide follows those boundaries in the public game.

[![A ferry and the curved display on the Inner Bay](../site/gallery/bay.jpg)](../site/gallery/bay.jpg)

## Architecture

```text
City recipes + assets + authored data        Gameplay and UI
               │                                   │
        world compiler                             │
               │                                   │
     static cells and instances         live agents, input, state
               └──────────────┬────────────────────┘
                     scene and streaming
                              │
                WebGPU render graph and WGSL
                              │
                 canvas + HTML interface
```

| Directory | Responsibility |
| --- | --- |
| [game/](../game/) | Baixi's map, dressing, campaign content, player, client, runtime integration and visuals. Start at [main.js](../game/main.js). |
| [assets/](../assets/) | Six shared families of procedural constructors and adapters for characters, fleet, foliage, geometry, street and surfaces. |
| [packages/](../packages/) | Local ArcForge 2.1 npm workspaces, including runtime libraries, the compiler, CLI, bundler and their tests. |
| [authoring/](../authoring/) | Offline schema, editing and validation tools for world, animation, camera, gameplay, prefabs, VFX and QA. |
| [src/](../src/) | Python district planning tools and design data used to work on the Inner Bay. |
| [art/blue-hour/](../art/blue-hour/) | Illustrated UI, menu panels, catalogue views and scene thumbnails. |
| [tools/](../tools/) | World compilation, menu art assembly, build recipes, optional art tools and preview utilities. |
| [checks/](../checks/) · [qa/](../qa/) | Game assertions, character parity checks, browser validation and measurement harnesses. |
| [site/](../site/) | The standalone public showcase. Its videos and gallery are excluded from the game file. |

**Runtime boundary.** The game uses JavaScript ES modules, typed arrays and Three.js r180 for scene trees, geometry, matrices, cameras and related calculations. The native renderer allocates WebGPU resources and submits its own WGSL compute and render passes. There is no WebGL fallback in this release. The CLI checks runtime imports and WebGPU signatures. The [boundary checker](../scripts/check-boundaries.mjs) also prevents engine packages from depending directly on the game's content or authoring tools.

**What actually ships.** The [builder](../tools/build.mjs) records 20 linked engine workspaces in `check/release.report.json` for 19.6. Their names are `animation`, `atmosphere`, `baker`, `compiler`, `core`, `gameplay`, `gpu`, `lighting`, `materials`, `navigation`, `physics`, `post`, `render-graph`, `streaming`, `types`, `vehicles`, `vfx`, `wasm`, `water` and `workers`. An import establishes that the workspace participates in the build. A particular feature can still be conditional on the view, device, mode or preset.

## World

### Compiling a street

1. [The game manifest](../game/game.json) selects the entry and renderer target. [scene.json](../game/scene.json) supplies the seed, meter scale and initial place. [places.js](../game/estuary/places.js) maps stable location IDs to world coordinates. [arrival.js](../game/estuary/xinghua/arrival.js) defines the corridor in front of Qinghai Books.
2. [Metro generators](../game/metro/) create road edges, building forms, façade components, street furniture and vegetation. [Xinghua Lane](../game/estuary/xinghua/) adds location-specific shops, an accessible interior and street life. The design inputs and generated data both live in the repository.
3. [The build recipe](../tools/world21.mjs) computes a fingerprint over its schema and inputs, runs the [world author](../tools/world21-author.mjs) in a child process and validates the output. Matching inputs allow the compiler to reuse the previous local archive.
4. [The compiler](../packages/compiler/src/world.js) stores shared geometry, bounds, transforms, colors and per-cell data. [The runtime reader](../game/pipeline/offline-world.js) reuses those records. Moving vehicles, people, interactions and weather have live state.
5. At startup, [preflight](../game/pipeline/preflight.js) prepares the initial view and anticipates turns. The [streaming package](../packages/streaming/src/) handles resident geometry, sector windows, priorities, transfers and draw data. No tile server is required.

The public 19.6 build reports the following **static archive** counts. They exclude separately managed dynamic content and are not visible draw counts.

| Unpacked archive | Cells | Geometry entries | Batches | Placed instances | Landmarks |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 102,705,160 bytes | 1,556 | 5,488 | 29,053 | 715,707 | 83 |

Three recorded level populations are 485,084, 203,910 and 26,713 instances. The build also records 17 shops. Run `npm run build` and inspect `staticWorld.stats` to measure your own revision.

### Four changes in the 2.1 path

| Technique | Work moved or reused | Live work that remains |
| --- | --- | --- |
| [Static world compilation](../packages/compiler/WORLD.md) | Generate and validate reusable city records before launch. | Read cells, attach materials, simulate actors and update local state. |
| [Hierarchical level of detail (HLOD)](../packages/streaming/HLOD.md) | Pack compatible instances into pages with spatial bounds. | Select visible ranges and transition bands as the view changes. |
| [Pass-specific indices](../packages/streaming/PASS-INDICES.md) | Reuse index ranges and eligible instance packets for depth, shadow and reflection consumers. | Cull per pass, update visibility, submit indirect work and handle unsupported layouts. |
| [Baked motion](../packages/animation/BAKED-MOTION.md) | Sample reusable curves and rig layouts once. | Preserve individual phase, terrain contact, grasp, reactions and cloth. |

### Geometry, baking and materials

* [Mesh compiler](../packages/compiler/src/mesh-compiler.js) and [subdivision](../packages/compiler/src/subdivision.js) provide reusable mesh processing and control-cage refinement. [Geometry helpers](../assets/geometry/) attach bands, transform geometry and share construction logic. The city also has handcrafted parametric profiles.
* [Asset baker](../packages/baker/src/asset-baker.js) separates chart layout, preprocessing, ray traces, padding and mip resolution. [Form baking](../game/renderer/native/form-baker.js) addresses repeated profiles and vehicle surface tags. [Directional sky transfer](../game/renderer/native/transfer.js) handles a different scale of lighting. A shared baking API does not imply every surface carries a unique baked lightmap.
* [Procedural materials](../packages/materials/src/procedural/) expose generation, layered surfaces and parallax occlusion mapping. Height relief offsets the sample under an oblique view. It does not move the collision surface. [Material plugins](../packages/materials/src/plugins/) specialize the response of architecture, character, vegetation, ground and fleet materials.
* [Ground pages](../packages/streaming/src/ground-pages.js) and [surface pages](../packages/streaming/src/surface-pages.js) organize procedural detail by residency and reuse. Distance, texture footprint and material settings determine when that detail is useful.

## Rendering

The authoritative pass order is [city-graph.js](../game/renderer/native/city-graph.js). The graph declares reads and writes, imports persistent render targets and compiles a plan when dimensions change. The following groups cover the 20 named passes. Some can be skipped on a given frame.

| Stage | Passes in order | Purpose |
| --- | --- | --- |
| Environment and preparation | `sky`, `surface-pages`, `solar-map`, `light-bake` | Update atmosphere, page transfers, visibility, light bins and draw lists. |
| Depth and material | `shadow-csm`, `blocks-z-prepass`, `geometry-mrt` | Stabilize cascaded shadows and output depth, surface parameters and motion into multiple render targets. |
| Water and radiance | `water-consumers`, `water-planar`, `radiance-probes` | Select reflection work for visible water and update cached radiance. |
| Shading | `direct-light`, `irradiance-gi`, `screen-light`, `contact-ao` | Evaluate sun and local lights, combine diffuse probes, screen traces, reflections and contact detail. |
| Dynamic subjects | `characters`, `forward-transparent`, `vfx`, `precipitation-air` | Draw stylized characters and transparent layers, then apply weather and atmospheric scattering. |
| Resolve | `temporal`, `display` | Accumulate useful history, reject invalid samples, grade and present to the canvas. |

[![Evening clouds above Echo Bridge](../site/thumbs/dusk.webp)](../site/gallery/dusk.jpg) | [![Night at Amber Wing Plaza](../site/thumbs/orca.webp)](../site/gallery/orca.jpg)
:---:|:---:
Sunset from Windcliff | Amber Wing Plaza after dark

### Light, weather and reflections

* [Device setup](../game/renderer/native/device.js) requests a secure context and WebGPU adapter. [GPU helpers](../packages/gpu/src/) manage buffers, texture formats, pipelines, timing, resource lifetime and common WGSL layouts. The game keeps its profile and has a device recovery path in [main.js](../game/main.js).
* [Tiled lighting](../game/renderer/native/lighting.js) combines local light selection and linearly transformed cosines (LTC). [Cascades](../packages/lighting/src/cascade.js), [local shadows](../packages/lighting/src/local-shadow.js), [sun visibility](../packages/lighting/src/solar-map.js) and [penumbra sampling](../packages/lighting/src/penumbra.js) address different scales of occlusion.
* [Irradiance](../packages/lighting/src/irradiance/) uses a near field and three regional strata. The [quality profiles](../packages/lighting/src/irradiance/strata.js) set the regional sample counts. Gathering, trace visibility, interpolation and reuse are separate from the direct lighting pass.
* [Atmosphere](../packages/atmosphere/src/sky/) updates sky, clouds and a filtered environment. [Air](../packages/atmosphere/src/air.js), [light cones](../packages/atmosphere/src/cones.js) and [rain](../packages/atmosphere/src/rain.js) provide depth and weather cues. [Water](../packages/water/src/) combines bathymetry, wave normals, planar reflection, screen traces and a radiance fallback.
* [Temporal resolve](../packages/post/src/temporal.js) uses motion and depth history. [Display](../game/renderer/native/display.js) connects the meter, bloom, color volume, region grading and presentation. [District lighting](../game/pipeline/district-light.js) controls the local look.
* [Frame generation](../game/renderer/native/frame-generation.js) is an optional presentation path with [bidirectional reprojection](../game/renderer/native/frame-interpolation.wgsl.js). It is off by default. Cuts and invalid history require fresh frames. Disocclusion, thin silhouettes and fast camera movement can produce artifacts. Compare **rendered** and **presented** counts separately.

## Animation

[![Qinglan near the bookshop](../site/thumbs/portrait.webp)](../site/gallery/portrait.jpg) | [![Flight over the Yundu](../site/thumbs/flight.webp)](../site/gallery/flight.jpg)
:---:|:---:
Qinglan on foot | Jetpack flight

* [City hero](../game/actors/city-hero.js) connects the project mesh, head and glove topology to the [shared pilot](../assets/character/pilot.js). [Portrait data and runtime](../game/actors/hero12/relay03/) and [packed skin data](../game/actors/qinglan/data/) are authored inputs. Separate [outfit layers](../assets/character/wardrobe/) share the body.
* [Animation core](../packages/animation/src/core/) covers gait selection, stride, movement matching, turns, ankle targets, foot planting, upper-body aim, grasp, hair and pose recovery. The [baked module](../packages/animation/src/baked/) samples repeatable parts. [Physics](../packages/physics/src/) handles body tracking, contact fitting and cloth constraints.
* [Citizens](../game/actors/cast/live/) share parts and generate variations in a worker during loading. IndexedDB caches reusable work on supported profiles. The HTML contains the inputs needed to regenerate this data.
* [Traversal VFX](../packages/vfx/src/effects/) sample skeletons and body envelopes for contour flow. GPU particle kernels, contact effects, combat trails and water spray have their own update and draw paths. [The city adapter](../game/effects/traversal.js) feeds movement state into this system.

## Gameplay

[![Cover at the quay](../site/thumbs/cover.webp)](../site/gallery/cover.jpg) | [![Flying the course](../site/thumbs/race.webp)](../site/gallery/race.jpg)
:---:|:---:
Silent Berth | Sky Circuit

| Topic | Where it lives |
| --- | --- |
| Input | [Keys](../game/client/keys.js) and [play](../game/client/play.js) route actions according to the current city, flight, ride, menu or battle state. |
| Missions | The [gameplay package](../packages/gameplay/src/) owns campaign rules, triggers, instance lifetime and a journal. The [catalog](../game/contracts/catalog.js) supplies names, coordinates and mission stages. The [authoring guide](../game/contracts/README.md) walks through adding a commission. |
| Navigation | [Road graph and walk map](../packages/navigation/src/) feed route requests to a worker. The [map UI](../game/client/cartography.js) presents places and routes. |
| Vehicles | [Vehicle modules](../packages/vehicles/src/) cover ground motion, traffic, steering, water propulsion, air controls and transitions. The [fleet](../assets/fleet/) owns reusable visual components. |
| Third-person combat | [Operations](../game/client/operations.js) handles transitions, locks, pause, cleanup and return. [Weapon logic](../game/tps/) and [Outer Harbor](../game/raid/) supply ballistic traces, cover, recoil, impacts, actors, waves and checkpoints. The campaign uses the same player and renderer as the city. |

## Audio and interface

The in-game [Blue Hour interface](../game/client/hour/) uses HTML, CSS, SVG icons and a packed group of **35 WebP images**. The [translation tables](../game/client/locale/) transform visible labels without changing IDs. The preflight card and game read the same saved setting. The public site shares the language key without replacing unrelated preferences. Save records are local to the browser. City commissions and the harbor operation can be exported separately.

[Web Audio integration](../game/client/audio.js) handles playback, levels and game events. [Music](../game/music/) stores nine stereo Ogg Opus segments in one indexed bank. [Battle voices](../game/raid/voices.js) and [recorded takes](../tools/raid/recorded/) accompany the procedural effects. An audio worker prepares the combat sound bank. Browsers may require input before playback.

## Native code and packaging

* [C++17 and WebAssembly SIMD](../packages/wasm/kernels/) supply stream, route, mesh compiler, bake-tree and contact modules. Additional embedded kernels cover contacts, joint systems, elasticity, traffic and packets. Use `npm run wasm:verify` to validate the shipped modules. See [build-wasm.mjs](../scripts/build-wasm.mjs) and [compile-embedded.mjs](../scripts/compile-embedded.mjs) for the optional rebuild toolchain.
* The release report lists **six worker entry points** for audio, route requests, citizen assembly, tactical cover, shape preparation and streaming compilation. The [worker bundler](../packages/bundler/src/worker-inline.js) packages their source inside the game.
* [esbuild and the ArcForge packer](../packages/bundler/src/) combine JavaScript, WGSL, CSS, workers and binary members. The [single-file wrapper](../packages/bundler/src/pack/ship.cjs) uses LZMA1 and Base92, stores selected compressed data directly and embeds a content security policy. WebP, Opus and static scene data remain in the downloaded artifact. The showcase media remains outside it.

## Performance

Historical measurements for the **original 19.6 game** on a GeForce RTX 3070. Offline, headless desktop Chrome. High settings, frame generation off, two runs of roughly 12 seconds per resolution. The route moves forward and backward past storefronts, sprints and rotates the camera. The aggregate counts native WebGPU surface acquisitions over the full frame intervals.

| Resolution | Per-run FPS | Aggregate native FPS | P95 frame interval | Slowest frame |
| --- | --- | ---: | ---: | ---: |
| 1440 × 810 | 55.3 / 56.3 | 55.8 | 24.2 ms | 44.4 ms |
| 1920 × 1080 | 54.5 / 53.3 | 53.9 | 24.6 ms | 50.1 ms |
| 2560 × 1440 | 44.2 / 52.1 | 48.1 | 30.8 ms | 72.9 ms |

The first 1440p run briefly overlapped a source build. At 60 FPS the interval budget is 16.67 ms. Dense moving views still miss that budget. These results describe this route and hardware only. A clip recorded with fixed simulation steps cannot establish live performance.

For measurements, start with the [native camera benchmark](../qa/bench21.py), [frame logic](../qa/bench21.js) and [measurement data](performance-19.6.json). Keep the build, camera, settings and browser fixed across comparisons. Avoid running another GPU test or a video encoder at the same time.
