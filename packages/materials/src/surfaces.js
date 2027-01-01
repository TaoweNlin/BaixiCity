import * as T from 'three';
import {createOpaqueDepth} from './opaque-depth.js';
import { fixed, upload, set, shader } from '@arcforge2/gpu';
import { createFormBaker, formTag } from '@arcforge2/baker';
import { MaterialRegistry } from './registry.js';
import { GFORMATS, alphaBlend, addBlend } from './standard.js';
import { surfaceRecipe } from './detail-pass.js';
import {
  assembleWorldProgram,
  assembleGBufferOutput,
  assembleClearOutput,
  tideOutput,
  geometryFormat,
  metadata,
} from './mesh-wgsl.js';

/**
 * Create the WebGPU BindGroupLayout and PipelineLayout set for world/material/
 * transparent/detail passes. Matches the ArcForge 2.0 GPU ABI (§6).
 *
 * @param {GPUDevice} d
 */
export function createMaterialLayouts(d) {
  const { VERTEX: V, FRAGMENT: F } = typeof GPUShaderStage !== 'undefined'
    ? GPUShaderStage
    : { VERTEX: 0x1, FRAGMENT: 0x2 };

  const uniform = (binding, visibility = F) => ({ binding, visibility, buffer: { type: 'uniform' } });
  const sampler = (binding) => ({ binding, visibility: F, sampler: { type: 'filtering' } });
  const image = (binding) => ({ binding, visibility: F, texture: { sampleType: 'float' } });
  const arrayImage = (binding) => ({
    binding,
    visibility: F,
    texture: { sampleType: 'float', viewDimension: '2d-array' },
  });

  const world = d.createBindGroupLayout({
    label: 'Scene transforms',
    entries: [
      uniform(0, V | F),
      ...[1, 2, 3].map((binding) => ({ binding, visibility: V, buffer: { type: 'read-only-storage' } })),
      uniform(4, V),
      { binding: 5, visibility: F, texture: { sampleType: 'uint' } },
    ],
  });
  const material = d.createBindGroupLayout({
    label: 'Material atlas',
    entries: [
      uniform(0, V | F),
      image(1),
      image(2),
      image(3),
      image(4),
      sampler(5),
      sampler(6),
      image(7),
      image(8),
      image(9),
      uniform(10),
      image(11),
    ],
  });
  const clear = d.createBindGroupLayout({
    label: 'Transmission',
    entries: [
      image(0),
      sampler(1),
      image(2),
      arrayImage(3),
      uniform(4),
      { binding: 5, visibility: F, texture: { sampleType: 'unfilterable-float' } },
      { binding: 6, visibility: F, texture: { sampleType: 'depth' } },
      image(7),
      ...[8, 9].map((binding) => ({ binding, visibility: F, buffer: { type: 'read-only-storage' } })),
    ],
  });
  const detail = d.createBindGroupLayout({
    label: 'Relightable modules',
    entries: [
      arrayImage(0),
      arrayImage(1),
      arrayImage(2),
      uniform(3, V | F),
      { binding: 4, visibility: V, buffer: { type: 'read-only-storage' } },
      arrayImage(5),
      arrayImage(6),
    ],
  });

  const detailedLayout = d.createPipelineLayout({ bindGroupLayouts: [world, material, detail] });
  const opaqueLayout = d.createPipelineLayout({ bindGroupLayouts: [world, material] });
  const clearLayout = d.createPipelineLayout({ bindGroupLayouts: [world, material, clear] });
  return { world, material, clear, detail, opaqueLayout, clearLayout, detailedLayout };
}

/**
 * Default neutral 256-float window-light/curtain uniform table when no arch
 * plugin or `WorldDataProvider.getWindowLightTable()` supplies one.
 */
function defaultFacadeTableData() {
  return new Float32Array(256);
}

/**
 * Decoupled runtime material & pipeline compiler backed by `MaterialRegistry`,
 * `WgslAssembler`, `@arcforge2/gpu` (`ResourceTracker`), and `@arcforge2/baker`
 * (`createFormBaker`).
 *
 * Zero hardcoded plugin imports: games and tests register only the plugins
 * they need on `options.registry`.
 */
