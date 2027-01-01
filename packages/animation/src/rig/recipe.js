// Parametric character variant recipes: adjust stature, palette, iris, and seed
// without duplicating meshes or hand-authoring secondary joint origins.
import { Color } from 'three';

const validCode = (s) => typeof s === 'string' && /^[a-z][a-z0-9_-]{0,35}$/.test(s);

export const SWATCH_KEYS = Object.freeze(['hair', 'outer', 'knit', 'bottoms', 'shoes', 'hardware']);

const DEFAULT_PALETTE_FEMININE = Object.freeze({
  hair: 0x9b5048,
  outer: 0xc64f57,
  knit: 0xffefdf,
  bottoms: 0x55516f,
  shoes: 0xbf4c54,
  hardware: 0xf1b454,
});

const DEFAULT_PALETTE_STANDARD = Object.freeze({
  hair: 0x343655,
  outer: 0x367e96,
  knit: 0xf7f2fc,
  bottoms: 0x46455f,
  shoes: 0x367487,
  hardware: 0xffb331,
});

const VALID_IRIS = new Set(['jade', 'honey', 'slate', 'amber', 'azure']);

export function createVariantRecipe(base, entry) {
  if (!base || !validCode(entry?.id) || !entry?.name || /[<>:"/\\|?*]/.test(entry.name)) {
    throw new Error('Invalid character recipe');
  }
  const unit = entry.heightMM === undefined
    ? base.unit
    : (entry.heightMM * 0.001) / (base.floor - base.crown);
  if (!(unit > 0 && Number.isFinite(unit))) {
    throw new Error('A positive height is required');
  }
  if (entry.iris && !VALID_IRIS.has(entry.iris)) {
    throw new Error('Unsupported iris palette: ' + entry.iris);
  }
  const colours = entry.colours || {};
  for (const [key, value] of Object.entries(colours)) {
    if (!SWATCH_KEYS.includes(key) || !/^#[a-f0-9]{6}$/i.test(value)) {
      throw new Error('Invalid swatch: ' + key);
    }
  }
  return {
    ...base,
    id: entry.id,
    name: entry.name,
    unit,
    master: base.master ?? base.id,
    seed: entry.seed ?? base.seed,
    identity: entry.id,
    iris: entry.iris ?? base.iris,
    colours,
    plate: entry.plate ?? entry.name,
  };
}

export function buildRoster(source, entries = []) {
  const result = { ...source };
  for (const entry of entries) {
    if (entry.id in result || !(entry.from in source)) {
      throw new Error('Duplicate id or missing base: ' + entry.id);
    }
    result[entry.id] = createVariantRecipe(source[entry.from], entry);
  }
  return result;
}

const lim = (x) => Math.max(0, Math.min(1, x));
const ramp = (a, b, x) => {
  const t = lim((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const dyeCache = new WeakMap();

function dyeSet(p) {
  if (!p?.colours) return null;
  if (dyeCache.has(p)) return dyeCache.get(p);
  const tones = {};
  const rgb = (c) => new Color(c).toArray();
  const origin = p.feminine ? DEFAULT_PALETTE_FEMININE : DEFAULT_PALETTE_STANDARD;
  for (const [name, shade] of Object.entries(p.colours)) {
    tones[name] = [rgb(origin[name]), rgb(shade)];
  }
  dyeCache.set(p, tones);
  return tones;
}

export function applySwatchTint(part) {
  const d = dyeSet(part.spec);
  if (!d || part.material === 'skin' || part.material === 'face' || part.material === 'ink') return;
  const shoe = part.name.includes('trainer') || part.name.startsWith('Socks.');
  const token = part.material === 'hair'
    ? 'hair'
    : part.material === 'metal'
      ? 'hardware'
      : part.section === 'jackets'
        ? (/rib knit|neck rib|T-shirt|knit seams/.test(part.name) ? 'knit' : 'outer')
        : shoe
          ? 'shoes'
          : part.section === 'lower'
            ? 'bottoms'
            : null;
  if (!d[token]) return;
  const [a, w] = d[token];
  const c = part.colors;
  const level = (v) => v[0] * 0.24 + v[1] * 0.66 + v[2] * 0.1;
  const start = level(a);
  for (let j = 0; j < c.length; j += 3) {
    const r = c[j];
    const g = c[j + 1];
    const v = c[j + 2];
    const tone = (r * 0.24 + g * 0.66 + v * 0.1) / start;
    const mask = token === 'outer' || token === 'shoes'
      ? (part.feminine
        ? ramp(0.16, 0.47, (r - g) / Math.max(0.01, r))
        : ramp(0.11, 0.35, (g - r) / Math.max(0.01, g)))
      : token === 'hardware'
        ? ramp(0.04, 0.36, (r - v) / Math.max(0.04, r))
        : 1;
    for (let k = 0; k < 3; k++) {
      const pigment = tone * w[k] + (c[j + k] - tone * a[k]) * 0.37;
      c[j + k] += mask * (Math.min(1.32, Math.max(0.0001, pigment)) - c[j + k]);
    }
  }
}
