// World space uses +Y up. Yaw in radians, 0 looks toward +Z.
export const HZ = 60;
export const STEP = 1 / HZ;
export const TAU = Math.PI * 2;

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
export const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
export const aim = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const turn = (a, b, d) => a + clamp(wrap(b - a), -d, d);
export const smooth = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x));
export const mixAngle = (a, b, t) => a + wrap(b - a) * t;

export const damp = (k, dt) => -Math.expm1(-Math.max(0, k * dt));
export const smoothstep = (lo, hi, x) => smooth((x - lo) / (hi - lo));

export function random(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

export function rng(seed = 1) {
  const state = { seed: seed >>> 0 };
  return {
    next: () => random(state),
    get seed() {
      return state.seed;
    },
    set seed(v) {
      state.seed = v >>> 0;
    },
  };
}