export class Materials {
  /**
   * @param {GPUDevice | { device: GPUDevice, resources?: import('@arcforge2/gpu').ResourceTracker }} deviceOrEngine
   * @param {import('@arcforge2/gpu').TextureBank} bank
   * @param {ReturnType<typeof createMaterialLayouts>} layout
   * @param {{
   *   registry?: MaterialRegistry,
   *   product?: boolean,
   *   detail?: boolean,
   *   rocks?: { views?: any[], soil?: any[], crownView?: any, dispose?: () => void } | null,
   *   sward?: any,
   *   undergrowthTexture?: any,
   *   facadeTableData?: Float32Array | (() => Float32Array),
   *   formOptions?: import('@arcforge2/baker').FormBakerOptions,
   *   tracker?: import('@arcforge2/gpu').ResourceTracker | null,
   *   scope?: string,
   *   strictHooks?: boolean,
   * }} [options={}]
   */
  constructor(deviceOrEngine, bank, layout, options = {}) {
    const isEngine = !!(deviceOrEngine && typeof deviceOrEngine === 'object' && 'device' in deviceOrEngine && deviceOrEngine.device);
    this.d = isEngine ? deviceOrEngine.device : deviceOrEngine;
    this.engine = isEngine ? deviceOrEngine : null;
    this.tracker = options.tracker ?? (isEngine ? deviceOrEngine.resources : null) ?? null;
    this.scope = options.scope ?? 'persistent';
    this.bank = bank;
    this.layout = layout;
    this.registry = options.registry || new MaterialRegistry();
    this.ownsRegistry = !options.registry;
    this.product = !!options.product;
    const maxVertexStorage = this.d?.limits?.maxStorageBuffersInVertexStage;
    this.supportsDetailed = typeof maxVertexStorage === 'number' ? maxVertexStorage >= 4 : true;
    this.detail = Boolean(options.detail && this.supportsDetailed);
    this.strictHooks = !!options.strictHooks;
    this.disposed = false;
    this.generation = this.engine?.generation ?? 0;

    // Neutral fallbacks when optional terrain/arch plugins are absent.
    this.rocks = options.rocks || {
      views: [],
      soil: [],
      crownView: bank.fallback,
      dispose() {},
    };
    this.ownsRocks = !options.rocks;

    const swardSource = options.sward ?? options.undergrowthTexture ?? null;
    this.sward = swardSource ? (swardSource.isTexture || swardSource.data ? bank.get(swardSource) : swardSource) : bank.fallback;

    this.forms = createFormBaker(this.engine || this.d, bank, {
      ...(options.formOptions || {}),
      tracker: this.tracker || undefined,
      scope: this.scope,
    });

    const tableBytes = typeof options.facadeTableData === 'function'
      ? options.facadeTableData()
      : options.facadeTableData || defaultFacadeTableData();
    const bufUniform = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.UNIFORM : 0x40;
    this.facadeTable = fixed(this.d, 'Materials / facade table', tableBytes, bufUniform);
    if (this.tracker) {
      this.tracker.track('buffer', this.facadeTable, tableBytes.byteLength, this.scope, 'Materials / facade table');
    }

    this.seen = new WeakMap();
    this.pending = [];
    this.finished = false;
    this.map = new Map();
    this.programs = new Map();
    this.alloc = 0;
    this.dynamic = new Set();
    this.warming = false;

    this._assembleChunks();
    this._buildCorePipelines();
  }

  _assembleChunks() {
    const asm = this.registry.assembler;
    const opts = { strict: this.strictHooks };
    this._worldWGSL = {
      0: assembleWorldProgram(asm, 0, false, opts),
      1: assembleWorldProgram(asm, 1, false, opts),
      4: assembleWorldProgram(asm, 4, false, opts),
    };
    this._detailedWorld = {
      0: assembleWorldProgram(asm, 0, true, opts),
      1: assembleWorldProgram(asm, 1, true, opts),
      4: assembleWorldProgram(asm, 4, true, opts),
    };
    this._gbufferOutput = assembleGBufferOutput(asm, false, opts);
    this._detailedGBuffer = assembleGBufferOutput(asm, true, opts);
    this._clearOutput = assembleClearOutput(asm, opts);
  }

