// Pure-JS deterministic parametric model recipe generators.
// Generalized from shopfront/doorway/threshold/rooftop/prop/outfit patterns.
// Zero Three.js dependency, zero WebGL, zero project-specific hardcoded names.

import { createSeededRng } from '@arcforge2/sdk-core';

export const DOORWAY_METRICS = Object.freeze({
  jamb: 0.312,
  facing: 0.094,
  recess: 1.12,
  overlap: 0.0475,
  minClearWidth: 1.45,
  minClearHeight: 2.35,
});

export const ROOFTOP_UNIT_DIMENSIONS = Object.freeze({
  skylight: [6.4, 4.2, 1.6],
  lift: [3.8, 3.2, 2.9],
  waterTank: [2.6, 2.6, 3.6],
  vents: [2.5, 1.8, 1.1],
  solarPanel: [3.2, 2.1, 0.9],
  planter: [3.6, 1.0, 0.8],
  mast: [1.1, 1.1, 3.6],
});

const STREET_PROP_SIZES = Object.freeze({
  lamp: { size: [0.36, 4.6, 0.36], shape: 'capsule', radius: 0.18, height: 4.6 },
  bench: { size: [1.8, 0.82, 0.58], shape: 'obb' },
  planter: { size: [1.2, 0.72, 1.2], shape: 'obb' },
  bollard: { size: [0.22, 0.92, 0.22], shape: 'capsule', radius: 0.11, height: 0.92 },
  kiosk: { size: [2.6, 2.8, 1.8], shape: 'obb' },
  signpost: { size: [0.65, 2.75, 0.24], shape: 'obb' },
  bin: { size: [0.46, 0.95, 0.46], shape: 'obb' },
  rack: { size: [1.6, 0.88, 0.42], shape: 'obb' },
});

function round(v, digits = 4) {
  const s = 10 ** digits;
  return Math.round((Number.isFinite(v) ? v : 0) * s) / s;
}

function makeBoxPart(id, center, size, materialSlot, yaw = 0) {
  return {
    id,
    kind: 'box',
    center: [round(center[0]), round(center[1]), round(center[2])],
    size: [round(Math.max(0.001, size[0])), round(Math.max(0.001, size[1])), round(Math.max(0.001, size[2]))],
    yaw: round(yaw),
    materialSlot,
    vertices: 24,
    triangles: 12,
  };
}

function makeCylinderPart(id, center, radius, height, materialSlot, segments = 12) {
  const seg = Math.max(6, Math.min(32, segments | 0));
  return {
    id,
    kind: 'cylinder',
    center: [round(center[0]), round(center[1]), round(center[2])],
    radius: round(Math.max(0.001, radius)),
    height: round(Math.max(0.001, height)),
    segments: seg,
    materialSlot,
    vertices: seg * 4 + 2,
    triangles: seg * 4,
  };
}

/**
 * Compute doorway aperture half-width from total facade opening width.
 */
export function computeDoorwayAperture(openingWidth, metrics = DOORWAY_METRICS) {
  const half = Math.max(0, openingWidth * 0.5 - metrics.jamb);
  return {
    halfWidth: round(half),
    clearWidth: round(half * 2),
    effectiveHalf: round(Math.max(0, half - metrics.overlap)),
    jamb: metrics.jamb,
    facing: metrics.facing,
    recess: metrics.recess,
  };
}

/**
 * Generate a doorway frame recipe with matching solid jamb colliders and open aperture.
 */
