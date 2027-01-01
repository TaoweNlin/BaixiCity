/**
 * Default surface classification IDs and traversal cost tables.
 * Index 0 is impassable. Indices 1..15 correspond to surface classes written
 * into the route.wasm byte field.
 */
export const SURFACE_CLASS = Object.freeze({
  BLOCKED: 0,
  OPEN: 1,
  ROAD: 2,
  CARRIAGEWAY: 3,
  SIDEWALK: 4,
  TRAIL: 5,
  TERRAIN: 6,
  BRIDGE_WALK: 7,
  BRIDGE_DECK: 8,
  PLATFORM: 9,
  PLAZA: 10,
  CROSSWALK: 11,
});

export const DEFAULT_MODE_COSTS = Object.freeze({
  free: Object.freeze([0, 16, 23, 24, 10, 11, 27, 10, 25, 11, 11, 13]),
  ride: Object.freeze([0, 28, 12, 10, 23, 18, 37, 28, 11, 56, 16, 11]),
  drive: Object.freeze([0, 72, 13, 10, 61, 86, 87, 79, 12, 136, 35, 11]),
});

/**
 * Resolve a 16-byte traversal cost table for the given mode name.
 * @param {string} mode
 * @param {Record<string, ArrayLike<number>>} [modeCosts]
 * @returns {Uint8Array}
 */
export function resolveModeCosts(mode, modeCosts = DEFAULT_MODE_COSTS) {
  const table = modeCosts[mode] ?? modeCosts.free ?? DEFAULT_MODE_COSTS.free;
  const out = new Uint8Array(16);
  const len = Math.min(16, table.length);
  for (let i = 0; i < len; i++) out[i] = table[i] & 255;
  return out;
}
