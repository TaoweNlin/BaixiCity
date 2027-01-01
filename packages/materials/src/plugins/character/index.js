/**
 * Public entry for the standalone native WebGPU forward NPR character plugin.
 *
 * Exports:
 *  - `createCharacterRenderer(deviceOrEngine, options)` — native forward pass renderer
 *  - `createCharacterPass(options)` — RenderGraph-compatible `PassNode`
 *  - `createCharacterMaterialPlugin(options)` — MaterialRegistry-compatible `MaterialPlugin`
 */
import { Matrix4, Vector3 } from 'three';
import { createSurfaceLibrary } from '../../procedural/index.js';
import { fringeSize, frameFringe } from './fringe.js';
import { classify, isInk, layouts, Kind, resident, limitDye, DEFAULT_DYE_LIMIT, headFit } from './mesh.js';
import { casterLevel, reducedIndices } from './silhouette.js';
import { worldProbeBytes, buildProbeLightWGSL, probeSource } from './probe-light.js';
import { buildCharacterLightingWGSL, light as defaultLightingWGSL } from './lighting.js';
import { textileField, response as weaveAndSurfaceWGSL } from './textile.js';
import { weaveProgram } from './weave.js';
import { images } from './images.js';
import { program, shaderCode } from './program.js';

export {
  Kind,
  classify,
  isInk,
  layouts,
  resident,
  limitDye,
  DEFAULT_DYE_LIMIT,
  headFit,
  casterLevel,
  reducedIndices,
  fringeSize,
  frameFringe,
  worldProbeBytes,
  buildProbeLightWGSL,
  probeSource,
  buildCharacterLightingWGSL,
  textileField,
  weaveProgram,
  shaderCode,
  program,
};

const PIXELS = [
  'clothPixel',
  'facePixel',
  'hairPixel',
  'trimPixel',
  'ledPixel',
  'crowdPixel',
  'lunePixel',
  'tidePixel',
  'festivalPixel',
  'echoPixel',
  'lunePixel',
  'inkPixel',
];
const OUTLINE = 11;
const FRAME = 120;
const JOB = 72;
const RIG = 144;

const STAGE_VERTEX = 0x1;
const STAGE_FRAGMENT = 0x2;
const BUF_STORAGE = 0x80;
const BUF_UNIFORM = 0x40;
const BUF_COPY_DST = 0x08;
const TEX_BINDING = 0x04;
const TEX_RENDER_ATT = 0x10;

const identity = new Matrix4();
const identityF32 = new Float32Array(identity.elements);
const stub = { x: 0, y: 0, z: 0 };
const day = {
  key: [4.13, 3.71, 2.93],
  bounce: [0.24, 0.235, 0.29],
  sky: [0.42, 0.65, 1.06],
  sun: [0.47, 0.903, 0.467],
};

function fill(out, at, v, w = 0) {
  out[at] = v.x ?? v.r ?? v[0];
  out[at + 1] = v.y ?? v.g ?? v[1];
  out[at + 2] = v.z ?? v.b ?? v[2];
  out[at + 3] = w;
}

const nextCapacity = (n) => 2 ** Math.ceil(Math.log2(Math.max(32, n)));
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

function eyeCorrections(axis, out) {
  const angle = (-Math.atan2(axis.x, axis.z) * 180) / Math.PI;
  const a = Math.abs(angle);
  const u = ease(a / 44) * (1 - ease((a - 44) / 34));
  out[0] = angle > 0 ? u : 0;
  out[1] = angle < 0 ? u : 0;
  out[2] = ease((a - 50) / 40) * (1 - ease((a - 90) / 32));
}

function unwrapDevice(deviceOrEngine, options = {}) {
  const isEngine = !!(
    deviceOrEngine &&
    typeof deviceOrEngine === 'object' &&
    'device' in deviceOrEngine &&
    deviceOrEngine.device
  );
  return {
    device: isEngine ? deviceOrEngine.device : deviceOrEngine,
    tracker: options.tracker ?? (isEngine ? deviceOrEngine.resources : null) ?? null,
    scope: options.scope ?? 'character',
  };
}

