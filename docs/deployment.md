# Build and host Baixi City

[Play online](https://taowenlin.github.io/BaixiCity/play/) · [Release assets](https://github.com/TaoweNlin/BaixiCity/releases/tag/v19.6.0) · [Source](../README.md)

## Choose what to publish

| You want | Publish | Entry point |
| --- | --- | --- |
| A standalone game | The `BaixiCity-19.6.html` release asset | Open the file on a WebGPU desktop, or rename it `index.html` on a static host. |
| A full showcase and game | The contents of the static site ZIP, or the generated `_site/` directory | `index.html` for the showcase and `play/index.html` for the game |
| A build you can modify | The source repository, or the source ZIP attached to the release | Start at [game/main.js](../game/main.js). Follow the build below. |

The showcase streams pictures and films from the static host. The game is a separate, self-contained HTML file. You can copy it away from the rest of the site and keep playing offline.

## Build locally

Use Node.js 24 with npm and a Python 3 installation that includes `lzma`. The workflow uses Node 24.14.0 and Python 3.12. The packed Wasm kernels and editable sources are already present. Run these commands in the **repository root**.

```sh
node --version
python -c "import lzma"
npm ci
npm run build:site
python -m http.server 8080 --bind 127.0.0.1 --directory _site
```

If your system names Python `python3`, use that for the Python commands. The release packer checks both names. Open [the showcase](http://localhost:8080/) or [the game](http://localhost:8080/play/). Stop the local server with Ctrl+C.

* `npm run build` emits the game under `dist/` and a machine-readable report under `check/`.
* `npm run site` uses the existing release to refresh the static folder. It checks the game hash, startup language, bundled notices and media files. Only use this shorter command for changes outside the game.
* `npm run build:site` does both. Publish from a fresh checkout or an empty output directory so that stale files cannot follow a later deployment.
* `_site/SHA256SUMS` contains the digest of `play/index.html`. It must agree with the `dist` file from the same build. In PowerShell run `Get-FileHash .\_site\play\index.html`. In a POSIX shell run `(cd _site && sha256sum -c SHA256SUMS)`.

## GitHub Pages

The [Pages workflow](../.github/workflows/pages.yml) installs locked dependencies, checks boundaries and Wasm, runs tests, compiles the city, stages static files, checks the game digest and publishes a Pages artifact. Pull requests run the build and tests without publishing. Deployment permissions belong to the deployment job.

For a fork, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Enable the workflow in the fork if necessary. Push to `main` or run **Build and deploy Baixi City** from Actions on that branch. The published URL is recorded in the `github-pages` environment. See [GitHub's custom Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

The website uses relative paths for the playable file, gallery, player, scripts and styles. It works under a project subpath. If you publish an independent fork, replace the upstream source, social preview and release links with your own. Keep the license notices.

## Other static hosts

Serve over **HTTPS**. A browser can expose WebGPU on localhost while refusing it on a plain HTTP LAN address. Serve `.html` with UTF-8, `.js` as JavaScript, `.mp4` as video/mp4, and support byte ranges for efficient seeking. The server must return the real files under `play/`, `gallery/`, `thumbs/` and `films/`. A catch-all rule that sends the showcase HTML for every path will break them.

The standalone file carries its own CSP. An additional server policy that blocks inline scripts, Wasm or blob workers can prevent launch. Keep the file intact and disable automatic script injection or HTML rewriting for the game. Cache validation is useful for `play/index.html`, whose name stays constant between deployments.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| WebGPU unavailable | Use a desktop browser with hardware acceleration, check the GPU driver, and confirm HTTPS or localhost. This edition has no WebGL renderer. |
| The first load takes time | The app unpacks the world and prepares GPU pipelines before the bookshop appears. The showcase and game are separate requests. |
| Another copy has no progress | Browser storage is local to a profile and origin. Use the city and harbor exports in **F2** before migrating. |
| A saved profile opens in Chinese | Explicit language choices take priority. Use the site switch or **O → General → Language**. A new profile defaults to English. |
| The edited game did not change | Run `npm run build:site` again and compare the local and served digests. |
| Music is silent at first | Interact with the game, then check the sound and track settings under **O**. |
