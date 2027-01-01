import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ship = require('./pack/ship.cjs');
const rawLz = require('./pack/raw-lz.cjs');
const meshPack = require('./pack/mesh-pack.cjs');

export {
  BUNDLER_ROOT,
  DEFAULT_WORKSPACE_ROOT,
  ENGINE_VERSION,
  readJSON,
  readManifestFile,
  readProject,
  sha256,
  compatible,
  writeOutput,
  compile,
  buildGame
} from './build.js';

export {
  workerText,
  emitsWorker,
  WORKER_TEXT_NAMESPACE
} from './worker-inline.js';

export {
  nativeOnly,
  checkProgramWebGPU,
  BANNED_RENDER_PATH,
  BANNED_WEBGL_SIGNATURES,
  authoringGuard,
  classifyAuthoringViolation,
  isBannedNodeBuiltin,
  NODE_BUILTINS,
  BANNED_AUTHORING_PACKAGE_RE,
  BANNED_AUTHORING_PATH_RE,
  offlineGuard,
  scanHtmlExternalUrls
} from './guards.js';

export const { packFile, chars, bytes92, encode92, escapeHTML, escapeJSON, buildCSP, findPython } = ship;
export const { expandLZ, checksum, MAX_PAYLOAD_BYTES } = rawLz;
export const { encodeSkin, decodeSkin, unpackSource } = meshPack;