function compile(device, options) {
  const motion = options.motion === true;
  const hasCustomWGSL = !!(
    options.lightingWGSL ||
    options.probeWGSL ||
    options.photometryWGSL ||
    options.solarDiscWGSL ||
    options.solarOrigin ||
    options.solarExtent ||
    options.irradianceSharedWGSL ||
    options.irradianceGatherWGSL
  );
  const inputs = motion
    ? [
        ...layouts,
        ...[5, 6].map((shaderLocation) => ({
          arrayStride: 12,
          attributes: [{ shaderLocation, offset: 0, format: 'float32x3' }],
        })),
      ]
    : layouts;

  const vs = typeof GPUShaderStage !== 'undefined' ? GPUShaderStage.VERTEX : STAGE_VERTEX;
  const fs = typeof GPUShaderStage !== 'undefined' ? GPUShaderStage.FRAGMENT : STAGE_FRAGMENT;
  const uniform = { binding: 0, visibility: vs | fs, buffer: { type: 'uniform' } };
  const read = (binding) => ({ binding, visibility: vs, buffer: { type: 'read-only-storage' } });

  const camera = device.createBindGroupLayout({
    label: 'actor/lights',
    entries: [
      uniform,
      { binding: 1, visibility: fs, texture: { sampleType: 'depth', viewDimension: '2d-array' } },
      { binding: 2, visibility: fs, sampler: { type: 'comparison' } },
      { binding: 3, visibility: fs, buffer: { type: 'uniform' } },
      { binding: 4, visibility: fs, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: fs, texture: { sampleType: 'float', viewDimension: '2d' } },
      { binding: 6, visibility: fs, sampler: { type: 'filtering' } },
      ...[7, 8].map((binding) => ({ binding, visibility: fs, buffer: { type: 'read-only-storage' } })),
      { binding: 9, visibility: fs, texture: { sampleType: 'depth' } },
      { binding: 10, visibility: fs, texture: { sampleType: 'float' } },
      { binding: 11, visibility: fs, buffer: { type: 'uniform' } },
      ...[12, 13].map((binding) => ({
        binding,
        visibility: fs,
        texture: { sampleType: 'float', viewDimension: '2d-array' },
      })),
    ],
  });
  const shadow = device.createBindGroupLayout({ label: 'actor/cast', entries: [uniform] });
  const poses = device.createBindGroupLayout({
    label: 'actor/motion',
    entries: (motion ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]).map(read),
  });
  const shape = device.createBindGroupLayout({
    label: 'actor/shape',
    entries: [
      read(0),
      read(1),
      { binding: 2, visibility: fs, texture: { sampleType: 'float', viewDimension: '2d' } },
      { binding: 3, visibility: fs, sampler: { type: 'filtering' } },
    ],
  });

  const main = device.createPipelineLayout({
    label: 'actor/forward',
    bindGroupLayouts: [camera, poses, shape],
  });
  const caster = device.createPipelineLayout({
    label: 'actor/shadow',
    bindGroupLayouts: [shadow, poses, shape],
  });

  const wgsl = motion || hasCustomWGSL
    ? shaderCode({
        motion,
        lightingWGSL: options.lightingWGSL,
        probeWGSL: options.probeWGSL,
        photometryWGSL: options.photometryWGSL,
        solarDiscWGSL: options.solarDiscWGSL,
        solarOrigin: options.solarOrigin,
        solarExtent: options.solarExtent,
        irradianceSharedWGSL: options.irradianceSharedWGSL,
        irradianceGatherWGSL: options.irradianceGatherWGSL,
      })
    : program;

  const module = device.createShaderModule({ label: 'Character / forward NPR', code: wgsl });
  const depth = 'depth32float';
  const cast = device.createRenderPipeline({
    label: 'actor/sun silhouette',
    layout: caster,
    vertex: { module, entryPoint: 'castVertex', buffers: inputs },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depth, depthWriteEnabled: true, depthCompare: 'less', depthBias: 1, depthBiasSlopeScale: 1.04 },
  });
  const fringe = device.createRenderPipeline({
    label: 'actor/bangs and neckline',
    layout: caster,
    vertex: { module, entryPoint: 'fringeVertex', buffers: inputs },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depth, depthWriteEnabled: true, depthCompare: 'greater' },
  });

  const pipelines = [];
  function state(kind) {
    if (pipelines[kind]) return pipelines[kind];
    const transparent = kind === Kind.gauze;
    const edge = kind === OUTLINE;
    const target = { format: options.colorFormat || 'rgba16float' };
    if (transparent) {
      target.blend = {
        color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
        alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
      };
    }
    const label = 'actor/' + PIXELS[kind] + (transparent ? ' transparent' : '');
    const value = device.createRenderPipeline({
      label,
      layout: main,
      vertex: { module, entryPoint: edge ? 'ink' : 'forward', buffers: inputs },
      primitive: { topology: 'triangle-list', frontFace: 'ccw', cullMode: edge ? 'front' : 'none' },
      depthStencil: { format: depth, depthWriteEnabled: !transparent, depthCompare: 'greater-equal' },
      fragment: { module, entryPoint: PIXELS[kind], targets: motion ? [target, { format: 'rg16float' }] : [target] },
    });
    pipelines[kind] = value;
    return value;
  }

  return { camera, shadow, poses, shape, state, cast, fringe, pipelines };
}

function counters() {
  return {
    frames: 0,
    geometries: 0,
    skeletons: 0,
    meshes: 0,
    bones: 0,
    drawCalls: 0,
    shadowCalls: 0,
    triangles: 0,
    shadowTriangles: 0,
    uploadBytes: 0,
    writes: 0,
    textureBytes: 0,
    memoryBytes: 0,
    staticBytes: 0,
    prepareMs: 0,
    drawCpuMs: 0,
    shadowCpuMs: 0,
    unknown: 0,
  };
}

const binding = (index, buffer) => ({ binding: index, resource: { buffer } });
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Create a standalone native WebGPU forward NPR character renderer.
 * It owns no canvas, camera, render targets, or render passes; callers own submission.
 *
 * Accepts either a raw `GPUDevice` or an `EngineDevice`-like wrapper `{ device, resources }`.
 *
 * @param {GPUDevice | import('@arcforge2/types').EngineDevice} deviceOrEngine
 * @param {object} [options]
 */
