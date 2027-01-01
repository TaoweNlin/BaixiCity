import {noise,ramp} from '../actors/research/ecology/site.js'

// Continuous habitat, sampled on both sides of the old municipal boundary.
// The catchment breaks into distinct meadows instead of tracking cell IDs.
export function woodlandAt(x,z){
 const valley=noise(x*.00671+.0026*z,z*.00786-.0018*x,53871)
 const patch=valley*.341+noise(x*.019,z*.015,63787)*.404+noise(x*.039,z*.041,12737)*.255
 return ramp(.364,.573,patch)
}
export function grassLane(x,z){
 const fork=.403*noise(.00874*x,.0124*z,67091)+.597*noise(.00341*x+.00216*z,.0051*z-.0014*x,40141)
 const hollow=Math.sin(.0237*x+.0073*z+3.744*fork)*.5+.5
 return ramp(.33,.731,.784*fork+.216*hollow)
}