export function buildDoorwayRecipe(options = {}, seed = 1) {
  const width = Math.max(DOORWAY_METRICS.minClearWidth + DOORWAY_METRICS.jamb * 2, Number(options.width ?? 2.2));
  const height = Math.max(DOORWAY_METRICS.minClearHeight, Number(options.height ?? 2.65));
  const depth = Math.max(0.18, Number(options.depth ?? 0.32));
  const wallSpan = Math.max(width, Number(options.wallSpan ?? width));
  const wallHeight = Math.max(height + 0.35, Number(options.wallHeight ?? 3.6));
  const ap = computeDoorwayAperture(width);

  const parts = [];
  const colliders = [];
  const sideW = Math.max(0, (wallSpan - ap.clearWidth) * 0.5);

  if (sideW > 0.02) {
    const cx = ap.halfWidth + sideW * 0.5;
    parts.push(makeBoxPart('jamb.left', [-cx, wallHeight * 0.5, 0], [sideW, wallHeight, depth], 'wall'));
    parts.push(makeBoxPart('jamb.right', [cx, wallHeight * 0.5, 0], [sideW, wallHeight, depth], 'wall'));
    colliders.push({ id: 'col.jamb.left', shape: 'obb', center: [-round(cx), round(wallHeight * 0.5), 0], size: [round(sideW), round(wallHeight), round(depth)], yaw: 0, layer: 'solid' });
    colliders.push({ id: 'col.jamb.right', shape: 'obb', center: [round(cx), round(wallHeight * 0.5), 0], size: [round(sideW), round(wallHeight), round(depth)], yaw: 0, layer: 'solid' });
  }

  const lintelH = Math.max(0.25, wallHeight - height);
  parts.push(makeBoxPart('lintel', [0, height + lintelH * 0.5, 0], [ap.clearWidth, lintelH, depth], 'trim'));
  parts.push(makeBoxPart('threshold', [0, 0.02, 0], [ap.clearWidth + 0.12, 0.04, depth + 0.18], 'stone'));
  colliders.push({ id: 'col.lintel', shape: 'obb', center: [0, round(height + lintelH * 0.5), 0], size: [round(ap.clearWidth), round(lintelH), round(depth)], yaw: 0, layer: 'solid' });
  colliders.push({ id: 'col.doorway.portal', shape: 'obb', center: [0, round(height * 0.5), 0], size: [round(ap.clearWidth), round(height), round(depth + 0.25)], yaw: 0, layer: 'doorway', trigger: true });

  const sockets = [
    { id: 'door.frame', kind: 'door', localTransform: { position: [0, 0, 0], rotation: [0, 0, 0] }, allowedTags: ['door', 'entry'] },
    { id: 'sign.header', kind: 'sign', localTransform: { position: [0, round(height + 0.28), round(depth * 0.5 + 0.08)], rotation: [0, 0, 0] }, allowedTags: ['sign', 'light'] },
  ];
  const interactions = [
    { id: 'door.enter', action: 'enter', label: options.label ?? 'Enter', hint: options.hint ?? 'Walk through doorway', position: [0, 1.0, round(depth * 0.5 + 0.7)], yaw: 180, radius: 1.5, tags: ['door'] },
  ];

  return { kind: 'doorway', seed, aperture: ap, parts, colliders, sockets, interactions };
}

/**
 * Deterministic rooftop service layout generator keeping aisle clearances around every unit.
 */