export function createCharacterRenderer(deviceOrEngine, options = {}) {
  const { device, tracker, scope } = unwrapDevice(deviceOrEngine, options);
  if (!device?.createRenderPipeline) {
    throw new TypeError('createCharacterRenderer needs a WebGPU device');
  }

  const bufUsage = typeof GPUBufferUsage !== 'undefined'
    ? GPUBufferUsage
    : { STORAGE: BUF_STORAGE, UNIFORM: BUF_UNIFORM, COPY_DST: BUF_COPY_DST };
  const texUsage = typeof GPUTextureUsage !== 'undefined'
    ? GPUTextureUsage
    : { TEXTURE_BINDING: TEX_BINDING, RENDER_ATTACHMENT: TEX_RENDER_ATT };

  const layout = compile(device, options);
  const book = counters();
  const atlas = images(device, book, { tracker, scope });
  const cache = new Map();
  const skeletons = new Map();
  const library =
    options.library ||
    createSurfaceLibrary(device, {
      seed: options.seed ?? 1728601,
      size: options.surfaceSize ?? 256,
      tracker,
      scope,
    });
  const fibre = atlas.get(textileField());
  const fibreSampler = device.createSampler({
    addressModeU: 'repeat',
    addressModeV: 'repeat',
    minFilter: 'linear',
    magFilter: 'linear',
    mipmapFilter: 'linear',
    maxAnisotropy: 2,
  });

  const headState = new WeakMap();
  const priorDraw = new WeakMap();
  const visibility = new WeakMap();
  const motion = options.motion === true;
  let acceptHistory = false;

  const xform = new Matrix4();
  const inverse = new Matrix4();
  const axis = new Vector3();
  const lightDir = new Vector3();
  const camera = new Float32Array(FRAME);
  const draws = [];
  const shadows = [];
  const packets = [];
  const lod = new Uint8Array(3);
  const byMaterial = Array.from({ length: 13 }, () => []);
  const storage = bufUsage.STORAGE | bufUsage.COPY_DST;
  const persistent = [];

  function make(label, words, usage) {
    const fullLabel = 'actor/' + label;
    const bytes = words * 4;
    const b = device.createBuffer({ label: fullLabel, size: bytes, usage });
    if (tracker) tracker.track('buffer', b, bytes, scope, fullLabel);
    book.memoryBytes += bytes;
    persistent.push(b);
    return b;
  }

  const zero = make('empty', 4, storage);
  const blankConfig = make('inactive probes', 28, bufUsage.UNIFORM);
  const blankField = make('inactive field', worldProbeBytes / 4, bufUsage.STORAGE);
  const noLamps = make('inactive lamps', 20, bufUsage.STORAGE);
  const emptyTile = make('inactive grid', 49, bufUsage.STORAGE);
  const hdr = make('frame', FRAME, bufUsage.UNIFORM | bufUsage.COPY_DST);

  const depthGroup = device.createBindGroup({
    label: 'actor/depth camera',
    layout: layout.shadow,
    entries: [binding(0, hdr)],
  });

  const fallbackBytes = 4 * 3;
  const fallback = device.createTexture({
    label: 'actor/unshadowed',
    size: [1, 1, 3],
    format: 'depth32float',
    usage: texUsage.TEXTURE_BINDING,
  });
  if (tracker) tracker.track('texture', fallback, fallbackBytes, scope, 'actor/unshadowed');

  const fringeBytes = 4 * fringeSize * fringeSize;
  const headDepth = device.createTexture({
    label: 'actor/fringe',
    size: [fringeSize, fringeSize, 1],
    format: 'depth32float',
    usage: texUsage.TEXTURE_BINDING | texUsage.RENDER_ATTACHMENT,
  });
  if (tracker) tracker.track('texture', headDepth, fringeBytes, scope, 'actor/fringe');

  const fringeView = headDepth.createView();
  book.fringeBytes = fringeBytes;
  book.memoryBytes += fringeBytes;

  let portraitSlot = null;
  const defaultCompare = device.createSampler({ compare: 'less-equal', minFilter: 'linear', magFilter: 'linear' });
  let cameraGroup = null;
  let oldDepth = null;
  let oldFilter = null;
  let oldConfig = null;
  let oldField = null;
  let oldLights = null;
  let oldGrid = null;
  let oldSun = null;

  const slots = [null, null];
  let batch = null;
  let jobData = null;
  let jobIDs = null;
  let joints = null;
  let accessories = null;
  let groupBuffers = [];
  let disposed = false;

  function allocate(njobs, nbones, nrig) {
    if (!jobData || jobData.length < njobs * JOB || joints.length < nbones * 16 || accessories.length < nrig * RIG) {
      jobData = new Float32Array(Math.max(jobData?.length ?? 0, nextCapacity(njobs) * JOB));
      jobIDs = new Uint32Array(jobData.buffer);
      joints = new Float32Array(Math.max(joints?.length ?? 0, nextCapacity(Math.max(256, nbones)) * 16));
      accessories = new Float32Array(Math.max(accessories?.length ?? 0, nextCapacity(nrig) * RIG));
    }
    const bank = motion ? book.frames & 1 : 0;
    const inputs = [jobData, joints, accessories];
    let thisFrame = slots[bank];
    if (!thisFrame || inputs.some((src, i) => src.byteLength > thisFrame.buffers[i].size)) {
      if (thisFrame) {
        for (const b of thisFrame.buffers) {
          book.memoryBytes -= b.size;
          if (tracker) tracker.release(b);
          else b.destroy();
        }
      }
      const buffers = inputs.map((a, k) => {
        const label = ['actor/draws', 'actor/bones', 'actor/attachments'][k] + ' #' + bank;
        const b = device.createBuffer({ label, size: a.byteLength, usage: storage });
        if (tracker) tracker.track('buffer', b, a.byteLength, scope, label);
        return b;
      });
      for (const a of inputs) book.memoryBytes += a.byteLength;
      slots[bank] = thisFrame = { buffers, bind: null };
      if (slots[1 - bank]) slots[1 - bank].bind = null;
    }
    if (!thisFrame.bind) {
      const resources = motion ? [...thisFrame.buffers, ...(slots[1 - bank] || thisFrame).buffers] : thisFrame.buffers;
      thisFrame.bind = device.createBindGroup({
        layout: layout.poses,
        entries: resources.map((b, k) => binding(k, b)),
      });
    }
    groupBuffers = thisFrame.buffers;
    batch = thisFrame.bind;
  }

  function upload(buffer, data, n) {
    if (n < 1) return;
    device.queue.writeBuffer(buffer, 0, data.buffer, 0, n * 4);
    book.uploadBytes += n * 4;
    book.writes++;
  }

  function projection(frame) {
    camera.copyWithin(108, 80, 84);
    camera.set(frame.vp.elements);
    camera.set((frame.prevVP || frame.vp).elements, 16);
    for (let i = 0; i < 3; i++) {
      camera.set((frame.cascades?.[i] || identity).elements, 32 + i * 16);
    }
    const e = frame.eye || stub;
    const sun = frame.sun || day.sun;
    lightDir.set(sun.x ?? sun[0], sun.y ?? sun[1], sun.z ?? sun[2]).normalize();
    fill(camera, 80, e, frame.time ?? 0);
    fill(camera, 84, lightDir, +frame.night || 0);
    fill(camera, 88, frame.key || day.key, +frame.evening || 0);
    fill(camera, 92, frame.sky || day.sky, frame.width ?? 1280);
    fill(camera, 96, frame.bounce || day.bounce, frame.height ?? 720);

    const map = frame.shadowMap || fallback;
    const compare = frame.shadowSampler || defaultCompare;
    camera[100] =
      frame.shadowMap &&
      frame.cascades?.length === 3 &&
      options.shadows !== false &&
      frame.settings?.shadows !== false
        ? 1
        : 0;
    camera[101] = 1 / (map.width || 2048);
    camera[102] = 1 / (map.height || 2048);
    camera[103] = options.shadowStrength ?? 1;
    camera[104] = options.outlineScale ?? 1;

    const projElems = frame.cascades?.[0]?.elements;
    const depthUnits = projElems ? Math.hypot(projElems[2], projElems[6], projElems[10]) : 0.002;
    camera[105] = options.shadowBias ?? 0.006 * depthUnits;
    camera[106] = options.gain ?? 1;

    const field = frame.probe;
    const useProbe = !!(field?.buffer && field?.uniform && frame.settings?.gi !== false && options.probes !== false);
    const probeBuffer = useProbe ? field.buffer : blankField;
    const config = useProbe ? field.uniform : blankConfig;
    camera[107] = +useProbe;
    book.probeBound = useProbe;

    const lights = frame.localLight?.lights ?? noLamps;
    const grid = frame.localLight?.grid ?? emptyTile;
    const bank = frame.solarSky;
    if (
      bank !== oldSun ||
      map !== oldDepth ||
      compare !== oldFilter ||
      oldConfig !== config ||
      oldField !== probeBuffer ||
      oldLights !== lights ||
      oldGrid !== grid
    ) {
      oldLights = lights;
      oldGrid = grid;
      oldSun = bank;
      oldDepth = map;
      oldFilter = compare;
      oldConfig = config;
      oldField = probeBuffer;
      cameraGroup = device.createBindGroup({
        label: 'actor/irradiance',
        layout: layout.camera,
        entries: [
          binding(0, hdr),
          { binding: 1, resource: map.createView({ dimension: '2d-array', baseArrayLayer: 0, arrayLayerCount: 3 }) },
          { binding: 2, resource: compare },
          binding(3, config),
          binding(4, probeBuffer),
          { binding: 5, resource: fibre.view },
          { binding: 6, resource: fibreSampler },
          binding(7, lights),
          binding(8, grid),
          { binding: 9, resource: fringeView },
          { binding: 10, resource: bank?.sunView ?? fibre.view },
          binding(11, bank?.cloudMotion ?? blankConfig),
          ...library.views.map((resource, i) => ({ binding: 12 + i, resource })),
        ],
      });
    }
    if (!frameFringe(camera, frame, portraitSlot)) portraitSlot = null;
    upload(hdr, camera, FRAME);
  }

  function setupGeometry(mesh, kind) {
    const geometry = mesh.geometry;
    let g = cache.get(geometry);
    if (!g) {
      g = resident(device, geometry, kind, zero, book, motion, {
        tracker,
        scope,
        dyeLimit: options.dyeLimit,
        limitDye: options.limitDye,
      });
      const release = () => {
        if (cache.get(geometry) !== g) return;
        geometry.removeEventListener?.('dispose', release);
        g.dispose();
        cache.delete(geometry);
      };
      g.release = release;
      geometry.addEventListener?.('dispose', release);
      cache.set(geometry, g);
    }
    if (g.frame !== book.frames) g.update(book.frames);
    return g;
  }

  function meshBinding(g, texture) {
    const resource = atlas.get(texture);
    let group = g.binding.get(resource);
    if (!group) {
      group = device.createBindGroup({
        label: 'actor/deformation + plate',
        layout: layout.shape,
        entries: [
          binding(0, g.presets),
          binding(1, g.shapes),
          { binding: 2, resource: resource.view },
          { binding: 3, resource: atlas.sample },
        ],
      });
      g.binding.set(resource, group);
    }
    return group;
  }

  function maskFor(skeleton, frame, cast) {
    const sets = frame.planes;
    if (!sets?.length || options.cull === false) return cast ? 15 : 1;
    let saved = visibility.get(skeleton);
    if (saved?.frame === book.frames) return saved.mask;
    if (!saved) {
      const hip = skeleton.bones.find((b) => b.name === 'Hips' || b.name === 'hip') || skeleton.bones[0];
      saved = { hip, radius: hip.name === 'hip' ? 1.33 : 1.69, mask: 0, frame: -1 };
      visibility.set(skeleton, saved);
    }
    const m = saved.hip.matrixWorld.elements;
    const x = m[12];
    const y = m[13];
    const z = m[14];
    const scale = Math.sqrt(
      Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2),
    );
    const radius = saved.radius * scale + 0.119;
    let mask = 0;
    for (let i = 0; i < (cast ? 4 : 1); i++) {
      const planes = sets[i];
      let visible = true;
      if (planes?.length === 24) {
        for (let p = 0; p < 24; p += 4) {
          if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < -radius) {
            visible = false;
            break;
          }
        }
      }
      if (visible) mask |= 1 << i;
    }
    saved.mask = mask;
    saved.frame = book.frames;
    return mask;
  }

  function markRig(mesh) {
    const skel = mesh.skeleton;
    let slot = skeletons.get(skel);
    if (!slot) {
      let h = headState.get(skel);
      if (!h) {
        h = {
          head: skel.bones.find((b) => b.name === 'Head'),
          centre: new Vector3(),
          corrective: [0, 0, 0],
          offset: 0,
          slot: 0,
          blocks: false,
          swing: false,
        };
        headState.set(skel, h);
      }
      h.offset = book.bones;
      h.slot = skeletons.size * RIG;
      h.blocks = false;
      h.swing = false;
      book.bones += skel.bones.length;
      skeletons.set(skel, h);
      slot = h;
    }
    return slot;
  }

  function uploadSkeletons(eye) {
    for (const [skel, s] of skeletons) {
      const pose = skel.palettePose;
      const street = skel.streetPose;
      s.local = street?.packable && street.version && street.sample === street.frame ? street : null;
      if (s.local) {
        joints.set(street.writeLocal(), s.offset * 16);
      } else {
        street?.complete?.();
        if (pose?.version && pose.sample === pose.frame) {
          if (skel.writtenVersion !== pose.version && typeof skel.writeResident === 'function') {
            skel.writeResident(skel.boneMatrices, 0);
            skel.writtenVersion = pose.version;
          }
        } else {
          skel.update();
        }
        const count = skel.bones.length * 16;
        joints.set(skel.boneMatrices.length === count ? skel.boneMatrices : skel.boneMatrices.subarray(0, count), s.offset * 16);
      }
      if (s.head && eye) {
        s.centre.setFromMatrixPosition(s.head.matrixWorld);
        axis.copy(eye).sub(s.centre).transformDirection(inverse.copy(s.head.matrixWorld).invert());
        eyeCorrections(axis, s.corrective);
      }
    }
  }

  function fieldData(uniforms, slot) {
    if (!uniforms) return;
    const blocks = uniforms.blocks?.value;
    const swing = uniforms.swing?.value;
    if (blocks && !slot.blocks) {
      slot.blocks = true;
      for (let i = 0; i < 12; i++) fill(accessories, slot.slot + i * 4, blocks[i]);
    }
    if (swing && !slot.swing) {
      slot.swing = true;
      for (let i = 0; i < 24; i++) fill(accessories, slot.slot + 48 + i * 4, swing[i], swing[i].w);
    }
  }

  function putMatrix(at, e) {
    jobData[at] = e[0]; jobData[at + 1] = e[1]; jobData[at + 2] = e[2]; jobData[at + 3] = e[3];
    jobData[at + 4] = e[4]; jobData[at + 5] = e[5]; jobData[at + 6] = e[6]; jobData[at + 7] = e[7];
    jobData[at + 8] = e[8]; jobData[at + 9] = e[9]; jobData[at + 10] = e[10]; jobData[at + 11] = e[11];
    jobData[at + 12] = e[12]; jobData[at + 13] = e[13]; jobData[at + 14] = e[14]; jobData[at + 15] = e[15];
  }

  let coveragePhase = 0;
  function writeJob(mesh, kind, slot, g, addr, visible) {
    const p = addr * JOB;
    const mat = mesh.material;
    const u = mat.uniforms;
    if (!slot.local) xform.multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse);
    putMatrix(p, slot.local ? slot.local.parent.elements : xform.elements);
    putMatrix(p + 16, mesh.bindMatrix.elements);
    jobIDs[p + 32] = slot.offset;
    jobIDs[p + 33] = kind;
    const segment = mesh.userData?.actorMask ?? 0;
    jobIDs[p + 34] = g.n;
    jobIDs[p + 35] = segment ? g.count | ((segment | coveragePhase) << 8) : g.count;
    let mask = 0;
    const values = mesh.morphTargetInfluences;
    for (let i = 0; i < g.count; i++) {
      const w = i >= 3 && g.count === 6 && slot.head ? slot.corrective[i - 3] : (values?.[i] ?? 0);
      jobData[p + 40 + i] = w;
      if (Math.abs(w) > 0.00001) mask |= 1 << i;
    }
    jobIDs[p + 36] = mask;
    jobIDs[p + 37] = g.normals ? g.n * g.count : 0;
    jobIDs[p + 38] = slot.slot / 4;
    jobIDs[p + 39] = 0;
    if (motion && visible) {
      let last = priorDraw.get(mesh);
      if (last && acceptHistory && last.frame === book.frames - 1 && last.geometry === g && last.skeleton === mesh.skeleton && last.material === mat) {
        jobIDs[p + 39] = last.addr + 1;
        book.historyDraws++;
      }
      if (!last) {
        last = {};
        priorDraw.set(mesh, last);
      }
      last.frame = book.frames;
      last.geometry = g;
      last.skeleton = mesh.skeleton;
      last.addr = addr;
      last.material = mat;
    }
    fill(jobData, p + 48, slot.centre, u?.size?.value ?? 0.72);
    jobData[p + 52] = u?.fringeOpacity?.value ?? 1;
    jobData[p + 53] = u?.plane?.value ?? 0;
    const headWorld = slot.head?.matrixWorld?.elements;
    jobData[p + 54] = headWorld?.[8] ?? 0;
    jobData[p + 55] = headWorld?.[10] ?? 1;
    if (slot.local) jobData.set(identityF32, p + 56);
    else putMatrix(p + 56, mesh.bindMatrixInverse.elements);
    fieldData(u, slot);
  }

  const supports = (mesh) => classify(mesh) >= 0;

  function prepare(meshes, frame) {
    if (disposed) throw new Error('Character renderer disposed');
    const t = clock();
    coveragePhase = (frame.jitter?.lengthSq?.() || 0) > 1e-7 ? (frame.frameIndex & 7) << 12 : 0;
    acceptHistory = motion && frame.history !== false && frame.history !== 0 && !!frame.prevVP;
    portraitSlot = null;
    book.fringeCalls = 0;
    book.fringeTriangles = 0;
    book.historyDraws = 0;
    book.probeBound = false;
    book.frames++;
    book.bones = 0;
    book.drawCalls = 0;
    book.shadowCalls = 0;
    book.shadowTriangles = 0;
    book.triangles = 0;
    book.unknown = 0;
    book.drawCpuMs = 0;
    book.shadowCpuMs = 0;
    book.uploadBytes = 0;
    book.writes = 0;
    book.staticBytes = 0;
    skeletons.clear();
    draws.length = 0;
    shadows.length = 0;
    for (const row of byMaterial) row.length = 0;
    book.sourceMeshes = meshes.length;
    book.culled = 0;
    book.shadowOnly = 0;
    book.shadowCulled = 0;

    const cast = frame.settings?.shadows !== false && options.shadows !== false;
    for (let i = 0; i < 3; i++) {
      lod[i] = options.shadowLOD !== false && cast ? casterLevel(frame.cascades?.[i], frame.shadowMap?.width) : 0;
    }

    let lastRig = null;
    let slot = null;
    let mask = 0;
    let used = 0;
    for (const m of meshes) {
      if (!m.visible || m.material?.visible === false) continue;
      const kind = classify(m);
      if (kind < 0) {
        book.unknown++;
        continue;
      }
      if (lastRig !== m.skeleton) {
        lastRig = m.skeleton;
        mask = maskFor(lastRig, frame, cast);
        slot = null;
      }
      const edge = isInk(m);
      const caster =
        cast &&
        !m.userData?.noShadow &&
        !edge &&
        kind !== Kind.led &&
        kind !== Kind.gauze &&
        (m.castShadow || (kind === Kind.crowd && options.crowdShadows !== false));
      if (!(mask & 1)) {
        if (!(mask & 14) || !caster) {
          book.culled++;
          continue;
        }
        book.shadowOnly++;
      }
      slot ??= markRig(m);
      const g = setupGeometry(m, kind);
      const id = edge ? OUTLINE : kind;
      const first = m.geometry.drawRange?.start || 0;
      const count = Math.min(m.geometry.drawRange?.count ?? g.indices, g.indices - first);
      if (count <= 0) continue;
      const uniforms = m.material.uniforms;
      const texture = edge
        ? null
        : kind === Kind.face
          ? uniforms?.decal?.value
          : kind === Kind.festival
            ? uniforms?.embroidery?.value
            : kind === Kind.echo
              ? uniforms?.printPlate?.value
              : null;
      let packet = packets[used++];
      if (!packet) {
        packet = { m, kind, slot, g, first, count, id, mask, state: null, group: null, addr: 0 };
        packets.push(packet);
      } else {
        packet.m = m;
        packet.kind = kind;
        packet.slot = slot;
        packet.g = g;
        packet.first = first;
        packet.count = count;
        packet.id = id;
        packet.mask = mask;
      }
      packet.state = mask & 1 ? layout.state(id) : null;
      packet.group = meshBinding(g, texture);
      if ((mask & 1) && id === Kind.face && m.userData?.residentTier == null && slot.head && options.fringe === true && cast) {
        portraitSlot = slot;
      }
      byMaterial[id === Kind.gauze ? 12 : id].push(packet);
      if (caster && (mask & 14)) {
        shadows.push(packet);
        if (first === 0 && count === g.indices) {
          for (const level of lod) if (level) g.caster(level);
        }
      }
    }
    packets.length = used;
    if (book.frames % 90 === 0) {
      for (const g of cache.values()) {
        if (book.frames - g.frame > (options.keepFrames ?? 270)) g.release();
      }
    }
    for (const row of byMaterial) {
      for (let j = 0; j < row.length; j++) draws.push(row[j]);
    }
    book.meshes = draws.length;
    book.geometries = cache.size;
    book.skeletons = skeletons.size;
    if (draws.length) {
      allocate(draws.length, book.bones, skeletons.size);
      uploadSkeletons(frame.eye);
      projection(frame);
      let addr = 0;
      for (const packet of draws) {
        packet.addr = addr;
        writeJob(packet.m, packet.kind, packet.slot, packet.g, addr++, packet.mask & 1);
      }
      upload(groupBuffers[0], jobData, draws.length * JOB);
      upload(groupBuffers[1], joints, book.bones * 16);
      upload(groupBuffers[2], accessories, skeletons.size * RIG);
    }
    book.prepareMs = clock() - t;
  }

  function render(pass, shadowMode, index, list = shadowMode ? shadows : draws) {
    if (disposed || !list.length) return;
    const t = clock();
    pass.setBindGroup(0, shadowMode ? depthGroup : cameraGroup);
    pass.setBindGroup(1, batch);
    let state = null;
    let geometry = null;
    let group = null;
    let tri = 0;
    let calls = 0;
    let currentIndex = null;
    const maskBit = shadowMode ? 2 << index : 1;
    for (const p of list) {
      if (!(p.mask & maskBit)) {
        if (shadowMode) book.shadowCulled++;
        continue;
      }
      const g = p.g;
      const next = shadowMode ? layout.cast : p.state;
      if (next !== state) {
        state = next;
        pass.setPipeline(state);
      }
      if (group !== p.group) {
        group = p.group;
        pass.setBindGroup(2, group);
      }
      if (g !== geometry) {
        geometry = g;
        pass.setVertexBuffer(0, g.pos);
        pass.setVertexBuffer(1, g.norm);
        pass.setVertexBuffer(2, g.skin);
        if (motion) {
          pass.setVertexBuffer(3, g.oldPos);
          pass.setVertexBuffer(4, g.oldNorm);
        }
      }
      const proxy = shadowMode && p.first === 0 && p.count === g.indices ? g.shadows[lod[index]] : null;
      const ib = proxy?.ib || g.ib;
      const count = proxy?.count || p.count;
      if (ib && currentIndex !== ib) {
        pass.setIndexBuffer(ib, g.indexType);
        currentIndex = ib;
      }
      const first = (p.addr << 2) | index;
      if (g.ib) pass.drawIndexed(count, 1, p.first, 0, first);
      else pass.draw(count, 1, p.first, first);
      calls++;
      tri += count / 3;
    }
    if (shadowMode) {
      book.shadowCalls += calls;
      book.shadowTriangles += tri;
      book.shadowCpuMs += clock() - t;
    } else {
      book.drawCalls += calls;
      book.triangles += tri;
      book.drawCpuMs += clock() - t;
    }
  }

  function fringe(encoder) {
    if (!portraitSlot || disposed) return;
    const pass = encoder.beginRenderPass({
      label: 'Character / screen-space projection',
      colorAttachments: [],
      depthStencilAttachment: {
        view: fringeView,
        depthLoadOp: 'clear',
        depthClearValue: 0,
        depthStoreOp: 'store',
      },
    });
    pass.setPipeline(layout.fringe);
    pass.setBindGroup(0, depthGroup);
    pass.setBindGroup(1, batch);
    for (const p of draws) {
      const g = p.g;
      if (p.slot !== portraitSlot || p.id === OUTLINE || !g.fringe || !(p.mask & 1)) continue;
      pass.setBindGroup(2, p.group);
      pass.setVertexBuffer(0, g.pos);
      pass.setVertexBuffer(1, g.norm);
      pass.setVertexBuffer(2, g.skin);
      if (motion) {
        pass.setVertexBuffer(3, g.oldPos);
        pass.setVertexBuffer(4, g.oldNorm);
      }
      pass.setIndexBuffer(g.fringe.ib, 'uint32');
      pass.drawIndexed(g.fringe.count, 1, 0, 0, p.addr << 2);
      book.fringeCalls++;
      book.fringeTriangles += g.fringe.count / 3;
    }
    pass.end();
  }

  // Partition uploaded packets by skeleton so preview panels can share one lens
  // while keeping opaque / contour / transparent draw order per scissor cell.
  function panels(pass, cells) {
    const byRig = new Map();
    for (const cell of cells) {
      cell.packets = [];
      for (const rig of cell.rigs) byRig.set(rig, cell.packets);
    }
    for (const p of draws) byRig.get(p.m.skeleton)?.push(p);
    for (const cell of cells) {
      if (!cell.packets.length) continue;
      const { x, y, w, h } = cell;
      pass.setViewport(x, y, w, h, 0, 1);
      pass.setScissorRect(x, y, w, h);
      render(pass, false, 0, cell.packets);
    }
  }

  const draw = (pass) => render(pass, false, 0);
  const shadow = (pass, index) => {
    if (index >= 0 && index <= 2) render(pass, true, index | 0);
  };

  function dispose() {
    if (disposed) return;
    disposed = true;
    draws.length = 0;
    shadows.length = 0;
    packets.length = 0;
    skeletons.clear();
    for (const row of byMaterial) row.length = 0;
    for (const g of [...cache.values()]) g.release();
    atlas.dispose();
    if (!options.library) library.dispose();
    for (const b of persistent) {
      if (tracker) tracker.release(b);
      else b.destroy();
    }
    persistent.length = 0;
    for (const slot of slots) {
      if (!slot) continue;
      for (const buf of slot.buffers) {
        if (tracker) tracker.release(buf);
        else buf.destroy();
      }
    }
    slots.fill(null);
    if (tracker) {
      tracker.release(headDepth);
      tracker.release(fallback);
    } else {
      headDepth.destroy();
      fallback.destroy();
    }
    book.memoryBytes = 0;
    book.geometries = 0;
    cameraGroup = batch = oldSun = oldLights = oldGrid = oldDepth = oldFilter = oldConfig = oldField = null;
    jobData = jobIDs = joints = accessories = null;
  }

  const stats = () => ({ ...book, motion, pipelines: layout.pipelines.filter(Boolean).length + 2 });

  return {
    supports,
    prepare,
    draw,
    panels,
    fringe,
    shadow,
    dispose,
    stats,
    library,
    deferCrowd: true,
  };
}

