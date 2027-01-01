/**
 * @arcforge2/sdk-qa — Tier 1 Agent QA SDK for ArcForge 2.0.
 *
 * Strictly authoring/QA tooling: MUST NOT be bundled into runtime single-HTML packages.
 */

export {
  auditCollisions,
  normalizeBox,
  obbOverlapXZ,
  verticalOverlap,
  pointToObbDistanceXZ,
} from './auditors/collisions.js';

export { auditFootSliding } from './auditors/foot-slide.js';

export {
  auditClipping,
  segmentSegmentClosest,
  pointToBoxSignedDistance,
} from './auditors/clipping.js';

export {
  auditReachability,
  resolveNavSurvey,
  loadRouteWasmBytes,
} from './auditors/reachability.js';

export { computeVisualDiff } from './auditors/visual-diff.js';
export { decodePng, encodePng, readPngFile, writePngFile } from './auditors/png.js';

export {
  NO_POINTER_LOCK_GUARD_PATH,
  BROWSER_RUNNER_SCRIPT_PATH,
  DEFAULT_MIN_FREE_MEMORY_GIB,
  DEFAULT_LOCK_FILE,
  loadNoPointerLockGuard,
  checkSystemMemory,
  acquireBrowserLock,
  releaseBrowserLock,
  withBrowserLock,
  buildBrowserRunnerCommand,
  probeBrowserRunner,
  runBrowserQa,
} from './browser-runner.js';

export {
  QA_REPORT_SCHEMA,
  QA_CONFIG_SCHEMA,
  QA_SHOTS_SCHEMA,
  validateQaReport,
  assertValidQaReport,
  validateQaConfig,
  validateQaShots,
} from './schema.js';

export {
  createCheck,
  buildQaReport,
  runQaSuite,
} from './report.js';

export { QaReportStore } from './report-store.js';
