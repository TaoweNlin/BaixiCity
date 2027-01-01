import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ResourceTracker, TextureBank } from '@arcforge2/gpu';
import {
  recipes,
  recipeId,
  surfaceWGSL,
  createSurfaceLibrary,
  WgslAssembler,
  WGSL_HOOK_SLOTS,
  MaterialRegistry,
  resolveBasicMaterial,
  assembleWorldProgram,
  assembleGBufferOutput,
  assembleClearOutput,
  surfaceRecipe,
  metadata,
  createMaterialLayouts,
  Materials,
  createArchPlugins,
  MineralBank,
  curtainData,
  createCharacterMaterialPlugin,
  createCharacterPass,
  createFoliagePlugin,
  createEcologyPlugin,
  createFountainPlugin,
  createLandPlugin,
  createVehiclePlugin,
} from '../src/index.js';

function createMockDevice() {
  const destroyed = [];
  const submitted = [];
  let seq = 0;

  const makeResource = (kind, label) => {
    const res = {
      __kind: kind,
      __id: ++seq,
      label: label || kind,
      destroyed: false,
      destroy() {
        if (!this.destroyed) {
          this.destroyed = true;
          destroyed.push(this);
        }
      },
    };
    return res;
  };

  const device = {
    queue: {
      submit(cmds) { submitted.push(...cmds); },
      writeBuffer() {},
      writeTexture() {},
    },
    createShaderModule(desc) {
      return { label: desc.label, code: desc.code };
    },
    createBindGroupLayout(desc) {
      return { label: desc.label, entries: desc.entries };
    },
    createPipelineLayout(desc) {
      return { bindGroupLayouts: desc.bindGroupLayouts };
    },
    createComputePipeline(desc) {
      return {
        label: desc.label,
        getBindGroupLayout() { return { label: `${desc.label}:bgl0` }; },
      };
    },
    createRenderPipeline(desc) {
      return {
        label: desc.label,
        desc,
        getBindGroupLayout() { return { label: `${desc.label}:bgl0` }; },
      };
    },
    createSampler(desc) {
      return { label: desc?.label || 'sampler', desc };
    },
    createBindGroup(desc) {
      return { label: desc.label, entries: desc.entries };
    },
    createBuffer(desc) {
      const buf = makeResource('buffer', desc.label);
      const storage = new ArrayBuffer(Math.max(16, desc.size || 16));
      buf.size = desc.size;
      buf.usage = desc.usage;
      buf.getMappedRange = () => storage;
      buf.unmap = () => {};
      return buf;
    },
    createTexture(desc) {
      const tex = makeResource('texture', desc.label);
      tex.size = desc.size;
      tex.format = desc.format;
      tex.mipLevelCount = desc.mipLevelCount ?? 1;
      tex.createView = (viewDesc) => ({ texture: tex, viewDesc });
      return tex;
    },
    createCommandEncoder(desc) {
      const ops = [];
      return {
        label: desc?.label,
        beginComputePass(passDesc) {
          ops.push({ type: 'compute', label: passDesc?.label });
          return {
            setPipeline() {},
            setBindGroup() {},
            dispatchWorkgroups(x, y, z) { ops.push({ type: 'dispatch', x, y, z }); },
            end() {},
          };
        },
        beginRenderPass(passDesc) {
          ops.push({ type: 'render', label: passDesc?.label });
          return {
            setPipeline() {},
            setBindGroup() {},
            draw() {},
            end() {},
          };
        },
        copyTextureToTexture() {},
        finish() { return { label: desc?.label, ops }; },
      };
    },
  };

  return { device, destroyed, submitted };
}

