import {MeshBasicMaterial} from 'three'
import {drawOnce as draw} from '../../library/kit.js'

// A surface can also be inspected by the headless footprint / batching
// verifier. It has no canvas, glyph engine, or drawing context.
export const canTypeset=()=>typeof document!=='undefined'&&typeof Path2D!=='undefined'
const tests=new Map()
export function drawOnce(name,w,h,paint,opts){
 if(canTypeset())return draw(name,w,h,paint,opts)
 if(!tests.has(name)){
  const material=new MeshBasicMaterial()
  material.name=name
  tests.set(name,material)
 }
 return tests.get(name)
}
