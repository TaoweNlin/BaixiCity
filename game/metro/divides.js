// Outer catchments extend beyond the navigable survey. The station curve
// fades to zero on every playable boundary; roads, site grading, pads,
// summit landmarks and their collision meshes use their original heights.
import {noise} from '../actors/research/ecology/site.js'
const {abs,sqrt}=Math
function fault(v){
 const a=2*v-1.
 return 1.-sqrt(.009+.991*a*a)
}
export function divides(x,z){
 // Warp the watershed before forming the folds. The broad crowns carry
 // several secondary ridges; erosion opens branching gullies below them.
 const a=x*.824+z*.566,b=z*.824-x*.566
 const v=noise(.00068*a,.000872*b,1243)-.5
 const u=noise(.00143*a,.001019*b,4515)-.5
 const A=a+v*502+u*143
 const B=b+u*402+v*215
 const f=fault(noise(A*.00114,B*.00064,83224))
 const flank=fault(noise((A+.358*B)*.00212,(B-.358*A)*.00102,1103))
 const gullies=abs(noise(.003126*A,.002741*B,818)-.519)
 const crests=f*f*(1.14-.27*flank)
 return 182*(crests-.291)+113*(flank-.511)+63*v+36*u-122*(gullies-.143)
}
// A shoal only rises into exposed rock on the windward edge. Warping
// is continuous at the rim and the outer ring stays below high water.
export function isletRelief(x,z,seed){
 const a=noise(x*.00234,z*.00367,seed)-.5
 const b=noise(.0051*x+.0019*z,.0029*z,seed+113)
 const spine=fault(noise(.00341*x+a*.476,.00237*z+b*.331,seed+317))
 return .531*a+.212*(b-.5)+.261*(spine-.5)
}
