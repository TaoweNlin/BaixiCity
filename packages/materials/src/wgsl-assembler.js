/**
 * Named WGSL chunk registry and assembler.
 *
 * Replaces ad-hoc template concatenation with explicit chunk registration,
 * dependency-ordered topological expansion, deduplication, line-offset source
 * mapping, and optional hook slots with neutral fallbacks so core shaders
 * compile cleanly without reverse imports into sibling Level 3 packages.
 */

const DEFAULT_HOOK_FALLBACKS = Object.freeze({
  'vertex.wind': /* wgsl */`
fn ecologyWind(pos:vec3f,uv:vec2f,time:f32)->vec3f{
  let phase=time*1.35+dot(pos.xz,vec2f(.73,.41));
  let sway=sin(phase)+.35*sin(phase*2.17);
  let h=clamp(uv.y,0.,1.);
  return vec3f(sway*.028,0.,.019*cos(phase*1.12))*(h*h);
}
`,
  'surface.visibility': /* wgsl */`
fn branchInView(world:vec3f,clipXY:vec2f)->bool{
  return false;
}
`,
  'lighting.tiled': /* wgsl */`
struct Lamp { sphere:vec4f, spot:vec4f, lumens:vec4f, axis:vec4f, }
struct Bundle { value:array<Lamp>, }
struct Tile { count:u32, index:array<u32,63>, }
fn binFor(p:vec2u)->u32{ return 0u; }
fn afIntensity(lamp:Lamp,li:vec3f,d2:f32)->f32{ return 0.; }
`,
  'lighting.radiance': /* wgsl */`
@group(2) @binding(3) var afRadianceAtlas:texture_2d_array<f32>;
@group(2) @binding(4) var<uniform> afRadianceBox:vec4f;
fn localRadiance(world:vec3f,dir:vec3f,rough:f32,fallback:vec3f,s:sampler)->vec3f{
  return fallback;
}
`,
  'lighting.trace': /* wgsl */`
fn lodFromRay(dist:f32,rough:f32)->f32{ return rough*4.; }
fn rayTrace(origin:vec3f,n:vec3f,dir:vec3f,rough:f32,stride:f32,steps:i32)->vec4f{
  return vec4f(0.,0.,0.,0.);
}
`,
  'lighting.foliage': /* wgsl */`
fn foliageScatter(albedo:vec3f,n:vec3f,v:vec3f,l:vec3f,sun:vec3f)->vec3f{
  return vec3f(0.);
}
`,
  'geometry.instances': /* wgsl */`
struct Item {
  r0: vec4f, r1: vec4f, r2: vec4f, tint: vec4f, bounds: vec4f,
}
struct Model {
  matrix: mat4x4f, extent: vec4f,
}
struct Slot { source:u32, parent:u32, }
`,
});

/**
 * Standard named hook slot identifiers supported by `mesh-wgsl.js` and plugins.
 */
export const WGSL_HOOK_SLOTS = Object.freeze(Object.keys(DEFAULT_HOOK_FALLBACKS));

function countLines(text) {
  let lines = 1;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) lines++;
  }
  return lines;
}

export class WgslAssembler {
  /**
   * @param {{ installDefaultHooks?: boolean }} [options]
   */
  constructor(options = {}) {
    /** @type {Map<string, { name: string, code: string, deps: string[], source: string }>} */
    this.chunks = new Map();
    /** @type {Map<string, string>} */
    this.defaults = new Map();

    if (options.installDefaultHooks !== false) {
      for (const [name, code] of Object.entries(DEFAULT_HOOK_FALLBACKS)) {
        this.defaults.set(name, code);
      }
    }
  }

