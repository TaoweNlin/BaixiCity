import {bridgeFloor} from './common.js'
import {cable} from './cable.js'
import {iron} from './iron.js'
import {arch} from './arch.js'

// The bridge ends meet a flat road at Z = ±50. Both side promenades and
// the road share Y=0. Only parapets, outer supports and utility poles block.
export function buildBridge(b,{kind='iron',seed=1,lod=0}={}){
 const n=Math.max(0,Math.min(2,lod|0))
 if(kind!=='iron'&&kind!=='cable'&&kind!=='arch')throw Error('Unknown bridge: '+kind)
 bridgeFloor(b,kind,n)
 if(kind==='iron')iron(b,n,seed)
 else if(kind==='arch')arch(b,n)
 else cable(b,n)
 return b
}
