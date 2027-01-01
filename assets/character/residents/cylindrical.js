// Millimetre sections measured on the resident's posed palm and finger
// surfaces. Per-digit curl, saddle rotation and thumb flexion compensate
// for glove thickness. Refit with studio/handfit.mjs after editing hands.
import {V} from './tailor.js'
const stem=[
 [40.5,59.5,[.947,.911,.929,1.163],[.11,.623,1.164,.486]],
 [40.5,60.,[.911,.875,.893,1.073],[.11,.623,1.23,.323]],
 [39.5,56.5,[1.001,.947,.983,1.271],[-.39,.492,1.077,.486]],
 [41.5,59.,[.929,.875,.893,1.091],[-.39,.492,1.077,.323]]
]
const handle=[
 [36.5,61.5,[1.001,.947,.983,1.199],[-.04,.623,.854,.781]],
 [37.,59.5,[1.001,.947,.965,1.163],[-.217,.623,.854,.781]],
 [35.,60.5,[1.019,.965,1.001,1.235],[-.39,.623,.719,.781]],
 [37.5,59.5,[.983,.947,.965,1.181],[-.04,.623,.931,.781]]
]
export function gripFit(profile,s,diameter=36){
   const index=(profile?.courier?2:0)+(profile?.feminine?0:1)
   const [x,y,fingers,thumb]=(diameter===36?stem:handle)[index]
   return {offset:V(-s*x*.001,-y*.001,.003),fingers,thumb}
}
