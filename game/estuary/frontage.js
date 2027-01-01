import * as north from './north/index.js'
import {ground} from './plan.js'
import {hull} from './shell.js'
import {building as generic} from './architecture/envelope.js'
import * as heart from './heart/index.js'
import * as west from './west/index.js'
import * as east from './east/index.js'
const workshops={heart,west,east,north}
export {generic}
export function house(b,h,lod){
 const base=b.at(0,h.y,0)
 if(h.y>.02||h.z<-493&&h.x<140){
    // A level plinth, down to the lowest ground point of the actual outline.
    const low=Math.min(h.y,...h.outline.map(([x,z])=>ground(x,z)))
    hull(b,h.outline,low-.5,h.y-low+.5,0x9dabb4,'concrete',h.holes)
 }
 if(workshops[h.source]?.building(base,h,lod))return false
 generic(base,h,lod)
 return true
}
export function feature(b,h,lod){return workshops[h.source]?.feature?.(b.at(0,h.y,0),h,lod)}
export function deck(b,h,lod){return heart.deck(b,h,lod)}
export function contactExtras(town){for(const kit of Object.values(workshops))kit.contact?.(town)}