  _buildCorePipelines() {
    this.shadows = shader(this.d, 'Materials / shadow depth', this._worldWGSL[0]);
    this.depthUniformFree=true;
    this.rigidDepth=createOpaqueDepth(this.d,this.shadows,this.layout.opaqueLayout,geometryFormat[0]);
    this.shell = this.d.createRenderPipeline({
      label: 'Materials / shell prepass',
      layout: this.layout.opaqueLayout,
      vertex: { module: this.shadows, entryPoint: 'envelopeDepth', buffers: geometryFormat[0] },
      primitive: { cullMode: 'back' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater', depthBias: -1 },
    });
  }

  /**
   * Retrieve or compile a cached render pipeline variant.
   * @param {string} key
   * @param {() => GPURenderPipelineDescriptor} build
   */
  pipeline(key, build) {
    let p = this.programs.get(key);
    if (!p) {
      const desc = build();
      p = { order: this.programs.size, pipe: null, failure: undefined };
      this.programs.set(key, p);
      if (this.warming && typeof this.d.createRenderPipelineAsync === 'function') {
        const task = this.d.createRenderPipelineAsync(desc).then(
          (pipe) => { p.pipe = pipe; },
          (e) => { p.failure = String(e?.message || e); },
        );
        this.pending.push(task);
      } else {
        p.pipe = this.d.createRenderPipeline(desc);
      }
    } else if (!p.pipe && !this.warming) {
      if (p.failure) throw new Error(`${key} ${p.failure}`);
      p.pipe = this.d.createRenderPipeline(build());
    }
    return p;
  }

  make(desc, m, culled, clear, channels) {
    const buffers = geometryFormat[channels];
    const common = this._worldWGSL[channels];
    const alpha = !!m.alphaTest;
    const add = m.blending === T.AdditiveBlending;
    const detailed = !!this.detail && !clear && surfaceRecipe(desc, m) !== 0;
    const key = [desc.id, culled, +clear, +add, +alpha, channels, +detailed].join('.');
    const d = this.d;
    const tag = `z.${culled}.${alpha}`;

    const shadow = this.pipeline(tag, () => ({
      label: tag,
      layout: this.layout.opaqueLayout,
      vertex: { module: this.shadows, entryPoint: 'shadowVertex', buffers: geometryFormat[0] },
      fragment: { module: this.shadows, entryPoint: alpha ? 'cutShadow' : 'fadeShadow', targets: [] },
      primitive: { cullMode: culled },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less', depthBias: 1, depthBiasSlopeScale: 1.354 },
    }));

    const surface = this.pipeline(key, () => {
      const prefix = detailed ? this._detailedWorld[channels] : common;
      const suffix = desc.customVertex ? '' : clear ? this._clearOutput : detailed ? this._detailedGBuffer : this._gbufferOutput;
      const module = shader(d, key, prefix + desc.wgsl + suffix);
      return {
        label: key,
        layout: clear ? this.layout.clearLayout : detailed ? this.layout.detailedLayout : this.layout.opaqueLayout,
        vertex: { module, entryPoint: desc.customVertex || 'meshVertex', buffers },
        fragment: {
          module,
          entryPoint: 'fragment',
          targets: clear
            ? [{ format: 'rgba16float', blend: add ? addBlend : alphaBlend }]
            : GFORMATS.map((format) => ({ format })),
        },
        primitive: { cullMode: culled },
        depthStencil: { format: 'depth32float', depthWriteEnabled: !clear, depthCompare: 'greater-equal' },
      };
    });

    const mirror = () => {
      if (!surface.tide?.pipe) {
        surface.tide = this.pipeline('mirror.' + key, () => {
          const spark = !!desc.mirrorGlow;
          const module = shader(d, 'Tide / ' + key, common + desc.wgsl + (spark ? '' : tideOutput));
          return {
            label: 'Tide / ' + key,
            layout: this.layout.opaqueLayout,
            vertex: { module, entryPoint: desc.customVertex || 'meshVertex', buffers },
            fragment: {
              module,
              entryPoint: spark ? 'fragment' : 'reflectedFragment',
              targets: [{
                format: 'rgba16float',
                blend: spark ? { color: addBlend.color, alpha: { srcFactor: 'zero', dstFactor: 'one' } } : undefined,
              }],
            },
            primitive: { cullMode: culled, frontFace: 'cw' },
            depthStencil: { format: 'depth32float', depthWriteEnabled: !spark, depthCompare: 'greater-equal' },
          };
        });
      }
      return surface.tide.pipe;
    };

    return {
      mirror,
      detailed,
      reflectable: (!clear || !!desc.mirrorGlow) && desc.shade !== 4 && !m.userData?.skipTide,
      surface: surface.pipe,
      order: surface.order,
      shadow: shadow.pipe,
      depthSort: shadow.order,
    };
  }

  /**
   * Pre-warm shader pipelines for a scene graph subtree.
   */
  prime(root, mirror = true) {
    if (!root || this.finished || this.disposed) return;
    const one = (o, m) => {
      if (!m || (m.colorWrite === false && m.depthWrite === false)) return;
      const channels = metadata(o.geometry);
      const bit = 1 << (channels + (o.userData?.trim ? 6 : 0));
      const seen = this.seen.get(m) || 0;
      if (seen & bit) return;
      this.seen.set(m, seen | bit);
      const desc = this.registry.resolve(o, m, { object: o, material: m });
      if (!desc) return;
      const side = m.side === T.DoubleSide ? 'none' : m.side === T.BackSide ? 'front' : 'back';
      const data = this.make(desc, m, side, !!desc.transparent, channels);
      if (mirror && data.reflectable && !o.userData?.skipTide) data.mirror();
    };

    this.warming = true;
    try {
      root.traverse((o) => {
        if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position?.count) return;
        if (Array.isArray(o.material)) {
          for (const m of o.material) one(o, m);
        } else {
          one(o, o.material);
        }
      });
    } finally {
      this.warming = false;
    }
  }

