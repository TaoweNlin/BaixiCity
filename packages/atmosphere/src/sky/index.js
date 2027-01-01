import { skyView, transmittance } from './atmosphere.js';
import {
  noiseVolume, weatherVolume,
  createCloudLayerWGSL,
  createSunlightMapWGSL,
  createCloudFilterWGSL,
  DEFAULT_CLOUD_SHADOW_BOUNDS,
} from './clouds.js';
import { resolve, seedLight, probe } from './probe.js';
import { cloudAtlas, stormCells } from './storm.js';
import { brickMax, brickHalo, tightBrickMax } from './weather-bounds.js';

const USAGE_TEX = typeof GPUTextureUsage !== 'undefined' ? GPUTextureUsage : {
  COPY_SRC: 0x01,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
};
const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x08,
  UNIFORM: 0x40,
  STORAGE: 0x80,
};

const profiles = {
  low: { width: 512, steps: 12, slices: 10, period: 0.682, hz: 8, index: 0 },
  medium: { width: 1024, steps: 19, slices: 18, period: 0.545, hz: 12, index: 1 },
  high: { width: 2048, steps: 57, slices: 41, period: 0.608, hz: 12, index: 2 },
};

const profile = (name) => (Object.hasOwn(profiles, name) ? profiles[name] : profiles.medium);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const numeric = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const norm = (v) => clamp(numeric(+v, 0), 0, 1);
const bits = (v) => Math.round(Math.log2(v));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fallbackSun = [-0.365, 0.807, 1];
const defaultEye = [0, 1.67, 0];
const from = (v, def) => [
  numeric(v?.x ?? v?.[0], def[0]),
  numeric(v?.y ?? v?.[1], def[1]),
  numeric(v?.z ?? v?.[2], def[2]),
];
const grid = (v, size = 8) => Math.ceil(v / size);
const radians = Math.PI / 180;

/**
 * Native WebGPU compute sky, atmospheric scattering, 3D volumetric clouds,
 * storm banks, cloud shadow map, and GGX prefiltered / Lambertian IBL.
 * Zero Three.js dependency; all allocations tracked in ResourceTracker when supplied.
 */
