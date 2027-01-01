import {civilWorks} from './civil.js'
import {fitHighlands} from './grading.js'
import {makePlan} from './layout.js'

// Every new city starts from the unsurveyed relief. The cuts fitted for
// a previous tour or device recovery cannot alter the parcel addresses.
export function survey(){
 fitHighlands()
 return civilWorks(makePlan())
}
