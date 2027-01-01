import { displacement, frameAt, swept, inCancelWindow } from './timeline.js';

/**
 * Create a hit window descriptor on inclusive simulation ticks.
 * Input angles (`arc`, `offset`) are in degrees; stored in radians.
 */
export const hit = (a, b, r, arc, power, breakPower, push = 0, fly = 0, kind = 'cut', direction = 1, offset = 0) => ({
  a,
  b,
  r,
  arc: (arc * Math.PI) / 180,
  power,
  breakPower,
  push,
  fly,
  kind,
  direction,
  offset: (offset * Math.PI) / 180,
});

export function createMoveLibrary({ followTime = {} } = {}) {
  const moves = Object.create(null);

  function move(id, title, n, anim, frames, drive, windows, spec = {}) {
    if (!id || moves[id]) throw new Error('Duplicate or missing move ' + id);
    if (!Number.isInteger(n) || n < 1 || !frames?.length) {
      throw new Error('Invalid action duration or poses ' + id);
    }
    for (let i = 0; i < frames.length; i++) {
      const [x, f] = frames[i];
      if (!Number.isFinite(x + f) || (i && x <= frames[i - 1][0])) {
        throw new Error('Invalid frame order ' + id);
      }
    }
    for (const { a, b, r, arc } of windows) {
      if (a < 0 || a > b || b >= n || r <= 0 || !(arc > 0)) {
        throw new Error('Invalid hit window ' + id);
      }
    }
    for (const [a, b, d] of drive) {
      if (!(b > a && Number.isFinite(d))) {
        throw new Error('Invalid movement ' + id);
      }
    }
    const extra = followTime[id] || 0;
    moves[id] = {
      id,
      title,
      n: n + extra,
      extra,
      anim,
      frames,
      drive,
      windows,
      turn: 5,
      step: Infinity,
      evade: Infinity,
      chain: Infinity,
      block: Infinity,
      blend: 5,
      ...spec,
    };
  }

  function finish() {
    for (const m of Object.values(moves)) {
      if (m.link && !moves[m.link]) {
        throw new Error(`Missing continuation ${m.link} for ${m.id}`);
      }
    }
    return moves;
  }

  return { move, finish };
}

export function bufferPress(intent, name, validFor) {
  intent[name] = validFor + 1;
}

export function advanceBuffer(intent) {
  for (const k in intent) {
    if (--intent[k] <= 0) delete intent[k];
  }
}

/**
 * Data-driven combat timeline player with input buffering, cancel windows,
 * hitstop freeze frames, and per-window swept contact deduplication.
 */
export class ComboPlayer {
  constructor(moves, entry) {
    if (!moves[entry]) throw new Error('Unknown entry ' + entry);
    this.entry = entry;
    this.moves = moves;
    this.intent = Object.create(null);
    this.seq = 0;
    this.freeze = 0;
    this.tick = 0;
    this.current = null;
    this.contacts = new Set();
  }

  press(buffer = 12) {
    bufferPress(this.intent, 'link', buffer);
  }

  hitstop(frames) {
    if (frames > 0 && Number.isFinite(frames)) {
      this.freeze = Math.max(this.freeze, Math.floor(frames));
    }
  }

  canCancel(channel = 'chain') {
    if (!this.current) return true;
    return inCancelWindow(this.current, this.tick, channel);
  }

  begin(id) {
    const m = this.moves[id];
    if (!m) throw new Error('Unknown move ' + id);
    this.current = m;
    this.tick = 0;
    this.seq++;
    this.contacts.clear();
    delete this.intent.link;
  }

  reset() {
    this.current = null;
    this.tick = 0;
    this.freeze = 0;
    this.contacts.clear();
    for (const k in this.intent) delete this.intent[k];
  }

  advance(actor, targets = [], onHit = () => {}) {
    if (this.freeze > 0) {
      this.freeze--;
      return null;
    }
    if (this.current && this.tick >= this.current.n) {
      this.current = null;
      this.tick = 0;
    }
    if (this.intent.link) {
      if (!this.current) this.begin(this.entry);
      else if (this.current.link && this.canCancel('chain')) this.begin(this.current.link);
    }
    const m = this.current;
    advanceBuffer(this.intent);
    if (!m) return null;
    const tick = this.tick++;
    const distance = displacement(m, tick);
    const sample = { seq: this.seq, id: m.id, tick, frame: frameAt(m, tick), distance };
    if (actor) {
      for (const [i, h] of m.windows.entries()) {
        if (tick < h.a || tick > h.b) continue;
        for (const target of targets) {
          const key = `${i}|${target.id}`;
          if (!this.contacts.has(key) && swept(actor, target, h, tick)) {
            this.contacts.add(key);
            onHit({ sample, target, window: h, index: i });
          }
        }
      }
    }
    return sample;
  }

  dispose() {
    this.reset();
    this.moves = Object.create(null);
  }
}
