import { TAU, clamp, lerp, smooth, dist, aim, wrap } from '@arcforge2/core';

export function frameAt(move, t) {
  const keys = move.frames;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [a, f] = keys[i - 1];
      const [b, g] = keys[i];
      return lerp(f, g, clamp((t - a) / (b - a), 0, 1));
    }
  }
  return keys.at(-1)[1];
}

export function displacement(move, at) {
  let d = 0;
  for (const [a, b, z] of move.drive) {
    if (at >= a && at < b) {
      d += z * (smooth((at + 1 - a) / (b - a)) - smooth((at - a) / (b - a)));
    }
  }
  return d;
}

export function swept(attacker, target, windowSpec, at) {
  const d = dist(attacker, target);
  const scale = attacker.size ?? 1;
  const r = windowSpec.r * scale;
  const dy = (target.y ?? 0) - (attacker.y ?? 0);
  if (d > r + (target.radius ?? 0) || dy > (windowSpec.kind === 'rise' ? 3.4 : 2.14) * scale || dy < -2.15) {
    return false;
  }
  if (windowSpec.arc >= TAU - 0.001 || d < 0.16) return true;
  const delta = wrap(aim(attacker, target) - (attacker.yaw ?? 0) - (windowSpec.offset ?? 0));
  const half = windowSpec.arc * 0.5;
  const len = windowSpec.b - windowSpec.a + 1;
  const progress = (at - windowSpec.a) / len;
  const dir = windowSpec.direction ?? 1;
  const angle0 = dir * (progress * 2 - 1) * half;
  const angle1 = dir * ((progress + 1 / len) * 2 - 1) * half;
  const padding = Math.asin(clamp(((target.radius ?? 0) + 0.255) / Math.max(0.01, d), 0.01, 1)) + 0.135;
  return delta >= Math.min(angle0, angle1) - padding && delta <= Math.max(angle0, angle1) + padding;
}

/**
 * Evaluate whether a tick falls inside a named cancel window on a move descriptor.
 * Supports both legacy scalar fields (`step`, `evade`, `chain`, `block`) and
 * explicit `cancelWindows: [{ name, start, end }]` arrays.
 */
export function inCancelWindow(move, tick, channel) {
  if (!move) return false;
  if (Array.isArray(move.cancelWindows)) {
    for (const w of move.cancelWindows) {
      if (w.name === channel && tick >= w.start && tick <= w.end) return true;
    }
  }
  const threshold = move[channel];
  return typeof threshold === 'number' && tick >= threshold;
}
