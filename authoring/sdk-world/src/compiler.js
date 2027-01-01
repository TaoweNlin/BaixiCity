import fs from 'node:fs';
import {
  BuildDag,
  applyRegenWithLocks,
  assertValid,
  compileDesignIntent,
  createSeededRng,
  sha256Hex,
  stableId,
} from '@arcforge2/sdk-core';
import { SURFACE_CLASS, buildSurveyFromWorld, createDirectionsRouter } from '@arcforge2/navigation';
import { JsGeometryKernel, polygonBounds, polygonCentroid } from './geometry-kernel.js';
import { encodeColbin, encodeNavbin, loadRouteWasmBytes } from './binaries.js';

export const WORLD_SCHEMA = JSON.parse(
  fs.readFileSync(new URL('../schemas/world.schema.json', import.meta.url), 'utf8'),
);
export const CHUNK_MANIFEST_SCHEMA = JSON.parse(
  fs.readFileSync(new URL('../schemas/chunk-manifest.schema.json', import.meta.url), 'utf8'),
);

function round3(n) {
  const v = Math.round(n * 1000) / 1000;
  return Object.is(v, -0) ? 0 : v;
}

/**
 * Compute terrain elevation at (x, z) using world terrain parameters.
 * @param {any} terrain
 * @param {number} x
 * @param {number} z
 */
export function sampleTerrainHeight(terrain, x, z) {
  const base = terrain?.baseElevation ?? 0;
  const sx = terrain?.slopeX ?? 0;
  const sz = terrain?.slopeZ ?? 0;
  return round3(base + x * sx + z * sz);
}

/**
 * Deterministically generate a complete commercial/mixed district world document
 * from a DesignIntent (or minimal spec) with roads, sidewalks, plaza, parcels,
 * buildings (including walk-in shops with doors, thresholds, and interior anchors),
 * ecology scatter, traffic lanes, and pedestrian paths.
 *
 * @param {any} inputIntent
 * @param {{ kernel?: JsGeometryKernel }} [opts]
 */