  /**
   * Register or override a named WGSL chunk.
   * @param {string} name
   * @param {string} wgsl
   * @param {{ deps?: ReadonlyArray<string>, source?: string }} [meta]
   */
  registerChunk(name, wgsl, meta = {}) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('Chunk name must be a non-empty string');
    }
    if (typeof wgsl !== 'string') {
      throw new TypeError(`Chunk "${name}" WGSL must be a string`);
    }
    this.chunks.set(name, {
      name,
      code: wgsl,
      deps: Array.isArray(meta.deps) ? [...meta.deps] : [],
      source: meta.source || name,
    });
    return this;
  }

  /**
   * Remove a registered chunk (falls back to default hook if one exists).
   * @param {string} name
   */
  unregisterChunk(name) {
    return this.chunks.delete(name);
  }

  /**
   * Returns true if a chunk is explicitly registered or has a default fallback.
   * @param {string} name
   */
  hasChunk(name) {
    return this.chunks.has(name) || this.defaults.has(name);
  }

  /**
   * Retrieve an explicitly registered chunk (or default fallback when requested).
   * @param {string} name
   * @param {{ includeDefault?: boolean }} [opts]
   * @returns {string | undefined}
   */
  getChunk(name, opts = {}) {
    const entry = this.chunks.get(name);
    if (entry) return entry.code;
    if (opts.includeDefault !== false) return this.defaults.get(name);
    return undefined;
  }

  /**
   * Set or replace the neutral fallback WGSL for a hook slot.
   * @param {string} slot
   * @param {string} wgsl
   */
  setDefaultHook(slot, wgsl) {
    if (typeof slot !== 'string' || !slot.trim()) {
      throw new TypeError('Hook slot name must be a non-empty string');
    }
    this.defaults.set(slot, String(wgsl));
    return this;
  }

  /**
   * List all registered chunk names.
   * @returns {string[]}
   */
  listChunks() {
    return [...this.chunks.keys()];
  }

  /**
   * List all hook slots (registered or fallback).
   * @returns {string[]}
   */
  listHooks() {
    return [...this.defaults.keys()];
  }

  /**
   * Resolve a hook slot's code (prefers explicit registration, then default).
   * Throws in strict mode if neither exists.
   * @param {string} slot
   * @param {{ strict?: boolean, overrides?: Record<string, string> }} [opts]
   */
  resolveHook(slot, opts = {}) {
    if (opts.overrides && typeof opts.overrides[slot] === 'string') {
      return { code: opts.overrides[slot], source: `override:${slot}`, isDefault: false };
    }
    const explicit = this.chunks.get(slot);
    if (explicit) {
      return { code: explicit.code, source: explicit.source, isDefault: false };
    }
    const fallback = this.defaults.get(slot);
    if (fallback !== undefined && !opts.strict) {
      return { code: fallback, source: `default:${slot}`, isDefault: true };
    }
    throw new Error(`Missing WGSL hook chunk "${slot}"`);
  }

  /**
   * Assemble an ordered list of named chunks (expanding `deps` topologically
   * and deduplicating shared chunks) followed by an optional body string.
   *
   * @param {ReadonlyArray<string>} chunkNames
   * @param {{
   *   body?: string,
   *   bodySource?: string,
   *   strict?: boolean,
   *   overrides?: Record<string, string>,
   * }} [opts]
   * @returns {{
   *   code: string,
   *   chunks: string[],
   *   missing: string[],
   *   usedDefaults: string[],
   *   sourceMap: Array<{ name: string, source: string, startLine: number, endLine: number }>,
   *   resolveLine: (line: number) => { name: string, source: string, localLine: number } | null,
   * }}
   */
  assemble(chunkNames, opts = {}) {
    const strict = !!opts.strict;
    const overrides = opts.overrides || null;
    const visited = new Set();
    const visiting = new Set();
    const ordered = [];
    const missing = [];
    const usedDefaults = [];

    const visit = (name) => {
      if (visited.has(name)) return;
      if (visiting.has(name)) {
        throw new Error(`Circular WGSL chunk dependency detected involving "${name}"`);
      }
      visiting.add(name);

      if (overrides && typeof overrides[name] === 'string') {
        ordered.push({ name, code: overrides[name], source: `override:${name}` });
      } else if (this.chunks.has(name)) {
        const entry = this.chunks.get(name);
        for (const dep of entry.deps) visit(dep);
        ordered.push({ name: entry.name, code: entry.code, source: entry.source });
      } else if (this.defaults.has(name)) {
        if (strict) {
          throw new Error(`Missing explicit WGSL chunk "${name}" (strict mode forbids default fallback)`);
        }
        usedDefaults.push(name);
        ordered.push({ name, code: this.defaults.get(name), source: `default:${name}` });
      } else {
        missing.push(name);
        if (strict) {
          throw new Error(`Missing WGSL chunk "${name}"`);
        }
      }

      visiting.delete(name);
      visited.add(name);
    };

    for (const name of chunkNames) visit(name);

    if (typeof opts.body === 'string' && opts.body.length > 0) {
      ordered.push({ name: '__body__', code: opts.body, source: opts.bodySource || 'body' });
    }

    const parts = [];
    const sourceMap = [];
    let cursor = 1;
    for (const entry of ordered) {
      const code = entry.code.endsWith('\n') ? entry.code : entry.code + '\n';
      const lineCount = countLines(code) - 1;
      sourceMap.push({
        name: entry.name,
        source: entry.source,
        startLine: cursor,
        endLine: cursor + Math.max(0, lineCount - 1),
      });
      parts.push(code);
      cursor += lineCount;
    }

    const code = parts.join('');
    return {
      code,
      chunks: ordered.map((e) => e.name),
      missing,
      usedDefaults,
      sourceMap,
      resolveLine(line) {
        if (!Number.isInteger(line) || line < 1) return null;
        for (const seg of sourceMap) {
          if (line >= seg.startLine && line <= seg.endLine) {
            return { name: seg.name, source: seg.source, localLine: line - seg.startLine + 1 };
          }
        }
        return null;
      },
    };
  }

  /**
   * Expand `// @hook <name>` directives inside a WGSL template string.
   * Useful for plugins that declare inline hook points.
   * @param {string} template
   * @param {{ strict?: boolean, overrides?: Record<string, string> }} [opts]
   */
  expandHooks(template, opts = {}) {
    const usedDefaults = [];
    const missing = [];
    const code = template.replace(/^[ \t]*\/\/\s*@hook\s+([A-Za-z0-9_.-]+)[ \t]*$/gm, (_m, slot) => {
      try {
        const resolved = this.resolveHook(slot, opts);
        if (resolved.isDefault) usedDefaults.push(slot);
        return resolved.code;
      } catch (err) {
        if (opts.strict) throw err;
        missing.push(slot);
        return `/* missing hook: ${slot} */`;
      }
    });
    return { code, usedDefaults, missing };
  }

  clear() {
    this.chunks.clear();
  }
}

/**
 * Create a new `WgslAssembler` instance.
 * @param {{ installDefaultHooks?: boolean }} [options]
 */
export function createWgslAssembler(options = {}) {
  return new WgslAssembler(options);
}