export function buildRooftopLayout(options = {}, seed = 1) {
  const rng = createSeededRng(seed + 51);
  const width = Math.max(4.5, Number(options.width ?? 10));
  const depth = Math.max(4.5, Number(options.depth ?? 8));
  const elevation = Number(options.elevation ?? 8.2);
  const parapetH = Math.max(0.4, Number(options.parapetHeight ?? 0.95));
  const levels = Math.max(0, Number(options.levels ?? 2));
  const walkIn = Boolean(options.walkIn);
  const style = String(options.style ?? 'commercial');

  const unitList = walkIn
    ? ['skylight', 'lift', 'vents', 'solarPanel', 'planter', 'solarPanel']
    : style === 'loft'
      ? ['waterTank', 'lift', 'vents', 'mast', 'solarPanel']
      : levels >= 2
        ? ['lift', rng.next() > 0.5 ? 'waterTank' : 'solarPanel', 'vents', 'planter', 'mast']
        : ['vents', 'solarPanel', 'planter'];

  const placed = [];
  const margin = 0.85;
  const maxTry = 90;

  for (let uIdx = 0; uIdx < unitList.length; uIdx++) {
    const unitKind = unitList[uIdx];
    const [uw, ud, uh] = ROOFTOP_UNIT_DIMENSIONS[unitKind] ?? [2.0, 1.5, 1.2];
    const aisle = unitKind === 'planter' ? 0.55 : 0.95;
    if (uw + margin * 2 > width || ud + margin * 2 > depth) continue;

    let best = null;
    let bestScore = -Infinity;
    for (let attempt = 0; attempt < maxTry; attempt++) {
      const cx = (rng.next() - 0.5) * (width - uw - margin * 2);
      const cz = (rng.next() - 0.5) * (depth - ud - margin * 2);
      const overlaps = placed.some((p) => (
        Math.abs(cx - p.x) < (uw + p.w) * 0.5 + aisle &&
        Math.abs(cz - p.z) < (ud + p.d) * 0.5 + aisle
      ));
      if (overlaps) continue;
      const distCenter = Math.hypot(cx, cz);
      const score = unitKind === 'skylight' ? -distCenter : unitKind === 'planter' ? cz : -cz * 0.6 + distCenter * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = { id: `roof.${unitKind}.${uIdx}`, kind: unitKind, x: round(cx), z: round(cz), w: uw, d: ud, h: uh, y: round(elevation) };
      }
    }
    if (best) placed.push(best);
  }

  const parts = [];
  const colliders = [];

  for (const u of placed) {
    const slot = u.kind === 'skylight' ? 'glass' : u.kind === 'planter' ? 'foliage' : u.kind === 'solarPanel' ? 'panel' : 'metal';
    parts.push(makeBoxPart(u.id, [u.x, u.y + u.h * 0.5, u.z], [u.w, u.h, u.d], slot));
    colliders.push({ id: `col.${u.id}`, shape: 'obb', center: [u.x, round(u.y + u.h * 0.5), u.z], size: [u.w, u.h, u.d], yaw: 0, layer: 'roof' });
  }

  // Parapet walls around roof perimeter
  const pt = 0.32;
  parts.push(makeBoxPart('parapet.front', [0, elevation + parapetH * 0.5, depth * 0.5 - pt * 0.5], [width, parapetH, pt], 'trim'));
  parts.push(makeBoxPart('parapet.back', [0, elevation + parapetH * 0.5, -depth * 0.5 + pt * 0.5], [width, parapetH, pt], 'trim'));
  parts.push(makeBoxPart('parapet.left', [-width * 0.5 + pt * 0.5, elevation + parapetH * 0.5, 0], [pt, parapetH, depth - pt * 2], 'trim'));
  parts.push(makeBoxPart('parapet.right', [width * 0.5 - pt * 0.5, elevation + parapetH * 0.5, 0], [pt, parapetH, depth - pt * 2], 'trim'));
  colliders.push(
    { id: 'col.parapet.front', shape: 'obb', center: [0, round(elevation + parapetH * 0.5), round(depth * 0.5 - pt * 0.5)], size: [round(width), round(parapetH), pt], yaw: 0, layer: 'roof' },
    { id: 'col.parapet.back', shape: 'obb', center: [0, round(elevation + parapetH * 0.5), round(-depth * 0.5 + pt * 0.5)], size: [round(width), round(parapetH), pt], yaw: 0, layer: 'roof' },
    { id: 'col.parapet.left', shape: 'obb', center: [round(-width * 0.5 + pt * 0.5), round(elevation + parapetH * 0.5), 0], size: [pt, round(parapetH), round(depth - pt * 2)], yaw: 0, layer: 'roof' },
    { id: 'col.parapet.right', shape: 'obb', center: [round(width * 0.5 - pt * 0.5), round(elevation + parapetH * 0.5), 0], size: [pt, round(parapetH), round(depth - pt * 2)], yaw: 0, layer: 'roof' },
  );

  return { kind: 'rooftop', seed, units: placed, parts, colliders, sockets: [], interactions: [] };
}

/**
 * Generate a walkable interior room recipe with doorway wall slicing, counter, and furniture.
 */
