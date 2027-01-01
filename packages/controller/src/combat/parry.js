import { aim, dist, wrap, clamp } from '@arcforge2/core';
import { displacement } from './timeline.js';

/**
 * Each instance operates on its own move definitions and cue priorities.
 */
export function createParryRules(moves, { leadFrames = {}, heavyKinds = [], minimum = 8, maxAge = 91 } = {}) {
  function signal(enemy, hero) {
    if (!enemy || !hero || enemy.player || enemy.hp <= 0 || hero.hp <= 0 || enemy.entry || enemy.gone) {
      return null;
    }
    const m = moves[enemy.act];
    if (!m?.warning) return null;
    const t = Math.floor(enemy.t);
    let next = 0;
    for (let i = 0; i < m.windows.length; i++) {
      const h = m.windows[i];
      const resolved = i ? enemy.hit?.[`tempo${i - 1}|${hero.id}`] : null;
      const earliest = resolved != null ? Math.min(next, resolved + 5) : next;
      const start = Math.max(earliest, h.a - (m.flashLead || leadFrames[m.id] || 28));
      next = h.b + 1;
      if (t > h.b || enemy.hit?.[`${i}|${hero.id}`]) continue;
      if (t < start) return null;
      const reach = h.r * (enemy.size ?? 1) + (hero.radius ?? 0);
      let left = 0;
      for (let j = t; j <= h.b; j++) left += displacement(m, j);
      const distance = dist(hero, enemy);
      const range = reach + left;
      const arc = Math.abs(wrap(aim(enemy, hero) - (enemy.yaw ?? 0) - (h.offset ?? 0)));
      const near = distance < range + 0.58 && (t < m.turn || h.arc >= 6.27 || arc < h.arc * 0.5 + 0.54);
      const heavy = heavyKinds.includes(enemy.kind) || h.kind === 'wave';
      const signed = h.a - t;
      const span = h.a - start;
      return {
        id: enemy.id,
        seq: enemy.seq,
        ix: i,
        total: m.windows.length,
        age: t - start,
        left: signed,
        end: h.b - t,
        charge: clamp((t - start) / Math.max(1, span), 0, 1),
        heavy,
        near,
        distance,
      };
    }
    return null;
  }

  function incoming(world, player) {
    let best = null;
    let score = Infinity;
    for (const enemy of world.units) {
      const info = signal(enemy, player);
      if (!info?.near) continue;
      const s =
        Math.max(0, info.left) +
        Math.min(1.7, info.distance * 0.24) -
        (enemy.id === player.lock ? 0.36 : 0);
      if (s < score) {
        score = s;
        best = info;
      }
    }
    return best;
  }

  function matchGuard(world, player, ref) {
    if (!ref || world.tick - ref.tick > maxAge) return null;
    const enemy = world.units.find((e) => e.id === ref.id);
    if (!enemy || enemy.seq !== ref.seq) return null;
    const cue = signal(enemy, player);
    return cue && cue.ix === ref.ix ? enemy : null;
  }

  function tagged(player, enemy, ix) {
    const ref = player.armedGuard;
    return !!ref && ref.id === enemy.id && enemy.seq === ref.seq && ref.ix === ix;
  }

  const readyForGuard = (p) =>
    !!p && p.hp > 0 && !p.tired && p.stamina >= minimum && p.guardCD <= 8 && !p.flinch && p.act !== 'hurt' && p.act !== 'ko';

  /**
   * A flash is an opponent cue. Only surface an actionable guard prompt when
   * the current pose can reach a guard cancel before the incoming hit.
   */
  function canArm(hero, cue) {
    if (!cue || !readyForGuard(hero) || hero.ifr) return false;
    const action = moves[hero.act];
    const delay = action ? Math.min(action.n, action.block) - hero.t : 0;
    return Math.max(0, delay, hero.guardCD) <= Math.max(1, cue.left);
  }

  return { signal, incoming, matchGuard, tagged, readyForGuard, canArm };
}
