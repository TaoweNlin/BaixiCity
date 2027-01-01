import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vector3, Quaternion, Matrix4 } from 'three';
import { ResourceTracker } from '@arcforge2/gpu';
import { RenderGraph } from '@arcforge2/render-graph';
import {
  FORCE_FIELD_KINDS,
  VFX_TRACK_KINDS,
  evaluateCurve,
  normalizeEmitterConfig,
  normalizeTrailConfig,
  normalizeForceFieldConfig,
  sampleForceField,
  normalizeVfxTimelineTrack,
  sampleTimelineTrack,
  validateVfxDescriptor,
  V,
  limits,
  WindField,
  Track,
  SurfaceStream,
  Effects,
  TraversalEffects,
  NativeEffects,
  SprayTracks,
  createTyreSpray,
  createArcLibrary,
  pointAt,
  Beams,
  BEAM_INSTANCE_STRIDE,
  burst,
  computeSignalMetrics,
  computeClashMetrics,
  combatParticleComputeWGSL,
  combatParticleRenderWGSL,
  CombatParticles,
  createCombatParticles,
  COMBAT_PARTICLE_STRIDE,
  PARTICLE_TYPES,
  PARTICLE_TYPE_NAMES,
  slashTrailWGSL,
  slashMotesWGSL,
  SlashTrail,
  createSlashTrail,
  buildArcSectorGeometry,
  buildArcMoteSeeds,
  skinWakeCaptureWGSL,
  skinWakeCompositeWGSL,
  SkinHistory,
  SkinWake,
  createSkinWake,
  footfallsWGSL,
  Footfalls,
  createFootfalls,
  FOOTFALL_STRIDE,
  createNativeEffectsPass,
  createTyreSprayPass,
  createCombatParticlesPass,
  createSlashTrailPass,
  createSkinWakePass,
  createFootfallsPass,
  createVfxStack,
} from '../src/index.js';

const PKG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(PKG_DIR, 'src');

function createMockGPU() {
  const writes = [];
  const passes = [];
  const destroyed = [];
  let nextId = 1;

  const makeResource = (kind, desc = {}) => {
    let isDestroyed = false;
    const size = typeof desc.size === 'number' ? desc.size : 0;
    const id = nextId++;
    return {
      id,
      kind,
      label: desc.label ?? kind,
      size,
      get destroyed() { return isDestroyed; },
      getMappedRange() { return new ArrayBuffer(Math.max(4, size)); },
      unmap() {},
      createView() { return { label: `${desc.label ?? kind}:view` }; },
      destroy() {
        if (!isDestroyed) {
          isDestroyed = true;
          destroyed.push({ id, kind, label: desc.label ?? kind });
        }
      },
    };
  };

  const makePass = (type, desc) => {
    const rec = { type, label: desc?.label ?? type, draws: [], dispatches: [], ended: false };
    passes.push(rec);
    return {
      setPipeline() {},
      setBindGroup() {},
      setVertexBuffer() {},
      setIndexBuffer() {},
      draw(vertexCount, instanceCount = 1) { rec.draws.push({ kind: 'draw', vertexCount, instanceCount }); },
      drawIndexed(indexCount, instanceCount = 1) { rec.draws.push({ kind: 'drawIndexed', indexCount, instanceCount }); },
      dispatchWorkgroups(x, y = 1, z = 1) { rec.dispatches.push({ x, y, z }); },
      end() { rec.ended = true; },
    };
  };

  const device = {
    createBuffer: (desc) => makeResource('buffer', desc),
    createTexture: (desc) => makeResource('texture', desc),
    createSampler: (desc) => ({ kind: 'sampler', ...desc }),
    createShaderModule: (desc) => ({ label: desc.label, code: desc.code }),
    createComputePipeline: (desc) => ({
      label: desc.label,
      getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
    }),
    createRenderPipeline: (desc) => ({
      label: desc.label,
      getBindGroupLayout: () => ({ label: `${desc.label}.layout` }),
    }),
    createBindGroup: (desc) => ({ label: desc.label, entries: desc.entries }),
    createCommandEncoder: () => ({
      beginComputePass: (d) => makePass('compute', d),
      beginRenderPass: (d) => makePass('render', d),
    }),
    queue: {
      writeBuffer(buf, offset, data, dataOffset, size) {
        writes.push({
          label: buf?.label,
          offset,
          dataOffset: dataOffset ?? 0,
          size: size ?? data?.byteLength ?? 0,
        });
      },
    },
  };

  const makeTargets = () => {
    const t = {
      main: { label: 'main:view' },
      distortion: null,
      depth: { label: 'depth:view' },
      direct: { label: 'direct:view' },
      add(name, format) {
        t[name] = { label: `${name}:${format}:view` };
        return t[name];
      },
    };
    return t;
  };

  return { device, writes, passes, destroyed, makeTargets };
}

function listFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, out);
    else if (/\.(js|mjs|ts|wgsl)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('zero GLSL, WebGL2, or forbidden domain strings anywhere in packages/vfx/src/', () => {
  const files = listFiles(SRC_DIR);
  assert.ok(files.length >= 18, `Expected >= 18 source files, found ${files.length}`);

  const forbiddenGLSL = [
    /\bShaderMaterial\b/,
    /\bgl_FragColor\b/,
    /\bgl_Position\b/,
    /\bgl_InstanceID\b/,
    /\bgl_VertexID\b/,
    /\bvarying\b/,
    /\bWebGLRenderer\b/,
    /\bWebGL2RenderingContext\b/,
    /getContext\s*\(\s*['"`]webgl/i,
    /\buniform\s+float\b/,
    /\battribute\s+vec[234]\b/,
    /#include\s*</,
    /\bcolorspace_fragment\b/,
    /\bmodelViewMatrix\b/,
    /\btexelFetch\b/,
  ];

  const forbiddenDomain = [
    'BaixiCity',
    '白汐',
    '海风里',
    '杏花里',
    '晴海',
    '青岚',
    'Qinglan',
    '逐汐',
    'zhuxi',
    'metro/profiles',
    'city.district',
  ];

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(SRC_DIR, file);
    for (const rx of forbiddenGLSL) {
      assert.equal(rx.test(text), false, `Forbidden GLSL/WebGL pattern ${rx} found in ${rel}`);
    }
    for (const term of forbiddenDomain) {
      assert.equal(text.toLowerCase().includes(term.toLowerCase()), false, `Forbidden domain term "${term}" found in ${rel}`);
    }
    if (file.endsWith('.wgsl.js') || file.endsWith('.wgsl')) {
      assert.equal(/\bprojectionMatrix\b/.test(text), false, `Forbidden GLSL uniform "projectionMatrix" in shader ${rel}`);
    }
  }
});

test('all 10 ported WGSL combat particle types pack, simulate with force field, and render cleanly', () => {
  const { device, passes, writes } = createMockGPU();
  const tracker = new ResourceTracker();
  const targets = { main: { label: 'main' }, depth: { label: 'depth' } };
  const frame = { uniform: { label: 'frame' }, time: 1.0, settings: { debug: 0 } };

  // Verify WGSL entry points and all 10 analytical branches exist in shader text.
  assert.match(combatParticleRenderWGSL, /fn vsCombatParticle/);
  assert.match(combatParticleRenderWGSL, /fn fsCombatParticle/);
  assert.match(combatParticleComputeWGSL, /fn updateCombatParticles/);
  assert.equal(PARTICLE_TYPE_NAMES.length, 10);
  for (let kind = 0; kind < 10; kind++) {
    assert.equal(Object.values(PARTICLE_TYPES).includes(kind), true);
  }
  assert.match(combatParticleRenderWGSL, /kind < 0\.5/);
  assert.match(combatParticleRenderWGSL, /kind < 1\.5/);
  assert.match(combatParticleRenderWGSL, /kind < 3\.5/);
  assert.match(combatParticleRenderWGSL, /kind < 4\.5/);
  assert.match(combatParticleRenderWGSL, /kind < 5\.5/);
  assert.match(combatParticleRenderWGSL, /kind < 7\.5/);
  assert.match(combatParticleRenderWGSL, /kind > 8\.5/);

  const cp = createCombatParticles(device, { capacity: 512, tracker });
  cp.resize(targets, frame);
  assert.ok(tracker.stats().totalBytes > 0);

  // Add one of every single particle type 0..9 explicitly.
  for (let kind = 0; kind < 10; kind++) {
    cp.add(1.0, kind, kind * 0.2, 1.0, 0, 1, 2, 0, 0.5, 0.2, 0.1, 0.3, [1, 0.8, 0.4], 9.81);
  }
  assert.equal(cp.count, 10);
  for (let kind = 0; kind < 10; kind++) {
    assert.equal(cp.data[kind * COMBAT_PARTICLE_STRIDE + 8], kind);
  }

  // Exercise preset catalog including parry, hit, perfect, eruption, dash, discharge, ko, dissolve, land, spawn, rage, skid, armourContact.
  const presets = [
    { k: 'parry', x: 0, z: 0, heavy: true, n: 1 },
    { k: 'hit', x: 1, z: 0, crit: true, kind: 'ion', n: 2 },
    { k: 'perfect', x: 2, z: 0, n: 3 },
    { k: 'swing', x: 0, z: 1, kind: 'nova', n: 4 },
    { k: 'discharge', x: 1, z: 1, r: 2.0, n: 5 },
    { k: 'tide', x: 2, z: 1, n: 6 },
    { k: 'shell', x: 3, z: 1, n: 7 },
    { k: 'skid', x: 0, z: 2, n: 8 },
    { k: 'armourContact', x: 1, z: 2, force: 0.9, speed: 3, n: 9 },
    { k: 'dissolve', x: 2, z: 2, n: 10 },
    { k: 'ko', x: 3, z: 2, n: 11 },
    { k: 'break', x: 0, z: 3, n: 12 },
    { k: 'dash', x: 1, z: 3, n: 13 },
    { k: 'land', x: 2, z: 3, speed: 6, n: 14 },
    { k: 'spawn', x: 3, z: 3, n: 15 },
    { k: 'rage', x: 4, z: 3, n: 16 },
  ];
  for (const preset of presets) {
    cp.emit(preset, 1.0, 'high', 0.5);
  }
  assert.ok(cp.count > 100);

  // Exercise data-driven EmitterConfig burst + ForceField compute pass.
  const em = normalizeEmitterConfig({ id: 'spark-burst', kind: PARTICLE_TYPES.GLINT, burst: 8 });
  assert.equal(cp.emitFromConfig(em, [0, 1, 0], 1.0, 42), 8);
  cp.setForceField(normalizeForceFieldConfig({ id: 'vortex', kind: 'vortex', strength: 5, radius: 10 }));

  const enc = device.createCommandEncoder();
  cp.encode(enc, targets, frame, null, 1.0);
  cp.encode(enc, targets, frame, null, 1.05);
  assert.ok(passes.some((p) => p.type === 'compute' && p.dispatches.length === 1));
  assert.ok(passes.some((p) => p.type === 'render' && p.draws[0]?.vertexCount === 6));
  assert.ok(writes.length > 0);

  cp.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
  cp.dispose(); // idempotent
});

test('dual-layer WGSL SlashTrail builds 2 layers + motes, encodes, restores, and leaks zero bytes', () => {
  const { device, passes } = createMockGPU();
  const tracker = new ResourceTracker();
  const targets = { main: { label: 'main' }, depth: { label: 'depth' } };
  const frame = { uniform: { label: 'frame' }, settings: { debug: 0 } };

  assert.match(slashTrailWGSL, /fn vsSlashTrail/);
  assert.match(slashTrailWGSL, /fn fsSlashTrail/);
  assert.match(slashMotesWGSL, /fn vsArcMote/);
  assert.match(slashMotesWGSL, /fn fsArcMote/);

  const sector = buildArcSectorGeometry(32);
  assert.equal(sector.layers, 2);
  assert.equal(sector.vertices.length, 2 * 33 * 2 * 3);
  assert.equal(sector.indexCount, 2 * 32 * 6);
  const seeds = buildArcMoteSeeds(64);
  assert.equal(seeds.length, 64 * 4);

  const lib = createArcLibrary({
    slashMain: [0, 15, 20, -80, 90, 1.35, 1.1, 0.25, 0.4, 2],
  });
  const sampled = lib.arcAt(['slashMain', 0.1, 0.3, 0.08, 0.14], 0.22);
  assert.ok(sampled);
  const p0 = pointAt(sampled, 0);
  const p1 = pointAt(sampled, 1);
  assert.ok(p0.distanceTo(p1) > 0.1);

  const trail = createSlashTrail(device, { segments: 32, maxArcs: 2, moteCount: 64, tracker });
  trail.resize(targets, frame);
  const drawn = trail.sample(
    { x: 0, y: 0, z: 0, yaw: 0.4, size: 1, player: true },
    [['slashMain', 0.1, 0.3, 0.08, 0.14]],
    0.22,
    lib.arcAt,
    true,
    2
  );
  assert.equal(drawn, 1);
  assert.ok(trail.moteInstanceCounts[0] > 0);
  assert.ok(trail.power > 0);

  const enc = device.createCommandEncoder();
  trail.encode(enc, targets, frame, null);
  assert.equal(passes.length, 1);
  assert.equal(passes[0].draws.length, 2); // band drawIndexed + mote instanced draw

  const bytesBefore = tracker.stats().totalBytes;
  assert.ok(bytesBefore > 0);
  trail.restore(device, targets, frame);
  assert.equal(tracker.stats().totalBytes, bytesBefore);
  trail.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
});

test('WGSL SkinWake and Footfalls track history, detect steps, restore, and leak zero bytes', () => {
  const { device, passes } = createMockGPU();
  const tracker = new ResourceTracker();
  const targets = { main: { label: 'main' }, depth: { label: 'depth' } };
  const frame = { uniform: { label: 'frame' }, time: 6.0, settings: { debug: 0 } };

  assert.match(skinWakeCaptureWGSL, /fn vsSkinCapture/);
  assert.match(skinWakeCaptureWGSL, /fn fsSkinCapture/);
  assert.match(skinWakeCompositeWGSL, /fn vsSkinWake/);
  assert.match(skinWakeCompositeWGSL, /fn fsSkinWake/);
  assert.match(footfallsWGSL, /fn vsFootfall/);
  assert.match(footfallsWGSL, /fn fsFootfall/);

  // SkinHistory interpolation check
  const hist = new SkinHistory(2, 8);
  const m0 = new Matrix4().makeTranslation(0, 0, 0);
  const m1 = new Matrix4().makeTranslation(0, 2, 0);
  const root = { position: new Vector3(0, 0, 0), quaternion: new Quaternion(), scale: new Vector3(1, 1, 1) };
  hist.capture({ rig: { world: [m0, m0] }, root, pose: { base: new Vector3(0, 1, 0) } }, 1.0);
  hist.capture({ rig: { world: [m1, m1] }, root, pose: { base: new Vector3(0, 1, 0) } }, 2.0);
  const outBuf = new Float32Array(32);
  const center = new Vector3();
  assert.equal(hist.sample(1.5, outBuf, 0, center), true);
  assert.ok(Math.abs(outBuf[13] - 1.0) < 1e-4, `Expected interpolated ty=1.0, got ${outBuf[13]}`);

  const wake = createSkinWake(device, { jointCount: 4, atlasSize: 128, tracker });
  wake.resize(targets, frame);
  wake.capture({ rig: { world: [m0, m0, m0, m0] }, root, pose: { base: new Vector3(0, 1, 0) } }, 5.0);
  wake.capture({ rig: { world: [m1, m1, m1, m1] }, root, pose: { base: new Vector3(0, 1, 0) } }, 6.0);
  const camera = {
    position: new Vector3(0, 1.5, 4),
    matrixWorldInverse: new Matrix4().makeTranslation(0, -1.5, -4),
    projectionMatrix: new Matrix4().makePerspective(-1, 1, 1, -1, 0.1, 100),
  };
  assert.equal(wake.prepare(camera, 6.0, false, false), true);
  const enc = device.createCommandEncoder();
  wake.encode(enc, targets, frame, null, [
    { pos: {}, normal: {}, skinIndex: {}, skinWeight: {}, vertexCount: 12 },
  ]);
  assert.equal(passes.length, 2); // capture atlas + composite

  const steps = createFootfalls(device, { capacity: 16, tracker });
  steps.resize(targets, frame);
  const stepEvt = steps.tick(
    { pos: new Vector3(1, 0, 2), pose: { contacts: { pins: [{ lift: false }, { lift: true }] } } },
    { travel: { speed: 5.0, yaw: 0.2 }, size: 1, yaw: 0.2, freeze: false },
    {
      stride: { feet: [{ contact: true }, { contact: false }], brake: true },
      right: { ankle: new Vector3(0, 0.1, 0), q: new Quaternion() },
      left: { ankle: new Vector3(0, 0.2, 0), q: new Quaternion() },
    },
    6.0,
    true,
    2
  );
  assert.ok(stepEvt && stepEvt.side === -1 && stepEvt.brake === true);
  assert.ok(steps.data[FOOTFALL_STRIDE - 1] > 0);
  steps.encode(enc, targets, frame, null, 6.05);
  assert.equal(passes.length, 3);

  wake.dispose();
  steps.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
});

test('NativeEffects, Effects, TraversalEffects, and TyreSpray work end-to-end with zero leaks', () => {
  const { device, passes, makeTargets } = createMockGPU();
  const tracker = new ResourceTracker();
  const targets = makeTargets();
  const frame = { uniform: { label: 'frame' }, time: 1.0, quality: 'high', weather: { wet: 0.8, rain: 0.6 }, settings: { debug: 0 } };

  // WindField + Track + SurfaceStream + Effects
  const wind = new WindField();
  wind.update(1.0, V(1, 0, 0), 0.5);
  const sampleW = wind.sample(V(1, 2, 3), V());
  assert.ok(Number.isFinite(sampleW.x + sampleW.y + sampleW.z));

  const track = new Track(8);
  track.put(V(0, 0, 0), 0.1, 1, 1 / 60);
  track.put(V(1, 0, 0), 0.1, 2, 1 / 60);
  const mid = track.sample(0.5 / 60);
  assert.ok(mid.x > 0 && mid.x < 1);

  const fx = new Effects('high');
  fx.begin(1 / 60, 1.0, 'high', V(1, 0, 0), 1);
  fx.surface.begin();
  fx.surface.section(V(0, 1, 0), V(1, 0, 0), 0.2, V(0, 1, 0), 0.01, 0, [1, 1, 1], 0.8, 0.5);
  fx.surface.section(V(0, 1, 1), V(1, 0, 0), 0.2, V(0, 1, 0), 0.01, 1, [1, 1, 1], 0.5, 0.5);
  fx.emit(V(0, 1, 0), V(1, 2, 0), 0.05, 0.5, [1, 0.8, 0.5], 0.9, 0);
  assert.equal(fx.active, true);

  const traversal = new TraversalEffects('medium');
  assert.equal(traversal.budget.particles, limits.medium.particles);

  const ne = new NativeEffects(device, { tracker });
  ne.resize(targets, frame);
  assert.ok(targets.distortion, 'NativeEffects.resize should allocate distortion target');
  const enc = device.createCommandEncoder();
  ne.encode(enc, targets, frame, null, fx);
  assert.ok(ne.stats().submitted === 1);
  assert.ok(passes.some((p) => p.type === 'render' && p.draws.some((d) => d.kind === 'drawIndexed')));

  // TyreSpray with custom axle spec
  const spray = createTyreSpray(device, { maxTraffic: 2, tracker, axles: { racer: [0.85, -1.4, 1.4, 0.14] } });
  spray.resize(targets, frame);
  const world = {
    climate: { wet: 0.8, rain: 0.6 },
    traffic: {
      cars: [
        { id: 1, kind: 'sedan', x: 2, y: 0, z: 3, yaw: 0, speed: 12, parked: false },
      ],
    },
  };
  const actor = {
    status: 'drive',
    x: 0, y: 0, z: 0, yaw: 0, speed: 15, steer: 0.1,
    model: { root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, visible: true }, visible: true },
  };
  spray.encode(enc, targets, frame, null, world, actor);
  assert.equal(spray.stats().active, true);
  assert.ok(spray.stats().instances > 0);

  // Also test standalone SprayTracks
  const st = new SprayTracks(2);
  assert.equal(st.collect(world, { ...frame, time: 1.05 }, actor), true);
  assert.equal(st.mainWheels, 4);

  // device.lost restore()
  ne.restore(device, targets, frame);
  spray.restore(device, targets, frame);
  ne.dispose();
  spray.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
});

test('arc, beam, clash buffer math and VFX descriptor API work deterministically', () => {
  const beams = new Beams(4);
  assert.equal(beams.emit(new Vector3(0, 0, 0), new Vector3(0, 4, 0), 1.0, { life: 0.2, width: 0.05 }), true);
  const layers = beams.tick(1.05);
  assert.equal(layers, 3);
  assert.equal(beams.buffer[15], 4); // stored beam length
  assert.ok(beams.buffer[12] > 0 && beams.buffer[12] <= 1);
  assert.equal(beams.tick(1.5), 0);
  beams.dispose();

  const captured = [];
  burst({ add: (...args) => captured.push(args) }, { x: 1, y: 2, z: 3 }, 0.5, { amount: 16, seed: 7, hot: true });
  assert.equal(captured.length, 18); // 16 particles + 1 air ring + 1 pin light

  const sig = computeSignalMetrics({ w: 1280, h: 720 }, 120, { age: 1.0, left: 0.4, charge: 0.8, heavy: true }, false, true, false);
  assert.ok(sig.extent > 0 && sig.bracketRadius > 0);
  const clash = computeClashMetrics({ w: 1280, h: 720, opts: { shake: true, cinematic: true } }, 0.1, { heavy: true, n: 2 });
  assert.equal(clash.visible, true);
  assert.equal(clash.rays.length, 13);

  // Descriptor normalization, curve eval, force-field sampling, timeline, validation
  assert.equal(FORCE_FIELD_KINDS.length, 5);
  assert.equal(VFX_TRACK_KINDS.length, 5);
  const val = evaluateCurve([{ t: 0, v: 0 }, { t: 1, v: 10, interp: 'linear' }], 0.25);
  assert.equal(val, 2.5);

  const em = normalizeEmitterConfig({ id: 'e1', kind: 0, rate: 30, burst: 10 });
  assert.equal(validateVfxDescriptor('emitter', em).ok, true);
  assert.equal(validateVfxDescriptor('emitter', { id: 'bad', kind: 99 }).ok, false);

  const tr = normalizeTrailConfig({ id: 't1', fromDeg: -45, toDeg: 45, radius: 1.2, width: 0.25 });
  assert.equal(validateVfxDescriptor('trail', tr).ok, true);
  assert.equal(validateVfxDescriptor('trail', { id: 'bad', fromDeg: 0, toDeg: 0 }).ok, false);

  const ff = normalizeForceFieldConfig({ id: 'f1', kind: 'radial', origin: [0, 0, 0], strength: 10, radius: 5 });
  assert.equal(validateVfxDescriptor('forceField', ff).ok, true);
  const accel = sampleForceField(ff, [2.5, 0, 0], 0);
  assert.ok(accel[0] > 0 && Math.abs(accel[1]) < 1e-6);

  const tl = normalizeVfxTimelineTrack({
    id: 'tl1',
    kind: 'emitter',
    clips: [{ id: 'c1', start: 0.2, end: 0.6, payload: { burst: 12 } }],
    keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }],
  });
  assert.equal(validateVfxDescriptor('timeline', tl).ok, true);
  const snap = sampleTimelineTrack(tl, 0.4);
  assert.equal(snap.activeClips.length, 1);
  assert.ok(Math.abs(snap.activeClips[0].u - 0.5) < 1e-6);
  assert.ok(Math.abs(snap.value - 0.4) < 1e-6);
});

