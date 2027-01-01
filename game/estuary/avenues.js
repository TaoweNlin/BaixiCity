import drawing from './drawing.json' with {type:'json'}
import {pointInRing} from './plan.js'
import {registerStreets} from '../shops/avenue/registry.js'
import {xinghua} from './xinghua/index.js'
export const avenues=registerStreets(drawing.houses,[xinghua],pointInRing)
