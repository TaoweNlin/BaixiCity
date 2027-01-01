import {createSunColumnsWGSL} from '@arcforge2/atmosphere'

// Match the actual footprint used for both the sky atlas and surface lookup.
export const cloudDomain={originXZ:[350,-1600],spanXZ:[11520,8640]}
export const sunColumns=(texture,motion,sampler)=>createSunColumnsWGSL(texture,motion,sampler,cloudDomain)
