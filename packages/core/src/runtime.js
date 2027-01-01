import { rng, clamp } from './math.js';

// Simulation advances integer ticks. Render receives the remainder to interpolate.
// A background tab or a slow frame cannot create an unbounded catch-up loop.
export class FixedClock {
  constructor({ hz = 60, maxSteps = 6, maxDelta = 0.1 } = {}) {
    if (
      !Number.isFinite(hz) ||
      hz <= 0 ||
      !Number.isInteger(maxSteps) ||
      maxSteps < 1 ||
      !(maxDelta > 0 && Number.isFinite(maxDelta))
    ) {
      throw new RangeError('Invalid clock options');
    }
    this.dt = 1 / hz;
    this.maxSteps = maxSteps;
    this.maxDelta = maxDelta;
    this.reset();
  }

  reset(tick = 0) {
    this.tick = tick;
    this.remainder = 0;
    this.dropped = 0;
  }

  get alpha() {
    return this.remainder / this.dt;
  }

  advance(seconds, callback, scale = 1) {
    if (!Number.isFinite(seconds) || !Number.isFinite(scale) || seconds < 0 || scale < 0) {
      throw new RangeError('Invalid frame time');
    }
    this.dropped += Math.max(0, seconds - this.maxDelta) * scale;
    this.remainder += Math.min(seconds, this.maxDelta) * scale;
    let steps = 0;
    while (this.remainder + 1e-10 >= this.dt && steps < this.maxSteps) {
      this.remainder = Math.max(0, this.remainder - this.dt);
      steps++;
      if (callback(this.dt, ++this.tick) === false) {
        this.remainder = 0;
        break;
      }
    }
    if (this.remainder >= this.dt) {
      const lost = Math.floor((this.remainder + 1e-10) / this.dt) * this.dt;
      this.dropped += lost;
      this.remainder = Math.max(0, this.remainder - lost);
    }
    return steps;
  }
}

export class Events {
  #map = new Map();

  on(type, listener) {
    let group = this.#map.get(type);
    if (!group) this.#map.set(type, (group = new Set()));
    group.add(listener);
    return () => {
      group.delete(listener);
      if (!group.size && group === this.#map.get(type)) this.#map.delete(type);
    };
  }

  once(type, listener) {
    const off = this.on(type, (data) => {
      off();
      listener(data);
    });
    return off;
  }

  emit(type, data) {
    const group = this.#map.get(type);
    if (group) {
      for (const fn of [...group]) {
        if (group.has(fn)) fn(data);
      }
    }
  }

  clear() {
    this.#map.clear();
  }
}

// Own DOM subscriptions, GPU objects and other resources in one place.
export class Scope {
  #stack = [];
  closed = false;

  defer(fn) {
    if (this.closed) throw new Error('Scope disposed');
    this.#stack.push(fn);
    return fn;
  }

  use(resource) {
    this.defer(() => resource.dispose());
    return resource;
  }

  listen(target, type, fn, options) {
    target.addEventListener(type, fn, options);
    return this.defer(() => target.removeEventListener(type, fn, options));
  }

