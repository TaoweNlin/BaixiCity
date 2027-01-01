import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  prepareBake,
  createBakePreparer,
  chartLayout,
  bakeSections,
  buildFormWGSL,
} from '../src/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const bakeTreeWasm = await readFile(resolve(here, '../../wasm/kernels/bake-tree.wasm'))

// Minimal unit cube
const positions = new Float32Array([
  -1, -1,  1,  1, -1,  1,  1,  1,  1, -1,  1,  1,
  -1, -1, -1, -1,  1, -1,  1,  1, -1,  1, -1, -1,
])
const indices = new Uint32Array([
  0, 1, 2, 0, 2, 3,
  4, 5, 6, 4, 6, 7,
  3, 2, 6, 3, 6, 5,
  4, 7, 1, 4, 1, 0,
  1, 7, 6, 1, 6, 2,
  4, 0, 3, 4, 3, 5,
])
const mesh = { positions, indices }

const jsPacket = prepareBake(mesh)
const preparer = await createBakePreparer(bakeTreeWasm)
const simdPacket = preparer.prepareBake(mesh)
preparer.dispose()

console.log('JS BVH nodes:', jsPacket.nodes[3], 'depth:', jsPacket.depth)
console.log('SIMD BVH nodes:', simdPacket.nodes[3], 'depth:', simdPacket.depth)
console.log('Chart layout (512/16):', chartLayout(512, 16))

const forms = bakeSections({
  profileTable: [
    [3.0, 3.6, 0.04, 0.09],
    [2.5, 3.5, 0.10, 0.14],
  ],
})
console.log('Form atlas bytes:', forms.data.byteLength, 'profiles:', forms.profileCount)
console.log('Form WGSL chars:', buildFormWGSL({ profileCount: forms.profileCount }).length)
