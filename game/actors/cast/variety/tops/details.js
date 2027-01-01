import {finish} from './finish.js'
import {shirt} from './shirt.js'
import {hoodie} from './hood.js'
import {cardigan} from './cardigan.js'

export function outfit(d){
 const sew=finish(d)
 if(d.index===1)shirt(d,sew)
 else if(d.index===2)hoodie(d,sew)
 else cardigan(d,sew)
}
