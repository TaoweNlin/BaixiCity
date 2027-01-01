/**
 * Character texture atlas and GPU mipmap generator.
 * Portrait masks and brocade atlases remain linear data while print plates
 * use sRGB; channel masks are never premultiplied or color-transformed.
 */
const mipWGSL = /* wgsl */`
@group(0) @binding(0) var source:texture_2d<f32>;
@group(0) @binding(1) var filterTex:sampler;
struct Output { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
@vertex fn mipVertex(@builtin(vertex_index) i:u32)->Output{
  let p=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return Output(vec4f(p*2.-1.,0.,1.),p*vec2f(1.,-1.)+vec2f(0.,1.));
}
@fragment fn mipPixel(v:Output)->@location(0) vec4f{
  return textureSampleLevel(source,filterTex,v.uv,0.);
}
`;

const USAGE_TEX_BINDING = 0x04;
const USAGE_COPY_DST = 0x02;
const USAGE_RENDER_ATT = 0x10;

/**
 * Create a cached GPU texture uploader with render-pass mipmap reduction.
 *
 * @param {GPUDevice} device
 * @param {{ textureBytes: number }} book
 * @param {{ tracker?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [options]
 */
export function images(device, book, options = {}) {
  const tracker = options.tracker ?? null;
  const scope = options.scope ?? 'character';
  const cache = new Map();
  const states = new Map();
  const texUsage = typeof GPUTextureUsage !== 'undefined'
    ? GPUTextureUsage
    : { TEXTURE_BINDING: USAGE_TEX_BINDING, COPY_DST: USAGE_COPY_DST, RENDER_ATTACHMENT: USAGE_RENDER_ATT };

  const sample = device.createSampler({
    label: 'actor/colour',
    magFilter: 'linear',
    minFilter: 'linear',
    mipmapFilter: 'linear',
    maxAnisotropy: 4,
  });
  const bilinear = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const program = device.createShaderModule({ label: 'actor/mips', code: mipWGSL });

  function reduce(tex, format, levels) {
    if (levels < 2) return;
    let state = states.get(format);
    if (!state) {
      state = device.createRenderPipeline({
        label: 'actor/mips ' + format,
        layout: 'auto',
        vertex: { module: program, entryPoint: 'mipVertex' },
        fragment: { module: program, entryPoint: 'mipPixel', targets: [{ format }] },
      });
      states.set(format, state);
    }
    const enc = device.createCommandEncoder({ label: 'actor/prepare atlas' });
    const view = (level) => tex.createView({ baseMipLevel: level, mipLevelCount: 1 });
    let src = view(0);
    for (let level = 1; level < levels; level++) {
      const target = view(level);
      const group = device.createBindGroup({
        layout: state.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: src },
          { binding: 1, resource: bilinear },
        ],
      });
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view: target, loadOp: 'clear', storeOp: 'store' }],
      });
      pass.setPipeline(state);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
      src = target;
    }
    device.queue.submit([enc.finish()]);
  }

  function get(source) {
    const key = source || null;
    let resident = cache.get(key);
    if (resident) return resident;
    const image = source?.image ?? { data: new Uint8Array([255, 255, 255, 255]), width: 1, height: 1 };
    const { width, height } = image;
    const levels = 1 + Math.floor(Math.log2(Math.max(width, height)));
    const format = source?.colorSpace === 'srgb' ? 'rgba8unorm-srgb' : 'rgba8unorm';
    const label = 'actor/' + (source?.name || 'default');
    const tex = device.createTexture({
      label,
      size: [width, height],
      format,
      mipLevelCount: levels,
      usage: texUsage.TEXTURE_BINDING | texUsage.COPY_DST | texUsage.RENDER_ATTACHMENT,
    });
    if (image.data) {
      device.queue.writeTexture(
        { texture: tex },
        image.data,
        { bytesPerRow: width * 4, rowsPerImage: height },
        [width, height],
      );
    } else {
      device.queue.copyExternalImageToTexture(
        { source: image, flipY: source.flipY === true },
        { texture: tex, premultipliedAlpha: false },
        [width, height],
      );
    }
    reduce(tex, format, levels);
    let bytes = 0;
    for (let i = 0; i < levels; i++) {
      bytes += Math.max(1, width >> i) * Math.max(1, height >> i) * 4;
    }
    if (tracker) tracker.track('texture', tex, bytes, scope, label);
    book.textureBytes += bytes;
    const release = () => {
      if (!cache.delete(key)) return;
      if (tracker) tracker.release(tex);
      else tex.destroy();
      book.textureBytes -= bytes;
      source?.removeEventListener?.('dispose', release);
    };
    source?.addEventListener?.('dispose', release);
    resident = { view: tex.createView(), release };
    cache.set(key, resident);
    return resident;
  }

  return {
    sample,
    get,
    dispose() {
      for (const r of [...cache.values()]) r.release();
      states.clear();
    },
  };
}
