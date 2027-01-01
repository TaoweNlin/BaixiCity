import { fixed, upload, set, estimateTextureBytes } from '@arcforge2/gpu';
import { createWorkerPool } from '@arcforge2/workers';
import { createAssetBaker, traceWGSL, paddingWGSL, mipWGSL } from '@arcforge2/baker';
import { CornerRelay } from './relay.js';
import { assetKind, assetKinds, snapshot, sourceBuffers, buildIndices, revision } from './source.js';
import { AssetFocus, pickVictim, pageGain, chooseRange } from './priority.js';
import { installPages, storePages } from './transfers.js';
import { DEFAULT_CACHE_NAMESPACE } from './cache.js';

const MiB = 1 << 20;
const zero = new Float32Array(8);
const FREE = 0;
const WAITING = 1;
const TRACING = 2;
const READY = 3;
const WORKER_ID = 'surface-pages-compiler';

// A single-file bundle can expose each kernel as a view into the entire
// decompressed game. Structured clone copies a view's full backing store.
// Narrow it once per atlas, before any geometry task crosses the worker boundary.
export function isolateKernelBytes(source) {
  if (!ArrayBuffer.isView(source)) return source ?? null;
  if (source.byteOffset === 0 && source.byteLength === source.buffer.byteLength) return source;
  return new Uint8Array(source.buffer, source.byteOffset, source.byteLength).slice();
}

const BUF_USAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDEX: 0x0010,
  VERTEX: 0x0020,
};
const TEX_USAGE = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
};

const clamp = (a, b, c) => Math.min(c, Math.max(a, b));

function unwrapDevice(deviceOrEngine) {
  if (deviceOrEngine && typeof deviceOrEngine === 'object' && deviceOrEngine.device) {
    return {
      device: deviceOrEngine.device,
      tracker: deviceOrEngine.resources ?? null,
    };
  }
  return { device: deviceOrEngine, tracker: null };
}

function destroyDraw(q, tracker) {
  if (!q) return;
  for (const b of [q.ib, q.vb, q.uniform, q.tangents]) {
    if (!b) continue;
    if (tracker) tracker.release(b);
    else b.destroy();
  }
}

/**
 * Neutral 1x1 2D-array fallback textures used when no `@arcforge2/materials`
 * procedural surface library is injected. Keeps `@arcforge2/streaming` free of
 * sibling Level 3 package imports.
 */
function createNeutralSurfaceLibrary(device, tracker, scope) {
  const textures = [];
  const views = [];
  const pixels = [
    new Uint8Array([128, 128, 128, 128]), // tone neutral
    new Uint8Array([128, 128, 255, 0]),   // detail neutral
  ];
  const labels = ['Surface fallback / tone', 'Surface fallback / detail'];
  for (let i = 0; i < 2; i++) {
    const t = device.createTexture({
      label: labels[i],
      size: { width: 1, height: 1, depthOrArrayLayers: 1 },
      format: 'rgba8unorm',
      mipLevelCount: 1,
      usage: TEX_USAGE.TEXTURE_BINDING | TEX_USAGE.COPY_DST,
    });
    device.queue.writeTexture(
      { texture: t },
      pixels[i],
      { bytesPerRow: 4 },
      [1, 1, 1],
    );
    if (tracker) tracker.track('texture', t, estimateTextureBytes(1, 1, 'rgba8unorm', 1, 1), scope, labels[i]);
    textures.push(t);
    views.push(t.createView({ dimension: '2d-array' }));
  }
  let disposed = false;
  return {
    views,
    stats: () => ({ size: 1, count: 1, levels: 1, bytes: 8, fallback: true, disposed }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const t of textures) {
        if (tracker) tracker.release(t);
        else t.destroy();
      }
      textures.length = 0;
      views.length = 0;
    },
  };
}

