// CPU-generated base textures and the real-time, metric WebGPU detail layers
// are separate. The cache is shared by all live instances in one scene.
export {NativeSurface} from './native-surface.js'
export {surface,surfaceSpecs,propMaterial,mapStats,clearSurfaces} from './surfaces.js'
export {createSurfaceLibrary,recipes as detailRecipes,recipeId,surfaceWGSL} from '@arcforge2/materials'
