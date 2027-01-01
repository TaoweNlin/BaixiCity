import {shoeLast} from './last.js'

// The sole envelope is measured on the new shoe mesh itself. The
// incoming gait hull belongs to the winter boot and is left untouched.
export function fitSole(){return shoeLast().hull.map(point=>point.slice())}

// Carry the two contiguous shoe slots across the wardrobe section pass.
// These temporary values become textile zone 3 in sizeTrainer().
export function fitShoe(g,i){
 g.attributes.drapeZone.setX(i,i<41273?251:252)
}
