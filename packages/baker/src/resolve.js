import { octahedral } from './charts.js'
import { bakeJob, bakeRecord } from './trace.js'

const store = /* wgsl */`
fn storeMaps(coord: vec2u, n: vec3f, bent: vec3f, properties: vec4f, bounce: vec4f) {
  textureStore(surface, coord, vec4f(afBakePack(n), properties.xy));
  textureStore(visibility, coord, vec4f(afBakePack(bent), properties.zw));
  textureStore(indirectMap, coord, bounce);
}
fn chartPixel(tri: u32, local: u32, pitch: u32) -> vec2u {
  let columns = job.page.x / job.page.y;
  return vec2u(tri % columns, tri / columns) * pitch + vec2u(local % pitch, local / pitch);
}
`

export const paddingWGSL = bakeJob + bakeRecord + octahedral + /* wgsl */`
@group(0) @binding(1) var<storage, read> records: array<BakeRecord>;
@group(0) @binding(2) var surface: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(3) var visibility: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(4) var indirectMap: texture_storage_2d<rgba8unorm, write>;
` + store + /* wgsl */`
// Fill the gutter and unused half of every assigned square from the
// nearest point on its own triangle, including the hypotenuse.
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let pitch = job.page.y;
  let area = pitch * pitch;
  let localTri = id.x / area;
  if (localTri >= job.work.x) { return; }
  let local = id.x % area;
  let pad = i32(pitch / 8u);
  let last = i32(pitch) - 2 * pad - 1;
  let pos = vec2i(i32(local % pitch), i32(local / pitch)) - pad;
  var xy = clamp(pos, vec2i(0), vec2i(last));
  if (xy.x + xy.y > last) {
    xy.x = clamp((last + pos.x - pos.y + 1) / 2, 0, last);
    xy.y = last - xy.x;
  }
  let row = u32(last - xy.y);
  let source = u32(job.scene.y) + localTri * job.work.y + row * (row + 1u) / 2u + u32(xy.x);
  let q = records[source];
  let coord = chartPixel(job.page.w + localTri, local, pitch);
  let valid = select(0., 1., q.face != NO_FACE);
  storeMaps(
    coord,
    q.n,
    q.bent,
    vec4f(q.access, (128. + 127. * q.curve) / 255., q.thickness, valid),
    vec4f(q.indirect, q.p.x),
  );
}
`

export const mipWGSL = bakeJob + octahedral + /* wgsl */`
@group(0) @binding(1) var surfaceSrc: texture_2d<f32>;
@group(0) @binding(2) var visibilitySrc: texture_2d<f32>;
@group(0) @binding(3) var indirectSrc: texture_2d<f32>;
@group(0) @binding(4) var surface: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(5) var visibility: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(6) var indirectMap: texture_storage_2d<rgba8unorm, write>;
` + store + /* wgsl */`
// Beyond one texel per chart the tail is a summary of assigned faces.
// Count the original faces in each child even for a sparse final row, so
// old, unassigned data from an evicted layer cannot leak into the chain.
fn faceCoverage(pixel: vec2u, block: u32, cols: u32, count: u32) -> f32 {
  let xy = pixel * block;
  let rows = count / cols;
  let full = min(block, rows - min(rows, xy.y));
  let last = count % cols;
  let partial = select(0u, min(block, last - min(last, xy.x)), xy.y <= rows && xy.y + block > rows);
  return f32(full * block + partial);
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u, @builtin(num_workgroups) groups: vec3u) {
  let id = gid.x + gid.y * groups.x * 64u;
  let cols = job.page.x / job.page.y;
  let count = job.sampling.w;
  let size = textureDimensions(surface).x;
  let pitch = size / cols;
  var pixel: vec2u;
  var block = 0u;
  if (pitch > 0u) {
    let area = pitch * pitch;
    let tri = id / area;
    if (tri >= count) { return; }
    pixel = chartPixel(tri, id % area, pitch);
  } else {
    block = cols / size;
    let width = (min(count, cols) + block - 1u) / block;
    pixel = vec2u(id % width, id / width);
    if (pixel.y >= size || faceCoverage(pixel, block, cols, count) == 0.) { return; }
  }
  var n = vec3f(0.);
  var b = vec3f(0.);
  var props = vec4f(0.);
  var lighting = vec4f(0.);
  var total = 0.;
  for (var i = 0u; i < 4u; i++) {
    let src = pixel * 2u + vec2u(i % 2u, i / 2u);
    var weight = 1.;
    if (block > 0u) {
      weight = faceCoverage(src, block / 2u, cols, count);
      if (weight == 0.) { continue; }
    }
    let a = textureLoad(surfaceSrc, src, 0);
    let v = textureLoad(visibilitySrc, src, 0);
    n += weight * afBakeUnpack(a.xy);
    b += weight * afBakeUnpack(v.xy);
    props += weight * vec4f(a.zw, v.zw);
    lighting += weight * textureLoad(indirectSrc, src, 0);
    total += weight;
  }
  n = afBakeUnit(n, vec3f(0., 0., 1.));
  storeMaps(pixel, n, afBakeUnit(b, n), props / total, lighting / total);
}
`

// Both budget estimation and dispatch use the occupied region. Emit at
// most one row of partial chart groups in each of the tail levels.
export function mipPixels(layout, count, level) {
  const pitch = layout.chart >> level
  if (pitch) return count * pitch * pitch
  const block = (1 << level) / layout.chart
  const cols = layout.columns
  const rows = Math.floor(count / cols)
  const rest = count % cols
  return Math.ceil(rows / block) * (cols / block) + (rows % block === 0 ? Math.ceil(rest / block) : 0)
}
