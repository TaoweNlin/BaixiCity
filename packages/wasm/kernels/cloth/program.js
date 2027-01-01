import {binary} from './elastic-binary.js'
export {compileClothFans,bakeStableNormals} from './tables.js'

// One compiled program, one private memory per live garment. The model,
// authored normals, edges and seam descriptions are immutable. Never
// grow the memory after typed arrays are exposed to the renderer.
let program
export function moduleForCloth(){
 if(program!==undefined)return program
 if(typeof WebAssembly!=='object')return null
 try{
    const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(binary):Uint8Array.from(atob(binary),s=>s.charCodeAt(0))
    program=new WebAssembly.Module(raw)
 }catch(e){
    if(!(e instanceof WebAssembly.CompileError))throw e
    program=null
 }
 return program
}

