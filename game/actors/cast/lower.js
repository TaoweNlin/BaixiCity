import {trainers} from './bottoms/trainers.js'
import {trimmings} from './bottoms/trimmings.js'
import {trousers} from './bottoms/trousers.js'
import {legs} from './bottoms/leg.js'

export function lower(kit){
 trousers(kit)
 trimmings(kit)
 legs(kit)
 trainers(kit)
}