/**
 * Create a RenderGraph-compatible `PassNode` wrapping `createCharacterRenderer`.
 *
 * @param {{
 *   id?: string,
 *   reads?: ReadonlyArray<string>,
 *   writes?: ReadonlyArray<string>,
 *   sideEffect?: boolean,
 *   renderer?: ReturnType<typeof createCharacterRenderer>,
 *   getMeshes?: (ctx: import('@arcforge2/types').PassContext) => ReadonlyArray<object>,
 *   getCharacterFrame?: (ctx: import('@arcforge2/types').PassContext) => object,
 *   colorTarget?: string,
 *   depthTarget?: string,
 *   motionTarget?: string,
 *   motion?: boolean,
 *   enabled?: (frame: import('@arcforge2/types').FrameState) => boolean,
 * }} [options]
 * @returns {import('@arcforge2/types').PassNode}
 */
export function createCharacterPass(options = {}) {
  const reads = options.reads ?? ['shadowMap', 'depth'];
  const writes = options.writes ?? (options.motion ? ['hdrColor', 'motion', 'depth'] : ['hdrColor', 'depth']);
  const colorTarget = options.colorTarget ?? 'hdrColor';
  const depthTarget = options.depthTarget ?? 'depth';
  const motionTarget = options.motionTarget ?? 'motion';
  let ownedRenderer = null;
  let renderer = options.renderer ?? null;
  let lastDevice = null;

  return {
    id: options.id ?? 'character',
    kind: 'render',
    reads,
    writes,
    sideEffect: options.sideEffect ?? false,
    enabled(frame) {
      if (typeof options.enabled === 'function') return options.enabled(frame);
      return frame?.flags?.characters !== false;
    },
    execute(ctx) {
      if (!renderer || lastDevice !== ctx.device) {
        if (ownedRenderer) {
          ownedRenderer.dispose();
          ownedRenderer = null;
        }
        renderer = options.renderer ?? createCharacterRenderer(ctx.device, options);
        if (!options.renderer) ownedRenderer = renderer;
        lastDevice = ctx.device;
      }

      const meshes =
        options.getMeshes?.(ctx) ??
        ctx.frame?.characterMeshes ??
        ctx.world?.getCharacters?.() ??
        [];
      if (!meshes.length) return;

      const charFrame = options.getCharacterFrame?.(ctx) ?? {
        ...ctx.frame,
        width: ctx.frame?.size?.width ?? ctx.frame?.width ?? 1280,
        height: ctx.frame?.size?.height ?? ctx.frame?.height ?? 720,
      };
      if (!charFrame.vp?.elements) return;

      renderer.prepare(meshes, charFrame);
      renderer.fringe(ctx.encoder);

      const colorView = ctx.getView(colorTarget);
      const depthView = ctx.getView(depthTarget);
      if (!colorView || !depthView) return;

      const colorAttachments = [
        { view: colorView, loadOp: 'load', storeOp: 'store' },
      ];
      if (options.motion) {
        const motionView = ctx.getView(motionTarget);
        if (motionView) {
          colorAttachments.push({ view: motionView, loadOp: 'load', storeOp: 'store' });
        }
      }

      const pass = ctx.encoder.beginRenderPass({
        label: 'Character / forward pass',
        colorAttachments,
        depthStencilAttachment: {
          view: depthView,
          depthLoadOp: 'load',
          depthStoreOp: 'store',
        },
        timestampWrites: ctx.stamp?.('character'),
      });
      renderer.draw(pass);
      pass.end();
    },
    resize() {
      // Character pass targets are owned by RenderGraph transient resources.
    },
    dispose() {
      if (ownedRenderer) {
        ownedRenderer.dispose();
        ownedRenderer = null;
      }
      renderer = null;
      lastDevice = null;
    },
  };
}

