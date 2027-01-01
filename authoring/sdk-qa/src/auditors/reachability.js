/**
 * Walkability & interior door reachability auditor backed by REAL `@arcforge2/navigation`
 * (`createDirectionsRouter` + `buildSurveyFromWorld`) and `@arcforge2/wasm` (`route.wasm`).
 *
 * Zero hardcoded world seeds, district bounds, or route IDs.
 */

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSurveyFromWorld, createDirectionsRouter, SURFACE_CLASS } from '@arcforge2/navigation';

let cachedRouteWasmBytes = null;

/**
 * Load the locked `route.wasm` binary shipped by `@arcforge2/wasm/kernels/route.wasm`.
 */
export function loadRouteWasmBytes() {
  if (cachedRouteWasmBytes) return cachedRouteWasmBytes;
  const resolved = import.meta.resolve('@arcforge2/wasm/kernels/route.wasm');
  cachedRouteWasmBytes = fs.readFileSync(fileURLToPath(resolved));
  return cachedRouteWasmBytes;
}

function round(v, digits = 3) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/**
 * Convert a raw cell grid `{ width, height, cells, unit, originX, originZ }` into a
 * `survey` compatible with `createDirectionsRouter()`.
 */
function gridToSurvey(grid) {
  const width = Number(grid.width);
  const height = Number(grid.height);
  const unit = Number(grid.unit ?? 1);
  const originX = Number(grid.originX ?? 0);
  const originZ = Number(grid.originZ ?? 0);
  const cells = grid.cells;
  if (!width || !height || !cells) {
    throw new TypeError('Raw nav grid requires width, height, and cells');
  }
  const boxes = [];
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const code = Number(cells[z * width + x]);
      if (code <= 0) continue;
      const cx = originX + x * unit;
      const cz = originZ + z * unit;
      boxes.push(cx, cz, unit * 1.02, unit * 1.02, 0, code);
    }
  }
  return {
    boxes: new Float32Array(boxes),
    rect: [originX - unit, originZ - unit, originX + width * unit, originZ + height * unit],
    unit,
    ...(grid.seed ? { seed: grid.seed } : {}),
  };
}

/**
 * Normalize a `navGrid` argument into the `{ boxes, rect, unit }` survey consumed by
 * `@arcforge2/navigation` (`createDirectionsRouter`).
 */
export function resolveNavSurvey(navGrid) {
  if (!navGrid || typeof navGrid !== 'object') {
    throw new TypeError('auditReachability requires a navGrid descriptor');
  }
  if (navGrid.boxes && navGrid.rect && navGrid.unit) {
    return {
      boxes: navGrid.boxes instanceof Float32Array ? navGrid.boxes : new Float32Array(navGrid.boxes),
      rect: navGrid.rect,
      unit: Number(navGrid.unit),
      ...(navGrid.seed ? { seed: navGrid.seed } : {}),
    };
  }
  if (navGrid.bounds) {
    return buildSurveyFromWorld(navGrid);
  }
  if (navGrid.cells && navGrid.width && navGrid.height) {
    return gridToSurvey(navGrid);
  }
  throw new TypeError(
    'navGrid must provide either { boxes, rect, unit }, world { bounds, ... }, or grid { width, height, cells }',
  );
}

/**
 * Audit walkability and interior door reachability via real `route.wasm` A* routing.
 *
 * @param {object} navGrid - survey, world descriptor, or cell grid
 * @param {Array<object>} [queries] - list of `{ id?, from: {x,z}, to: {x,z}, mode?, maxGap?, maxLength?, expectReachable? }`
 * @param {object} [options] - `{ wasmBytes?, seed?, seeds?, pruneComponents?, snapRadius?, doors? }`
 */
