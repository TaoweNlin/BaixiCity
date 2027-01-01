/**
 * Pure-Node OBB/AABB overlap, mounted-fixture classification, road/path clearance,
 * anchor reachability, and doorway threshold clearance auditor.
 *
 * Generalized from legacy encounter/clearance scripts with zero hardcoded world
 * coordinates, district names, or asset prefixes.
 */

const DEFAULT_WALL_CATEGORIES = Object.freeze([
  'wall',
  'structural',
  'facade',
  'curtain',
  'parcel',
  'tower',
  'roof',
  'ground',
  'floor',
  'podium',
  'gallery',
  'ceiling',
  'bridge',
  'terrain',
  'door-frame',
]);

const DEFAULT_FIXTURE_TAGS = Object.freeze([
  'mounted',
  'attached',
  'wall-mounted',
  'fixture',
  'trim',
  'signage',
  'awning',
  'lighting-fixture',
  'flush',
]);

const DEFAULT_IGNORE_CATEGORIES = Object.freeze([
  'floor',
  'ground',
  'terrain',
  'roof',
  'ceiling',
  'door-opening',
  'trigger',
]);

function round(v, digits = 3) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

function toLowerSet(list) {
  const out = new Set();
  if (!list) return out;
  for (const item of list) {
    if (typeof item === 'string' && item.length > 0) out.add(item.toLowerCase());
  }
  return out;
}

function hasAnyTag(tags, tagSet) {
  if (!tags || tags.length === 0 || tagSet.size === 0) return false;
  for (const t of tags) {
    if (typeof t === 'string' && tagSet.has(t.toLowerCase())) return true;
  }
  return false;
}

/**
 * Normalize a box/collider entry into center + size + yaw + metadata.
 * Accepts `{ x, y, z, w, h, d, yaw }` OR `{ center: [x,y,z], size: [w,h,d], yaw }`
 * OR `{ min: [x,y,z], max: [x,y,z] }`.
 */
export function normalizeBox(raw, idx = 0) {
  let x = 0;
  let y = 0;
  let z = 0;
  let w = 0;
  let h = 0;
  let d = 0;
  let yaw = Number(raw.yaw ?? 0);

  if (Array.isArray(raw.min) && Array.isArray(raw.max)) {
    w = Math.max(0, Number(raw.max[0]) - Number(raw.min[0]));
    h = Math.max(0, Number(raw.max[1]) - Number(raw.min[1]));
    d = Math.max(0, Number(raw.max[2]) - Number(raw.min[2]));
    x = (Number(raw.min[0]) + Number(raw.max[0])) * 0.5;
    y = Number(raw.min[1]);
    z = (Number(raw.min[2]) + Number(raw.max[2])) * 0.5;
  } else if (Array.isArray(raw.center) && Array.isArray(raw.size)) {
    x = Number(raw.center[0]);
    y = Number(raw.center[1]) - Number(raw.size[1]) * 0.5;
    z = Number(raw.center[2]);
    w = Number(raw.size[0]);
    h = Number(raw.size[1]);
    d = Number(raw.size[2]);
  } else {
    x = Number(raw.x ?? 0);
    y = Number(raw.y ?? 0);
    z = Number(raw.z ?? 0);
    w = Number(raw.w ?? raw.width ?? 0);
    h = Number(raw.h ?? raw.height ?? 0);
    d = Number(raw.d ?? raw.depth ?? 0);
  }

  if (!Number.isFinite(yaw)) yaw = 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const tags = Array.isArray(raw.tags) ? raw.tags.slice() : [];
  const category = typeof raw.category === 'string'
    ? raw.category
    : typeof raw.kind === 'string'
      ? raw.kind
      : '';

  return {
    id: String(raw.id ?? raw.name ?? `collider_${idx}`),
    x,
    y,
    z,
    w,
    h,
    d,
    yaw,
    c,
    s,
    dir: [
      [c, -s],
      [s, c],
    ],
    radiusXZ: Math.hypot(w, d) * 0.5,
    mask: raw.mask === undefined ? 1 : Number(raw.mask),
    category,
    tags,
    mounted: Boolean(raw.mounted),
    attachTo: typeof raw.attachTo === 'string' ? raw.attachTo : null,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : null,
    isWall: Boolean(raw.isWall),
    raw,
  };
}