/**
 * Create a MaterialRegistry-compatible `MaterialPlugin` for NPR character meshes.
 *
 * @param {{
 *   id?: string,
 *   priority?: number,
 *   motion?: boolean,
 *   photometryWGSL?: string,
 *   solarDiscWGSL?: string,
 *   solarOrigin?: [number, number],
 *   solarExtent?: [number, number],
 *   irradianceSharedWGSL?: string,
 *   irradianceGatherWGSL?: string,
 * }} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createCharacterMaterialPlugin(options = {}) {
  const probeChunk = buildProbeLightWGSL({
    irradianceSharedWGSL: options.irradianceSharedWGSL,
    irradianceGatherWGSL: options.irradianceGatherWGSL,
  });
  const lightingChunk = buildCharacterLightingWGSL({
    photometryWGSL: options.photometryWGSL,
    solarDiscWGSL: options.solarDiscWGSL,
    solarOrigin: options.solarOrigin,
    solarExtent: options.solarExtent,
  });
  const fullWGSL = options.motion
    ? shaderCode({
        motion: true,
        lightingWGSL: lightingChunk,
        probeWGSL: probeChunk,
      })
    : options.photometryWGSL || options.solarDiscWGSL || options.irradianceSharedWGSL || options.irradianceGatherWGSL
      ? shaderCode({
          motion: false,
          lightingWGSL: lightingChunk,
          probeWGSL: probeChunk,
        })
      : program;

  let plateRef = null;

  return {
    id: options.id ?? 'character.npr',
    priority: options.priority ?? 80,
    match(object, material) {
      const kind = classify(object);
      const explicit =
        material?.userData?.character === true ||
        (typeof material?.name === 'string' && material.name.startsWith('character.'));
      if (kind < 0 && !explicit) return null;
      return {
        id: 'character.npr',
        wgsl: fullWGSL,
        wgslDeps: ['surface.pbr'],
        shade: 0,
        mode: Math.max(0, kind),
        transparent: kind === Kind.gauze || material?.transparent === true,
        forwardOnly: true,
      };
    },
    wgslChunks: {
      'character.forward': fullWGSL,
      'character.lighting': lightingChunk || defaultLightingWGSL,
      'character.probe': probeChunk,
      'character.weave': weaveAndSurfaceWGSL,
    },
    onBind() {
      if (!plateRef) plateRef = textileField();
    },
    dispose() {
      plateRef = null;
    },
  };
}
