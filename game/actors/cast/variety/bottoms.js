import {lower} from '../lower.js'
import {pattern} from './bottoms/palette.js'
import {shell} from './bottoms/panels.js'
import {details} from './bottoms/details.js'
import {hosiery} from './bottoms/hosiery.js'
import {footwear} from './bottoms/footwear.js'
export {bottomStyles} from './bottoms/palette.js'

export function bottomVariant(kit,index=0){
 if(index===0)return lower(kit)
 if(!Number.isInteger(index)||index<1||index>3)throw Error('Unknown lower-body cut '+index)
 const ctx=pattern(kit,index)
 shell(ctx)
 details(ctx)
 hosiery(ctx)
 footwear(ctx)
}
