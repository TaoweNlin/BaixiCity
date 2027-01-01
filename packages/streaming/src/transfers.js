import { activeArea } from './cache.js';

const BUF_USAGE = typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage : {
  MAP_READ: 0x0001,
  COPY_DST: 0x0008,
};
const MAP_READ_MODE = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 0x0001;

// Only the rows reached by the chart directory are transferred. Padding is
// already embedded in the image; the shader clamps the last mip per triangle.
export function installPages(device, baker, layer, chart, faces, data) {
  const { bytes, series } = activeArea(baker.size, chart, faces);
  if (bytes !== data.byteLength) throw new RangeError('Mismatched cached surface');
  for (const p of series) {
    const { offset, bytesPerRow, width, height, mip, plane } = p;
    device.queue.writeTexture(
      { texture: baker.textures[plane], origin: [0, 0, layer], mipLevel: mip },
      data,
      { offset, bytesPerRow },
      [width, height, 1],
    );
  }
  return bytes;
}

export async function storePages(device, baker, layer, chart, faces) {
  const { bytes, series } = activeArea(baker.size, chart, faces);
  const buffer = device.createBuffer({
    label: 'Asset page readback',
    size: bytes,
    usage: BUF_USAGE.MAP_READ | BUF_USAGE.COPY_DST,
  });
  try {
    const encoder = device.createCommandEncoder({ label: 'Persist completed surface' });
    for (const { offset, bytesPerRow, width, height, mip, plane } of series) {
      encoder.copyTextureToBuffer(
        { texture: baker.textures[plane], origin: [0, 0, layer], mipLevel: mip },
        { buffer, offset, bytesPerRow },
        [width, height, 1],
      );
    }
    device.queue.submit([encoder.finish()]);
    await buffer.mapAsync(MAP_READ_MODE);
    return new Uint8Array(buffer.getMappedRange()).slice();
  } finally {
    buffer.destroy();
  }
}
