import * as T from 'three';
import {
  computePyramidShape,
  planBatches,
  resolveDirectDraw,
  PageRing,
  pageAt,
  tileWorld,
  SectorStreamer,
  DEFAULT_CACHE_NAMESPACE,
  pickVictim,
} from '../src/index.js';

// 1. Hi-Z pyramid shape for a 1280x720 viewport.
const pyramid = computePyramidShape(1280, 720);
console.log('Hi-Z pyramid:', pyramid.width, 'x', pyramid.height, 'levels:', pyramid.levels);

// 2. Indirect batch planning + non-indirect fallback tuple (firstInstance === 0).
const batch = { index: 0, n: 12, start: 0, length: 36, shadows: true, tide: false };
const planBuf = new Uint32Array(4);
const slots = planBatches([batch], [], planBuf);
const direct = resolveDirectDraw(batch, false, false);
console.log('Batch slots:', slots, 'Direct fallback:', direct);

// 3. 4-LOD toroidal GroundPages ring addressing.
const ring = new PageRing();
ring.predict(32, 2, -16, 1 / 60, 0, -1);
const initialJobs = ring.next(5);
console.log('Ground clipmap slot(-1,-1,0):', pageAt(-1, -1, 0), 'tileWorld(1,2,1):', tileWorld(1, 2, 1), 'jobs:', initialJobs.length);

// 4. Generic SectorStreamer with hysteresis.
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
camera.position.set(0, 5, 100);
camera.updateMatrixWorld();
const streamer = new SectorStreamer(scene);
streamer.add({
  id: 'sector-origin',
  x: 0,
  z: 0,
  radius: 10,
  high: 50,
  mid: 120,
  base: 2,
  make: (level) => {
    const g = new T.Group();
    g.name = `sector-lod-${level}`;
    return g;
  },
});
console.log('Sector stats:', streamer.prepare(camera, { x: 0, z: 100 }, null, 'high'));
console.log('Default SurfacePages cache namespace:', DEFAULT_CACHE_NAMESPACE);
console.log('LRU victim helper:', pickVictim([{ seen: 1, entered: 0, score: 10, cancel: false, busy: false }], 20, 1));
streamer.dispose();
