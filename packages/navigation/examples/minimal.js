import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSurveyFromWorld, createDirectionsRouter, createRoadNetwork } from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wasmBytes = fs.readFileSync(path.resolve(__dirname, '../../wasm/kernels/route.wasm'));

const survey = buildSurveyFromWorld({
  bounds: { minX: -20, minZ: -20, maxX: 20, maxZ: 20 },
  unit: 1,
  obstacles: [{ x: 0, z: 0, w: 2, d: 12, h: 2 }],
});

const router = await createDirectionsRouter({ wasmBytes, survey });
const gridRoute = router.solve({ x: -10, z: 0 }, { x: 10, z: 0 }, 'free');

const a = { x: 0, z: 0 };
const b = { x: 50, z: 0 };
const c = { x: 50, z: 50 };
const net = createRoadNetwork({
  roads: [
    { a, b, w: 12 },
    { a: b, b: c, w: 12 },
    { a, b: c, w: 8 },
  ],
});
const roadRoute = await net.solve({ x: 5, z: 0 }, { x: 50, z: 45 }, 'free');

console.log(
  `navigation ok: gridLen=${gridRoute?.length} gridVisits=${gridRoute?.visits} roadLen=${roadRoute?.length}`,
);

net.dispose();
router.dispose();
