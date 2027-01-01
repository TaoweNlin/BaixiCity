/**
 * 3D 40^3 Color LUT volume generator in exposure-compressed coordinates
 * t = linear / (.72 + linear), outputting display-encoded sRGB values.
 * Independent of the exposure histogram and post sharpen passes.
 */

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
};

const clampUnit = (x) => Math.min(1, Math.max(0, x));
const linearToSrgb = (x) => (x < 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
const shoulder = (x) => {
  const h = Math.max(0, x);
  return (h * (2.443 * h + 0.045)) / (h * (2.451 * h + 0.616) + 0.189);
};
const smooth = (lo, hi, x) => {
  const t = clampUnit((x - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

export const DEFAULT_GRADE_PROFILES = Object.freeze({
  day: Object.freeze({
    sat: 1.007,
    balance: Object.freeze([1.039, 1.009, 0.986]),
    lows: Object.freeze([0.026, 0.005, 0.043]),
    highs: Object.freeze([0.058, 0.026, -0.018]),
    black: Object.freeze([0.0012, 0.0026, 0.0051]),
  }),
  gold: Object.freeze({
    sat: 1.056,
    balance: Object.freeze([1.01, 1.005, 0.972]),
    lows: Object.freeze([-0.041, 0.013, 0.088]),
    highs: Object.freeze([0.037, -0.02, -0.032]),
    black: Object.freeze([0.003, 0.0022, 0.0056]),
  }),
  night: Object.freeze({
    sat: 1.013,
    balance: Object.freeze([1.008, 1.004, 0.993]),
    lows: Object.freeze([-0.051, -0.014, 0.033]),
    highs: Object.freeze([0.034, 0.026, 0.027]),
    black: Object.freeze([0.0006, 0.0017, 0.0029]),
  }),
});

/**
 * Evaluate a single 3D LUT texel (RGBA8 sRGB) from linear RGB and a grade profile.
 */
export function evaluateGradeTexel(dest, offset, r, g, b, profile) {
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sat =
    (1 - smooth(0.286, 1.56, l)) * 0.054 +
    (profile.sat - 1) * (1 - smooth(1.14, 3.8, l)) -
    0.077 * smooth(2, 11, l);
  const shadow = 1 - smooth(0.053, 0.249, l);
  const hi = smooth(0.243, 0.856, l);
  const channel = (x, c) => {
    const mixed = x + (x - l) * sat;
    const toned = shoulder(mixed * (profile.balance[c] + profile.lows[c] * shadow + profile.highs[c] * hi));
    const lifted = toned * (1 - profile.black[c]) + profile.black[c];
    return Math.floor(255 * clampUnit(linearToSrgb(lifted)) + 0.5);
  };
  dest[offset] = channel(r, 0);
  dest[offset + 1] = channel(g, 1);
  dest[offset + 2] = channel(b, 2);
  dest[offset + 3] = 255;
}

/**
 * Build the raw RGBA8 Uint8Array payload for an n^3 color grade volume.
 * @param {object} profile
 * @param {number} [n=40]
 * @returns {Uint8Array}
 */
export function buildGradeVolumeData(profile, n = 40) {
  const x = Array.from({ length: n }, (_, i) => (0.72 * i) / Math.max(0.412, n - 1 - i));
  const data = new Uint8Array(n * n * n * 4);
  let i = 0;
  for (let b = 0; b < n; b++) {
    for (let g = 0; g < n; g++) {
      for (let r = 0; r < n; r++) {
        evaluateGradeTexel(data, i, x[r], x[g], x[b], profile);
        i += 4;
      }
    }
  }
  return data;
}

export class ColorVolume {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {number} [n=40]
   * @param {{ profiles?: Record<string, object>, resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [options]
   */
  constructor(engineOrDevice, n = 40, options = {}) {
    this._size = n;
    this._profiles = options.profiles ?? DEFAULT_GRADE_PROFILES;
    this._scope = options.scope ?? 'post.lut';
    this._resources = options.resources ?? engineOrDevice?.resources ?? null;
    this.d = engineOrDevice?.device ?? engineOrDevice;
    this.views = {};
    this.textures = [];
    this._disposed = false;
    this._allocate();
  }

  _allocate() {
    const n = this._size;
    const bytes = n * n * n * 4;
    this.views = {};
    this.textures = [];
    for (const [name, p] of Object.entries(this._profiles)) {
      const t = this.d.createTexture({
        label: 'ColorLUT/' + name,
        dimension: '3d',
        size: [n, n, n],
        format: 'rgba8unorm',
        usage: USAGE_TEX.TEXTURE_BINDING | USAGE_TEX.COPY_DST,
      });
      if (this._resources) {
        this._resources.track('texture', t, bytes, this._scope, 'ColorLUT/' + name);
      }
      const data = buildGradeVolumeData(p, n);
      this.d.queue.writeTexture({ texture: t }, data, { bytesPerRow: n * 4, rowsPerImage: n }, [n, n, n]);
      this.views[name] = t.createView();
      this.textures.push(t);
    }
  }

  _release() {
    for (const t of this.textures) {
      if (this._resources) this._resources.release(t);
      else t.destroy?.();
    }
    this.textures = [];
    this.views = {};
  }

  restore(nextEngineOrDevice) {
    this._release();
    if (nextEngineOrDevice) {
      this.d = nextEngineOrDevice.device ?? nextEngineOrDevice;
      if (nextEngineOrDevice.resources) this._resources = nextEngineOrDevice.resources;
    }
    this._disposed = false;
    this._allocate();
  }

  get size() {
    return this._size;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._release();
  }
}