export function createSky(device, options = {}) {
  const initial = profile(options.quality);
  const resources = options.resources ?? null;
  const scope = options.scope ?? 'atmosphere-sky';
  const cloudBounds = options.cloudBounds ?? DEFAULT_CLOUD_SHADOW_BOUNDS;
  const cloudSpanXKm = Math.max(1, cloudBounds.spanXZ?.[0] ?? 11520) * 0.001;

  const width = numeric(options.width, initial.width);
  const height = width / 2;
  if (!Number.isInteger(width) || width < 128 || width > 4096 || (width & (width - 1))) {
    throw new Error('Sky width must be a power of two from 128 to 4096');
  }
  const maxMip = clamp(Math.trunc(numeric(options.maxMip, bits(width) - 4)), 2, bits(width) - 1);
  const envWidth = clamp(Math.round(numeric(options.irradianceWidth, 64)), 16, 256);
  const envHeight = Math.floor(envWidth * 0.5);
  const cloudW = Math.round(clamp(numeric(options.cloudWidth, Math.min(2048, width)), 128, width) / 4) * 4;
  const cloudH = cloudW / 4;
  const airW = Math.min(512, width);
  const airH = airW / 2;
  const seedSize = width >= 4096 ? 128 : width >= 2048 ? 96 : 64;
  const tag = options.label || 'atmosphere/sky';
  const storage = USAGE_TEX.STORAGE_BINDING | USAGE_TEX.TEXTURE_BINDING;
  const external = storage | USAGE_TEX.COPY_SRC;

  const trackedTextures = [];
  const trackedBuffers = [];
  const modules = [];
  let bytes = 0;

  function allocate(label, w, h, depth = 1, format = 'rgba16float', mips = 1, usage = storage) {
    const fullLabel = `${tag}/${label}`;
    const texObj = device.createTexture({
      label: fullLabel,
      size: [w, h, depth],
      format,
      dimension: depth > 1 ? '3d' : '2d',
      mipLevelCount: mips,
      usage,
    });
    let allocBytes = 0;
    for (let j = 0; j < mips; j++) {
      allocBytes += Math.max(1, w >> j) * Math.max(1, h >> j) * depth * (format === 'rgba16float' ? 8 : 4);
    }
    bytes += allocBytes;
    trackedTextures.push(texObj);
    if (resources) resources.track('texture', texObj, allocBytes, scope, fullLabel);
    return texObj;
  }

  function allocateBuffer(label, desc) {
    const fullLabel = `${tag}/${label}`;
    const buf = device.createBuffer({ label: fullLabel, ...desc });
    trackedBuffers.push(buf);
    if (resources) resources.track('buffer', buf, desc.size, scope, fullLabel);
    return buf;
  }

  const texture = allocate('radiance', width, height, 1, 'rgba16float', maxMip + 1, external);
  const view = texture.createView();
  const levels = Array.from({ length: maxMip + 1 }, (_, j) => texture.createView({ baseMipLevel: j, mipLevelCount: 1 }));
  const irradiance = allocate('irradiance', envWidth, envHeight, 1, 'rgba16float', 1, external);
  const irradianceView = irradiance.createView();
  const volume = allocate('noise-volume', seedSize, seedSize, seedSize, 'rgba8unorm').createView();
  const shapes = allocate('storm-atlas', seedSize, seedSize, seedSize, 'rgba8unorm').createView();
  const weatherW = width >= 4096 ? 192 : width >= 2048 ? 144 : 96;
  const weatherH = width >= 4096 ? 56 : 40;
  const mass = allocate('cloud-formation', weatherW, weatherW, weatherH, 'rgba8unorm').createView();
  const bounded = cloudW >= 4096;
  const sunW = width >= 2048 ? 384 : 224;
  const sunH = Math.round((sunW * 3) / 4);
  const unfiltered = allocate('cloud-columns', sunW, sunH, 1, 'rgba8unorm').createView();
  const cloudMotion = allocateBuffer('cloud-drift', { size: 16, usage: USAGE_BUF.UNIFORM | USAGE_BUF.COPY_DST });
  const offset = new Float32Array(4);
  const sunView = allocate('sun-veil', sunW, sunH, 1, 'rgba8unorm').createView();

  const cells = stormCells();
  const bank = allocateBuffer('storm-banks', {
    size: cells.byteLength,
    usage: USAGE_BUF.STORAGE,
    mappedAtCreation: true,
  });
  new Uint8Array(bank.getMappedRange()).set(new Uint8Array(cells.buffer));
  bank.unmap();

  const trans = allocate('transmittance', 256, 64).createView();
  const air = allocate('sky-view', airW, airH).createView();
  const cloud = Array.from({ length: 3 }, (_, i) => allocate(`clouds-${i}`, cloudW, cloudH).createView());

  // Near clouds carry their own optical transmission. Keep them out of
  // the distant bank until the observer and wind are reprojected.
  const foreground = cloud.map((_, i) => allocate(`wind-shelf-${i}`, cloudW, cloudH, 1, 'rgba8unorm').createView());
  const captured = cloud.map(() => new Float64Array(4));
  const sampler = device.createSampler({
    label: `${tag}/latlong`,
    addressModeU: 'repeat',
    addressModeV: 'clamp-to-edge',
    magFilter: 'linear',
    minFilter: 'linear',
    mipmapFilter: 'linear',
  });
  const clamp2 = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const wrap3 = device.createSampler({
    addressModeU: 'repeat',
    addressModeV: 'repeat',
    addressModeW: 'repeat',
    magFilter: 'linear',
    minFilter: 'linear',
  });

  const cpu = new Float32Array(40);
  const uniform = allocateBuffer('state', { size: cpu.byteLength, usage: USAGE_BUF.UNIFORM | USAGE_BUF.COPY_DST });
  const state = { buffer: uniform };
  const sources = new Map();

  function pipeline(label, code, name = 'main') {
    let module = sources.get(code);
    if (!module) {
      module = device.createShaderModule({ label: `${tag}/${label}`, code });
      sources.set(code, module);
      modules.push(module);
    }
    const pipe = device.createComputePipeline({
      label: `${tag}/${label}`,
      layout: 'auto',
      compute: { module, entryPoint: name },
    });
    const layout = pipe.getBindGroupLayout(0);
    return (...entries) => ({
      label,
      pipe,
      bind: device.createBindGroup({
        label: `${tag}/${label}`,
        layout,
        entries: entries.map((resource, binding) => ({ resource, binding })),
      }),
    });
  }

  const noisePass = pipeline('volume', noiseVolume)(volume);
  const weatherPass = pipeline('boundary-layer', weatherVolume)(wrap3, volume, mass);
  const shapePass = pipeline('cloud-towers', cloudAtlas)(shapes);
  const opticalPass = pipeline('transmittance', transmittance)(trans);
  const airPass = pipeline('sky-view', skyView)(state, clamp2, trans, air);
  const transmit = pipeline('cloud-transmittance', createSunlightMapWGSL(cloudBounds))(state, wrap3, volume, unfiltered, mass);
  const filterSun = pipeline('cloud-shadow-filter', createCloudFilterWGSL(cloudBounds))(unfiltered, clamp2, sunView);

  let shadowX = Infinity;
  let shadowY = Infinity;
  let shadowCoverage = -1;
  let shadowLight = [0, 0, 0];

  // Each immutable max field is built once, after its source weather grid.
  // Only allocate and compile the selected mode. Explicit overrides retain
  // the reference path for validation without shipping two live pipelines.
  const cloudVariants = [], envelopes = [];
  function cloudPasses(encoder, tight, interleave, gather) {
    const key = +tight + 2 * (+interleave) + 4 * (+gather);
    if (cloudVariants[key]) return cloudVariants[key];
    if (bounded && !envelopes[+tight]) {
      const size = tight ? 2 : 4, w = weatherW / size, h = weatherH / size;
      const name = tight ? 'tight-' : 'weather-';
      const cells = allocate(name + 'bricks', w, w, h, 'rgba8unorm').createView();
      const halo = allocate(name + 'envelope', w, w, h, 'rgba8unorm').createView();
      const dims = [grid(w,4), grid(w,4), grid(h,4)];
      dispatch(encoder, pipeline(name + 'bricks', tight ? tightBrickMax : brickMax)(mass,cells), ...dims);
      dispatch(encoder, pipeline(name + 'envelope', brickHalo)(cells,halo), ...dims);
      envelopes[+tight] = halo;
    }
    const extra = bounded ? [envelopes[+tight]] : [];
    const main = pipeline('cumulus', createCloudLayerWGSL(bounded, tight, interleave, gather));
    return cloudVariants[key] = cloud.map((out,i) =>
      main(state,wrap3,volume,out,shapes,clamp2,{buffer:bank},mass,foreground[i],...extra));
  }
  const skyBind = pipeline('panorama', resolve);
  const blend = cloud.map((a,i) => cloud.map((b,j) => skyBind(state, sampler, air, a, b, levels[0], foreground[i], foreground[j])));
  const seed = pipeline('light-seed', seedLight)(state, levels[0], levels[1]);
  const ggx = pipeline('ggx-prefilter', probe, 'ggx');
  const filters = levels.map((v, i) => (i < 2 ? null : ggx(state, sampler, levels[1], v)));
  const diffuse = pipeline('lambert-irradiance', probe, 'diffuse')(state, sampler, levels[1], irradianceView);

  const weather = {
    coverage: clamp(numeric(options.coverage, 0.552), 0, 1),
    wind: numeric(options.windSpeed, 14.4),
    gain: clamp(numeric(options.exposure, 1), 0.001, 64),
    clip: clamp(numeric(options.iblLimit, 4.6), 0.1, 64),
  };

  let invalid = true;
  let disposed = false;
  let initialized = false;
  let groundDirty = true;
  let radianceDirty = false;
  let current = 0;
  let previous = 0;
  let writing = 1;
  let step = 0;
  let nextFilter = 0;
  let filterStart = -Infinity;
  let captureSun = [0, 1, 0];
  let captureGold = 0;
  let captureNight = 0;
  let advection = 0;
  let capturePhase = 0;
  let captureCoverage = weather.coverage;
  let blendDuration = initial.period;
  let cameraCapture = [0, 0, 0];
  let tBlend = 0;
  let tDraw = -Infinity;
  let lastSlice = -Infinity;
  let lastTime = -Infinity;
  let airSun = [0, 1, 0];
  let cloudSun = [0, 1, 0];
  let lastEye = [0, 0, 0];
  let airHeight = 0;
  let lastNight = -1;
  let lastGold = -1;
  let lastProfile = initial;
  let batch = null;
  let profiler = null;

  const count = {
    veilUpdates: 0,
    frames: 0,
    encodedFrames: 0,
    calls: 0,
    lastCalls: 0,
    fullBuilds: 0,
    cloudStripes: 0,
    cloudCycles: 0,
    pairedSkyLight: false,
    gatherSkyAtlas: false,
    tightCloudBounds: false,
    panoramas: 0,
    convolutions: 0,
    frameIndex: 0,
  };

  function dispatch(encoder, p, w, h, d = 1) {
    const pass = batch || encoder.beginComputePass({ label: `${tag}/${p.label}`, timestampWrites: profiler?.stamp?.('sky') });
    pass.setPipeline(p.pipe);
    pass.setBindGroup(0, p.bind);
    pass.dispatchWorkgroups(w, h, d);
    if (!batch) pass.end();
    count.calls++;
    count.lastCalls++;
  }

  function encode(encoder, frame = {}) {
    if (disposed) throw new Error('Sky is disposed');
    if (!encoder) throw new Error('Sky needs an open GPUCommandEncoder');
    count.frames++;
    count.lastCalls = 0;
    count.frameIndex = frame.frameIndex ?? frame.index ?? count.frameIndex + 1;
    const q = profile(frame.quality ?? options.quality);
    const t = numeric(frame.time, count.frameIndex / 60);
    const sun = from(frame.sun ?? frame.sunDir, fallbackSun);
    let len = Math.hypot(...sun);
    if (len < 1e-6) {
      sun[0] = 0;
      sun[1] = 1;
      sun[2] = 0;
      len = 1;
    }
    for (let i = 0; i < 3; i++) sun[i] /= len;
    const eye = from(frame.eye ?? frame.cameraPosition, defaultEye);
    eye[0] *= 0.001;
    eye[1] = clamp(eye[1] * 0.001, 0.002, 20);
    eye[2] *= 0.001;
    const night = norm(frame.night);
    const gold = norm(frame.evening);
    const timed = options.animate !== false;
    const cloudCover = frame.weather?.cloudCover ?? frame.weather?.cloud ?? weather.coverage;

    const airDrift =
      distance(sun, airSun) > 0.001 ||
      Math.abs(eye[1] - airHeight) > 0.024 ||
      Math.abs(night - lastNight) > 0.006 ||
      Math.abs(gold - lastGold) > 0.006;
    const jump =
      invalid ||
      q !== lastProfile ||
      t < lastTime - 0.001 ||
      t - lastTime > 2.5 ||
      (!timed && airDrift) ||
      Math.abs(night - lastNight) > 0.21 ||
      Math.abs(gold - lastGold) > 0.21 ||
      distance(sun, cloudSun) > 0.12 ||
      distance(eye, lastEye) > 0.68;
    const airChanged = jump || airDrift;
    const period = q.period * clamp(numeric(options.updateScale, 1), 0.25, 8);
    const advanced = t > lastTime + 1e-9;
    const stripe = !jump && timed && advanced && t - lastSlice >= period / q.slices - 0.00004;
    const travelling = distance(eye, lastEye) > .021;
    const horizonHz = travelling && q.index > 0 ? 26 : q.hz;
    const refresh =
      jump || airChanged || radianceDirty || (timed && advanced && (previous !== current || travelling) && t - tDraw >= 1 / horizonHz - 0.00005);
    const continueFilter = nextFilter > 0 && advanced;

    advection =
      Number.isFinite(lastTime) && t >= lastTime ? advection + (t - lastTime) * weather.wind * 0.001 : t * weather.wind * 0.001;
    const first = !initialized;
    lastTime = t;

    const sx = 0.843 * advection;
    const sy = -0.466 * advection;
    const cell = cloudSpanXKm / sunW;
    const ix = Math.round(sx / cell);
    const iy = Math.round(sy / cell);
    const refract =
      jump ||
      (night < 0.999 &&
        (ix !== shadowX || iy !== shadowY || distance(sun, shadowLight) > 0.0005 || Math.abs(captureCoverage - shadowCoverage) > 0.006));
    offset[0] = (sx - ix * cell) * 1000;
    offset[1] = (sy - iy * cell) * 1000;
    offset[2] = (1 - night) * (1 - 0.58 * gold) * (1 - 0.896 * cloudCover);
    if (jump || (advanced && night < 0.999)) device.queue.writeBuffer(cloudMotion, 0, offset);
    if (!stripe && !refresh && !continueFilter && !refract) return false;

    let row = 0;
    let stride = 1;
    let slot = 0;
    let completed = false;
    if (jump) {
      current = previous = 0;
      writing = 1;
      step = 0;
      blendDuration = period;
      tBlend = t;
      lastSlice = t;
      cameraCapture = eye;
      cloudSun = sun;
      lastProfile = q;
      lastEye = eye;
      invalid = false;
      count.fullBuilds++;
    } else if (stripe) {
      if (step === 0 || q !== lastProfile) {
        step = 0;
        cameraCapture = eye;
        lastProfile = q;
      }
      row = step;
      stride = q.slices;
      slot = writing;
      step++;
      lastSlice = Math.max(lastSlice + period / q.slices, t - period / q.slices);
      count.cloudStripes++;
      if (step === q.slices) {
        previous = current;
        current = slot;
        writing = 3 - previous - current;
        blendDuration = clamp(t - tBlend, period, period * 4);
        tBlend = t;
        step = 0;
        completed = true;
        count.cloudCycles++;
        cloudSun = captureSun;
        lastEye = cameraCapture;
      }
    }
    if (jump || (stripe && row === 0)) {
      captureSun = sun;
      captureGold = gold;
      captureNight = night;
      captureCoverage = weather.coverage;
      capturePhase = advection;
      const snapshot = captured[slot];
      snapshot.set(cameraCapture,0);
      snapshot[3] = capturePhase;
    }
    const fraction = previous === current ? 0 : clamp((t - tBlend) / blendDuration, 0, 1);
    cpu.set(sun, 0);
    cpu[3] = t;
    cpu.set(eye, 4);
    cpu[7] = night;
    cpu[8] = gold;
    cpu[9] = captureCoverage;
    cpu[10] = weather.wind * 0.001;
    cpu[11] = weather.gain;
    cpu[12] = capturePhase;
    cpu[13] = fraction * fraction * (3 - 2 * fraction);
    cpu[14] = row;
    cpu[15] = stride;
    cpu[16] = maxMip;
    cpu[17] = q.steps;
    cpu[18] = clamp(numeric(options.sunRadius, 0.586 * radians), 0.00001, 0.176);
    cpu[19] = q.index;
    cpu.set(cameraCapture, 20);
    cpu[23] = weather.clip;
    cpu.set(captureSun, 24);
    cpu[27] = captureGold;
    cpu[28] = captureNight;
    cpu[29] = advection;
    cpu[30] = ix * cell;
    cpu[31] = iy * cell;
    for(let i=0; i<2; i++){
      const at=32+i*4, prev=captured[i===0?previous:current];
      for(let k=0;k<3;k++)cpu[at+k]=eye[k]-prev[k];
      cpu[at+3]=advection-prev[3];
    }
    device.queue.writeBuffer(uniform, 0, cpu);

    profiler = frame.profiler ?? null;
    if (!options.splitPasses) {
      batch = encoder.beginComputePass({ label: `${tag}/atmosphere`, timestampWrites: profiler?.stamp?.('sky') });
    }
    if (first) {
      dispatch(encoder, noisePass, grid(seedSize, 4), grid(seedSize, 4), grid(seedSize, 4));
      dispatch(encoder, weatherPass, grid(weatherW,4), grid(weatherW,4), grid(weatherH,4));
      dispatch(encoder, shapePass, grid(seedSize, 4), grid(seedSize, 4), grid(seedSize, 4));
      dispatch(encoder, opticalPass, 32, 8);
      initialized = true;
    }
    if (airChanged) {
      dispatch(encoder, airPass, grid(airW), grid(airH));
      airSun = sun;
      airHeight = eye[1];
      lastNight = night;
      lastGold = gold;
      groundDirty = true;
    }
    if (refract) {
      dispatch(encoder, transmit, grid(sunW), grid(sunH));
      dispatch(encoder, filterSun, grid(sunW), grid(sunH));
      count.veilUpdates++;
      shadowX = ix;
      shadowY = iy;
      shadowLight = sun;
      shadowCoverage = captureCoverage;
    }
    if (jump || stripe) {
      count.tightCloudBounds = bounded && (frame.settings?.tightCloudBounds ?? options.tightCloudBounds ?? true);
      count.pairedSkyLight = frame.settings?.pairedSkyLight ?? options.pairedSkyLight ?? bounded;
      count.gatherSkyAtlas = frame.settings?.gatherSkyAtlas ?? options.gatherSkyAtlas ?? bounded;
      const kernel = cloudPasses(encoder, count.tightCloudBounds, count.pairedSkyLight, count.gatherSkyAtlas)[slot];
      dispatch(encoder, kernel, grid(grid(cloudW), stride), grid(cloudH));
    }
    if (refresh || completed) {
      dispatch(encoder, blend[previous][current], grid(width), grid(airChanged || radianceDirty ? height : height >> 1));
      tDraw = t;
      count.panoramas++;
      if (jump || radianceDirty || !timed || (!nextFilter && t - filterStart >= period * 0.89)) {
        dispatch(encoder, seed, grid(width >> 1), grid(groundDirty || radianceDirty ? height >> 1 : height >> 2));
        groundDirty = false;
        filterStart = t;
        if (jump || radianceDirty || !timed) {
          for (let j = 2; j <= maxMip; j++) dispatch(encoder, filters[j], grid(width >> j), grid(height >> j));
          dispatch(encoder, diffuse, grid(envWidth), grid(envHeight));
          nextFilter = 0;
          count.convolutions++;
          radianceDirty = false;
        } else {
          nextFilter = 2;
        }
      }
    }
    if (continueFilter && !jump) {
      if (nextFilter === 2) {
        dispatch(encoder, filters[2], grid(width >> 2), grid(height >> 2));
        nextFilter = maxMip === 2 ? 4 : 3;
      } else if (nextFilter === 3) {
        for (let j = 3; j <= maxMip; j++) dispatch(encoder, filters[j], grid(width >> j), grid(height >> j));
        nextFilter = 4;
      } else if (nextFilter === 4) {
        dispatch(encoder, diffuse, grid(envWidth), grid(envHeight));
        nextFilter = 0;
        count.convolutions++;
      }
    }
    if (batch) {
      batch.end();
      batch = null;
    }
    profiler = null;
    count.encodedFrames++;
    return true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const texObj of trackedTextures) {
      if (resources) resources.release(texObj);
      else texObj.destroy();
    }
    for (const buf of trackedBuffers) {
      if (resources) resources.release(buf);
      else buf.destroy();
    }
    trackedTextures.length = 0;
    trackedBuffers.length = 0;
  }

  function setWeather(changes = {}) {
    const coverage = clamp(numeric(changes.coverage ?? changes.cloudCover, weather.coverage), 0, 1);
    const wind = numeric(changes.windSpeed, weather.wind);
    const gain = clamp(numeric(changes.exposure, weather.gain), 0.001, 64);
    const clip = clamp(numeric(changes.iblLimit, weather.clip), 0.1, 64);
    if (coverage === weather.coverage && wind === weather.wind && gain === weather.gain && clip === weather.clip) return;
    if (gain !== weather.gain || clip !== weather.clip) radianceDirty = true;
    if (options.animate === false || Math.abs(coverage - weather.coverage) > 0.21 || Math.abs(wind - weather.wind) > 7) {
      invalid = true;
    }
    Object.assign(weather, { coverage, wind, gain, clip });
  }

  function stats() {
    return {
      ...count,
      ready: initialized && !disposed,
      width,
      height,
      mips: maxMip + 1,
      maxMip,
      cloudWidth: cloudW,
      cloudHeight: cloudH,
      cloudSlice: step,
      nextFilter,
      irradianceWidth: envWidth,
      irradianceHeight: envHeight,
      textureBytes: bytes,
      quality: lastProfile.index,
      weather: { ...weather },
    };
  }

  return {
    encode,
    dispose,
    stats,
    setWeather,
    invalidate() { invalid = true; },
    get texture() { return texture; },
    get view() { return view; },
    get irradiance() { return irradiance; },
    get irradianceView() { return irradianceView; },
    get sunView() { return sunView; },
    get cloudMotion() { return cloudMotion; },
    get sampler() { return sampler; },
    get maxMip() { return maxMip; },
    width,
    height,
    async diagnostics() {
      return (await Promise.all(modules.map((m) => m.getCompilationInfo()))).flatMap((m) =>
        [...m.messages].map((v) => ({ type: v.type, message: v.message, line: v.lineNum, column: v.linePos }))
      );
    },
  };
}