/**
 * 2D Oriented Bounding Box SAT minimum separation penetration depth (XZ plane).
 * Returns `0` when separated (or penetration below `minOverlap`).
 */
export function obbOverlapXZ(a, b, minOverlap = 0.025) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  if (Math.hypot(dx, dz) > a.radiusXZ + b.radiusXZ - minOverlap * 0.5) return 0;

  const extent = (q, u, v) =>
    0.5 * (Math.abs(q.c * u - q.s * v) * q.w + Math.abs(q.s * u + q.c * v) * q.d);

  let minDepth = Infinity;
  const axes = [...a.dir, ...b.dir];
  for (let i = 0; i < axes.length; i++) {
    const [u, v] = axes[i];
    const overlap = extent(a, u, v) + extent(b, u, v) - Math.abs(dx * u + dz * v);
    if (overlap < minOverlap) return 0;
    if (overlap < minDepth) minDepth = overlap;
  }
  return Number.isFinite(minDepth) ? minDepth : 0;
}

/**
 * Vertical (Y axis) overlap between two boxes.
 */
export function verticalOverlap(a, b, minOverlap = 0.01) {
  const topA = a.y + a.h;
  const topB = b.y + b.h;
  const overlap = Math.min(topA, topB) - Math.max(a.y, b.y);
  return overlap >= minOverlap ? overlap : 0;
}

/**
 * Signed/clamped distance in XZ from point (x, z) to an OBB footprint.
 * Returns `0` when inside or touching.
 */
export function pointToObbDistanceXZ(x, z, box) {
  const u = x - box.x;
  const v = z - box.z;
  const localX = Math.abs(u * box.c - v * box.s) - box.w * 0.5;
  const localZ = Math.abs(v * box.c + u * box.s) - box.d * 0.5;
  return Math.hypot(Math.max(0, localX), Math.max(0, localZ));
}

function samplePolyline(points, step) {
  const out = [];
  if (!Array.isArray(points) || points.length < 2) return out;
  const safeStep = Math.max(0.05, step);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const ax = Array.isArray(a) ? a[0] : a.x;
    const az = Array.isArray(a) ? a[1] : a.z;
    const bx = Array.isArray(b) ? b[0] : b.x;
    const bz = Array.isArray(b) ? b[1] : b.z;
    const len = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.ceil(len / safeStep));
    for (let k = 0; k <= count; k++) {
      if (i > 0 && k === 0) continue;
      const t = k / count;
      out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t });
    }
  }
  return out;
}

function offsetPolylineNormal(points, index, lateralOffset) {
  const curr = points[index];
  const prev = points[Math.max(0, index - 1)];
  const next = points[Math.min(points.length - 1, index + 1)];
  const cx = Array.isArray(curr) ? curr[0] : curr.x;
  const cz = Array.isArray(curr) ? curr[1] : curr.z;
  const tx = (Array.isArray(next) ? next[0] : next.x) - (Array.isArray(prev) ? prev[0] : prev.x);
  const tz = (Array.isArray(next) ? next[1] : next.z) - (Array.isArray(prev) ? prev[1] : prev.z);
  const len = Math.hypot(tx, tz) || 1;
  return {
    x: cx - (tz / len) * lateralOffset,
    z: cz + (tx / len) * lateralOffset,
  };
}

function matchesBounds(x, z, bounds) {
  if (!bounds) return true;
  if (Array.isArray(bounds) && bounds.length === 4) {
    return x >= bounds[0] && z >= bounds[1] && x <= bounds[2] && z <= bounds[3];
  }
  return (
    x >= (bounds.minX ?? -Infinity) &&
    x <= (bounds.maxX ?? Infinity) &&
    z >= (bounds.minZ ?? -Infinity) &&
    z <= (bounds.maxZ ?? Infinity)
  );
}

