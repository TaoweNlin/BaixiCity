# Credits and third-party notices

The [MIT license](LICENSE) covers the project's own game and engine code, original models, art, soundtrack, voice and effects assets, documentation and promotional captures. Keep the license and copyright notices with copies or substantial portions, including modified builds. The standalone release carries notices inside its HTML.

## Included dependencies

* [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) supplies math, geometry, scene objects, transforms and related utilities. The game creates its own WebGPU pipelines. The npm dependency is pinned in the lockfile.
* [meshoptimizer](https://github.com/zeux/meshoptimizer) supplies the [mesh simplifier](game/actors/cast/shared/lib/meshopt_simplifier.js) used to prepare character geometry. Its [original MIT notice](game/actors/cast/shared/lib/meshoptimizer-LICENSE.md) is included with the source.
* [esbuild](https://github.com/evanw/esbuild) is a build tool, installed by npm under its own MIT license. No npm registry, external 3D viewer or game server is contacted by the playable HTML.

## Asset provenance

Baixi City combines procedural geometry with authored data. Qinglan uses packed meshes, skin weights and animation code. The interface uses the project's [illustrations and catalogue views](art/blue-hour/). The [nine soundtrack cues](game/music/) were made with Suno. The owner's permission to distribute the tracks under MIT applies to this project’s tracks. The Mandarin campaign lines include synthesized takes created with Qwen3-TTS CustomVoice. Model weights and hosted generation services are not part of the repository. City signs and dialogue retain their original language. The promotional films use footage from this game.

## Three.js license

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
