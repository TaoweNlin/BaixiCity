import {triangleIndex} from '../core.js'
import folds from './folds.json' with {type:'json'}

// A rectangular panel has two equally long diagonals. Different engines
// round sinusoidal guides on either side of that tie. One bit per tied
// quad records the artist's fold direction, before computing the normals.
// All other diagonals are chosen from the measured edges at runtime.
export function orient(kit,key){
 const [count,stream]=folds[key]||[0,'']
 const bits=atob(stream)
 let at=0
 const diagonal=()=>{
    const i=at++
    return (bits.charCodeAt(i>>3)&(1<<(i&7)))!==0
 }
 for(const part of kit.parts)if(!part.exact)part.exact=triangleIndex(part,diagonal)
 if(at!==count)throw Error('Refresh fold directions: '+key+' ('+at+'/'+count+')')
}