export function buildRoomRecipe(options = {}, seed = 1) {
  const width = Math.max(4.0, Number(options.width ?? 8.0));
  const depth = Math.max(4.0, Number(options.depth ?? 7.0));
  const height = Math.max(3.2, Number(options.height ?? 4.2));
  const wallT = Math.max(0.18, Number(options.wallThickness ?? 0.28));
  const doorWidth = Math.max(DOORWAY_METRICS.minClearWidth + DOORWAY_METRICS.jamb * 2, Number(options.doorWidth ?? 2.4));
  const doorHeight = Math.min(height - 0.4, Math.max(DOORWAY_METRICS.minClearHeight, Number(options.doorHeight ?? 2.65)));
  const hasCounter = options.counter !== false;
  const hasFurniture = options.furniture !== false;

  const parts = [];
  const colliders = [];
  const sockets = [];
  const interactions = [];

  // Floor & Ceiling slabs
  parts.push(makeBoxPart('room.floor', [0, -0.1, 0], [width, 0.2, depth], 'floor'));
  parts.push(makeBoxPart('room.ceiling', [0, height + 0.1, 0], [width, 0.2, depth], 'ceiling'));
  colliders.push({ id: 'col.room.floor', shape: 'obb', center: [0, -0.1, 0], size: [round(width), 0.2, round(depth)], yaw: 0, layer: 'ground' });

  // Back, Left, Right solid walls
  parts.push(makeBoxPart('wall.back', [0, height * 0.5, -depth * 0.5 + wallT * 0.5], [width, height, wallT], 'wall'));
  parts.push(makeBoxPart('wall.left', [-width * 0.5 + wallT * 0.5, height * 0.5, 0], [wallT, height, depth - wallT * 2], 'wall'));
  parts.push(makeBoxPart('wall.right', [width * 0.5 - wallT * 0.5, height * 0.5, 0], [wallT, height, depth - wallT * 2], 'wall'));
  colliders.push(
    { id: 'col.wall.back', shape: 'obb', center: [0, round(height * 0.5), round(-depth * 0.5 + wallT * 0.5)], size: [round(width), round(height), round(wallT)], yaw: 0, layer: 'solid' },
    { id: 'col.wall.left', shape: 'obb', center: [round(-width * 0.5 + wallT * 0.5), round(height * 0.5), 0], size: [round(wallT), round(height), round(depth - wallT * 2)], yaw: 0, layer: 'solid' },
    { id: 'col.wall.right', shape: 'obb', center: [round(width * 0.5 - wallT * 0.5), round(height * 0.5), 0], size: [round(wallT), round(height), round(depth - wallT * 2)], yaw: 0, layer: 'solid' },
  );

  // Sliced front wall with doorway opening
  const door = buildDoorwayRecipe({ width: doorWidth, height: doorHeight, depth: wallT, wallSpan: width, wallHeight: height }, seed);
  const frontZ = depth * 0.5 - wallT * 0.5;
  for (const p of door.parts) {
    parts.push({ ...p, id: `front.${p.id}`, center: [p.center[0], p.center[1], round(p.center[2] + frontZ)] });
  }
  for (const c of door.colliders) {
    colliders.push({ ...c, id: `front.${c.id}`, center: [c.center[0], c.center[1], round(c.center[2] + frontZ)] });
  }
  for (const s of door.sockets) {
    sockets.push({
      ...s,
      id: `front.${s.id}`,
      localTransform: { ...s.localTransform, position: [s.localTransform.position[0], s.localTransform.position[1], round(s.localTransform.position[2] + frontZ)] },
    });
  }
  for (const ia of door.interactions) {
    interactions.push({ ...ia, position: [ia.position[0], ia.position[1], round(ia.position[2] + frontZ)] });
  }

  // Interior counter with customer clearance in front
  if (hasCounter) {
    const cw = Math.min(width - 2.6, Math.max(2.0, width * 0.52));
    const cd = 0.85;
    const ch = 1.02;
    const cz = -depth * 0.5 + wallT + 1.55;
    parts.push(makeBoxPart('interior.counter', [0, ch * 0.5, cz], [cw, ch, cd], 'wood'));
    colliders.push({ id: 'col.interior.counter', shape: 'obb', center: [0, round(ch * 0.5), round(cz)], size: [round(cw), round(ch), round(cd)], yaw: 0, layer: 'prop' });
    sockets.push({ id: 'counter.top', kind: 'prop', localTransform: { position: [0, round(ch), round(cz)], rotation: [0, 0, 0] }, allowedTags: ['register', 'ware', 'lamp'] });
    interactions.push({ id: 'counter.service', action: 'trade', label: options.serviceLabel ?? 'Browse', hint: options.serviceHint ?? 'Interact with counter', position: [0, 1.0, round(cz + cd * 0.5 + 0.85)], yaw: 180, radius: 1.6, tags: ['merchant', 'counter'] });
  }

  // Side display shelves or table/seating
  if (hasFurniture) {
    const sz = -0.35;
    const sx = -width * 0.5 + wallT + 0.55;
    parts.push(makeBoxPart('interior.shelf.left', [sx, 1.1, sz], [0.48, 2.2, Math.min(2.6, depth * 0.36)], 'wood'));
    colliders.push({ id: 'col.interior.shelf.left', shape: 'obb', center: [round(sx), 1.1, round(sz)], size: [0.48, 2.2, round(Math.min(2.6, depth * 0.36))], yaw: 0, layer: 'prop' });
    const tx = width * 0.5 - wallT - 1.15;
    parts.push(makeBoxPart('interior.table', [tx, 0.39, 0.45], [0.9, 0.78, 0.9], 'wood'));
    colliders.push({ id: 'col.interior.table', shape: 'obb', center: [round(tx), 0.39, 0.45], size: [0.9, 0.78, 0.9], yaw: 0, layer: 'prop' });
    sockets.push({ id: 'ceiling.light', kind: 'light', localTransform: { position: [0, round(height - 0.15), 0], rotation: [0, 0, 0] }, allowedTags: ['light'] });
  }

  return { kind: 'room', seed, parts, colliders, sockets, interactions, interiorBounds: { width, depth, height, aperture: door.aperture } };
}