  dispose() {
    if (this.closed) return;
    this.closed = true;
    const errors = [];
    for (const fn of this.#stack.reverse()) {
      try {
        fn();
      } catch (e) {
        errors.push(e);
      }
    }
    this.#stack.length = 0;
    if (errors.length) throw new AggregateError(errors, 'Cleanup failed');
  }
}

/**
 * Create an in-memory key-value storage adapter compatible with `createStore()`.
 */
export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

/**
 * Create a versioned JSON store backed by an injected storage adapter.
 * Defaults to an isolated in-memory adapter rather than directly reading global storage.
 * Pass `storage: globalThis.localStorage` explicitly when browser persistence is desired.
 */
export function createStore(id, version = 1, storage = createMemoryStorage()) {
  if (!id) throw new Error('Project id required');
  const prefix = `af2:${id}:${version}:`;
  const temporary = new Map();
  const adapter = storage && typeof storage.getItem === 'function' ? storage : null;

  return {
    read(key, fallback = null) {
      let raw = temporary.get(key);
      if (!temporary.has(key) && adapter) {
        try {
          raw = adapter.getItem(prefix + key);
        } catch {
          raw = null;
        }
      }
      if (raw != null) {
        try {
          return JSON.parse(raw);
        } catch {
          return fallback;
        }
      }
      return fallback;
    },

    write(key, value) {
      const raw = JSON.stringify(value);
      if (raw === undefined) throw new TypeError('Value must be JSON-serializable');
      if (adapter) {
        try {
          adapter.setItem(prefix + key, raw);
          temporary.delete(key);
          return true;
        } catch {
          // Fall through to temporary memory cache
        }
      }
      temporary.set(key, raw);
      return false;
    },

    remove(key) {
      if (adapter) {
        try {
          adapter.removeItem(prefix + key);
          temporary.delete(key);
          return true;
        } catch {
          // Fall through to temporary memory cache
        }
      }
      temporary.set(key, null);
      return false;
    },
  };
}

export function orderSystems(systems) {
  const defs = new Map();
  for (const system of systems) {
    if (!system?.id || defs.has(system.id)) {
      throw new Error(`Missing or duplicate system id: ${system?.id}`);
    }
    defs.set(system.id, system);
  }
  const list = [];
  const visiting = new Set();
  const done = new Set();

  function visit(id) {
    if (done.has(id)) return;
    const s = defs.get(id);
    if (!s) throw new Error(`Missing system: ${id}`);
    if (visiting.has(id)) throw new Error(`Circular dependency at ${id}`);
    visiting.add(id);
    for (const d of s.requires || []) visit(d);
    list.push(s);
    visiting.delete(id);
    done.add(id);
  }

  for (const id of defs.keys()) visit(id);
  return list;
}

// Systems may provide setup(ctx) -> cleanup, frame(ctx, seconds),
// fixed(ctx, dt, tick), render(ctx, alpha, seconds). All hooks are synchronous.
export function createGame({
  id = 'app',
  state = {},
  systems = [],
  seed = 1,
  clock: options,
  store,
  storage,
  frames = globalThis,
} = {}) {
  const order = orderSystems(systems);
  const scope = new Scope();
  const clock = new FixedClock(options);
  const events = new Events();
  let running = false;
  let paused = false;
  let handle = null;
  let last = null;

  function stop() {
    running = false;
    if (handle != null && typeof frames.cancelAnimationFrame === 'function') {
      frames.cancelAnimationFrame(handle);
    }
    handle = null;
    last = null;
  }

  function advance(seconds) {
    if (scope.closed) throw new Error('Game disposed');
    const dt = clamp(seconds, 0, clock.maxDelta);
    for (const s of order) s.frame?.(ctx, dt);
    if (!paused) {
      clock.advance(
        seconds,
        (step, tick) => {
          for (const s of order) s.fixed?.(ctx, step, tick);
          return !paused;
        },
        ctx.timeScale,
      );
    }
    for (const s of order) s.render?.(ctx, clock.alpha, dt);
    return ctx;
  }

  function frame(ts) {
    if (!running) return;
    const dt = last === null ? 0 : (ts - last) * 0.001;
    last = ts;
    try {
      advance(dt);
    } catch (err) {
      stop();
      throw err;
    }
    if (running) handle = frames.requestAnimationFrame(frame);
  }

  const ctx = {
    id,
    state,
    scope,
    clock,
    events,
    random: rng(seed),
    store: store ?? createStore(id, 1, storage),
    timeScale: 1,
    get running() {
      return running;
    },
    get paused() {
      return paused;
    },
    start() {
      if (scope.closed) throw new Error('Game disposed');
      if (!running) {
        running = true;
        last = null;
        handle = frames.requestAnimationFrame(frame);
      }
      return ctx;
    },
    pause(value = true) {
      if (paused === !!value) return;
      paused = !!value;
      last = null;
      events.emit(paused ? 'pause' : 'resume');
    },
    advance,
    stop,
    dispose() {
      stop();
      try {
        scope.dispose();
      } finally {
        events.clear();
      }
    },
  };

  try {
    for (const s of order) {
      const cleanup = s.setup?.(ctx);
      if (cleanup != null) {
        if (typeof cleanup !== 'function') {
          throw new TypeError(`Expected cleanup function from ${s.id}`);
        }
        scope.defer(cleanup);
      }
    }
  } catch (err) {
    try {
      ctx.dispose();
    } catch (cleanup) {
      throw new AggregateError([err, cleanup], 'Setup failed');
    }
    throw err;
  }

  return ctx;
}