export function generateDistrictFromIntent(inputIntent, opts = {}) {
  const kernel = opts.kernel ?? new JsGeometryKernel();
  const intent = inputIntent?.version === '2.0' && inputIntent?.title
    ? compileDesignIntent(inputIntent)
    : compileDesignIntent({
        version: '2.0',
        title: inputIntent?.title ?? 'Generated District',
        projectId: inputIntent?.id ?? 'generated-district',
        seed: inputIntent?.seed ?? 1001,
        districts: inputIntent?.districts ?? [{ id: 'main', purpose: 'commercial', targetShops: 3, walkInShops: 1, hasPlaza: true }],
      });

  const rng = createSeededRng(intent.seed);
  const maxW = intent.constraints.maxFootprintM[0] ?? 120;
  const maxD = intent.constraints.maxFootprintM[1] ?? 100;
  const halfW = round3(Math.max(40, Math.min(180, maxW * 0.5)));
  const halfD = round3(Math.max(36, Math.min(160, maxD * 0.5)));

  const terrain = {
    baseElevation: 0,
    slopeX: 0,
    slopeZ: 0,
    tileSize: 32,
    cutouts: [],
  };

  const primary = intent.districts[0] ?? {
    id: 'main',
    name: 'Main Block',
    purpose: 'commercial',
    style: intent.style,
    targetShops: 3,
    walkInShops: 1,
    targetBuildings: 4,
    hasPlaza: true,
  };

  const roadZ = 10;
  const roadWidth = 9;
  const walkWidth = 3.5;
  const roads = [
    {
      id: 'road_main_ew',
      name: 'Main Street',
      kind: 'collector',
      width: roadWidth,
      walkWidth,
      carriageRatio: 0.65,
      lanes: 2,
      speedLimit: 30,
      points: [[-halfW + 6, roadZ], [halfW - 6, roadZ]],
      crosswalks: [
        { x: -16, z: roadZ, w: 3, d: roadWidth + 1.5, yaw: 0 },
        { x: 18, z: roadZ, w: 3, d: roadWidth + 1.5, yaw: 0 },
      ],
    },
    {
      id: 'road_cross_ns',
      name: 'Market Avenue',
      kind: 'local',
      width: 7,
      walkWidth: 2.5,
      carriageRatio: 0.6,
      lanes: 2,
      speedLimit: 25,
      points: [[24, -halfD + 6], [24, halfD - 6]],
      crosswalks: [],
    },
  ];

  const districtOutline = [
    [-halfW + 8, -halfD + 8],
    [20, -halfD + 8],
    [20, roadZ - roadWidth * 0.5 - walkWidth],
    [-halfW + 8, roadZ - roadWidth * 0.5 - walkWidth],
  ];

  const districts = [
    {
      id: primary.id,
      name: primary.name ?? primary.id,
      purpose: primary.purpose,
      style: primary.style ?? intent.style,
      outline: kernel.ensureWinding(districtOutline, true),
      hasPlaza: Boolean(primary.hasPlaza),
    },
  ];

  const shopCount = Math.max(1, primary.targetShops || 3);
  const walkInCount = Math.max(1, Math.min(shopCount, primary.walkInShops || 1));
  const rowZFront = roadZ - roadWidth * 0.5 - walkWidth - 2.0; // Facing street (+Z)
  const rowZBack = rowZFront - 12;
  const shopWidth = 10;
  const shopGap = 2.6;
  const startX = -Math.min(28, (shopCount * (shopWidth + shopGap)) * 0.5);

  const parcels = [];
  const buildings = [];
  const interactions = [];
  const uses = ['cafe', 'bakery', 'bookshop', 'shop', 'gallery'];

  for (let i = 0; i < shopCount; i++) {
    const x0 = round3(startX + i * (shopWidth + shopGap));
    const x1 = round3(x0 + shopWidth);
    const parcelOutline = kernel.ensureWinding([
      [x0 - 0.6, rowZBack - 1.0],
      [x1 + 0.6, rowZBack - 1.0],
      [x1 + 0.6, rowZFront + 0.8],
      [x0 - 0.6, rowZFront + 0.8],
    ], true);
    const pId = `parcel_${primary.id}_${i + 1}`;
    parcels.push({
      id: pId,
      districtId: primary.id,
      use: uses[i % uses.length],
      outline: parcelOutline,
      setback: 0.4,
    });

    const isWalkIn = i < walkInCount;
    const use = uses[i % uses.length];
    const bId = `shop_${i + 1}`;
    const bOutline = kernel.ensureWinding([
      [x0, rowZBack],
      [x1, rowZBack],
      [x1, rowZFront],
      [x0, rowZFront],
    ], true);
    // In CCW order above:
    // edge 0: back wall (rowZBack), edge 1: right wall, edge 2: front wall (rowZFront, facing +Z), edge 3: left wall
    // Check orientation dynamically to ensure front door faces +Z (toward Main Street)
    let frontEdge = 2;
    let bestZ = -Infinity;
    for (let e = 0; e < bOutline.length; e++) {
      const midZ = (bOutline[e][1] + bOutline[(e + 1) % bOutline.length][1]) * 0.5;
      if (midZ > bestZ) {
        bestZ = midZ;
        frontEdge = e;
      }
    }

    const floors = isWalkIn ? 1 : rng.int(2, 3);
    const floorHeight = isWalkIn ? 3.8 : 3.4;
    const doorId = `door_${bId}_main`;
    const doors = isWalkIn
      ? [{ id: doorId, edgeIndex: frontEdge, offset: 0.5, width: 2.4, height: 2.6, kind: 'double' }]
      : [{ id: doorId, edgeIndex: frontEdge, offset: 0.5, width: 1.6, height: 2.4, kind: 'main' }];

    const midX = round3((x0 + x1) * 0.5);
    const thresholds = [
      { id: `thr_${bId}`, x: midX, z: round3(rowZFront + 0.6), w: 2.8, d: 2.2, yaw: 0 },
    ];

    buildings.push({
      id: bId,
      name: `${use[0].toUpperCase()}${use.slice(1)} ${i + 1}`,
      districtId: primary.id,
      parcelId: pId,
      use,
      roof: 'flat',
      floors,
      floorHeight,
      baseElevation: sampleTerrainHeight(terrain, midX, (rowZBack + rowZFront) * 0.5),
      outline: bOutline,
      walkIn: isWalkIn,
      wallThickness: 0.25,
      palette: {
        wall: isWalkIn ? '#e8dfd1' : '#d8dde2',
        trim: isWalkIn ? '#3d4f5f' : '#4b5563',
        awning: isWalkIn ? '#b45309' : '#1d4ed8',
      },
      doors,
      thresholds,
      ...(isWalkIn
        ? {
            interior: {
              floorHeight: 0,
              ceilingHeight: floorHeight - 0.2,
              fixtures: [
                { id: `counter_${bId}`, kind: 'counter', x: midX, z: round3(rowZBack + 3.0), w: 4.0, d: 1.0 },
                { id: `seat_${bId}_1`, kind: 'seat', x: round3(x0 + 2.2), z: round3(rowZFront - 3.5), w: 0.9, d: 0.9 },
              ],
            },
          }
        : {}),
    });

    interactions.push({
      id: `int_${doorId}`,
      kind: 'door',
      label: `${use} entrance`,
      buildingId: bId,
      x: midX,
      y: 1.1,
      z: round3(rowZFront + 0.9),
      yaw: 0,
      radius: 1.8,
      prompt: isWalkIn ? `Enter ${use}` : `Inspect ${use}`,
    });

    if (isWalkIn) {
      interactions.push({
        id: `int_counter_${bId}`,
        kind: 'counter',
        label: `${use} counter`,
        buildingId: bId,
        x: midX,
        y: 1.0,
        z: round3(rowZBack + 3.8),
        yaw: Math.PI,
        radius: 1.8,
        prompt: `Order at ${use}`,
      });
    }
  }

  const plazas = primary.hasPlaza
    ? [
        {
          id: `plaza_${primary.id}_corner`,
          name: 'Corner Plaza',
          districtId: primary.id,
          outline: kernel.ensureWinding([
            [round3(startX - 10), round3(rowZFront - 10)],
            [round3(startX - 1.5), round3(rowZFront - 10)],
            [round3(startX - 1.5), round3(rowZFront + 0.5)],
            [round3(startX - 10), round3(rowZFront + 0.5)],
          ], true),
        },
      ]
    : [];

  if (plazas.length > 0) {
    const pc = polygonCentroid(plazas[0].outline);
    interactions.push({
      id: `int_bench_plaza`,
      kind: 'seat',
      label: 'Plaza Bench',
      x: round3(pc[0]),
      y: 0.45,
      z: round3(pc[1]),
      yaw: 0,
      radius: 1.4,
      prompt: 'Rest on bench',
    });
  }

  // Ecology scatter with clearance outside buildings & roads
  const ecology = [];
  const treeXs = [startX - 6, startX - 6, startX + shopCount * (shopWidth + shopGap) + 1.5];
  const treeZs = [rowZFront - 2.5, rowZFront - 7.5, rowZFront - 2.0];
  for (let i = 0; i < treeXs.length; i++) {
    const tx = round3(treeXs[i]);
    const tz = round3(treeZs[i]);
    const insideAny = buildings.some((b) => kernel.pointInPolygon([tx, tz], b.outline));
    if (!insideAny) {
      ecology.push({
        id: stableId('eco', `tree_${i}_${tx}_${tz}`, intent.seed),
        kind: 'tree',
        x: tx,
        z: tz,
        radius: 1.6,
        scale: round3(0.9 + rng.next() * 0.3),
        yaw: round3(rng.range(0, Math.PI * 2)),
      });
    }
  }

  // Traffic lanes derived from road centerlines
  const trafficLanes = compileTrafficLanes({ roads });

  // Pedestrian paths connecting sidewalk -> plaza -> shop thresholds
  const pedestrianPaths = [
    {
      id: 'ped_main_north_sidewalk',
      kind: 'sidewalk',
      width: 2.6,
      points: [[-halfW + 8, round3(roadZ - roadWidth * 0.5 - 1.75)], [20, round3(roadZ - roadWidth * 0.5 - 1.75)]],
    },
    {
      id: 'ped_main_south_sidewalk',
      kind: 'sidewalk',
      width: 2.6,
      points: [[-halfW + 8, round3(roadZ + roadWidth * 0.5 + 1.75)], [20, round3(roadZ + roadWidth * 0.5 + 1.75)]],
    },
  ];
  const walkInShop = buildings.find((b) => b.walkIn);
  if (walkInShop) {
    const c = polygonCentroid(walkInShop.outline);
    pedestrianPaths.push({
      id: `ped_entry_${walkInShop.id}`,
      kind: 'interior',
      width: 1.8,
      points: [
        [round3(c[0]), round3(roadZ - roadWidth * 0.5 - 1.75)],
        [round3(c[0]), round3(rowZFront + 0.5)],
        [round3(c[0]), round3(c[1])],
      ],
    });
  }

  const world = {
    version: '2.0',
    id: intent.projectId,
    title: intent.title,
    seed: intent.seed,
    bounds: { minX: -halfW, minZ: -halfD, maxX: halfW, maxZ: halfD },
    terrain,
    districts,
    roads,
    parcels,
    buildings,
    plazas,
    ecology,
    trafficLanes,
    pedestrianPaths,
    interactions,
    nav: {
      unit: 0.625,
      seed: { x: 0, z: round3(roadZ - roadWidth * 0.5 - 1.75) },
    },
    streaming: {
      sectorSize: 48,
      lodDistances: [45, 110, 240],
    },
    locks: intent.locks ?? [],
    overrides: [],
  };

  return assertValid(world, WORLD_SCHEMA, 'generated-world');
}

