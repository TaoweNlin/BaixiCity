[![Baixi City, Xinghua Lane • Qinglan in the main menu artwork](docs/media/cover.jpg)](https://taowenlin.github.io/BaixiCity/)

<div align="center">

**[Play in your browser](https://taowenlin.github.io/BaixiCity/play/)**　 · 　**[Download the offline HTML](https://github.com/TaoweNlin/BaixiCity/releases/download/v19.6.0/BaixiCity-19.6.html)**　 · 　[Watch the trailer](https://taowenlin.github.io/BaixiCity/#film/baixi)　 · 　[简体中文](README.zh-CN.md)

</div>

# Baixi City · 白汐市

An open-world, single-player game for **WebGPU**. As Qinglan, you start outside Qinghai Books on Xinghua Lane. Deliver a sample book before the last ferry, ride across the river, then jump from the roof of Yunxi Tower and open your glider over the bay.

The game runs in **one offline HTML file**. This repository includes the game, the ArcForge 2.1 source it uses, the asset library, build tools and tests. The [MIT license](LICENSE) covers the project's code and original assets.

> **Before you play**　Use a desktop browser with WebGPU and hardware acceleration, such as Chrome or Edge. The game downloads about 52.6 MiB and compiles shaders on first load. English is the default. Press **O → General → Language** for Chinese. Local signs and spoken dialogue retain their original language.

## Watch it run

[![A short animated tour through the city and above the bay. Open the gameplay trailer.](docs/media/preview.webp)](https://taowenlin.github.io/BaixiCity/#film/baixi)

<table>
  <tr>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/baixi"><img src="site/thumbs/bay.webp" alt="Inner Bay waterfront in the gameplay trailer"><br><b>▶ Gameplay trailer</b> · 0:43</a></td>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/xinghua"><img src="site/thumbs/lane.webp" alt="Flowering trees outside Qinghai Books"><br><b>▶ Xinghua Lane</b> · 0:14</a></td>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/bridge"><img src="site/thumbs/moto.webp" alt="A motorbike on the bridge at sunset"><br><b>▶ Across the Yundu</b> · 0:12</a></td>
  </tr>
  <tr>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/flight"><img src="site/thumbs/glide.webp" alt="A glider over the financial district"><br><b>▶ Above the coast</b> · 0:20</a></td>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/circuit"><img src="site/thumbs/race.webp" alt="A blue gate on the Sky Circuit time trial"><br><b>▶ Sky Circuit</b> · 0:16</a></td>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/harbor"><img src="site/thumbs/fire.webp" alt="A firefight among cargo containers"><br><b>▶ Silent Berth</b> · 0:11</a></td>
  </tr>
</table>

[Browse all 26 in-game captures](https://taowenlin.github.io/BaixiCity/#gallery) · [Full-size images and MP4 files](docs/media.md) · [What was recorded](docs/media.md#capture-notes)

## Your first five minutes

| Where to go | What to try |
| --- | --- |
| **Xinghua Lane** | Walk with **WASD**, hold **Shift** to sprint, drag to look around and use **E** at a door or a counter. Press **5** in free roam to return. |
| **The waterfront** | Open **M** for the map. Call the electric bike with **Q** or the coupe with **J**. Use **E** to get on or off when stopped. **F** changes the vehicle camera. |
| **Yunxi Tower** | On foot, press **2** to go to the 613 m lookout. Press **G** to take off, **Space** to climb and **Z** to descend. In the air, **1 / 2 / 3** switch between jetpack, glider and swing. |
| **City commissions** | **F2** opens The Last Ferry, City in Focus, Sky Circuit and Tide Dispatch. Try a delivery, a photo assignment, a flight trial or the sorting depot. |
| **Outer Harbor** | Back on foot, **F6** opens the operation. Choose your loadout and press **Enter**. Aim with **RMB**, fire with **LMB**, reload with **R**, use **Space** for cover and **V** to vault. Press **Esc** for the return option. |
| **Photo walk** | **T** changes the time of day. **Y** cycles weather. **H** hides the HUD. Press **P** to frame a shot and **Enter** to export a PNG. |

**Tab** opens the main menu. **F1** opens the guide. Save data stays in the browser. City and harbor progress have separate exports under **F2**. Export both before changing computers or moving from the website to a local file.

[![Qinglan near the bookshop](site/thumbs/portrait.webp)](site/gallery/portrait.jpg) | [![Qinglan looking out across the city at night](site/thumbs/tower-night.webp)](site/gallery/tower-night.jpg)
:---:|:---:
[![Commission board](site/thumbs/jobs.webp)](site/gallery/jobs.jpg) | [![Outer Harbor loadout](site/thumbs/briefing.webp)](site/gallery/briefing.jpg)

## Build from source

Use **Node.js 24** with npm and **Python 3** with the standard `lzma` module. Precompiled WebAssembly modules are included with their C++ sources. You can build and run without a C++ toolchain, a game editor or an asset server.

```sh
git clone https://github.com/TaoweNlin/BaixiCity.git
cd BaixiCity
npm ci
npm run build
```

Open **`dist/BaixiCity-19.6.html`**. The build checks for external dependencies and includes six workers, shaders, world data, interface art and audio. The playable file needs no network connection. To iterate faster, `npm run build:fast` produces a gzip preview in `work/preview.html`.

### Static hosting

```sh
npm run site
python -m http.server 8080 --bind 127.0.0.1 --directory _site
```

Open [localhost:8080](http://localhost:8080/). Serve `_site/` over HTTPS to publish the gallery and playable game together. For the game alone, copy the built HTML to your static host as `index.html`. [Deployment guide](docs/deployment.md) · [GitHub Pages workflow](.github/workflows/pages.yml)

## How it works

| Area | Technology | First file to open |
| --- | --- | --- |
| Game loop | JavaScript modules, fixed simulation ticks, camera, input routing, GPU recovery | [Game entry](game/main.js) |
| Renderer | Custom WebGPU render graph, WGSL compute, MRT, depth prepass, GPU culling, indirect drawing | [City passes](game/renderer/native/city-graph.js) |
| Lighting | Sun visibility, cascaded and local shadows, tiled lights, LTC area lighting, irradiance probes, contact AO | [Lighting](packages/lighting/src/) |
| Materials | Layered PBR, parallax occlusion, procedural maps, surface pages, ray-based baking | [Materials](packages/materials/src/procedural/) · [Baker](packages/baker/src/) |
| Sky and water | Volumetric clouds, weather, atmosphere, bathymetry, planar reflections, screen-space traces | [Sky](packages/atmosphere/src/sky/) · [Water](packages/water/src/) |
| Image processing | Temporal reprojection, tone and region grading, bloom, motion blur, optional frame interpolation | [Post](packages/post/src/) · [Presentation](game/renderer/native/frame-generation.js) |
| World | Procedural streets and façades, static world compiler, cell streaming, HLOD pages, pass-specific indices | [World recipe](tools/world21.mjs) · [Streaming](packages/streaming/src/) |
| Characters | Baked gait curves, live IK, active-body response, contacts, cloth, outfit layers and procedural citizens | [Character kit](assets/character/) · [Animation](packages/animation/src/) |
| Gameplay | Reusable campaigns, triggers, navigation, instances, vehicle physics, cover, weapons and opponent tactics | [Commissions](game/contracts/) · [Outer Harbor](game/raid/) |
| Runtime tools | Three.js scene data and math, C++17 / WebAssembly SIMD, workers, IndexedDB, Web Audio | [Kernels](packages/wasm/) · [Game audio](game/client/audio.js) |
| Shipping | npm workspaces, esbuild, LZMA1, Base92, CSP, inlined workers, static Pages | [Release builder](tools/build.mjs) |

[**Detailed technology guide**](docs/technology.md) · [Performance and limitations](docs/technology.md#performance) · [Contributing](CONTRIBUTING.md)

### What is generated?

The static world compiler records **1,556 cells**, **5,488 geometry entries** and **715,707 placed instances** for this release. These are archive counts. Only visible work is submitted each frame. Character meshes, interface illustrations, campaign voices and nine original music tracks also ship as authored data. The game uses Three.js for scene representation and math. ArcForge handles the GPU rendering.

On the original RTX 3070 test machine the 19.6 Xinghua movement and camera route averaged **53.9 native FPS at 1080p High** with frame generation off. Busy streets can still drop below 60 FPS. The media above uses fixed simulation steps for smooth capture.

## Verify changes

```sh
npm run check:boundaries
npm run check:game
npm run wasm:verify
npm run verify:edition
npm test
```

[Browser smoke tests and package checks](CONTRIBUTING.md#checks) include a local static server, an English launch, gallery controls and video playback.

## License

[MIT](LICENSE) for the project's code, original game assets and promotional media, including commercial use, modification and redistribution with the required notices. See [credits and third-party notices](THIRD_PARTY_NOTICES.md) for Three.js, meshoptimizer, artwork and audio.
