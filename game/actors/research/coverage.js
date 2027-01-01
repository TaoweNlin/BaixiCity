import {resolveCoverageMode,splitOpaqueEntries as split} from '@arcforge2/animation/coverage'
export {depthRangeSquared} from '@arcforge2/animation/coverage'

// Only surfaces whose sole possible discard is the shared ownership mask.
export const coveredSurfaces=Object.freeze(['clothPixel','hairPixel','facePixel','crowdPixel'])
export function skinMode(options={},search=globalThis.location?.search??''){
 const mode=options.skin21??new URLSearchParams(search).get('skin21')
 return resolveCoverageMode(mode,options.fastSubmit!==false)
}

export function splitOpaqueEntries(code,names=coveredSurfaces){
 return split(code,names)
}
