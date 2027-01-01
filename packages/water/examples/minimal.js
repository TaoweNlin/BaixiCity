/**
 * Minimal @arcforge2/water example: assemble a parameterized optical water WGSL
 * shader, bind a local radiance probe lookup chunk, and construct RenderGraph passes.
 */
import {
  createWaterSurfaceWGSL,
  createSurveyLayout,
  radianceWGSL,
  createWaterPlanePass,
  createRadiancePass,
  createReflectionsPass,
} from '../src/index.js';

const surveyLayout = createSurveyLayout([
  { x: -512, z: -256, w: 128, h: 128, pitch: 0.5 },
]);

const waterWGSL = createWaterSurfaceWGSL({
  hydrograph: { width: 1024, height: 512, pitch: 1.0, left: -512, top: -256 },
  surveyLayout,
  bathymetryHook: 'let trueDepth=max(0.,tideDepth(baseline,bedScan));',
});

const probeChunk = radianceWGSL(0, 10);

console.log({
  waterWgslLength: waterWGSL.length,
  probeChunkLength: probeChunk.length,
  passFactoryTypes: [
    typeof createWaterPlanePass,
    typeof createRadiancePass,
    typeof createReflectionsPass,
  ],
});