test('RenderGraph PassNode factories register, compile, execute, and dispose cleanly', () => {
  const { device, makeTargets } = createMockGPU();
  const tracker = new ResourceTracker();
  const targets = makeTargets();
  const frame = { uniform: { label: 'frame' }, time: 1.0, settings: { debug: 0, spray: true } };

  const stack = createVfxStack(device, { tracker, combatCapacity: 64, maxArcs: 2, jointCount: 4, footfallCapacity: 8 });
  stack.resize(targets, frame);
  assert.ok(tracker.stats().totalBytes > 0);

  const fx = new Effects('low');
  fx.begin(1 / 60, 1.0, 'low', V(0, 0, 0), 1);
  fx.emit(V(0, 1, 0), V(1, 1, 0), 0.1, 0.5, [1, 1, 1], 1, 0);

  const graph = new RenderGraph();
  graph.addPass({
    id: 'base-depth',
    kind: 'render',
    creates: {
      main: { width: 64, height: 64, format: 'rgba16float', usage: 0x15 },
      depth: { width: 64, height: 64, format: 'depth32float', usage: 0x14 },
      direct: { width: 64, height: 64, format: 'rgba16float', usage: 0x05 },
    },
    execute() {},
  });
  graph.addPass(createNativeEffectsPass(stack.nativeEffects, { effects: fx }));
  graph.addPass(createTyreSprayPass(stack.tyreSpray, { sideEffect: false }));
  graph.addPass(createCombatParticlesPass(stack.combatParticles));
  graph.addPass(createSlashTrailPass(stack.slashTrail));
  graph.addPass(createSkinWakePass(stack.skinWake));
  graph.addPass(createFootfallsPass(stack.footfalls, { sideEffect: true }));

  const compiled = graph.compile({ width: 64, height: 64 });
  assert.ok(compiled.order.length >= 2);
  assert.ok(compiled.order.includes('vfx-footfalls'));

  const enc = device.createCommandEncoder();
  graph.execute(enc, frame, {});

  // Verify restore keeps tracked memory stable and dispose releases 100%.
  const steadyBytes = tracker.stats().totalBytes;
  stack.restore(device, targets, frame);
  assert.equal(tracker.stats().totalBytes, steadyBytes);

  graph.dispose();
  assert.equal(tracker.stats().totalBytes, 0);
  assert.equal(stack.nativeEffects.stats().disposed, true);
  assert.equal(stack.tyreSpray.stats().disposed, true);
  assert.equal(stack.combatParticles.stats().disposed, true);
  assert.equal(stack.slashTrail.stats().disposed, true);
  assert.equal(stack.skinWake.stats().disposed, true);
  assert.equal(stack.footfalls.stats().disposed, true);
});
