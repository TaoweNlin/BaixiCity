import {visit} from './visitor.js'
import {terrains} from './terrains.js'
// West shore. Each registered recipe owns the complete opaque and trim stack.
import {parkland} from './parkland.js'
import {spring} from './spring.js'
import {pavilions} from './pavilions.js'
import {gazebo} from './gazebo.js'
import {courts} from './courts.js'
import {wharf} from './wharf.js'
import {sports} from './sports.js'
import {teaHouse} from './tea.js'
import {moon} from './moon.js'
import {market} from './market.js'
import {contact as stalls} from './terrace.js'
import {corner,concrete} from './pumptrack.js'
import {recreation} from './running.js'
import {outdoors} from './ridge.js'
import {hillsides} from './plantation.js'

export function contact(town){
 stalls(town)
 hillsides(town)
 outdoors(town)
 recreation(town)
 concrete(town)
 parkland(town)
}
const landmarks = new Map([
 ['海棠市集西厅',market],['海棠市集东厅',market]
])
export function building(b,h,lod) {
 if(h.id==='BF093'){visit(b,h,lod);return true}
 const draw=landmarks.get(h.name)
 if(!draw)return sports(b,h,lod)||teaHouse(b,h,lod)||moon(b,h,lod)||pavilions(b,h,lod)
 draw(b,h,lod)
 return true
}
export function feature(b,item,lod) {
 return terrains(b,item,lod)||spring(b,item,lod)||corner(b,item,lod)||wharf(b,item,lod)||courts(b,item,lod)||gazebo(b,item,lod)
}