/**
 * Generate a parametric shopfront building recipe (optionally walkIn: true with sliced doorway + interior).
 */
export function buildShopfrontRecipe(options = {}, seed = 1) {
  const rng = createSeededRng(seed);
  const width = Math.max(4.5, Number(options.width ?? 9.0));
  const depth = Math.max(4.5, Number(options.depth ?? 7.5));
  const baseHeight = Math.max(4.1, Number(options.baseHeight ?? 4.4));
  const levels = Math.max(0, Math.min(6, Number(options.levels ?? 1)));
  const pitch = Math.max(2.9, Number(options.pitch ?? 3.4));
  const walkIn = Boolean(options.walkIn);
  const totalHeight = baseHeight + levels * pitch;
  const awningDepth = Math.max(0.9, Number(options.awningDepth ?? 1.65));

  const parts = [];
  const colliders = [];
  const sockets = [];
  const interactions = [];

  if (walkIn) {
    const room = buildRoomRecipe({
      width,
      depth,
      height: baseHeight,
      doorWidth: options.doorWidth ?? 2.4,
      doorHeight: options.doorHeight ?? 2.75,
      counter: options.counter !== false,
      furniture: options.furniture !== false,
      serviceLabel: options.serviceLabel ?? 'Shop Counter',
      serviceHint: options.serviceHint ?? 'Browse goods',
    }, seed);
    parts.push(...room.parts);
    colliders.push(...room.colliders);
    sockets.push(...room.sockets);
    interactions.push(...room.interactions);
  } else {
    parts.push(makeBoxPart('ground.mass', [0, baseHeight * 0.5, 0], [width, baseHeight, depth], 'wall'));
    colliders.push({ id: 'col.ground.mass', shape: 'obb', center: [0, round(baseHeight * 0.5), 0], size: [round(width), round(baseHeight), round(depth)], yaw: 0, layer: 'solid' });
    // Recessed display window pane
    parts.push(makeBoxPart('facade.glazing', [0, 1.85, depth * 0.5 + 0.03], [width * 0.68, 2.45, 0.06], 'glass'));
  }

  // Upper storeys
  if (levels > 0) {
    const upperH = levels * pitch;
    const upperY = baseHeight + upperH * 0.5;
    parts.push(makeBoxPart('upper.mass', [0, upperY, 0], [width, upperH, depth], 'upperWall'));
    colliders.push({ id: 'col.upper.mass', shape: 'obb', center: [0, round(upperY), 0], size: [round(width), round(upperH), round(depth)], yaw: 0, layer: 'solid' });

    const bayCount = Math.max(2, Math.floor(width / 2.6));
    const baySpan = width / bayCount;
    for (let j = 0; j < levels; j++) {
      const wy = baseHeight + j * pitch + pitch * 0.52;
      for (let i = 0; i < bayCount; i++) {
        const wx = (i + 0.5 - bayCount * 0.5) * baySpan;
        parts.push(makeBoxPart(`window.${j}.${i}`, [wx, wy, depth * 0.5 + 0.04], [baySpan * 0.52, pitch * 0.48, 0.08], 'glass'));
      }
    }
  }

  // Fascia signage band + awning canopy
  const fasciaY = Math.min(baseHeight - 0.35, 3.65);
  parts.push(makeBoxPart('facade.fascia', [0, fasciaY, depth * 0.5 + 0.16], [width * 0.94, 0.68, 0.24], 'fascia'));
  parts.push(makeBoxPart('facade.awning', [0, fasciaY - 0.45, depth * 0.5 + awningDepth * 0.5], [width * 0.88, 0.12, awningDepth], 'accent'));
  sockets.push(
    { id: 'fascia.sign', kind: 'sign', localTransform: { position: [0, round(fasciaY), round(depth * 0.5 + 0.3)], rotation: [0, 0, 0] }, allowedTags: ['sign', 'emissive'] },
    { id: 'awning.lamp.l', kind: 'light', localTransform: { position: [round(-width * 0.3), round(fasciaY - 0.55), round(depth * 0.5 + awningDepth * 0.65)], rotation: [0, 0, 0] }, allowedTags: ['light'] },
    { id: 'awning.lamp.r', kind: 'light', localTransform: { position: [round(width * 0.3), round(fasciaY - 0.55), round(depth * 0.5 + awningDepth * 0.65)], rotation: [0, 0, 0] }, allowedTags: ['light'] },
    { id: 'sidewalk.prop', kind: 'prop', localTransform: { position: [round((rng.next() > 0.5 ? 1 : -1) * (width * 0.32)), 0, round(depth * 0.5 + 0.85)], rotation: [0, 0, 0] }, allowedTags: ['planter', 'sign', 'bench'] },
  );

  // Rooftop services + parapet
  if (options.rooftop !== false) {
    const roof = buildRooftopLayout({ width, depth, elevation: totalHeight, levels, walkIn, style: options.style ?? 'commercial' }, seed);
    parts.push(...roof.parts);
    colliders.push(...roof.colliders);
  }

  return { kind: 'shopfront', seed, walkIn, parts, colliders, sockets, interactions, totalHeight: round(totalHeight) };
}