function prepareDraw(d, pack, source, draw, relay, timer, frame, tracker, scope) {
  const g = source.g;
  const n = g.attributes.position.count;
  const ix = buildIndices(g.index?.array, draw);
  const q = {
    split: source.channels ? (draw.first + draw.aliases.length) * 32 : 0,
    channels: source.channels,
    format: ix.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32',
  };
  try {
    if (source.relay && draw.part) {
      q.vb = relay.build(source, draw.aliases, timer, frame);
    } else {
      const data = pack.corners(pack.pack(g), n, source.channels, draw.aliases, !!draw.part);
      q.vb = fixed(d, 'Relief / surface', data, BUF_USAGE.VERTEX);
      if (tracker) tracker.track('buffer', q.vb, q.vb.size, scope, 'Relief / surface');
    }
    q.ib = fixed(d, 'Relief / levels', ix, BUF_USAGE.INDEX);
    q.tangents = fixed(d, 'Relief / TBN', draw.encoded, BUF_USAGE.STORAGE);
    q.uniform = upload(d, 'Relief / mapping', 32);
    if (tracker) {
      tracker.track('buffer', q.ib, q.ib.size, scope, 'Relief / levels');
      tracker.track('buffer', q.tangents, q.tangents.size, scope, 'Relief / TBN');
      tracker.track('buffer', q.uniform, q.uniform.size, scope, 'Relief / mapping');
    }
    q.bytes = q.vb.size + q.ib.size + q.tangents.size + 32;
    return q;
  } catch (err) {
    destroyDraw(q, tracker);
    throw err;
  }
}

/**
 * 16-layer GPU asset atlas pool with progressive BVH baking, LRU eviction,
 * optional IndexedDB persistence (`cacheNamespace`), and `@arcforge2/workers`
 * inline Blob Worker pool integration.
 *
 * Honesty note: `SurfacePages` is a **16-layer asset atlas pool** (default
 * `layers = 16`). General arbitrary-texture Sparse Virtual Texturing (SVT)
 * with GPU Mip Feedback is planned for the future and is NOT implemented here.
 */
