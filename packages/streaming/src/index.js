/**
 * @arcforge2/streaming — WebGPU Streaming, Culling, LOD & Virtual Ground/Asset Pages.
 *
 * Level 3 package: depends strictly on L0–L2 (@arcforge2/types, @arcforge2/gpu,
 * @arcforge2/workers, @arcforge2/wasm, @arcforge2/compiler, @arcforge2/baker) and three.
 * Zero domain coupling, zero fallback graphics paths, zero sibling L3 imports.
 *
 * Honesty note:
 * - `SceneStreams` (GPU compute frustum/LOD culling, Hi-Z, Render Bundles, drawIndexedIndirect + non-indirect fallback): implemented.
 * - `GroundPages` (4-LOD toroidal ground clipmap): implemented.
 * - `SurfacePages` (16-layer asset atlas pool): implemented.
 * - General arbitrary-texture Sparse Virtual Texturing (SVT) with GPU Mip Feedback: NOT implemented (未来规划).
 */

export { packLOD, screenOwnership, sampleLOD, selectLOD, plantLOD } from './lod.wgsl.js';
export { resetBatches, planBatches, resolveDirectDraw } from './indirect.js';
export { DepthRange, buildDepthReduceWGSL, computePyramidShape } from './hierarchy.js';
export { prefetchGeometry, planArrival, primeArrival } from './prefetch.js';
export { createDrawVisitor } from './draw-visitor.js';
export { visitFrame, fixedInstances, residentPalette, disposeObjectTree } from './traversal.js';
export { sealDrawPage, unsealDrawPage } from './resident.js';
export { SceneStreams, instancesWGSL, cullWGSL, pagedCullWGSL, geometryFormat, metadata, blockSize } from './geometry.js';
export { groundBake, readGround } from './ground-field.js';
export { GroundPages, PageRing, groundLayout, groundPageBytes, pageAt, tileWorld, flattenBvh } from './ground-pages.js';
export {
  SectorStreamer,
  Approach,
  staged,
  finishSteps,
  band,
  setBand,
  handoff,
  lotBand,
  occupy,
  edgePad,
  radial,
  reveal,
  fitUnit,
} from './sectors.js';
export { SurfacePages } from './surface-pages.js';
export { DEFAULT_CACHE_NAMESPACE, PageCache, assetKey, activeArea, encodePage, decodePage } from './cache.js';
export { encodeBundle, unpackBundle } from './bundle.js';
export { AssetFocus, chooseRange, pickVictim, pageGain } from './priority.js';
export { installPages, storePages } from './transfers.js';
export { CornerRelay, relayWGSL } from './relay.js';
export { revision, assetKinds, assetKind, snapshot, materializeSource, captureSource, sourceBuffers, buildIndices } from './source.js';
export { rolledCap, combineLevels, compilePart } from './compose.js';
export { completeAssembly } from './assembly.js';
export { handleCompileRequest } from './compile.worker.js';
