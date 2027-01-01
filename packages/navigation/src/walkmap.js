/**
 * Generic walkmap survey raster specification builder.
 * Serializes world corridors, bridges, platforms, crosswalks, and oriented
 * obstacle footprints into the flat `Float32Array` box buffer consumed by
 * `directions()` / `createDirectionsRouter()`.
 *
 * Strictly zero business or city-coordinate hardcodes.
 */
import { SURFACE_CLASS } from './modes.js';

/**
 * Build a flat box survey from pure data-driven world geometry descriptors.
 *
 * Each box tuple is `[x, z, w, d, yaw, surfaceClass]`.
 *
 * @param {{
 *   bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
 *   unit?: number;
 *   baseSurface?: number;
 *   zones?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface: number }>;
 *   cutouts?: Array<{ x: number; z: number; w: number; d: number; yaw?: number }>;
 *   roads?: Array<{
 *     points: Array<{ x: number; z: number }>;
 *     width: number;
 *     walkWidth?: number;
 *     carriageRatio?: number;
 *     type?: string;
 *     junctions?: Array<{ s: number; half: number; pointAt(s: number): { x: number; z: number; yaw?: number } }>;
 *     length?: number;
 *   }>;
 *   trails?: Array<{ points: Array<{ x: number; z: number }>; width: number; surface?: number }>;
 *   corridors?: Array<{ points: Array<{ x: number; z: number }>; width: number; surface: number; advance?: number }>;
 *   bridges?: Array<{ x: number; z: number; width: number; deckWidth?: number; walkWidth?: number; length: number; yaw?: number }>;
 *   platforms?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface?: number }>;
 *   crosswalks?: Array<{ x: number; z: number; w: number; d: number; yaw?: number; surface?: number }>;
 *   obstacles?: Array<{ x: number; z: number; y?: number; w: number; d: number; h: number; yaw?: number; id?: string; kind?: string; mask?: number }>;
 *   floorAt?: (x: number, z: number) => number;
 *   obstacleMargin?: (obs: any) => number;
 *   shouldIncludeObstacle?: (obs: any) => boolean;
 *   seed?: { x: number; z: number };
 * }} spec
 */