test('MaterialRegistry: priority ordering, replace, unregister, fallback & dispose', () => {
  const disposed = [];
  const registry = new MaterialRegistry();

  // Default fallback handles generic PBR, unlit, glass, neon, water.
  assert.equal(registry.resolve({}, { name: 'glass.laminated', userData: { surface: 'glass' } }).shade, 2);
  assert.equal(registry.resolve({}, { name: 'signage.neon' }).id, 'neon');
  assert.equal(registry.resolve({}, { isMeshBasicMaterial: true }).id, 'unlit');
  assert.equal(registry.resolve({}, { name: 'water/coast' }).id, 'water');
  assert.equal(registry.resolve({}, { name: 'generic' }).id, 'standard');

  registry.registerMatcher('low', 10, (_o, m) => (m.userData?.tag === 'x' ? { id: 'low.x', wgsl: '' } : null));
  registry.registerFamily('high', (_o, m) => (m.userData?.tag === 'x' ? { id: 'high.x', wgsl: '' } : null), {
    priority: 50,
    wgslChunks: { 'custom.test': 'fn customTest()->f32{return 1.;}' },
    dispose: () => disposed.push('high'),
  });

  assert.equal(registry.resolve({}, { userData: { tag: 'x' } }).id, 'high.x');
  assert.equal(registry.getChunk('custom.test'), 'fn customTest()->f32{return 1.;}');

  // Replace existing ID cleanly invokes previous disposer.
  registry.registerFamily('high', () => null, { priority: 50, dispose: () => disposed.push('high-v2') });
  assert.deepEqual(disposed, ['high']);
  assert.equal(registry.resolve({}, { userData: { tag: 'x' } }).id, 'low.x');

  // Unregister cleans up plugin and chunks.
  registry.unregister('high');
  assert.deepEqual(disposed, ['high', 'high-v2']);

  // Clear with keepStandard preserves fallback.
  registry.clear({ keepStandard: true });
  assert.equal(registry.list().length, 1);
  assert.equal(registry.list()[0].id, 'core.standard');

  // Custom override escape hatch still wins.
  const custom = { id: 'override', wgsl: '' };
  assert.equal(registry.resolve({}, { userData: { customProgram: custom } }), custom);

  registry.dispose();
  assert.equal(registry.list().length, 0);
});

test('WgslAssembler: topological expansion, dedup, sourceMap, hook defaults & strict mode', () => {
  const asm = new WgslAssembler();
  asm.registerChunk('base', 'const BASE:f32=1.;\n', { source: 'base.wgsl' });
  asm.registerChunk('midA', 'fn a()->f32{return BASE;}\n', { deps: ['base'], source: 'a.wgsl' });
  asm.registerChunk('midB', 'fn b()->f32{return BASE;}\n', { deps: ['base'], source: 'b.wgsl' });

  const res = asm.assemble(['midA', 'midB', 'vertex.wind'], { body: 'fn main(){}\n' });
  assert.equal(res.chunks.filter((c) => c === 'base').length, 1);
  assert.ok(res.chunks.indexOf('base') < res.chunks.indexOf('midA'));
  assert.deepEqual(res.usedDefaults, ['vertex.wind']);
  assert.deepEqual(res.missing, []);
  assert.equal(res.resolveLine(1)?.source, 'base.wgsl');
  assert.equal(res.resolveLine(res.sourceMap.at(-1).startLine)?.name, '__body__');

  // Circular dependency detection.
  asm.registerChunk('cycA', 'const A=1;', { deps: ['cycB'] });
  asm.registerChunk('cycB', 'const B=1;', { deps: ['cycA'] });
  assert.throws(() => asm.assemble(['cycA']), /Circular WGSL/);

  // Strict mode rejects missing chunks and default-only hooks.
  assert.throws(() => asm.assemble(['does.not.exist'], { strict: true }), /Missing WGSL/);
  assert.throws(() => asm.assemble(['vertex.wind'], { strict: true }), /strict mode/);

  // Hook expansion directive.
  const expanded = asm.expandHooks('// @hook vertex.wind\n// @hook nonexistent.hook');
  assert.match(expanded.code, /fn ecologyWind/);
  assert.deepEqual(expanded.missing, ['nonexistent.hook']);
  assert.deepEqual(expanded.usedDefaults, ['vertex.wind']);

  // Core mesh WGSL modules assemble cleanly with zero reverse imports.
  for (const slot of WGSL_HOOK_SLOTS) assert.ok(asm.hasChunk(slot));
  assert.match(assembleWorldProgram(asm, 0, true), /afFinish|afPatch/);
  assert.match(assembleGBufferOutput(asm, true), /branchInView/);
  assert.match(assembleClearOutput(asm), /localRadiance/);
});

test('Procedural PBR library: 10 base recipes and 2 overlays, compute dispatch & ResourceTracker zero leaks', () => {
  assert.equal(recipes.length, 12);
  assert.equal(recipeId('asphalt'), 1);
  assert.equal(recipeId('rubber'), 10);
  assert.equal(recipeId('unknown'), 0);
  assert.match(surfaceWGSL(2, 5, 'rep'), /afPbrRead/);

  const { device, submitted } = createMockDevice();
  const tracker = new ResourceTracker();
  const lib = createSurfaceLibrary({ device, resources: tracker }, { size: 64, seed: 42, relief: 1.2 });

  assert.equal(lib.views.length, 2);
  const st = lib.stats();
  assert.equal(st.size, 64);
  assert.equal(st.count, 12);
  assert.equal(recipeId('inclusions'), 11);
  assert.equal(recipeId('patina'), 12);
  assert.equal(st.bytes, 12 * 8 * (64 * 64 * 4 - 1) / 3);
  assert.equal(st.levels, 7);
  assert.equal(st.dispatches, 7);
  assert.equal(submitted.length, 1);
  assert.ok(tracker.stats().totalCount > 0);

  lib.dispose();
  lib.dispose(); // idempotent
  assert.equal(lib.stats().disposed, true);
  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);

  assert.throws(() => createSurfaceLibrary(device, { size: 50 }), RangeError);
});

