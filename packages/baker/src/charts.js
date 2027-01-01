// Chart corners correspond to vertex_index % 3 in the unindexed low mesh.
// The first and last interior texel centers are the actual triangle corners.
export function chartLayout(size, chart) {
  if (!Number.isInteger(size) || size < 8 || size > 16384 || (size & (size - 1))) {
    throw new RangeError('Invalid asset bake page size')
  }
  if (![8, 16, 32].includes(chart) || chart > size) {
    throw new RangeError('Invalid triangle chart size')
  }
  const pad = chart / 8
  const span = chart - 2 * pad
  const columns = size / chart
  return {
    size,
    chart,
    pad,
    span,
    columns,
    capacity: columns * columns,
    texels: (span * (span + 1)) / 2,
  }
}

export function chartVertex(index, size, chart) {
  const { pad, span, capacity, columns } = chartLayout(size, chart)
  if (!Number.isInteger(index) || index < 0 || index >= capacity * 3) {
    throw new RangeError('Vertex outside asset bake page')
  }
  const id = Math.floor(index / 3)
  const corner = index % 3
  return [
    ((id % columns) * chart + pad + 0.5 + (corner === 1 ? span - 1 : 0)) / size,
    (Math.floor(id / columns) * chart + pad + 0.5 + (corner === 2 ? span - 1 : 0)) / size,
  ]
}

export const octahedral = /* wgsl */`
fn afBakeUnit(n: vec3f, backup: vec3f) -> vec3f {
  let d = dot(n, n);
  return select(backup, n * inverseSqrt(max(1.e-26, d)), d > 1.e-26);
}
fn afBakePack(n: vec3f) -> vec2f {
  let a = n / max(1.e-18, dot(abs(n), vec3f(1.)));
  let q = select((1. - abs(a.yx)) * select(vec2f(-1.), vec2f(1.), a.xy >= vec2f(0.)), a.xy, a.z >= 0.);
  return (128. + 127. * q) / 255.;
}
fn afBakeUnpack(encoded: vec2f) -> vec3f {
  let q = clamp((encoded * 255. - 128.) / 127., vec2f(-1.), vec2f(1.));
  let z = 1. - abs(q.x) - abs(q.y);
  let unfolded = q - select(vec2f(-1.), vec2f(1.), q >= vec2f(0.)) * max(0., -z);
  return afBakeUnit(vec3f(unfolded, z), vec3f(0., 0., 1.));
}
`

// params = (array layer, chart pitch in texels, page width, thickness in m).
// Decode gradients only inside the fragment entry's call graph.
export function bakeWGSL(group = 1, firstBinding = 11, sampler = 'edge') {
  if (!Number.isInteger(group) || group < 0 || !Number.isInteger(firstBinding) || firstBinding < 0 || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(sampler)) {
    throw new RangeError('Invalid asset bake binding')
  }
  return /* wgsl */`
@group(${group}) @binding(${firstBinding}) var afBakeSurface: texture_2d_array<f32>;
@group(${group}) @binding(${firstBinding + 1}) var afBakeVisibility: texture_2d_array<f32>;
@group(${group}) @binding(${firstBinding + 2}) var afBakeBounce: texture_2d_array<f32>;
${octahedral}
struct AfBake {
  normal: vec3f,
  bent: vec3f,
  indirect: vec3f,
  ao: f32,
  curvature: f32,
  thickness: f32,
  hit: f32,
  directionality: f32,
}
fn afBakeVertex(index: u32, setup: vec4f) -> vec2f {
  let pitch = max(1., setup.y);
  let cols = max(1u, u32(setup.z / pitch));
  let tri = index / 3u;
  let corner = index % 3u;
  let origin = vec2f(f32(tri % cols), f32(tri / cols)) * pitch;
  let inset = pitch * .125 + .5;
  let tip = vec2f(select(0., 1., corner == 1u), select(0., 1., corner == 2u));
  return (origin + inset + tip * (pitch - 2. * inset)) / max(1., setup.z);
}
fn afBakeLevel(uv: vec2f, tile: vec2f, setup: vec4f, level: f32) -> AfBake {
  let halfPixel = exp2(level) * .5;
  let span = setup.y;
  let local = uv * setup.z - tile;
  let at = (tile + clamp(local, vec2f(halfPixel), vec2f(span - halfPixel))) / setup.z;
  let slice = i32(setup.x);
  let a = textureSampleLevel(afBakeSurface, ${sampler}, at, slice, level);
  let b = textureSampleLevel(afBakeVisibility, ${sampler}, at, slice, level);
  let c = textureSampleLevel(afBakeBounce, ${sampler}, at, slice, level);
  return AfBake(
    afBakeUnpack(a.rg),
    afBakeUnpack(b.rg),
    c.rgb,
    a.b,
    clamp((a.a * 255. - 128.) / 127., -1., 1.),
    b.b * setup.w,
    b.a,
    c.a,
  );
}
fn afBakeRead(uv: vec2f, setup: vec4f) -> AfBake {
  let dx = dpdx(uv) * setup.z;
  let dy = dpdy(uv) * setup.z;
  let baseNormal = vec3f(0., 0., 1.);
  if (setup.y < 1. || setup.z < setup.y) {
    return AfBake(baseNormal, baseNormal, vec3f(0.), 1., 0., 0., 0., 0.);
  }
  // The last legal sample is the single-texel summary of this triangle.
  // Interpolating independently clamped levels keeps unrelated faces out.
  let tile = floor(uv * setup.z / setup.y) * setup.y;
  let footprint = max(1., max(dot(dx, dx), dot(dy, dy)));
  let lod = min(log2(setup.y), .5 * log2(footprint));
  let first = floor(lod);
  let t = lod - first;
  let a = afBakeLevel(uv, tile, setup, first);
  if (t < .001) { return a; }
  let b = afBakeLevel(uv, tile, setup, first + 1.);
  return AfBake(
    afBakeUnit(mix(a.normal, b.normal, t), baseNormal),
    afBakeUnit(mix(a.bent, b.bent, t), baseNormal),
    mix(a.indirect, b.indirect, t),
    mix(a.ao, b.ao, t),
    mix(a.curvature, b.curvature, t),
    mix(a.thickness, b.thickness, t),
    mix(a.hit, b.hit, t),
    mix(a.directionality, b.directionality, t),
  );
}
fn afBakeRelight(b: AfBake, lightDirTS: vec3f, sunRGB: vec3f, skyRGB: vec3f) -> vec3f {
  let key = afBakeUnit(lightDirTS, vec3f(0., 0., 1.));
  let skyPort = clamp(.5 + .5 * b.bent.z, .0, 1.);
  let lightPort = max(0., dot(key, b.bent));
  let diffuse = skyRGB * (b.ao * mix(1., skyPort, b.directionality));
  let bounce = skyRGB + sunRGB * mix(.25, .581 * lightPort, b.directionality);
  return diffuse + b.indirect * bounce;
}
`
}