export function buildSurveyFromWorld(spec) {
  if (!spec || !spec.bounds) {
    throw new TypeError('buildSurveyFromWorld requires spec.bounds');
  }
  const { minX, minZ, maxX, maxZ } = spec.bounds;
  if (![minX, minZ, maxX, maxZ].every(Number.isFinite) || maxX <= minX || maxZ <= minZ) {
    throw new RangeError('Invalid survey bounds');
  }
  const unit = spec.unit ?? 0.625;
  if (!Number.isFinite(unit) || unit <= 0) {
    throw new RangeError('Survey unit must be a positive finite number');
  }

  const values = [];
  const pushBox = (x, z, w, d, yaw, surface) => {
    if (w > 0 && d > 0) values.push(x, z, w, d, yaw || 0, surface);
  };
  const pushRect = (x, z, w, d, surface) => pushBox(x, z, w, d, 0, surface);
  const pushSegment = (a, b, width, surface, advance = 0.8) => {
    const u = b.x - a.x;
    const v = b.z - a.z;
    pushBox((a.x + b.x) * 0.5, (a.z + b.z) * 0.5, Math.hypot(u, v) + advance, width, Math.atan2(-v, u), surface);
  };
  const pushCorridor = (points, width, surface, advance = 0.8) => {
    if (!points || points.length < 2) return;
    for (let i = 1; i < points.length; i++) {
      pushSegment(points[i - 1], points[i], width, surface, advance);
    }
  };

  // Base walkable field
  const baseSurface = spec.baseSurface ?? SURFACE_CLASS.OPEN;
  if (baseSurface > 0) {
    pushRect((minX + maxX) * 0.5, (minZ + maxZ) * 0.5, maxX - minX, maxZ - minZ, baseSurface);
  }

  // Optional zone overrides (e.g., terrain/meadow/blocked water)
  for (const zone of spec.zones ?? []) {
    pushBox(zone.x, zone.z, zone.w, zone.d, zone.yaw ?? 0, zone.surface);
  }

  // Optional cutouts (e.g., rivers/canals/voids)
  for (const cut of spec.cutouts ?? []) {
    pushBox(cut.x, cut.z, cut.w, cut.d, cut.yaw ?? 0, SURFACE_CLASS.BLOCKED);
  }

  const roads = spec.roads ?? [];
  // Layer 1: Pedestrian sidewalks
  for (const r of roads) {
    const walk = r.walkWidth ?? 0;
    if (walk > 0) pushCorridor(r.points, r.width + 2 * walk, SURFACE_CLASS.SIDEWALK);
  }
  // Layer 2: Trails / footpaths
  for (const t of spec.trails ?? []) {
    pushCorridor(t.points, t.width, t.surface ?? SURFACE_CLASS.TRAIL);
  }
  // Layer 3: General roadbed
  for (const r of roads) {
    pushCorridor(r.points, r.width, SURFACE_CLASS.ROAD);
  }
  // Layer 4: Inner vehicle carriageway
  for (const r of roads) {
    const ratio = r.carriageRatio ?? 0.58;
    if (ratio > 0) pushCorridor(r.points, r.width * ratio, SURFACE_CLASS.CARRIAGEWAY);
  }
  // Layer 5: Extra explicit corridors
  for (const c of spec.corridors ?? []) {
    pushCorridor(c.points, c.width, c.surface, c.advance ?? 0.8);
  }
  // Layer 6: Bridges over cutouts
  for (const b of spec.bridges ?? []) {
    const yaw = b.yaw ?? 0;
    pushBox(b.x, b.z, b.width, b.length, yaw, SURFACE_CLASS.BRIDGE_WALK);
    if ((b.deckWidth ?? b.width * 0.7) > 0) {
      pushBox(b.x, b.z, b.deckWidth ?? b.width * 0.7, b.length, yaw, SURFACE_CLASS.BRIDGE_DECK);
    }
    if ((b.walkWidth ?? b.width * 0.32) > 0) {
      pushBox(b.x, b.z, b.walkWidth ?? b.width * 0.32, b.length, yaw, SURFACE_CLASS.CARRIAGEWAY);
    }
  }
  // Layer 7: Platforms / plazas
  for (const p of spec.platforms ?? []) {
    pushBox(p.x, p.z, p.w, p.d, p.yaw ?? 0, p.surface ?? SURFACE_CLASS.PLATFORM);
  }
  // Layer 8: Crosswalks (from explicit list or road junction metadata)
  for (const cw of spec.crosswalks ?? []) {
    pushBox(cw.x, cw.z, cw.w, cw.d, cw.yaw ?? 0, cw.surface ?? SURFACE_CLASS.CROSSWALK);
  }
  for (const r of roads) {
    if (!r.junctions || r.type === 'rural') continue;
    for (const j of r.junctions) {
      for (const side of [-1, 1]) {
        const s = j.s + side * (j.half + 1.65);
        if (r.length !== undefined && (s < 0 || s > r.length)) continue;
        const p = j.pointAt(s);
        pushBox(p.x, p.z, 2.48, r.width + 0.19, p.yaw ?? 0, SURFACE_CLASS.CROSSWALK);
      }
    }
  }
  // Layer 9: Solid obstacles
  const floorAt = typeof spec.floorAt === 'function' ? spec.floorAt : () => 0;
  const marginOf =
    typeof spec.obstacleMargin === 'function'
      ? spec.obstacleMargin
      : (obs) => (obs.kind === 'gate' ? 0.425 : obs.kind === 'rail' || obs.kind === 'post' ? 0.533 : 0.641);
  const includeObs =
    typeof spec.shouldIncludeObstacle === 'function'
      ? spec.shouldIncludeObstacle
      : (obs) =>
          obs.w > 0 &&
          obs.d > 0 &&
          obs.h > 0.072 &&
          ((obs.mask ?? 7) & 1) !== 0 &&
          !(obs.id && obs.id.startsWith('door-'));

  for (const obs of spec.obstacles ?? []) {
    if (!includeObs(obs)) continue;
    const y = obs.y ?? 0;
    const y0 = floorAt(obs.x, obs.z);
    if (y > y0 + 1.722 || y + obs.h < y0 + 0.067) continue;
    const margin = marginOf(obs);
    pushBox(obs.x, obs.z, obs.w + 2 * margin, obs.d + 2 * margin, obs.yaw ?? 0, SURFACE_CLASS.BLOCKED);
  }

  return {
    boxes: new Float32Array(values),
    rect: [minX, minZ, maxX, maxZ],
    unit,
    ...(spec.seed ? { seed: { x: spec.seed.x, z: spec.seed.z } } : {}),
  };
}