export class SurfacePages {
  /**
   * @param {GPUDevice | { device: GPUDevice, resources?: any }} deviceOrEngine
   * @param {GPUBindGroupLayout} layout
   * @param {any} streams SceneStreams instance
   * @param {{
   *   layers?: number;
   *   size?: number;
   *   samples?: number;
   *   seed?: number;
   *   persist?: boolean;
   *   cacheNamespace?: string;
   *   geometryBytes?: number;
   *   library?: { views: GPUTextureView[], stats?: () => any, dispose?: () => void };
   *   workerPool?: import('@arcforge2/types').WorkerPool;
   *   workerScript?: string;
   *   workerFallback?: (payload: any) => Promise<any>;
   *   meshCompilerWasm?: BufferSource;
   *   bakeTreeWasm?: BufferSource;
   *   classify?: (g: any, o: any, m: any) => string;
   *   tracker?: any;
   *   scope?: string;
   * }} [options={}]
   */
  constructor(deviceOrEngine, layout, streams, options = {}) {
    const { device, tracker } = unwrapDevice(deviceOrEngine);
    const profile = options.profile ?? (deviceOrEngine && typeof deviceOrEngine === 'object' ? deviceOrEngine.profile : null) ?? null;
    this.d = device;
    this.tracker = options.tracker ?? tracker ?? null;
    this.scope = options.scope ?? 'streaming:surface-pages';
    this.profile = profile;
    this.layout = layout;
    this.streams = streams;
    this.classifyFn = options.classify ?? null;

    const maxLayers = device?.limits?.maxTextureArrayLayers ?? 256;
    const layers = Math.max(1, Math.min(options.layers ?? profile?.surfacePagePoolLayers ?? 16, maxLayers));
    const seed = options.seed ?? 1728601;
    const size = options.size ?? (profile ? Math.min(256, profile.bakerSize) : 512);
    const samples = options.samples ?? (profile?.isMobile ? 6 : 12);
    const bakerBudget = options.budget ?? (profile ? Math.min(8192, profile.bakerBudget) : 8192);
    const cacheNamespace = options.cacheNamespace ?? DEFAULT_CACHE_NAMESPACE;
    const workerScript = options.workerScript ?? '';

    let signature = 2166136261;
    for (const src of [workerScript, traceWGSL, paddingWGSL, mipWGSL]) {
      for (let i = 0; i < src.length; i++) {
        signature = Math.imul(signature ^ src.charCodeAt(i), 16777619);
      }
    }

    this.settings = {
      size,
      samples,
      seed,
      layers,
      persist: options.persist !== false,
      cacheNamespace,
      engine: signature >>> 0,
    };
    this.wasm = {
      meshCompiler: isolateKernelBytes(options.meshCompilerWasm),
      bakeTree: isolateKernelBytes(options.bakeTreeWasm),
    };

    this.ownsLibrary = !options.library;
    this.library = options.library ?? createNeutralSurfaceLibrary(device, this.tracker, this.scope);
    this.baker = createAssetBaker(deviceOrEngine, {
      size,
      layers,
      chart: 16,
      samples,
      samplesPerStep: 3,
      budget: bakerBudget,
      seed,
      tracker: this.tracker ?? undefined,
      scope: `${this.scope}:baker`,
    });

    this.blank = fixed(device, 'Neutral page', zero, BUF_USAGE.UNIFORM | BUF_USAGE.STORAGE);
    if (this.tracker) this.tracker.track('buffer', this.blank, this.blank.size, this.scope, 'Neutral page');
    this.neutral = this.bind(this.blank, this.blank);

    this.entries = new Map();
    this.watched = new Set();
    this.resident = new Set();
    this.compiled = new Map();
    this.owners = new Array(layers).fill(null);
    this.focus = new AssetFocus();
    this.relay = new CornerRelay(deviceOrEngine, {
      tracker: this.tracker ?? undefined,
      scope: `${this.scope}:relay`,
    });

    // Manage inline Blob workers via @arcforge2/workers WorkerPool.
    this.ownsWorkerPool = !options.workerPool;
    this.workerPool = options.workerPool ?? createWorkerPool({ maxConcurrency: 1 });
    this.workerScript = workerScript;
    this.workerFallback = options.workerFallback ?? null;
    this.workerRegistered = false;
    if (this.workerScript || this.workerFallback) {
      this.registerWorker(this.workerScript, this.workerFallback);
    }

    this.job = 0;
    this.sent = 0;
    this.completed = 0;
    this.evictions = 0;
    this.shared = 0;
    this.failed = 0;
    this.ignored = 0;
    this.warnings = [];
    this.scheduled = 0;
    this.received = 0;
    this.cache = { namespace: cacheNamespace };
    this.stored = 0;
    this.writes = 0;
    this.copies = 0;
    this.geometryBytes = 0;
    this.memoryMax = options.geometryBytes ?? ((profile?.isMobile ? 8 : 32) * MiB);
    this.bytesPeak = 0;
    this.cuts = 0;
    this.budget = 8192;
    this.perPixel = 0.000095;
    this.pending = null;
    this.pendingWrite = new Set();
    this.saves = [];
    this.commands = { encoder: null, after: [] };
    this.history = [];
    this.done = false;
    this.switches = 0;
    this.lastStep = 0;
    this.skip = 0;
    this.active = { instances: 0, drawn: 0, saved: 0 };
  }

  registerWorker(scriptText, fallbackHandler = null) {
    if (this.done) return;
    this.workerPool.register(
      WORKER_ID,
      scriptText || '',
      fallbackHandler ?? undefined,
    );
    this.workerRegistered = true;
  }

  bind(uniform, tangents) {
    return set(
      this.d,
      this.layout,
      [...this.baker.views, uniform, tangents, ...this.library.views],
      'Relightable material set',
    );
  }