export async function auditReachability(navGrid, queries = [], options = {}) {
  const t0 = performance.now();
  const survey = resolveNavSurvey(navGrid);
  const wasmBytes = options.wasmBytes ?? loadRouteWasmBytes();
  const defaultMaxGap = Number(options.maxGap ?? 2.0);
  const defaultMode = String(options.mode ?? 'free');

  const router = await createDirectionsRouter({
    wasmBytes,
    survey,
    seed: options.seed ?? survey.seed ?? null,
    seeds: options.seeds,
    pruneComponents: options.pruneComponents ?? false,
    snapRadius: options.snapRadius ?? 40,
  });

  const results = [];
  const issues = [];

  try {
    // Expand explicit queries + optional door exterior->interior checks
    const allQueries = [...(Array.isArray(queries) ? queries : [])];
    const doors = Array.isArray(options.doors)
      ? options.doors
      : Array.isArray(navGrid.doors)
        ? navGrid.doors
        : [];
    for (let i = 0; i < doors.length; i++) {
      const door = doors[i];
      if (!door.outside || !door.inside) continue;
      allQueries.push({
        id: `door:${door.id ?? i}`,
        kind: 'door-interior',
        from: door.outside,
        to: door.inside,
        mode: door.mode ?? 'free',
        maxGap: door.maxGap ?? 1.2,
        expectReachable: door.expectReachable !== false,
      });
    }

    for (let i = 0; i < allQueries.length; i++) {
      const q = allQueries[i];
      const qId = String(q.id ?? `query_${i}`);
      const mode = String(q.mode ?? defaultMode);
      const maxGap = Number(q.maxGap ?? defaultMaxGap);
      const expectReachable = q.expectReachable !== false;

      const fromSurface = router.at(q.from.x, q.from.z);
      const toSurface = router.at(q.to.x, q.to.z);

      // Direct cell check avoids silent snapping across blocked walls
      const route = fromSurface > 0 && toSurface > 0
        ? router.solve(q.from, q.to, mode)
        : null;

      const snappedRoute = route ?? (q.allowSnap ? router.solve(q.from, q.to, mode) : null);
      const reachable = Boolean(
        snappedRoute &&
        snappedRoute.startGap <= maxGap &&
        snappedRoute.endGap <= maxGap &&
        (q.maxLength === undefined || snappedRoute.length <= Number(q.maxLength)),
      );

      const passed = expectReachable ? reachable : !reachable;
      const entry = {
        id: qId,
        kind: q.kind ?? 'route',
        mode,
        from: q.from,
        to: q.to,
        fromSurface,
        toSurface,
        expectReachable,
        reachable,
        passed,
        length: snappedRoute ? round(snappedRoute.length) : null,
        startGap: snappedRoute ? round(snappedRoute.startGap) : null,
        endGap: snappedRoute ? round(snappedRoute.endGap) : null,
        visits: snappedRoute ? snappedRoute.visits : 0,
        cells: snappedRoute ? snappedRoute.cells : 0,
        waypoints: snappedRoute ? snappedRoute.points.length : 0,
      };
      results.push(entry);

      if (!passed) {
        issues.push({
          code: expectReachable ? 'QA_NAV_UNREACHABLE' : 'QA_NAV_UNEXPECTED_ROUTE',
          path: `queries/${qId}`,
          message: expectReachable
            ? `Target (${q.to.x}, ${q.to.z}) unreachable from (${q.from.x}, ${q.from.z}) in mode "${mode}" (fromSurface=${fromSurface}, toSurface=${toSurface})`
            : `Expected (${q.to.x}, ${q.to.z}) to be unreachable from (${q.from.x}, ${q.from.z}), but found route length ${entry.length}m`,
          severity: 'error',
          data: entry,
        });
      }
    }
  } finally {
    router.dispose();
  }

  const reachableCount = results.filter((r) => r.reachable).length;
  const passedCount = results.filter((r) => r.passed).length;
  const ok = issues.length === 0;

  return {
    ok,
    status: ok ? 'pass' : 'fail',
    durationMs: round(performance.now() - t0, 3),
    engine: 'route.wasm',
    grid: {
      width: router.stats.w,
      height: router.stats.h,
      openCells: router.stats.nOpen,
      walls: router.stats.walls,
      wasmBytes: router.stats.bytes,
      unit: survey.unit,
      surfaceClasses: SURFACE_CLASS,
    },
    results,
    metrics: {
      queriesChecked: results.length,
      reachableCount,
      passedCount,
      failedCount: results.length - passedCount,
      openCells: router.stats.nOpen,
      reachabilityRatio: round(results.length > 0 ? passedCount / results.length : 1, 4),
    },
    issues,
  };
}
