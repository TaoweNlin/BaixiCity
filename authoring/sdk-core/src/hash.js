import crypto from 'node:crypto';

/**
 * Recursively normalize a value for canonical JSON serialization.
 * Object keys are sorted lexicographically; undefined properties are omitted.
 * @param {unknown} value
 * @returns {unknown}
 */
function normalizeValue(value) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError(`Cannot canonically serialize non-finite number: ${value}`);
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : normalizeValue(item)));
  }
  if (typeof value === 'object') {
    if (typeof value.toJSON === 'function') {
      return normalizeValue(value.toJSON());
    }
    const sorted = {};
    const keys = Object.keys(value).sort();
    for (const key of keys) {
      const v = value[key];
      if (v !== undefined) {
        sorted[key] = normalizeValue(v);
      }
    }
    return sorted;
  }
  throw new TypeError(`Cannot canonically serialize type: ${typeof value}`);
}

/**
 * Deterministic key-sorted JSON serialization.
 * @param {unknown} value
 * @param {number} [space=0]
 * @returns {string}
 */
export function canonicalJson(value, space = 0) {
  return JSON.stringify(normalizeValue(value), null, space || undefined);
}

/**
 * Compute lowercase hex SHA-256 digest of a string, bytes, or JSON-serializable value.
 * @param {string | ArrayBufferView | ArrayBuffer | unknown} input
 * @returns {string}
 */
export function sha256Hex(input) {
  const hash = crypto.createHash('sha256');
  if (typeof input === 'string') {
    hash.update(input, 'utf8');
  } else if (input instanceof ArrayBuffer) {
    hash.update(new Uint8Array(input));
  } else if (ArrayBuffer.isView(input)) {
    hash.update(new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
  } else {
    hash.update(canonicalJson(input), 'utf8');
  }
  return hash.digest('hex');
}

/**
 * Deterministic 32-bit unsigned FNV-1a-derived seed hash for (projectSeed, key).
 * @param {string | number} projectSeed
 * @param {string | number} key
 * @returns {number}
 */
export function seedHash(projectSeed, key) {
  const hex = sha256Hex(`${projectSeed}:${key}`);
  return parseInt(hex.slice(0, 8), 16) >>> 0;
}

/**
 * Generate a deterministic content-addressed stable identifier.
 * @param {string} prefix
 * @param {unknown} key
 * @param {string | number} [seed='arcforge2']
 * @param {number} [length=8]
 * @returns {string}
 */
export function stableId(prefix, key, seed = 'arcforge2', length = 8) {
  const cleanPrefix = String(prefix || 'id')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/^[^a-z]/, 'a') || 'id';
  const digest = sha256Hex({ seed: String(seed), prefix: cleanPrefix, key });
  const len = Math.max(4, Math.min(32, length));
  return `${cleanPrefix}_${digest.slice(0, len)}`;
}

/**
 * Deterministic Mulberry32 PRNG seeded by string or number.
 * Never calls Math.random().
 * @param {number | string} seed
 */
export function createSeededRng(seed = 0) {
  const initialState = typeof seed === 'number' && Number.isFinite(seed)
    ? (seed >>> 0)
    : seedHash('rng', String(seed));
  let state = initialState === 0 ? 0x6d2b79f5 : initialState;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    seed: initialState,
    next,
    /**
     * Float in [min, max).
     * @param {number} min
     * @param {number} max
     */
    range(min, max) {
      return min + (max - min) * next();
    },
    /**
     * Integer in [min, max] inclusive.
     * @param {number} min
     * @param {number} max
     */
    int(min, max) {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      if (hi <= lo) return lo;
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    /**
     * Return true with probability p.
     * @param {number} p
     */
    chance(p) {
      return next() < p;
    },
    /**
     * Pick a deterministic element from a non-empty array.
     * @template T
     * @param {ReadonlyArray<T>} arr
     * @returns {T}
     */
    pick(arr) {
      if (!Array.isArray(arr) || arr.length === 0) {
        throw new RangeError('Cannot pick from an empty array');
      }
      return arr[Math.floor(next() * arr.length)];
    },
    /**
     * Derive an independent deterministic sub-RNG keyed by label.
     * @param {string | number} label
     */
    fork(label) {
      return createSeededRng(seedHash(initialState, label));
    },
  };
}