  add(source, o, m) {
    if (source.entry || this.done) return;
    const g = source.g;
    const kind = assetKind(g, o, m, this.classifyFn);
    if (!kind) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const opt = assetKinds[kind];
    const names = Object.keys(g.attributes);
    const fields = names.map((name) => g.attributes[name]);
    const entry = (source.entry = {
      id: g.id,
      kind,
      class: opt,
      source,
      geometry: g,
      version: source.version,
      names,
      fields,
      versions: fields.map((f) => f.version),
      index: g.index,
      indexVersion: g.index?.version,
      state: FREE,
      drawLocks: 0,
      seen: -1,
      score: 10000,
      priority: 0,
      entered: -1,
      retry: 0,
      ramp: 0,
      displayed: -1,
      busy: false,
      cancel: false,
      label: g.name || o.name || m.name || kind,
    });
    this.entries.set(entry.id, entry);
    this.watched.add(entry);
  }

  record(encoder) {
    this.commands.encoder = encoder;
  }

  submitted() {
    this.commands.encoder = null;
    const list = this.commands.after;
    for (const fn of list) fn();
    list.length = 0;
  }

  lease(entry) {
    if (!entry.drawLocks++) this.watched.delete(entry);
  }
  unlease(entry) {
    if (--entry.drawLocks === 0 && this.entries.get(entry.id) === entry) this.watched.add(entry);
  }

  begin(frame) {
    this.focus.begin(frame);
    // Only selection ticks need scores for unassigned surfaces. Pending
    // compilations and every resident surface retain per-frame scoring,
    // LOD, eviction, focus and visibility, even during travel.
    this.needCandidates = !!(this.workerRegistered && this.focus.serial > 2 &&
      this.focus.serial % 2 === 0 && this.focus.serial >= this.skip &&
      frame.settings?.bakedAssets !== false && (!this.pending || this.pending.packet));
    if (this.focus.cut) this.cuts++;
    for (const a of this.watched) {
      const g = a.geometry;
      if (g.index !== a.index || g.index?.version !== a.indexVersion) {
        a.source.free();
        continue;
      }
      for (let i = 0; i < a.fields.length; i++) {
        if (a.fields[i].version !== a.versions[i] || g.attributes[a.names[i]] !== a.fields[i]) {
          a.source.free();
          break;
        }
      }
    }
  }

  touch(entry, o) {
    if (this.needCandidates === false && entry.state === FREE) return;
    this.focus.touch(entry, o);
  }

  submit(a) {
    if (!this.workerRegistered) {
      throw new Error('SurfacePages worker script or fallback handler not registered');
    }
    const packet = snapshot(a.geometry, a.kind);
    const jobId = ++this.job;
    this.pending = a;
    a.state = WAITING;
    a.busy = true;
    a.job = jobId;
    this.sent++;
    this.scheduled += (packet.mesh || packet.assembly).indices.length / 3;
    const request = {
      type: 'compile',
      id: jobId,
      source: packet,
      settings: this.settings,
      wasm: this.wasm,
    };
    const transfer = sourceBuffers(packet);
    this.workerPool.run(WORKER_ID, request, { transfer }).then(
      (data) => {
        if (this.done) return;
        if (data?.cache) this.cache = data.cache;
        if (this.pending?.job !== jobId) return;
        if (data?.error) {
          this.failure(this.pending, data.error);
          return;
        }
        this.pending.packet = data;
      },
      (err) => {
        if (this.done || this.pending?.job !== jobId) return;
        this.failure(this.pending, err);
        this.skip = this.focus.serial + 360;
      },
    );
  }

  failure(a, error) {
    if (this.done) return;
    this.failed++;
    if (this.warnings.length < 6) this.warnings.push(`${a?.label || 'worker'} ${String(error)}`);
    if (a) {
      a.retry = this.focus.serial + 720;
      this.retire(a);
    }
    this.pending = null;
  }