/**
 * Generate a street prop recipe (lamp, bench, planter, bollard, kiosk, signpost, bin, rack).
 */
export function buildStreetPropRecipe(options = {}, seed = 1) {
  const propType = String(options.propType ?? options.subtype ?? 'bench');
  const spec = STREET_PROP_SIZES[propType] ?? STREET_PROP_SIZES.bench;
  const scale = Math.max(0.2, Number(options.scale ?? 1));
  const [sw, sh, sd] = spec.size.map((v) => round(v * scale));

  const parts = [];
  const colliders = [];
  const sockets = [];
  const interactions = [];

  if (spec.shape === 'capsule') {
    parts.push(makeCylinderPart(`${propType}.body`, [0, sh * 0.5, 0], spec.radius * scale, sh, 'metal'));
    colliders.push({ id: `col.${propType}`, shape: 'capsule', center: [0, round(sh * 0.5), 0], radius: round(spec.radius * scale), height: sh, layer: 'prop' });
  } else {
    parts.push(makeBoxPart(`${propType}.body`, [0, sh * 0.5, 0], [sw, sh, sd], propType === 'bench' ? 'wood' : propType === 'planter' ? 'stone' : 'metal'));
    colliders.push({ id: `col.${propType}`, shape: 'obb', center: [0, round(sh * 0.5), 0], size: [sw, sh, sd], yaw: 0, layer: 'prop' });
  }

  if (propType === 'lamp') {
    sockets.push({ id: 'lamp.head', kind: 'light', localTransform: { position: [0, round(sh - 0.15), 0.35], rotation: [0, 0, 0] }, allowedTags: ['light'] });
  } else if (propType === 'bench') {
    sockets.push({ id: 'seat.left', kind: 'seat', localTransform: { position: [round(-sw * 0.25), round(0.46 * scale), 0], rotation: [0, 0, 0] }, allowedTags: ['seat'] });
    sockets.push({ id: 'seat.right', kind: 'seat', localTransform: { position: [round(sw * 0.25), round(0.46 * scale), 0], rotation: [0, 0, 0] }, allowedTags: ['seat'] });
    interactions.push({ id: 'bench.sit', action: 'sit', label: 'Sit', hint: 'Rest on bench', position: [0, 0.5, round(sd * 0.5 + 0.5)], yaw: 0, radius: 1.4, tags: ['seat'] });
  } else if (propType === 'kiosk') {
    interactions.push({ id: 'kiosk.use', action: 'trade', label: 'Kiosk', hint: 'Browse kiosk', position: [0, 1.0, round(sd * 0.5 + 0.8)], yaw: 180, radius: 1.6, tags: ['merchant'] });
  } else if (propType === 'planter') {
    parts.push(makeCylinderPart('planter.canopy', [0, sh + 0.65 * scale, 0], 0.45 * scale, 1.1 * scale, 'foliage'));
  }

  return { kind: 'street-prop', propType, seed, parts, colliders, sockets, interactions };
}

