import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createMeshCompiler, createCreasedSubdivider } from '../src/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const wasmDir = resolve(here, '../../wasm/kernels')

function buildGrid(cols, rows) {
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3)
  const uv = new Float32Array((cols + 1) * (rows + 1) * 2)
  const indices = new Uint32Array(cols * rows * 6)
  for (let z = 0; z <= rows; z++) {
    for (let x = 0; x <= cols; x++) {
      const i = z * (cols + 1) + x
      const u = x / cols
      const v = z / rows
      positions[i * 3] = (u - 0.5) * 4
      positions[i * 3 + 1] = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.04
      positions[i * 3 + 2] = (v - 0.5) * 4
      uv[i * 2] = u
      uv[i * 2 + 1] = v
    }
  }
  let k = 0
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const a = z * (cols + 1) + x
      const b = a + 1
      const c = a + cols + 1
      const d = c + 1
      indices[k++] = a; indices[k++] = c; indices[k++] = b
      indices[k++] = b; indices[k++] = c; indices[k++] = d
    }
  }
  return { positions, uv, indices }
}

const compiler = await createMeshCompiler(await readFile(resolve(wasmDir, 'mesh-compiler.wasm')))
const grid = buildGrid(8, 8)
const result = compiler.compile(grid, { ratios: [1, 0.6, 0.3], error: 0.05, maxOffset: 1.5, subdivide: 1 })
console.log('Compiled levels:', result.levels.map(l => ({ tris: l.triangles, ratio: +l.ratio.toFixed(3) })))
console.log('High surface tris:', result.high.triangles)
console.log('Stats:', result.stats)
compiler.dispose()

const subdivider = await createCreasedSubdivider(await readFile(resolve(wasmDir, 'stream.wasm')))
const cage = subdivider.buildRoundedCage(2, 1, 1.2, { levels: 2 })
console.log('Subdivided rounded cage grid:', cage.length, 'x', cage[0].length)
subdivider.dispose()