test('All decoupled plugins register cleanly and assemble hooks without domain terms', () => {
  const registry = new MaterialRegistry();

  const archPlugins = createArchPlugins({
    facadeTable: curtainData(),
  });
  assert.equal(archPlugins.length, 5);
  for (const p of archPlugins) registry.register(p);

  const charPlugin = createCharacterMaterialPlugin();
  const foliagePlugin = createFoliagePlugin();
  const ecologyPlugin = createEcologyPlugin();
  const fountainPlugin = createFountainPlugin();
  const landPlugin = createLandPlugin();
  const vehiclePlugin = createVehiclePlugin();

  registry.register(charPlugin);
  registry.register(foliagePlugin);
  registry.register(ecologyPlugin);
  registry.register(fountainPlugin);
  registry.register(landPlugin);
  registry.register(vehiclePlugin);

  // Verify hook chunks were contributed cleanly by plugins.
  assert.ok(registry.assembler.chunks.has('vertex.wind'));
  assert.ok(registry.assembler.chunks.has('lighting.foliage'));

  // Re-assemble world WGSL using plugin-provided ecology wind chunk.
  const world = assembleWorldProgram(registry.assembler, 0, false);
  assert.match(world, /ecologyWind/);

  // Explicit detailRecipe wins over heuristics.
  assert.equal(surfaceRecipe({ id: 'custom.x', wgsl: '', detailRecipe: 'leather' }, {}), recipeId('leather'));

  // Character PassNode contract.
  const pass = createCharacterPass({});
  assert.equal(pass.id, 'character');
  assert.equal(pass.kind, 'render');
  assert.equal(typeof pass.execute, 'function');
  assert.equal(typeof pass.dispose, 'function');
  pass.dispose();

  // Foliage matches generic English descriptor (no Chinese names).
  const leafDesc = registry.resolve(
    { geometry: { attributes: {} } },
    { name: 'foliage.canopy', map: { id: 'leaf-map' }, userData: { foliage: 'canopy' } },
  );
  assert.ok(leafDesc);
  assert.equal(leafDesc.id, 'foliage.canopy');

  registry.dispose();
  assert.equal(registry.list().length, 0);
});

test('Materials runtime & MineralBank: resolve, recreate & dispose leave zero ResourceTracker leaks', () => {
  const { device } = createMockDevice();
  const tracker = new ResourceTracker();
  const engine = { device, resources: tracker, generation: 1 };
  const bank = new TextureBank(device, { resources: tracker });
  const layout = createMaterialLayouts(device);
  const registry = new MaterialRegistry();
  const rocks = new MineralBank(device, bank, 64, tracker);

  const mats = new Materials(engine, bank, layout, {
    registry,
    rocks,
    detail: true,
    tracker,
  });

  const geom = new T.BoxGeometry(1, 1, 1);
  assert.equal(metadata(geom), 0);
  const mat = new T.MeshStandardMaterial({ color: 0x336699, roughness: 0.4, metalness: 0.8 });
  const mesh = new T.Mesh(geom, mat);

  const entry = mats.resolve(mesh, mat);
  assert.ok(entry.bind);
  assert.ok(entry.surface);
  assert.ok(entry.shadow);
  assert.equal(mats.resolve(mesh, mat), entry); // cached

  // Simulate device.lost recovery.
  engine.generation = 2;
  mats.recreate(device, layout, bank, curtainData());
  assert.equal(mats.generation, 2);

  mats.dispose();
  mats.dispose(); // idempotent
  rocks.dispose();
  bank.dispose();
  geom.dispose();
  mat.dispose();

  assert.equal(tracker.stats().totalCount, 0);
  assert.equal(tracker.stats().totalBytes, 0);
});

test('resolveBasicMaterial exposes zero legacy Baixi/Qinglan/Chinese identifiers', () => {
  const desc = resolveBasicMaterial({ name: 'test', userData: {} });
  assert.equal(desc.id, 'standard');
  assert.doesNotMatch(desc.wgsl, /Baixi|Qinglan|[\u4e00-\u9fff]/i);
});
