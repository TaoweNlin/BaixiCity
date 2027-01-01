import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SURFACE_CLASS,
  buildSurveyFromWorld,
  createDirectionsRouter,
  createRoadNetwork,
  createWorkerRouter,
} from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROUTE_WASM = fs.readFileSync(path.resolve(__dirname, '../../wasm/kernels/route.wasm'));

test('buildSurveyFromWorld and route.wasm A* grid routing with obstacle avoidance', async () => {
  const survey = buildSurveyFromWorld({
    bounds: { minX: -20, minZ: -20, maxX: 20, maxZ: 20 },
    unit: 1,
    baseSurface: SURFACE_CLASS.OPEN,
    cutouts: [{ x: 0, z: 0, w: 2, d: 38 }],
    bridges: [{ x: 0, z: 12, width: 4, deckWidth: 3, walkWidth: 2, length: 6 }],
    roads: [
      {
        points: [
          { x: -16, z: 12 },
          { x: 16, z: 12 },
        ],
        width: 4,
        walkWidth: 2,
      },
    ],
    obstacles: [{ x: -6, z: 0, w: 2, d: 8, h: 2, kind: 'wall' }],
  });

  // Auto largest-component seed (no hardcoded coordinates!)
  const router = await createDirectionsRouter({ wasmBytes: ROUTE_WASM, survey });
  assert.ok(router.stats.nOpen > 0);
  assert.ok(router.stats.seed);

  const route = router.solve({ x: -12, z: 0 }, { x: 12, z: 0 }, 'free');
  assert.ok(route);
  assert.ok(route.length > 24, `expected detour over bridge, got length=${route.length}`);
  assert.ok(route.visits > 0);
  assert.equal(route.points.at(-1).remaining, 0);
  assert.ok(route.points[0].remaining > 0);

  // Every smoothed point must stay on a walkable cell
  for (const p of route.points) {
    assert.ok(router.at(p.x, p.z) > 0, `point landed in blocked cell: (${p.x}, ${p.z})`);
  }

  // Explicit seed also works
  const seeded = await createDirectionsRouter({
    wasmBytes: ROUTE_WASM,
    survey,
    seed: { x: -12, z: 12 },
  });
  const seededRoute = seeded.solve({ x: -12, z: 12 }, { x: 12, z: 12 }, 'drive');
  assert.ok(seededRoute);
  assert.equal(seededRoute.mode, 'drive');

  router.dispose();
  seeded.dispose();
  assert.equal(router.at(0, 12), 0);
  assert.throws(() => router.solve({ x: 0, z: 0 }, { x: 1, z: 1 }), /disposed/);
});

test('createDirectionsRouter prunes disconnected island when using explicit seed', async () => {
  const survey = buildSurveyFromWorld({
    bounds: { minX: 0, minZ: 0, maxX: 30, maxZ: 20 },
    unit: 1,
    baseSurface: SURFACE_CLASS.BLOCKED,
    platforms: [
      { x: 6, z: 10, w: 6, d: 6, surface: SURFACE_CLASS.PLAZA },
      { x: 24, z: 10, w: 6, d: 6, surface: SURFACE_CLASS.PLAZA },
    ],
  });
  const router = await createDirectionsRouter({
    wasmBytes: ROUTE_WASM,
    survey,
    seed: { x: 6, z: 10 },
  });
  assert.ok(router.at(6, 10) > 0);
  assert.equal(router.at(24, 10), 0); // disconnected island pruned
  router.dispose();
});

test('createRoadNetwork sparse Dijkstra with continuous snap, curves, and hybrid gateway handoff', async () => {
  const n0 = { x: 0, z: 0 };
  const n1 = { x: 40, z: 0 };
  const n2 = { x: 40, z: 40 };
  const n3 = { x: 0, z: 40 };

  const curved = {
    a: n0,
    b: n2,
    length: Math.hypot(40, 40),
    w: 22, // wide highway: favored in drive mode
    bend: { arcLength: 58, n: 4 },
    at: (s) => {
      const t = s / Math.hypot(40, 40);
      return { x: t * 40, z: t * 40 + Math.sin(t * Math.PI) * 5 };
    },
  };

  const net = createRoadNetwork({
    roads: [
      { a: n0, b: n1, w: 8 },
      { a: n1, b: n2, w: 8 },
      { a: n0, b: n3, w: 12 },
      { a: n3, b: n2, w: 12 },
      curved,
    ],
    links: [{ node: n0, inner: { x: -5, z: 0 }, includeInner: true }],
    isExternal: (x) => x >= -1,
  });

  // Mid-segment snapping (no jump back to vertex 0)
  const shortTrip = await net.solve({ x: 10, z: 0 }, { x: 25, z: 0 }, 'free');
  assert.ok(shortTrip);
  assert.ok(Math.abs(shortTrip.length - 15) < 0.1, `expected ~15m, got ${shortTrip.length}`);

  // Drive prefers wide curved highway with inserted curve knots
  const driveTrip = await net.solve({ x: 0, z: 0 }, { x: 40, z: 40 }, 'drive');
  assert.ok(driveTrip);
  assert.ok(driveTrip.points.length >= 4, 'expected curve knot insertion');
  assert.equal(driveTrip.regional, true);

  // Hybrid external -> internal handoff
  const localSurvey = buildSurveyFromWorld({
    bounds: { minX: -20, minZ: -10, maxX: 5, maxZ: 10 },
    unit: 1,
    baseSurface: SURFACE_CLASS.OPEN,
  });
  const localRouter = await createDirectionsRouter({ wasmBytes: ROUTE_WASM, survey: localSurvey });
  const hybrid = await net.solve({ x: 40, z: 0 }, { x: -12, z: 0 }, 'free', (a, b, m) => localRouter.solve(a, b, m));
  assert.ok(hybrid);
  assert.ok(hybrid.length > 45);
  assert.equal(hybrid.points.at(-1).remaining, 0);

  localRouter.dispose();
  net.dispose();
  assert.equal(net.nodeCount, 0);
});

test('createWorkerRouter works with @arcforge2/workers fallback in headless Node', async () => {
  const survey = buildSurveyFromWorld({
    bounds: { minX: -10, minZ: -10, maxX: 10, maxZ: 10 },
    unit: 1,
    obstacles: [{ x: 0, z: 0, w: 2, d: 8, h: 2 }],
  });
  const wr = await createWorkerRouter({ wasmBytes: ROUTE_WASM, survey });
  assert.ok(wr.stats);
  const route = await wr.solve({ x: -6, z: 0 }, { x: 6, z: 0 }, 'free');
  assert.ok(route);
  assert.ok(route.length > 12);
  wr.dispose();
  await assert.rejects(() => wr.solve({ x: 0, z: 0 }, { x: 1, z: 1 }), /disposed/i);
  await assert.rejects(() => wr.pool.run('navigation.directions', {}), /disposed/i);
});