  async ready() {
    this.finished = true;
    await Promise.all(this.pending);
    for (const [id, p] of this.programs) {
      if (p.failure) throw new Error(`Graphics program ${id}: ${p.failure}`);
    }
    this.pending.length = 0;
  }

  /**
   * Resolve or create the GPU uniform buffer, bind group, and pipeline handle
   * for a mesh/material pair.
   */
  resolve(o, m) {
    const { map, bank, d, tracker } = this;
    const channels = metadata(o.geometry);
    const desc = this.registry.resolve(o, m, { object: o, material: m });
    const trimTag = o.userData?.trim ? '.trim' : '';
    const curveTag = o.geometry?.userData?.curved || o.userData?.curved ? '.curve' : '';
    const key = `${m.id}/${channels}.${desc.id}${trimTag}${curveTag}`;

    const cached = map.get(key);
    if (cached) return cached;

    const clear = !!desc.transparent;
    const cast = !!desc.castShadow && !clear;
    const culled = m.side === T.DoubleSide ? 'none' : m.side === T.BackSide ? 'front' : 'back';
    const data = new Float32Array(32);
    data.set([
      1, 1, 1, 1,
      0, 0, 0, 1,
      m.roughness ?? 0.716,
      m.metalness ?? 0,
      m.alphaTest || 0,
      0,
      desc.masks || 0,
      +(!!(m.vertexColors || (o.userData?.vertexColor && o.geometry?.attributes?.color))),
      desc.shade || 0,
      desc.mode || 0,
    ]);
    data[12] += 256 * formTag(o, m, desc) + 2048 * (this.detail ? surfaceRecipe(desc, m) : 0);
    if (m.color?.toArray) m.color.toArray(data, 0);
    data[3] = m.opacity ?? 1;
    if (m.emissive?.clone) m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1).toArray(data, 4);
    if (desc.params) data.set(desc.params, 16);
    desc.dynamic?.(data);

    const isDynamic = !!(desc.dynamic || m.userData?.dynamicColor);
    const bufUniform = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.UNIFORM : 0x40;
    const buffer = isDynamic ? upload(d, key, 128) : fixed(d, key, data, bufUniform);
    if (tracker) tracker.track('buffer', buffer, 128, this.scope, `mat:${key}`);