  retire(a) {
    if (this.pending === a) this.pending = null;
    this.resident.delete(a);
    if (a.page) {
      const p = a.page;
      p.users.delete(a);
      if (!p.users.size) {
        this.baker.invalidate(p.id);
        p.geometry = null;
        if (this.compiled.get(p.key) === p) this.compiled.delete(p.key);
        this.owners[p.layer] = null;
      }
    }
    const source = a.source;
    if (source.compiled) {
      this.geometryBytes -= source.compiled.bytes;
      destroyDraw(source.compiled, this.tracker);
      source.compiled = null;
      source.drawRangeOverride = null;
      if (this.streams) this.streams.bundleEpoch++;
    }
    a.page = null;
    a.state = FREE;
    a.busy = false;
    a.cancel = false;
    a.packet = null;
    a.ramp = 0;
    a.displayed = -1;
    a.info = null;
    a.ranges = null;
  }

  remove(source) {
    const e = source.entry;
    if (e) {
      this.retire(e);
      this.watched.delete(e);
      if (this.entries.get(e.id) === e) this.entries.delete(e.id);
      source.entry = null;
    }
  }

  invalidate(source) {
    if (!source?.entry) return;
    this.retire(source.entry);
    source.entry.retry = 0;
  }

  select() {
    let best = null;
    let rank = Infinity;
    const serial = this.focus.serial;
    const classes = {};
    for (const e of this.resident) classes[e.kind] = (classes[e.kind] || 0) + 1;
    for (const e of this.entries.values()) {
      if (e.seen !== serial || e.state !== FREE || e.retry > serial || e.score > e.class.reach) continue;
      const shares = Math.min(6, Math.log2(1 + e.instances));
      const priority = (classes[e.kind] ? e.score : Math.min(e.score * 0.117, 7.1)) / (1 + 0.115 * shares);
      e.priority = priority;
      if (priority < rank) {
        best = e;
        rank = priority;
      }
    }
    if (!best) return;
    if (this.owners.indexOf(null) < 0) {
      for (const item of this.resident) if (item.cancel) return;
      const victim = pickVictim(this.resident, serial, rank);
      if (!victim || (classes[best.kind] && victim.score < best.score * 1.21 && victim.seen === serial)) return;
      victim.cancel = true;
      return;
    }
    try {
      this.submit(best);
    } catch (error) {
      this.failure(best, error);
    }
  }

  receive(a, serial, timer) {
    const packet = a.packet;
    const { key, draw, info, bytes, thicknessMax } = packet;
    if (serial - a.seen > 23) {
      this.retire(a);
      return;
    }
    const estimate = (draw.first + draw.aliases.length) * (32 + a.source.channels * 4) +
      draw.encoded.byteLength + draw.indexCount * 4 + 32;
    if (estimate > this.memoryMax) {
      a.retry = Infinity;
      this.ignored++;
      this.retire(a);
      return;
    }
    if (estimate + this.geometryBytes > this.memoryMax) {
      const victim = pickVictim(this.resident, serial, a.priority);
      if (victim) {
        victim.cancel = true;
        return;
      }
      if ([...this.resident].some((x) => x.cancel)) return;
      a.retry = serial + 83;
      this.retire(a);
      return;
    }
    const layer = this.owners.indexOf(null);
    if (layer < 0) {
      this.retire(a);
      return;
    }
    const now = performance.now();
    let page = key && this.compiled.get(key);
    if (page) this.shared++;
    else {
      const id = `relief-${a.job}`;
      const conf = { layer, chart: draw.chart, version: revision, thicknessMax };
      if (bytes) this.copies += installPages(this.d, this.baker, layer, draw.chart, info.charts, bytes);
      const ticket = bytes ? this.baker.adopt(id, conf) : this.baker.enqueue(id, packet.prepared, conf);
      page = {
        key,
        id,
        layer,
        chart: draw.chart,
        charts: info.charts,
        ticket,
        users: new Set(),
        persist: !bytes && !!key && this.cache.enabled,
      };
      if (page.persist) page.geometry = { draw, info, thicknessMax };
      this.owners[layer] = page;
      if (key) this.compiled.set(key, page);
    }
    page.users.add(a);
    a.page = page;
    a.state = TRACING;
    a.entered = serial;
    a.info = info;
    this.resident.add(a);
    const q = prepareDraw(
      this.d,
      this.streams.pack,
      a.source,
      draw,
      this.relay,
      timer,
      this.commands.encoder ? this.commands : null,
      this.tracker,
      this.scope,
    );
    this.geometryBytes += q.bytes;
    this.bytesPeak = Math.max(this.bytesPeak, this.geometryBytes);
    a.source.compiled = q;
    if (this.streams) this.streams.bundleEpoch++;
    q.bind = this.bind(q.uniform, q.tangents);
    a.args = new Float32Array(8);
    a.args.set(page.ticket.params);
    a.args.set([draw.first, draw.aliases.length, 0, 0], 4);
    this.d.queue.writeBuffer(q.uniform, 0, a.args);
    a.ranges = draw.ranges;
    a.lod = 0;
    a.packet = null;
    this.received++;
    this.pending = null;
    info.installMs = performance.now() - now;
    info.levels = a.ranges.map((l) => l.length / 3);
    this.history.push({ ...info, label: a.label, cache: !!bytes, assembly: a.source.count / 3 });
    if (this.history.length > 22) this.history.shift();
  }