/**
 * Audit a scene for OBB/AABB overlaps, distinguishing intentional mounted fixtures
 * from illegal prop/wall/door/road/path blockers, plus doorway threshold clearance.
 *
 * @param {object} scene
 * @param {object} [rules]
 */
export function auditCollisions(scene = {}, rules = {}) {
  const t0 = performance.now();
  const minOverlap = Number(rules.minOverlap ?? 0.027);
  const minVerticalOverlap = Number(rules.minVerticalOverlap ?? 0.02);
  const minHeight = Number(rules.minHeight ?? 0.09);
  const maxY = Number(rules.maxY ?? 1.965);
  const collisionMask = Number(rules.collisionMask ?? 1);
  const checkWallToWall = Boolean(rules.checkWallToWall ?? false);
  const maxMountedPenetration = Number(rules.maxMountedPenetration ?? 0.35);
  const doorClearanceRadius = Number(rules.doorClearanceRadius ?? 0.52);
  const doorDepthMin = Number(rules.doorDepthMin ?? 0.45);
  const doorDepthMax = Number(rules.doorDepthMax ?? 2.05);
  const doorSampleStep = Number(rules.doorSampleStep ?? 0.08);
  const doorGuestRadius = Number(rules.doorGuestRadius ?? 0.7);
  const roadProbeRadius = Number(rules.roadProbeRadius ?? 0.95);
  const pathProbeRadius = Number(rules.pathProbeRadius ?? 0.22);
  const anchorProbeRadius = Number(rules.anchorProbeRadius ?? 0.30);
  const actorProbeRadius = Number(rules.actorProbeRadius ?? 0.25);
  const sampleStep = Number(rules.sampleStep ?? 0.30);
  const bounds = rules.bounds ?? scene.bounds ?? null;

  const wallCategories = toLowerSet(rules.wallCategories ?? DEFAULT_WALL_CATEGORIES);
  const fixtureTags = toLowerSet(rules.fixtureTags ?? DEFAULT_FIXTURE_TAGS);
  const ignoreCategories = toLowerSet(rules.ignoreCategories ?? DEFAULT_IGNORE_CATEGORIES);

  const ignorePairs = new Set();
  if (Array.isArray(rules.ignorePairs)) {
    for (const pair of rules.ignorePairs) {
      if (Array.isArray(pair) && pair.length >= 2) {
        ignorePairs.add(`${pair[0]}::${pair[1]}`);
        ignorePairs.add(`${pair[1]}::${pair[0]}`);
      }
    }
  }

  const rawColliders = Array.isArray(scene.colliders)
    ? scene.colliders
    : Array.isArray(scene.contacts)
      ? scene.contacts
      : Array.isArray(scene.boxes)
        ? scene.boxes
        : [];

  const boxes = rawColliders
    .map((c, i) => normalizeBox(c, i))
    .filter((b) => {
      if (b.w <= 0 || b.d <= 0 || b.h <= 0) return false;
      if ((b.mask & collisionMask) === 0) return false;
      if (ignoreCategories.has(b.category.toLowerCase())) return false;
      if (!matchesBounds(b.x, b.z, bounds)) return false;
      if (b.y >= maxY || b.y + b.h <= minHeight) return false;
      return true;
    })
    .map((b) => {
      const catLower = b.category.toLowerCase();
      const wall =
        b.isWall ||
        wallCategories.has(catLower) ||
        hasAnyTag(b.tags, wallCategories);
      const fixture =
        b.mounted ||
        b.attachTo !== null ||
        hasAnyTag(b.tags, fixtureTags) ||
        catLower === 'fixture';
      return { ...b, wall, fixture };
    });

  const isIgnoredPair = (a, b) => {
    if (ignorePairs.has(`${a.id}::${b.id}`)) return true;
    if (a.ownerId && b.ownerId && a.ownerId === b.ownerId && (a.fixture || b.fixture)) return true;
    return false;
  };

  const isMountedInteraction = (a, b) => {
    if (a.attachTo && a.attachTo === b.id) return true;
    if (b.attachTo && b.attachTo === a.id) return true;
    if (a.fixture && b.wall) return true;
    if (b.fixture && a.wall) return true;
    return false;
  };

  const overlaps = [];
  const mounted = [];
  const wallOverlaps = [];
  const doorBlockers = [];
  const roadBlockers = [];
  const pathBlockers = [];
  const idleBlockers = [];
  const anchorBlockers = [];

  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (isIgnoredPair(a, b)) continue;
      if (a.wall && b.wall && !checkWallToWall) continue;
      if (verticalOverlap(a, b, minVerticalOverlap) <= 0) continue;

      const depth = obbOverlapXZ(a, b, minOverlap);
      if (depth <= 0) continue;

      const entry = {
        a: a.id,
        b: b.id,
        depth: round(depth, 4),
        aPos: [round(a.x), round(a.y), round(a.z)],
        bPos: [round(b.x), round(b.y), round(b.z)],
        aCategory: a.category,
        bCategory: b.category,
      };

      if (isMountedInteraction(a, b) && depth <= maxMountedPenetration) {
        mounted.push({
          ...entry,
          reason: a.attachTo === b.id || b.attachTo === a.id ? 'explicit-attach' : 'tagged-fixture',
        });
      } else if (a.wall && b.wall) {
        wallOverlaps.push(entry);
      } else if ((a.wall && !b.fixture) || (b.wall && !a.fixture)) {
        // Non-fixture prop colliding with a wall is an illegal overlap
        overlaps.push({ ...entry, kind: 'prop-wall-collision' });
      } else {
        overlaps.push({
          ...entry,
          kind: isMountedInteraction(a, b) ? 'excessive-fixture-penetration' : 'object-overlap',
        });
      }
    }
  }

  function findColliderAt(x, z, radius, filterFn = null) {
    for (const q of boxes) {
      if (filterFn && !filterFn(q)) continue;
      if (Math.abs(q.x - x) > q.radiusXZ + radius || Math.abs(q.z - z) > q.radiusXZ + radius) continue;
      if (pointToObbDistanceXZ(x, z, q) < radius) return q;
    }
    return null;
  }

  // Doorway clearance checks
  const doors = Array.isArray(scene.doors) ? scene.doors : [];
  for (let dIdx = 0; dIdx < doors.length; dIdx++) {
    const door = doors[dIdx];
    const doorId = String(door.id ?? `door_${dIdx}`);
    const originX = Number(door.x ?? door.entry?.[0] ?? 0);
    const originZ = Number(door.z ?? door.entry?.[1] ?? 0);
    const nx = Number(door.normalX ?? (Array.isArray(door.normal) ? door.normal[0] : Math.sin(Number(door.yaw ?? 0))));
    const nz = Number(door.normalZ ?? (Array.isArray(door.normal) ? door.normal[1] : Math.cos(Number(door.yaw ?? 0))));
    const nLen = Math.hypot(nx, nz) || 1;
    const ux = nx / nLen;
    const uz = nz / nLen;
    const clearRadius = Number(door.clearanceRadius ?? doorClearanceRadius);
    const dMin = Number(door.depthMin ?? doorDepthMin);
    const dMax = Number(door.depthMax ?? doorDepthMax);
    const ignoreIds = new Set(Array.isArray(door.ignoreIds) ? door.ignoreIds : []);
    if (door.wallId) ignoreIds.add(door.wallId);

    const blockerIds = new Set();
    const hitDetails = [];
    for (let dist = dMin; dist <= dMax; dist += doorSampleStep) {
      const px = originX + ux * dist;
      const pz = originZ + uz * dist;
      if (!matchesBounds(px, pz, bounds)) continue;
      for (const box of boxes) {
        if (box.wall || ignoreIds.has(box.id)) continue;
        if (box.y + box.h <= minHeight || box.y >= maxY) continue;
        if (pointToObbDistanceXZ(px, pz, box) < clearRadius) {
          if (!blockerIds.has(box.id)) {
            blockerIds.add(box.id);
            hitDetails.push({
              colliderId: box.id,
              at: [round(px), round(pz)],
              depth: round(dist),
              distance: round(pointToObbDistanceXZ(px, pz, box)),
            });
          }
        }
      }
    }

    const actors = Array.isArray(scene.actors) ? scene.actors : Array.isArray(scene.people) ? scene.people : [];
    const entryCenterX = originX + ux * ((dMin + dMax) * 0.5);
    const entryCenterZ = originZ + uz * ((dMin + dMax) * 0.5);
    const blockingActors = [];
    for (const actor of actors) {
      if (actor.idle === 'sit' || actor.moving) continue;
      if (Math.hypot(entryCenterX - Number(actor.x ?? 0), entryCenterZ - Number(actor.z ?? 0)) < doorGuestRadius) {
        blockingActors.push(String(actor.id ?? actor.seed ?? 'actor'));
      }
    }

    if (hitDetails.length > 0 || blockingActors.length > 0) {
      doorBlockers.push({
        doorId,
        open: door.open !== false,
        entry: [round(originX), round(originZ)],
        blockers: hitDetails,
        blockingActors,
      });
    }
  }

  // Road corridor checks
  const roads = Array.isArray(scene.roads) ? scene.roads : [];
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const road = roads[rIdx];
    const roadId = String(road.id ?? `road_${rIdx}`);
    const pts = road.points ?? [];
    const width = Number(road.width ?? 4);
    const probeR = Number(road.probeRadius ?? roadProbeRadius);
    const lanes = Array.isArray(road.lanes) ? road.lanes : [-width * 0.25, width * 0.25];
    const seen = new Set();

    for (let i = 0; i < pts.length; i++) {
      for (const laneOffset of lanes) {
        const p = offsetPolylineNormal(pts, i, laneOffset);
        if (!matchesBounds(p.x, p.z, bounds)) continue;
        const hit = findColliderAt(p.x, p.z, probeR);
        if (hit && !seen.has(hit.id)) {
          seen.add(hit.id);
          roadBlockers.push({
            roadId,
            at: [round(p.x), round(p.z)],
            colliderId: hit.id,
          });
        }
      }
    }
  }

  // Pedestrian route checks
  const paths = Array.isArray(scene.paths) ? scene.paths : [];
  for (let pIdx = 0; pIdx < paths.length; pIdx++) {
    const route = paths[pIdx];
    const routeId = String(route.id ?? `path_${pIdx}`);
    const probeR = Number(route.probeRadius ?? pathProbeRadius);
    const samples = samplePolyline(route.points ?? [], Number(route.step ?? sampleStep));
    const seen = new Set();
    for (const p of samples) {
      if (!matchesBounds(p.x, p.z, bounds)) continue;
      const hit = findColliderAt(p.x, p.z, probeR);
      if (hit && !seen.has(hit.id)) {
        seen.add(hit.id);
        pathBlockers.push({
          pathId: routeId,
          at: [round(p.x), round(p.z)],
          colliderId: hit.id,
        });
      }
    }
  }

  // Idle actor clearance checks
  const actors = Array.isArray(scene.actors) ? scene.actors : Array.isArray(scene.people) ? scene.people : [];
  for (let aIdx = 0; aIdx < actors.length; aIdx++) {
    const actor = actors[aIdx];
    if (actor.idle === 'sit' || actor.allowOverlap) continue;
    const ax = Number(actor.x ?? 0);
    const az = Number(actor.z ?? 0);
    if (!matchesBounds(ax, az, bounds)) continue;
    const hit = findColliderAt(ax, az, Number(actor.radius ?? actorProbeRadius));
    if (hit) {
      idleBlockers.push({
        actorId: String(actor.id ?? actor.seed ?? `actor_${aIdx}`),
        at: [round(ax), round(az)],
        colliderId: hit.id,
      });
    }
  }

  // Interaction anchor approach checks
  const anchors = Array.isArray(scene.anchors) ? scene.anchors : [];
  for (let k = 0; k < anchors.length; k++) {
    const anchor = anchors[k];
    if (anchor.action === 'sit' || anchor.ignoreCollision) continue;
    const target = anchor.approach ?? anchor;
    const ax = Number(target.x ?? 0);
    const az = Number(target.z ?? 0);
    if (!matchesBounds(ax, az, bounds)) continue;
    const hit = findColliderAt(ax, az, Number(anchor.radius ?? anchorProbeRadius));
    if (hit) {
      anchorBlockers.push({
        anchorId: String(anchor.id ?? anchor.name ?? `anchor_${k}`),
        at: [round(ax), round(az)],
        colliderId: hit.id,
      });
    }
  }

  const issues = [];
  for (const ov of overlaps) {
    issues.push({
      code: 'QA_COLLISION_OVERLAP',
      path: `colliders/${ov.a}`,
      message: `Illegal overlap (${ov.depth}m) between "${ov.a}" and "${ov.b}" (${ov.kind})`,
      hint: 'Separate the colliders or mark an intentional fixture with mounted:true / attachTo / fixture tag.',
      severity: 'error',
      data: ov,
    });
  }
  for (const wv of wallOverlaps) {
    issues.push({
      code: 'QA_WALL_OVERLAP',
      path: `colliders/${wv.a}`,
      message: `Wall overlap (${wv.depth}m) between "${wv.a}" and "${wv.b}"`,
      severity: 'error',
      data: wv,
    });
  }
  for (const db of doorBlockers) {
    issues.push({
      code: 'QA_DOOR_BLOCKED',
      path: `doors/${db.doorId}`,
      message: `Doorway "${db.doorId}" blocked by ${db.blockers.length} collider(s) and ${db.blockingActors.length} actor(s)`,
      hint: 'Keep doorway threshold corridor free of non-wall obstacles and stationary actors.',
      severity: 'error',
      data: db,
    });
  }
  for (const rb of roadBlockers) {
    issues.push({
      code: 'QA_ROAD_BLOCKED',
      path: `roads/${rb.roadId}`,
      message: `Road "${rb.roadId}" obstructed by "${rb.colliderId}" at (${rb.at[0]}, ${rb.at[1]})`,
      severity: 'error',
      data: rb,
    });
  }
  for (const pb of pathBlockers) {
    issues.push({
      code: 'QA_PATH_BLOCKED',
      path: `paths/${pb.pathId}`,
      message: `Pedestrian path "${pb.pathId}" obstructed by "${pb.colliderId}" at (${pb.at[0]}, ${pb.at[1]})`,
      severity: 'error',
      data: pb,
    });
  }
  for (const ib of idleBlockers) {
    issues.push({
      code: 'QA_ACTOR_BLOCKED',
      path: `actors/${ib.actorId}`,
      message: `Actor "${ib.actorId}" overlaps collider "${ib.colliderId}"`,
      severity: 'error',
      data: ib,
    });
  }
  for (const ab of anchorBlockers) {
    issues.push({
      code: 'QA_ANCHOR_BLOCKED',
      path: `anchors/${ab.anchorId}`,
      message: `Interaction anchor "${ab.anchorId}" approach blocked by "${ab.colliderId}"`,
      severity: 'error',
      data: ab,
    });
  }

  const ok = issues.length === 0;
  return {
    ok,
    status: ok ? 'pass' : 'fail',
    durationMs: round(performance.now() - t0, 3),
    overlaps,
    mounted,
    wallOverlaps,
    doorBlockers,
    roadBlockers,
    pathBlockers,
    idleBlockers,
    anchorBlockers,
    metrics: {
      collidersChecked: boxes.length,
      doorsChecked: doors.length,
      roadsChecked: roads.length,
      pathsChecked: paths.length,
      actorsChecked: actors.length,
      anchorsChecked: anchors.length,
      overlapCount: overlaps.length,
      mountedCount: mounted.length,
      wallOverlapCount: wallOverlaps.length,
      doorBlockedCount: doorBlockers.length,
      roadBlockedCount: roadBlockers.length,
      pathBlockedCount: pathBlockers.length,
      idleBlockedCount: idleBlockers.length,
      anchorBlockedCount: anchorBlockers.length,
    },
    issues,
  };
}
