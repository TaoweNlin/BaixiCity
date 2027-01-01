import {createWasmRuntime} from '@arcforge2/wasm'
import {installFusion} from './fusion.js'
import {installSubdivision,hasSubdivision} from './subdivision.js'
export {fuseAttributes,fuseSteps} from './fusion.js'
export {subdivide,caseRings,hasSubdivision,subdivisionStats} from './subdivision.js'
export {band,setBand,assignBand,lotBand,occupy,handoff,mixRange,radial} from './lod.js'

// Bind to the same freestanding stream kernel as the WebGPU renderer. No
// second copy of the Wasm module or of its scratch heap is needed.
export function bindGeometry(exports){
 if(typeof exports?.subd!=='function'||typeof exports?.fuse!=='function'||!exports.memory)
    throw new TypeError('A stream kernel with subdivision and fusion is required')
 installSubdivision(exports)
 installFusion(exports)
}
let ready
export async function prepareGeometry(source){
 if(hasSubdivision())return
 if(!source)throw new TypeError('Pass the ArcForge 2 stream kernel as bytes or a loaded handle')
 if(!ready)ready=(async()=>{
    const handle=source.exports?source:await createWasmRuntime().load({id:'stream',bytes:source})
    bindGeometry(handle.exports)
 })().catch(error=>{ready=null;throw error})
 return ready
}
