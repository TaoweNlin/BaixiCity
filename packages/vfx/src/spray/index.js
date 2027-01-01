import { shader, upload, set, passColor } from '@arcforge2/gpu';
import { SprayTracks } from './tracks.js';
import { sprayWGSL, highCount, mediumCount, trafficCount } from './spray.wgsl.js';

const USAGE_BUF = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  COPY_DST: 0x0008,
  STORAGE: 0x0080,
};

const blend = {
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
};

/**
 * Optional forward pass rendering wet-road tyre water film, shoulder sheets,
 * mist plumes, and ballistic spray streaks using a single instanced storage buffer.
 * Supports ResourceTracker tracking and device.lost restore().
 *
 * @param {GPUDevice} device
 * @param {object} [opts]
 * @param {number} [opts.maxTraffic=3]
 * @param {Record<string, ReadonlyArray<number>>} [opts.axles]
 * @param {import('@arcforge2/gpu').ResourceTracker} [opts.tracker]
 * @param {string} [opts.scope='vfx']
 */
export function createTyreSpray(device, opts = {}) {
  const { maxTraffic = 3, axles, tracker = null, scope = 'vfx' } = opts;
  const tracks = new SprayTracks(maxTraffic, { axles });
  let d = device;
  let buffer = null;
  let pipe = null;
  let bind = null;
  let retired = false;
  let uploaded = -1;
  let total = 0;
  let bytes = 0;

  function init(dev) {
    d = dev;
    buffer = upload(d, 'TyreSpray / ground tracks', tracks.data.byteLength, USAGE_BUF.STORAGE);
    const module = shader(d, 'TyreSpray / water film and spray', sprayWGSL);
    pipe = d.createRenderPipeline({
      label: 'TyreSpray / wet road splash',
      layout: 'auto',
      vertex: { module, entryPoint: 'throwWater' },
      primitive: { cullMode: 'none', topology: 'triangle-list' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater' },
      fragment: { module, entryPoint: 'wet', targets: [{ format: 'rgba16float', blend }] },
    });
    if (tracker) {
      tracker.track('buffer', buffer, tracks.data.byteLength, scope, 'TyreSpray / ground tracks');
    }
  }

  init(device);

  function releaseBuffer() {
    if (!buffer) return;
    if (tracker) tracker.release(buffer);
    else buffer.destroy?.();
    buffer = null;
  }

  function resize(t, frame) {
    if (retired || !pipe) return;
    const uniform = frame.uniform ?? frame;
    bind = set(d, pipe.getBindGroupLayout(0), [uniform, buffer, t.direct, t.depth], 'TyreSpray / frame resources');
  }

  function encode(e, t, frame, timer, world, actor) {
    total = 0;
    bytes = 0;
    if (retired || !bind || frame?.settings?.debug || frame?.settings?.spray === false) return;
    if (!tracks.collect(world, frame, actor)) return;
    if (uploaded !== tracks.revision) {
      bytes = tracks.bytes;
      d.queue.writeBuffer(buffer, 0, tracks.data.buffer, 0, bytes);
      uploaded = tracks.revision;
    }
    total = tracks.mainWheels * (tracks.data[1] ? highCount : mediumCount) + tracks.cars * 4 * trafficCount;
    const pass = e.beginRenderPass({
      label: 'Tyre drainage and splash spray',
      colorAttachments: [passColor(t.main, null)],
      depthStencilAttachment: { view: t.depth, depthReadOnly: true },
      timestampWrites: timer?.stamp?.('spray'),
    });
    pass.setPipeline(pipe);
    pass.setBindGroup(0, bind);
    pass.draw(6, total);
    pass.end();
  }

  function restore(newDevice, targetsObj = null, frame = null) {
    releaseBuffer();
    retired = false;
    uploaded = -1;
    bind = null;
    total = 0;
    bytes = 0;
    tracks.reset();
    init(newDevice);
    if (targetsObj && frame) resize(targetsObj, frame);
  }

  function stats() {
    return {
      active: !!total,
      passes: +!!total,
      emitters: total ? tracks.mainWheels + tracks.cars * 4 : 0,
      traffic: total ? tracks.cars : 0,
      instances: total,
      triangles: total * 2,
      uploadedBytes: bytes,
      storageBytes: retired ? 0 : tracks.data.byteLength,
      revision: tracks.revision,
      disposed: retired,
    };
  }

  function dispose() {
    if (retired) return;
    retired = true;
    bind = null;
    pipe = null;
    total = 0;
    bytes = 0;
    tracks.reset();
    releaseBuffer();
  }

  return { resize, encode, restore, dispose, stats, tracks };
}