  persist(page) {
    if (this.done || !this.workerRegistered || !page.key || page.ticket.invalidated) return;
    const geometry = page.geometry;
    if (!geometry) return;
    page.geometry = null;
    const task = storePages(this.d, this.baker, page.layer, page.chart, page.charts).then((bytes) => {
      if (this.done || !this.workerRegistered) return;
      this.writes++;
      const g = geometry.draw;
      const parts = [bytes, g.encoded, g.aliases, g.part, g.indexStream].filter(Boolean);
      return this.workerPool.run(
        WORKER_ID,
        { type: 'store', key: page.key, bytes, geometry, settings: this.settings },
        { transfer: parts.map((v) => v.buffer) },
      ).then((res) => {
        if (res?.cache) this.cache = res.cache;
      }).finally(() => {
        this.writes = Math.max(0, this.writes - 1);
      });
    }).catch(() => {
      this.stored++;
    }).finally(() => {
      this.pendingWrite.delete(task);
    });
    this.pendingWrite.add(task);
  }

  async flush() {
    if (!this.workerRegistered || this.done) return this.cache;
    for (const page of this.saves.splice(0)) this.persist(page);
    await Promise.allSettled([...this.pendingWrite]);
    if (!this.done) {
      try {
        const res = await this.workerPool.run(WORKER_ID, { type: 'flush', settings: this.settings });
        if (res?.cache) this.cache = res.cache;
      } catch {
        // Ignore flush failure during teardown
      }
    }
    return this.cache;
  }

