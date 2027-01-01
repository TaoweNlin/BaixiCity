import {arcade} from './civic/arcade.js'
import {forum} from './civic/forum.js'
import {installation} from './civic/installation.js'
import {kiosk} from './civic/kiosk.js'
export function outdoor(b,h,lod){
 if(forum(b,h,lod)||kiosk(b,h,lod))return
 if(h.k==='bus'||h.k==='pergola'||h.k==='bench')arcade(b,h,lod)
 else installation(b,h,lod)
}