/**
 * Normalize and validate a world project document (or generate from DesignIntent if `intent` supplied).
 * @param {any} spec
 */
export function createWorldProject(spec) {
  if (spec?.intent) {
    return generateDistrictFromIntent(spec.intent, { kernel: spec.kernel });
  }
  const world = structuredClone(spec);
  if (!world.version) world.version = '2.0';
  if (!world.terrain) world.terrain = { baseElevation: 0, slopeX: 0, slopeZ: 0, tileSize: 32, cutouts: [] };
  if (!world.districts) world.districts = [];
  if (!world.roads) world.roads = [];
  if (!world.parcels) world.parcels = [];
  if (!world.buildings) world.buildings = [];
  if (!world.plazas) world.plazas = [];
  if (!world.ecology) world.ecology = [];
  if (!world.trafficLanes) world.trafficLanes = compileTrafficLanes(world);
  if (!world.pedestrianPaths) world.pedestrianPaths = [];
  if (!world.interactions) world.interactions = [];
  if (!world.locks) world.locks = [];
  if (!world.overrides) world.overrides = [];
  return assertValid(world, WORLD_SCHEMA, 'world');
}

/**
 * Compile opposing traffic lanes from world road centerlines.
 * @param {any} world
 */
export function compileTrafficLanes(world) {
  const lanes = [];
  for (const r of world.roads ?? []) {
    const laneCount = r.lanes ?? 2;
    if (laneCount <= 0 || !Array.isArray(r.points) || r.points.length < 2) continue;
    const laneW = round3((r.width * (r.carriageRatio ?? 0.65)) / laneCount);
    const offset = laneW * 0.5;
    const makeLine = (sign) => r.points.map((pt, i) => {
      const prev = r.points[Math.max(0, i - 1)];
      const next = r.points[Math.min(r.points.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      return [round3(pt[0] + nx * offset * sign), round3(pt[1] + nz * offset * sign)];
    });
    lanes.push({
      id: `${r.id}_lane_fwd`,
      roadId: r.id,
      direction: 'forward',
      width: laneW,
      speedLimit: r.speedLimit ?? 30,
      points: makeLine(1),
    });
    if (laneCount >= 2) {
      lanes.push({
        id: `${r.id}_lane_bwd`,
        roadId: r.id,
        direction: 'backward',
        width: laneW,
        speedLimit: r.speedLimit ?? 30,
        points: makeLine(-1).reverse(),
      });
    }
  }
  return lanes;
}

/**
 * Partition world entities into spatial streaming sectors with LOD bands & blend padding
 * (generalized from `pipeline/sectors.js` — zero domain regexes).
 * @param {any} world
 * @param {{ sectorSize?: number; lodDistances?: [number, number, number] }} [opts]
 */
export function partitionStreamingSectors(world, opts = {}) {
  const sectorSize = opts.sectorSize ?? world.streaming?.sectorSize ?? 48;
  const lodDistances = opts.lodDistances ?? world.streaming?.lodDistances ?? [45, 110, 240];
  const { minX, minZ, maxX, maxZ } = world.bounds;
  const bucket = new Map();

  const addToSector = (id, x, z, radius = 0, payloadHash = '') => {
    const sx = Math.floor((x - minX) / sectorSize);
    const sz = Math.floor((z - minZ) / sectorSize);
    const key = `${sx}_${sz}`;
    if (!bucket.has(key)) {
      const bx0 = minX + sx * sectorSize;
      const bz0 = minZ + sz * sectorSize;
      const bx1 = Math.min(maxX, bx0 + sectorSize);
      const bz1 = Math.min(maxZ, bz0 + sectorSize);
      bucket.set(key, {
        id: `sec_${sx}_${sz}`,
        sx,
        sz,
        bounds: { minX: round3(bx0), minZ: round3(bz0), maxX: round3(bx1), maxZ: round3(bz1) },
        entities: [],
        entityHashes: [],
        maxRadius: radius,
      });
    }
    const sec = bucket.get(key);
    sec.entities.push(id);
    if (payloadHash) sec.entityHashes.push(payloadHash);
    if (radius > sec.maxRadius) sec.maxRadius = radius;
  };

  for (const b of world.buildings ?? []) {
    const c = polygonCentroid(b.outline);
    const bb = polygonBounds(b.outline);
    addToSector(b.id, c[0], c[1], Math.hypot(bb.w, bb.d, b.floors * b.floorHeight) * 0.5, sha256Hex(b));
  }
  for (const e of world.ecology ?? []) {
    addToSector(e.id, e.x, e.z, e.radius ?? 2, sha256Hex(e));
  }
  for (const p of world.plazas ?? []) {
    const c = polygonCentroid(p.outline);
    const bb = polygonBounds(p.outline);
    addToSector(p.id, c[0], c[1], Math.hypot(bb.w, bb.d) * 0.5, sha256Hex(p));
  }

  const sectors = [...bucket.values()]
    .sort((a, b) => (a.sx - b.sx) || (a.sz - b.sz))
    .map((sec) => {
      const cx = round3((sec.bounds.minX + sec.bounds.maxX) * 0.5);
      const cz = round3((sec.bounds.minZ + sec.bounds.maxZ) * 0.5);
      const diag = Math.hypot(sec.bounds.maxX - sec.bounds.minX, sec.bounds.maxZ - sec.bounds.minZ) * 0.5;
      const radius = round3(Math.max(diag, sec.maxRadius));
      const blendPad = round3(Math.max(6, Math.min(32, sectorSize * 0.25)));
      sec.entities.sort();
      sec.entityHashes.sort();
      return {
        id: sec.id,
        cx,
        cz,
        bounds: sec.bounds,
        radius,
        blendPad,
        entities: sec.entities,
        lods: [
          { level: 0, minDist: 0, maxDist: lodDistances[0], detail: 'high' },
          { level: 1, minDist: lodDistances[0], maxDist: lodDistances[1], detail: 'mid' },
          { level: 2, minDist: lodDistances[1], maxDist: lodDistances[2], detail: 'far' },
        ],
        hash: sha256Hex({ id: sec.id, entities: sec.entities, hashes: sec.entityHashes }),
      };
    });

  return {
    sectorSize,
    lodDistances,
    sectors,
  };
}

/**
 * Compile world collision shells (solid scanline slicing + walk-in doorway wall slicing)
 * and pack into deterministic `.colbin`.
 * @param {any} world
 * @param {JsGeometryKernel} [kernel]
 */
export function compileCollision(world, kernel = new JsGeometryKernel()) {
  const groundAt = (x, z) => sampleTerrainHeight(world.terrain, x, z);
  const shells = [];
  const boxes = [];

  for (const b of world.buildings ?? []) {
    const shell = kernel.sliceBuildingShell(b, groundAt);
    shells.push(shell);
    for (const box of shell.boxes) boxes.push(box);
  }

  const colbin = encodeColbin(boxes);
  return {
    shells,
    boxes,
    colbinBytes: colbin.bytes,
    colbinSha256: colbin.sha256,
    stats: {
      buildings: shells.length,
      walkInBuildings: shells.filter((s) => s.walkIn).length,
      doorOpenings: shells.reduce((acc, s) => acc + s.openings.length, 0),
      boxCount: boxes.length,
      byteLength: colbin.bytes.byteLength,
    },
  };
}

/**
 * Compile navigation survey via `@arcforge2/navigation`, encode `.navbin`,
 * and optionally verify reachability using `route.wasm`.
 *
 * @param {any} world
 * @param {{ boxes: any[]; shells?: any[] }} collision
 * @param {{ verifyRoutes?: boolean; wasmBytes?: Uint8Array }} [opts]
 */
export async function compileNavigation(world, collision, opts = {}) {
  const zones = [];
  for (const p of world.plazas ?? []) {
    const bb = polygonBounds(p.outline);
    zones.push({ x: bb.cx, z: bb.cz, w: bb.w, d: bb.d, yaw: 0, surface: SURFACE_CLASS.PLAZA });
  }
  for (const shell of collision.shells ?? []) {
    if (shell.walkIn && Array.isArray(shell.interiorFloor) && shell.interiorFloor.length >= 3) {
      const bb = polygonBounds(shell.interiorFloor);
      zones.push({ x: bb.cx, z: bb.cz, w: bb.w, d: bb.d, yaw: 0, surface: SURFACE_CLASS.PLAZA });
    }
  }

  const roads = (world.roads ?? []).map((r) => ({
    points: r.points.map(([x, z]) => ({ x, z })),
    width: r.width,
    walkWidth: r.walkWidth ?? 2.5,
    carriageRatio: r.carriageRatio ?? 0.65,
  }));

  const trails = (world.pedestrianPaths ?? []).map((p) => ({
    points: p.points.map(([x, z]) => ({ x, z })),
    width: p.width,
    surface: p.kind === 'interior' ? SURFACE_CLASS.PLAZA : SURFACE_CLASS.SIDEWALK,
  }));

  const cutouts = (world.terrain?.cutouts ?? []).map((c) => ({
    x: c.x, z: c.z, w: c.w, d: c.d, yaw: c.yaw ?? 0,
  }));

  const seed = world.nav?.seed ?? {
    x: (world.bounds.minX + world.bounds.maxX) * 0.5,
    z: (world.bounds.minZ + world.bounds.maxZ) * 0.5,
  };

  const survey = buildSurveyFromWorld({
    bounds: world.bounds,
    unit: world.nav?.unit ?? 0.625,
    baseSurface: SURFACE_CLASS.OPEN,
    zones,
    cutouts,
    roads,
    trails,
    crosswalks: (world.roads ?? []).flatMap((r) => (r.crosswalks ?? []).map((cw) => ({
      x: cw.x, z: cw.z, w: cw.w, d: cw.d, yaw: cw.yaw ?? 0, surface: SURFACE_CLASS.CROSSWALK,
    }))),
    obstacles: collision.boxes,
    floorAt: (x, z) => sampleTerrainHeight(world.terrain, x, z),
    obstacleMargin: (obs) => (obs.kind === 'wall' ? 0.15 : 0.4),
    seed,
  });

  const navbin = encodeNavbin(survey);
  const routeChecks = [];

  if (opts.verifyRoutes) {
    const wasmBytes = opts.wasmBytes ?? loadRouteWasmBytes();
    const router = await createDirectionsRouter({
      wasmBytes,
      survey,
      seed,
    });
    try {
      for (const b of world.buildings ?? []) {
        if (!b.walkIn) continue;
        const c = polygonCentroid(b.outline);
        const route = router.solve(seed, { x: c[0], z: c[1] }, 'free');
        routeChecks.push({
          buildingId: b.id,
          reachable: Boolean(route && route.points.length > 0),
          length: route?.length ?? null,
          startGap: route?.startGap ?? null,
          endGap: route?.endGap ?? null,
          pointsCount: route?.points.length ?? 0,
        });
      }
    } finally {
      router.dispose();
    }
  }

  return {
    survey,
    navbinBytes: navbin.bytes,
    navbinSha256: navbin.sha256,
    routeChecks,
    stats: {
      unit: survey.unit,
      boxCount: navbin.boxCount,
      byteLength: navbin.bytes.byteLength,
      routesVerified: routeChecks.length,
      allWalkInsReachable: routeChecks.every((r) => r.reachable),
    },
  };
}

/**
 * Build declarative bake task manifest with content-addressed hashes and dependencies.
 */
export function buildBakeManifest(world, sectorPack, hashes) {
  const bakeTasks = [
    {
      id: 'bake_collision',
      kind: 'collision-colbin',
      deps: [],
      inputHash: hashes.collision ?? sha256Hex(world.buildings),
      output: 'world.colbin',
      status: 'built',
    },
    {
      id: 'bake_navigation',
      kind: 'navigation-navbin',
      deps: ['bake_collision'],
      inputHash: hashes.navigation ?? sha256Hex({ roads: world.roads, buildings: world.buildings }),
      output: 'world.navbin',
      status: 'built',
    },
    ...sectorPack.sectors.map((s) => ({
      id: `bake_sector_${s.id}`,
      kind: 'sector-lod',
      sectorId: s.id,
      deps: ['bake_collision'],
      inputHash: s.hash,
      output: `sectors/${s.id}.chunk.json`,
      status: 'pending',
    })),
    {
      id: 'bake_light_probes',
      kind: 'irradiance-probes',
      deps: sectorPack.sectors.map((s) => `bake_sector_${s.id}`),
      inputHash: sha256Hex({ bounds: world.bounds, sectors: sectorPack.sectors.map((s) => s.hash) }),
      output: 'probes.manifest.json',
      status: 'pending',
    },
  ];

  const manifest = {
    version: '2.0',
    worldId: world.id,
    sectorSize: sectorPack.sectorSize,
    lodDistances: sectorPack.lodDistances,
    sectors: sectorPack.sectors,
    bakeTasks,
  };
  return assertValid(manifest, CHUNK_MANIFEST_SCHEMA, 'chunk-manifest');
}

/**
 * Create the incremental BuildDag for a world document.
 * @param {{ kernel?: JsGeometryKernel; dag?: BuildDag; verifyRoutes?: boolean }} [opts]
 */
export function createWorldBuildDag(opts = {}) {
  const kernel = opts.kernel ?? new JsGeometryKernel();
  const dag = opts.dag ?? new BuildDag();

  dag.addNode({
    id: 'terrain',
    inputs: ({ input }) => ({ bounds: input.bounds, terrain: input.terrain }),
    build: ({ input }) => ({
      bounds: input.bounds,
      baseElevation: input.terrain.baseElevation,
      tileSize: input.terrain.tileSize ?? 32,
      cutoutsCount: (input.terrain.cutouts ?? []).length,
    }),
  });

  dag.addNode({
    id: 'roads',
    deps: ['terrain'],
    inputs: ({ input }) => input.roads,
    build: ({ input }) => {
      const ribbons = (input.roads ?? []).map((r) => ({
        id: r.id,
        ...kernel.generateRoadRibbon(r.points, r.width, r.walkWidth ?? 2.5),
      }));
      return { count: ribbons.length, ribbons };
    },
  });

  dag.addNode({
    id: 'parcels',
    deps: ['roads'],
    inputs: ({ input }) => input.parcels,
    build: ({ input }) => ({
      count: (input.parcels ?? []).length,
      items: (input.parcels ?? []).map((p) => ({
        id: p.id,
        districtId: p.districtId,
        bounds: polygonBounds(p.outline),
      })),
    }),
  });

  dag.addNode({
    id: 'buildings',
    deps: ['parcels'],
    inputs: ({ input }) => input.buildings,
    build: ({ input }) => ({
      count: (input.buildings ?? []).length,
      walkInCount: (input.buildings ?? []).filter((b) => b.walkIn).length,
      ids: (input.buildings ?? []).map((b) => b.id),
    }),
  });

  dag.addNode({
    id: 'ecology',
    deps: ['terrain'],
    inputs: ({ input }) => input.ecology ?? [],
    build: ({ input }) => ({
      count: (input.ecology ?? []).length,
      items: structuredClone(input.ecology ?? []),
    }),
  });

  dag.addNode({
    id: 'traffic',
    deps: ['roads'],
    inputs: ({ input }) => ({ roads: input.roads, trafficLanes: input.trafficLanes ?? [] }),
    build: ({ input }) => {
      const lanes = input.trafficLanes?.length ? input.trafficLanes : compileTrafficLanes(input);
      return { count: lanes.length, lanes };
    },
  });

  dag.addNode({
    id: 'collision',
    deps: ['buildings'],
    inputs: ({ input }) => ({ terrain: input.terrain, buildings: input.buildings }),
    build: ({ input }) => {
      const col = compileCollision(input, kernel);
      return {
        shells: col.shells,
        boxes: col.boxes,
        colbinSha256: col.colbinSha256,
        stats: col.stats,
        // Store base64 in DAG output so JSON cache manifests stay serializable
        colbinBase64: Buffer.from(col.colbinBytes).toString('base64'),
      };
    },
  });

  dag.addNode({
    id: 'navigation',
    deps: ['collision', 'roads'],
    inputs: ({ input }) => ({
      bounds: input.bounds,
      terrain: input.terrain,
      roads: input.roads,
      plazas: input.plazas ?? [],
      pedestrianPaths: input.pedestrianPaths ?? [],
      nav: input.nav ?? {},
      verifyRoutes: Boolean(opts.verifyRoutes),
    }),
    build: async ({ input, depOutputs }) => {
      const nav = await compileNavigation(input, depOutputs.collision, {
        verifyRoutes: Boolean(opts.verifyRoutes),
      });
      return {
        navbinSha256: nav.navbinSha256,
        stats: nav.stats,
        routeChecks: nav.routeChecks,
        navbinBase64: Buffer.from(nav.navbinBytes).toString('base64'),
      };
    },
  });

  dag.addNode({
    id: 'sectors',
    deps: ['buildings', 'ecology'],
    inputs: ({ input }) => ({
      bounds: input.bounds,
      streaming: input.streaming ?? {},
      buildings: input.buildings,
      ecology: input.ecology ?? [],
      plazas: input.plazas ?? [],
    }),
    build: ({ input }) => partitionStreamingSectors(input),
  });

  dag.addNode({
    id: 'bakeManifest',
    deps: ['collision', 'navigation', 'sectors'],
    inputs: ({ input }) => ({ id: input.id, bounds: input.bounds }),
    build: ({ input, depOutputs }) => buildBakeManifest(input, depOutputs.sectors, {
      collision: depOutputs.collision.colbinSha256,
      navigation: depOutputs.navigation.navbinSha256,
    }),
  });

  return dag;
}

/**
 * Compile a world document incrementally via `BuildDag`.
 * @param {any} world
 * @param {{ kernel?: JsGeometryKernel; dag?: BuildDag; verifyRoutes?: boolean; force?: boolean }} [opts]
 */
export async function compileWorld(world, opts = {}) {
  assertValid(world, WORLD_SCHEMA, 'world');
  const dag = opts.dag ?? createWorldBuildDag({ kernel: opts.kernel, verifyRoutes: opts.verifyRoutes });
  const run = await dag.run(world, { force: opts.force });
  const colOut = run.outputs.collision;
  const navOut = run.outputs.navigation;
  return {
    worldId: world.id,
    rebuilt: run.rebuilt,
    skipped: run.skipped,
    hashes: run.hashes,
    dag,
    collision: {
      shells: colOut.shells,
      boxes: colOut.boxes,
      stats: colOut.stats,
      sha256: colOut.colbinSha256,
      bytes: new Uint8Array(Buffer.from(colOut.colbinBase64, 'base64')),
    },
    navigation: {
      stats: navOut.stats,
      routeChecks: navOut.routeChecks,
      sha256: navOut.navbinSha256,
      bytes: new Uint8Array(Buffer.from(navOut.navbinBase64, 'base64')),
    },
    roads: run.outputs.roads,
    traffic: run.outputs.traffic,
    ecology: run.outputs.ecology,
    manifest: run.outputs.bakeManifest,
  };
}

/**
 * Partially regenerate a world while STRICTLY protecting `locks[]` and replaying `overrides`.
 * @param {any} baseWorld
 * @param {any} nextWorld
 */
export function regenerateWorld(baseWorld, nextWorld) {
  assertValid(baseWorld, WORLD_SCHEMA, 'base-world');
  assertValid(nextWorld, WORLD_SCHEMA, 'next-world');
  const merged = applyRegenWithLocks(baseWorld, nextWorld, baseWorld.locks, baseWorld.overrides);
  assertValid(merged.doc, WORLD_SCHEMA, 'regenerated-world');
  return merged;
}

/**
 * Query entities inside a world document by kind, id, districtId, walkIn, or locked status.
 * @param {any} world
 * @param {{ kind?: string; id?: string; districtId?: string; walkIn?: boolean; locked?: boolean }} [filter]
 */
export function queryWorld(world, filter = {}) {
  const kinds = filter.kind ? [filter.kind] : ['districts', 'roads', 'parcels', 'buildings', 'plazas', 'ecology', 'trafficLanes', 'pedestrianPaths', 'interactions'];
  const lockedIds = new Set((world.locks ?? []).filter((l) => l.targetId).map((l) => l.targetId));
  const results = [];

  for (const k of kinds) {
    const arr = Array.isArray(world[k]) ? world[k] : [];
    for (const item of arr) {
      if (filter.id && item.id !== filter.id) continue;
      if (filter.districtId && item.districtId !== filter.districtId && item.id !== filter.districtId) continue;
      if (filter.walkIn !== undefined && Boolean(item.walkIn) !== Boolean(filter.walkIn)) continue;
      const isLocked = lockedIds.has(item.id);
      if (filter.locked !== undefined && isLocked !== Boolean(filter.locked)) continue;
      results.push({ kind: k, locked: isLocked, item });
    }
  }
  return results;
}
