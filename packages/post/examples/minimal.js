/**
 * Minimal @arcforge2/post example: inspect generated WGSL stages, evaluate
 * tone/exposure helpers, and build a 3D color LUT volume data slice.
 */
import {
  createDisplayWGSL,
  createTemporalWGSL,
  createBloomWGSL,
  createHorizonShaders,
  DEFAULT_GRADE_PROFILES,
  buildGradeVolumeData,
  applyExposureAndTone,
  computeLocalStop,
} from '../src/index.js';

const displayCode = createDisplayWGSL();
const taaCode = createTemporalWGSL();
const bloomCode = createBloomWGSL();
const horizon = createHorizonShaders();
const lutData = buildGradeVolumeData(DEFAULT_GRADE_PROFILES.day, 8);
const toneSample = applyExposureAndTone([0.5, 0.25, 0.125], 0.5);
const localStop = computeLocalStop(-3.2, { night: 0, evening: 0 });

console.log({
  displayLen: displayCode.length,
  taaLen: taaCode.length,
  bloomLen: bloomCode.length,
  horizonIntegrateLen: horizon.integrate.length,
  lutBytes: lutData.byteLength,
  toneSample,
  localStop,
});