  update(frame) {
    if (this.done) return;
    const enabled = frame.settings?.bakedAssets !== false;
    const focus = this.focus;
    const serial = focus.serial;
    const dt = clamp(frame.dt || 1 / 60, 1 / 120, 0.055);
    if (this.pending?.packet) {
      try {
        this.receive(this.pending, serial, frame.profiler);
      } catch (error) {
        this.failure(this.pending, error);
      }
    }
    let instances = 0;
    let drawn = 0;
    let saved = 0;
    for (const a of Array.from(this.resident)) {
      const ticket = a.page.ticket;
      if (ticket.error) {
        this.failure(a, ticket.error);
        continue;
      }
      if (ticket.ready && a.busy) {
        a.busy = false;
        a.state = READY;
        this.completed++;
        if (a.page.persist) {
          a.page.persist = false;
          this.saves = this.saves.filter((s) => !s.ticket.invalidated);
          this.saves.push(a.page);
        }
      }
      const q = a.source;
      if (a.cancel) {
        a.ramp -= dt * 5.7;
        if (a.ramp <= 0 || serial - a.seen > 5) {
          this.retire(a);
          a.retry = serial + 125;
          this.evictions++;
          continue;
        }
      } else if (ticket.ready && enabled) {
        a.ramp = Math.min(1, a.ramp + dt * 3.84);
      }
      const gain = enabled ? pageGain(a.ramp) : 0;
      if (gain !== a.displayed) {
        a.displayed = gain;
        a.args[6] = gain;
        this.d.queue.writeBuffer(q.compiled.uniform, 0, a.args);
      }
      if (a.seen !== serial) continue;
      const lod = gain > 0.999 ? chooseRange(a.ranges, a.pixels, a.lod) : 0;
      if (a.lod !== lod) {
        a.lod = lod;
        this.switches++;
      }
      q.drawRangeOverride = lod ? a.ranges[lod] : null;
      if (gain > 0) {
        instances += a.instances;
        drawn++;
        if (lod) saved += (a.instances * (a.ranges[0].length - a.ranges[lod].length)) / 3;
      }
    }
    this.active = { instances, drawn, saved };
    if (!enabled || serial < this.skip) return;
    const timer = frame.profiler;
    const sample = timer?.samples?.at?.(-1);
    if (sample?.assetBake && this.lastStep > 0 && this.lastFrame !== sample.frame) {
      this.lastFrame = sample.frame;
      this.perPixel = 0.79 * this.perPixel + 0.21 * (sample.assetBake / this.lastStep);
    }
    const b = this.baker.stats();
    const busy = focus.speed > 43 || sample?.total > 18.4;
    if (b.active || b.queued) {
      const m = clamp(Math.round((busy ? 0.57 : 1.17) / Math.max(this.perPixel, 0.00005)), 1120, 16384);
      this.budget = m;
      this.baker.step(m, timer?.stamp?.('assetBake'), this.commands.encoder ? this.commands : null);
      this.lastStep = m;
    }
    if (!this.pending && b.queued < 1 && serial > 2 && serial % 2 === 0 && this.workerRegistered) {
      this.select();
    }
    if (this.saves.length && this.pendingWrite.size < 1 && !busy && serial % 8 === 0 && this.writes < 2) {
      this.persist(this.saves.shift());
    }
  }

  stats() {
    const b = this.baker.stats();
    return {
      ...b,
      ...this.active,
      gpuCopies: this.relay.jobs,
      gpuCopyBytes: this.relay.bytes,
      submittedParts: this.sent,
      compiled: this.received,
      ready: this.completed,
      pageReferences: this.resident.size,
      visibleTypes: [...new Set(Array.from(this.resident, (x) => x.kind))],
      registered: this.entries.size,
      shared: this.shared,
      evicted: this.evictions,
      errors: this.failed,
      warnings: this.warnings.slice(),
      budget: this.budget,
      speed: this.focus.speed,
      cut: this.cuts,
      skipped: this.ignored,
      cache: { ...this.cache, namespace: this.settings.cacheNamespace, uploaded: this.copies, readFaults: this.stored },
      levelChanges: this.switches,
      geometry: this.geometryBytes,
      geometryCap: this.memoryMax,
      peakGeometry: this.bytesPeak,
      library: this.library.stats?.() ?? null,
      workers: this.workerPool.stats(),
      last: this.history.slice(-6),
      disposed: this.done,
    };
  }

  dispose() {
    if (this.done) return;
    this.done = true;
    for (const e of Array.from(this.entries.values())) this.retire(e);
    this.entries.clear();
    this.watched.clear();
    this.resident.clear();
    this.compiled.clear();
    this.owners.fill(null);
    if (this.ownsWorkerPool) this.workerPool.dispose();
    this.submitted();
    this.relay.dispose();
    this.baker.dispose();
    if (this.blank) {
      if (this.tracker) this.tracker.release(this.blank);
      else this.blank.destroy();
      this.blank = null;
    }
    if (this.ownsLibrary) this.library.dispose?.();
    this.neutral = null;
  }
}