    const texs = [0, 1, 2, 3].map((i) =>
      (desc.earth
        ? this.rocks.soil?.[i]
        : desc.mineral
          ? this.rocks.views?.[i]
          : desc.streetMaps && i >= 2
            ? this.rocks.views?.[i - 1]
            : null) ?? bank.get(desc.textures?.[i])
    );
    const imprintView = bank.get(m.userData?.imprint || m.imprint);
    const bind = set(
      d,
      this.layout.material,
      [buffer, ...texs, bank.rep, bank.edge, this.rocks.crownView || bank.fallback, imprintView, this.sward, this.facadeTable, this.forms.view],
      desc.id,
    );

    const q = {
      key,
      live: true,
      layer: m.userData?.renderLayer ?? m.userData?.zxLayer,
      sort: ++this.alloc,
      bind,
      buffer,
      clear,
      cast,
      ...this.make(desc, m, culled, clear, channels),
      // Explicit opt-in. A custom projection or a shader with non-standard
      // opacity must never be inferred safe from its material name.
      coverageDepth:desc.rigidOpaque===true&&!clear ? this.rigidDepth(desc,m,culled) : null,
    };

    if (isDynamic) {
      const isVehicle = desc.id === 'vehicle.finish';
      q.update = (tide) => {
        if (desc.dynamic) desc.dynamic(data);
        else if (m.color?.toArray) m.color.toArray(data, 0);
        if (isVehicle) data[11] = +(!!tide?.rear && (data[31] & 1048576) !== 0);
        d.queue.writeBuffer(buffer, 0, data);
      };
      this.dynamic.add(q);
    }

    q.dispose = () => {
      if (!q.live) return;
      q.live = false;
      m.removeEventListener?.('dispose', q.dispose);
      if (tracker) tracker.release(buffer);
      else buffer.destroy();
      this.dynamic.delete(q);
      map.delete(key);
    };
    m.addEventListener?.('dispose', q.dispose);
    map.set(key, q);
    return q;
  }

  /**
   * Update dynamic material uniform buffers prior to rendering.
   */
  prepare(tide) {
    for (const entry of this.dynamic) entry.update(tide);
  }

  /**
   * Rebuild GPU state after `device.lost` recovery while keeping the registry
   * and plugin configuration intact.
   * @param {GPUDevice} nextDevice
   * @param {ReturnType<typeof createMaterialLayouts>} nextLayout
   * @param {import('@arcforge2/gpu').TextureBank} nextBank
   * @param {Float32Array} [nextFacadeTableData]
   */
  recreate(nextDevice, nextLayout, nextBank, nextFacadeTableData) {
    this.disposeResourcesOnly();
    this.d = nextDevice;
    this.layout = nextLayout;
    this.bank = nextBank;
    this.generation = this.engine?.generation ?? (this.generation + 1);
    this.seen = new WeakMap();
    this.pending = [];
    this.finished = false;
    this.forms = createFormBaker(this.engine || this.d, this.bank, {
      tracker: this.tracker || undefined,
      scope: this.scope,
    });
    const tableBytes = nextFacadeTableData || defaultFacadeTableData();
    const bufUniform = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.UNIFORM : 0x40;
    this.facadeTable = fixed(this.d, 'Materials / facade table', tableBytes, bufUniform);
    if (this.tracker) {
      this.tracker.track('buffer', this.facadeTable, tableBytes.byteLength, this.scope, 'Materials / facade table');
    }
    this._assembleChunks();
    this._buildCorePipelines();
  }

  disposeResourcesOnly() {
    for (const item of [...this.map.values()]) item.dispose();
    this.map.clear();
    this.programs.clear();
    this.dynamic.clear();
    if (this.facadeTable) {
      if (this.tracker) this.tracker.release(this.facadeTable);
      else this.facadeTable.destroy();
      this.facadeTable = null;
    }
    this.forms?.dispose?.();
    this.forms = null;
  }

  /**
   * Idempotently release all GPU buffers, forms, rocks, and owned registry.
   */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.disposeResourcesOnly();
    if (this.ownsRocks) this.rocks?.dispose?.();
    if (this.ownsRegistry) this.registry?.dispose?.();
  }
}

export { createMaterialLayouts as layouts };
