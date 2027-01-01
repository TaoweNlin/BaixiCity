/**
 * Generic color, tone-mapping, and exposure curve helpers decoupled from
 * pipeline/finish.js (zero domain names, zero game assets).
 */

export const exposureState = { damp: { value: 0 }, clock: { value: 0 } };

export const clampUnit = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const smoothRamp = (t) => {
  const c = clampUnit(t);
  return c * c * (3 - 2 * c);
};

export function linearToSRGB(x) {
  const v = Math.max(0, x);
  return v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
}

export function srgbToLinear(x) {
  const v = Math.max(0, x);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/**
 * Film-like ACES-derived scalar shoulder tone curve matching the display shader.
 */
export function toneShoulder(x) {
  const t = Math.max(0, x);
  return clampUnit((t * (2.43 * t + 0.036)) / (t * (2.41 * t + 0.631) + 0.178));
}

/**
 * Apply exposure compensation (stops) and tone mapping to a linear RGB triplet.
 */
export function applyExposureAndTone(rgb, exposureEV = 0, { outputSrgb = true } = {}) {
  const gain = Math.pow(2, exposureEV);
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const mapped = toneShoulder(rgb[i] * gain);
    out[i] = outputSrgb ? linearToSRGB(mapped) : mapped;
  }
  return out;
}

/**
 * Compute local-key exposure adjustment (+localStop) matching the display pass.
 */
export function computeLocalStop(localLogLum, { night = 0, evening = 0, adaptStrength = 1 } = {}) {
  const localKey = -2.45 * (1 - night) + -4.19 * night - 0.319 * evening;
  const localStop = localKey - localLogLum;
  const t = clampUnit((Math.abs(localStop) - 2.43) / (6.97 - 2.43));
  const middle = 1 - t * t * (3 - 2 * t);
  const adapt = (0.147 * (1 - night) + 0.116 * night) * middle;
  const raw = Math.min(0.513, Math.max(-0.373, localStop * adapt));
  return adaptStrength * raw;
}

/**
 * Generic physical surface finish descriptors (no domain/game names).
 */
export const FINISH_PRESETS = Object.freeze({
  asphalt: Object.freeze({ label: 'asphalt', repeat: 2.8, tint: 0x63646e, baseRough: 0.735, metal: 0.015, relief: 0.0016 }),
  brick: Object.freeze({ label: 'brick', repeat: 2.4, tint: 0xc6bcb3, baseRough: 0.692, metal: 0.013, relief: 0.0078 }),
  granite: Object.freeze({ label: 'granite', repeat: 3.6, tint: 0xbbb9b5, baseRough: 0.713, metal: 0.014, relief: 0.006 }),
  facadeTile: Object.freeze({ label: 'facade-tile', repeat: 1.8, tint: 0xe4e0d9, baseRough: 0.423, metal: 0.045, relief: 0.0056 }),
  concrete: Object.freeze({ label: 'concrete', repeat: 3.6, tint: 0xbabdc0, baseRough: 0.822, metal: 0.016, relief: 0.0045 }),
  coatedSteel: Object.freeze({ label: 'coated-steel', repeat: 1.45, tint: 0x437568, baseRough: 0.36, metal: 0.519, relief: 0.00123 }),
  sandstone: Object.freeze({ label: 'sandstone', repeat: 2.88, tint: 0xc0ad94, baseRough: 0.783, metal: 0.021, relief: 0.0068 }),
  standingSeam: Object.freeze({ label: 'standing-seam', repeat: 2, tint: 0x4a726d, baseRough: 0.45, metal: 0.53, relief: 0.017 }),
});