/**
 * Generate a modular character outfit recipe with layered swatch slots & bone sockets.
 */
export function buildCharacterOutfitRecipe(options = {}, seed = 1) {
  const height = Math.max(1.0, Math.min(2.4, Number(options.height ?? 1.7)));
  const scale = height / 1.7;
  const layers = Array.isArray(options.layers) && options.layers.length > 0
    ? options.layers.map(String)
    : ['top', 'bottom', 'shoes', 'outerwear'];

  const parts = layers.map((layer, idx) => {
    const y = layer === 'shoes' ? 0.08 * scale : layer === 'bottom' ? 0.52 * scale : 1.18 * scale;
    const h = layer === 'shoes' ? 0.14 * scale : layer === 'bottom' ? 0.72 * scale : 0.58 * scale;
    const w = (0.36 + idx * 0.015) * scale;
    const d = (0.24 + idx * 0.01) * scale;
    return makeBoxPart(`outfit.${layer}`, [0, y, 0], [w, h, d], `swatch.${layer}`);
  });

  const sockets = [
    { id: 'bone.head', kind: 'garment', bone: 'head', localTransform: { position: [0, round(1.58 * scale), 0], rotation: [0, 0, 0] }, allowedTags: ['hat', 'hair', 'glasses'] },
    { id: 'bone.back', kind: 'prop', bone: 'chest', localTransform: { position: [0, round(1.22 * scale), round(-0.16 * scale)], rotation: [0, 180, 0] }, allowedTags: ['bag', 'cape', 'weapon'] },
    { id: 'bone.hand.r', kind: 'weapon', bone: 'handR', localTransform: { position: [round(-0.28 * scale), round(0.9 * scale), round(0.06 * scale)], rotation: [0, 0, 0] }, allowedTags: ['weapon', 'tool', 'prop'] },
    { id: 'bone.hand.l', kind: 'prop', bone: 'handL', localTransform: { position: [round(0.28 * scale), round(0.9 * scale), round(0.06 * scale)], rotation: [0, 0, 0] }, allowedTags: ['shield', 'tool', 'prop'] },
  ];

  const colliders = [
    { id: 'col.character.capsule', shape: 'capsule', center: [0, round(height * 0.5), 0], radius: round(0.28 * scale), height: round(height), layer: 'character' },
  ];

  return { kind: 'character-outfit', seed, layers, parts, colliders, sockets, interactions: [] };
}

