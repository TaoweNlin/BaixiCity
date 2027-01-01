import {lightData as lights,tiled as grid} from '@arcforge2/lighting'
export {maxLights,tile,maxPerTile} from '@arcforge2/lighting'

// Keep the WGSL entry names used by both character and forward shaders.
const cityNames=source=>source.replaceAll('evalLightProfile','bxProfile').replaceAll('evalLightIntensity','bxIntensity')
export const lightData=cityNames(lights),tiled=cityNames(grid)