/**
 * Compile a parametric prefab recipe into deterministic pure geometry primitives,
 * OBB/capsule colliders, typed sockets, interaction anchors, and stats.
 */
export function generatePrefabGeometry(recipe, params = {}, seed = 1) {
  const kind = recipe?.kind ?? 'box';
  const opts = { ...(recipe?.options ?? {}), ...params };
  let built;

  switch (kind) {
    case 'shopfront':
      built = buildShopfrontRecipe(opts, seed);
      break;
    case 'doorway':
      built = buildDoorwayRecipe(opts, seed);
      break;
    case 'room':
      built = buildRoomRecipe(opts, seed);
      break;
    case 'street-prop':
      built = buildStreetPropRecipe(opts, seed);
      break;
    case 'character-outfit':
      built = buildCharacterOutfitRecipe(opts, seed);
      break;
    case 'rooftop':
      built = buildRooftopLayout(opts, seed);
      break;
    case 'cylinder': {
      const r = Number(opts.radius ?? 0.5);
      const h = Number(opts.height ?? 1.0);
      built = {
        kind: 'cylinder',
        seed,
        parts: [makeCylinderPart('body', [0, h * 0.5, 0], r, h, opts.materialSlot ?? 'default')],
        colliders: [{ id: 'col.body', shape: 'capsule', center: [0, round(h * 0.5), 0], radius: round(r), height: round(h), layer: 'solid' }],
        sockets: [],
        interactions: [],
      };
      break;
    }
    case 'box':
    case 'custom':
    default: {
      const w = Number(opts.width ?? 1.0);
      const h = Number(opts.height ?? 1.0);
      const d = Number(opts.depth ?? 1.0);
      built = {
        kind,
        seed,
        parts: [makeBoxPart('body', [0, h * 0.5, 0], [w, h, d], opts.materialSlot ?? 'default')],
        colliders: [{ id: 'col.body', shape: 'obb', center: [0, round(h * 0.5), 0], size: [round(w), round(h), round(d)], yaw: 0, layer: 'solid' }],
        sockets: [],
        interactions: [],
      };
      break;
    }
  }

  let vertices = 0;
  let triangles = 0;
  for (const p of built.parts) {
    vertices += p.vertices;
    triangles += p.triangles;
  }

  return {
    ...built,
    stats: {
      parts: built.parts.length,
      vertices,
      triangles,
      colliders: built.colliders.length,
      sockets: built.sockets.length,
      interactions: built.interactions.length,
    },
  };
}

/**
 * Convert generated box/cylinder parts into compact typed mesh buffers suitable
 * for deterministic `.arcasset` binary packing.
 */
export function buildBinaryMeshPayload(geometry) {
  const positions = [];
  const indices = [];
  let vertOffset = 0;

  for (const p of geometry.parts ?? []) {
    const [cx, cy, cz] = p.center;
    const hw = (p.kind === 'cylinder' ? p.radius * 2 : p.size[0]) * 0.5;
    const hh = p.height !== undefined ? p.height * 0.5 : p.size[1] * 0.5;
    const hd = (p.kind === 'cylinder' ? p.radius * 2 : p.size[2]) * 0.5;

    // 8-corner proxy box (deterministic ordering, zero floating drift)
    const corners = [
      [cx - hw, cy - hh, cz - hd],
      [cx + hw, cy - hh, cz - hd],
      [cx + hw, cy + hh, cz - hd],
      [cx - hw, cy + hh, cz - hd],
      [cx - hw, cy - hh, cz + hd],
      [cx + hw, cy - hh, cz + hd],
      [cx + hw, cy + hh, cz + hd],
      [cx - hw, cy + hh, cz + hd],
    ];
    for (const c of corners) positions.push(c[0], c[1], c[2]);

    const boxIdx = [
      0, 2, 1, 0, 3, 2,
      4, 5, 6, 4, 6, 7,
      0, 1, 5, 0, 5, 4,
      2, 3, 7, 2, 7, 6,
      0, 4, 7, 0, 7, 3,
      1, 2, 6, 1, 6, 5,
    ];
    for (const i of boxIdx) indices.push(vertOffset + i);
    vertOffset += 8;
  }

  return {
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
  };
}
