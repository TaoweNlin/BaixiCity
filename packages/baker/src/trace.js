import { octahedral } from './charts.js'

export const bakeJob = /* wgsl */`
struct BakeJob {
  page: vec4u,     // side, chart pitch, layer, first triangle in batch
  work: vec4u,     // number of triangles, real texels per chart, first sample, samples this tick
  sampling: vec4u, // total samples, phase seed, material restriction, total triangle count
  bounds: vec4f,   // bias, projection distance, AO radius, thickness range
  scene: vec4f,    // scene diagonal, offset into the active scratch batch
}
@group(0) @binding(0) var<uniform> job: BakeJob;
`

export const bakeRecord = /* wgsl */`
// Projection is cached through all sample passes. Only the last pass
// transforms the result into the low mesh tangent frame and resolves sums.
struct BakeRecord {
  p: vec3f, face: u32,
  n: vec3f, curve: f32,
  bent: vec3f, access: f32,
  indirect: vec3f, thickness: f32,
}
const NO_FACE = 0xffffffffu;
`

export const traceWGSL = bakeJob + bakeRecord + octahedral + /* wgsl */`
struct Node { lower: vec3f, escape: u32, upper: vec3f, leaf: u32 }
struct Vertex { p: vec3f, unused: f32, n: vec3f, pad: f32 }
struct Face { i: vec3u, material: u32, diffuse: vec3f, original: u32 }
struct Corner { p: vec3f, material: u32, n: vec3f, hand: f32, t: vec3f, pad: f32, cage: vec3f, hasCage: f32 }
struct RayHit { face: u32, distance: f32, uv: vec2f }
@group(0) @binding(1) var<storage, read> tree: array<Node>;
@group(0) @binding(2) var<storage, read> vertices: array<Vertex>;
@group(0) @binding(3) var<storage, read> faces: array<Face>;
@group(0) @binding(4) var<storage, read> corners: array<Corner>;
@group(0) @binding(5) var<storage, read_write> records: array<BakeRecord>;

// Ray segments use preorder escape links. Projection accepts both sides
// and chooses the closest surface to the low mesh inside the cage.
fn castRay(o: vec3f, d: vec3f, limit: f32, skip: u32, expect: f32, material: u32) -> RayHit {
  let project = expect >= 0.;
  let restrictMaterial = project && job.sampling.z != 0u;
  let axisInv = select(vec3f(-1.), vec3f(1.), d >= vec3f(0.)) / max(abs(d), vec3f(1.e-22));
  let fuzz = job.bounds.x * .25;
  let reference = max(0., expect);
  var range = limit;
  var best = RayHit(NO_FACE, limit, vec2f(0.));
  var score = limit + fuzz;
  var align = -2.;
  var cursor = 0u;
  let end = arrayLength(&tree);
  while (cursor < end) {
    let node = tree[cursor];
    let slab0 = (node.lower - o - fuzz) * axisInv;
    let slab1 = (node.upper - o + fuzz) * axisInv;
    let lo = min(slab0, slab1);
    let hi = max(slab0, slab1);
    let first = max(max(lo.x, lo.y), max(lo.z, 0.));
    let last = min(min(hi.x, hi.y), min(hi.z, range));
    if (last < first || last < reference - score) { cursor = node.escape; continue; }
    cursor++;
    if (node.leaf == 0u) { continue; }
    let start = node.leaf & 0x0fffffffu;
    let stop = start + (node.leaf >> 28u);
    for (var id = start; id < stop; id++) {
      if (id == skip) { continue; }
      let face = faces[id];
      if (restrictMaterial && face.material != material) { continue; }
      let a = vertices[face.i.x].p;
      let e1 = vertices[face.i.y].p - a;
      let e2 = vertices[face.i.z].p - a;
      let v = cross(d, e2);
      let det = dot(e1, v);
      if (abs(det) < max(1.e-25, 1.e-8 * sqrt(dot(e1, e1) * dot(e2, e2)))) { continue; }
      let rel = o - a;
      let u = dot(rel, v) / det;
      if (u < -.00001 || u > 1.00001) { continue; }
      let w = cross(rel, e1);
      let b = dot(d, w) / det;
      if (b < -.00001 || u + b > 1.00001) { continue; }
      let distance = dot(e2, w) / det;
      if (distance < 0. || distance > range) { continue; }
      let cost = abs(distance - reference);
      var alignment = 0.;
      if (project) {
        alignment = -dot(afBakeUnit(cross(e1, e2), vec3f(0.)), d);
        if (cost > score + fuzz || (abs(cost - score) <= fuzz && alignment <= align)) { continue; }
      } else if (cost >= score) { continue; }
      best = RayHit(id, distance, vec2f(u, b));
      score = cost;
      align = alignment;
      range = min(limit, reference + score + fuzz);
    }
  }
  return best;
}

fn afBakePerp(n: vec3f) -> vec3f {
  let axis = select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(n.y) > .90);
  return normalize(cross(axis, n));
}

// A straight cage ray can pass beside a rounded return at the corner of
// a sharp low-poly box. Search only inside the projection radius in this
// case. AABB distance and the current best candidate prune whole subtrees.
fn closestBary(v: vec3f, e: vec3f, f: vec3f, normal: vec3f, area: f32) -> vec2f {
  let uv = vec2f(dot(cross(v, f), normal), dot(cross(e, v), normal)) / area;
  if (uv.x >= 0. && uv.y >= 0. && uv.x + uv.y <= 1.) { return uv; }
  let ab = clamp(dot(v, e) / dot(e, e), 0., 1.);
  let ac = clamp(dot(v, f) / dot(f, f), 0., 1.);
  let g = f - e;
  let bc = clamp(dot(v - e, g) / dot(g, g), 0., 1.);
  let x = v - e * ab;
  let y = v - f * ac;
  let z = v - e - g * bc;
  let dx = dot(x, x);
  let dy = dot(y, y);
  let dz = dot(z, z);
  if (dz < min(dx, dy)) { return vec2f(1. - bc, bc); }
  return select(vec2f(0., ac), vec2f(ab, 0.), dx <= dy);
}

fn closestSurface(p: vec3f, n: vec3f, material: u32) -> RayHit {
  var best = RayHit(NO_FACE, job.bounds.y * job.bounds.y, vec2f(0.));
  var cursor = 0u;
  let end = arrayLength(&tree);
  while (cursor < end) {
    let node = tree[cursor];
    let delta = clamp(p, node.lower, node.upper) - p;
    if (dot(delta, delta) > best.distance) { cursor = node.escape; continue; }
    cursor++;
    if (node.leaf == 0u) { continue; }
    let start = node.leaf & 0x0fffffffu;
    let stop = start + (node.leaf >> 28u);
    for (var id = start; id < stop; id++) {
      let face = faces[id];
      if (job.sampling.z != 0u && face.material != material) { continue; }
      let a = vertices[face.i.x];
      let b = vertices[face.i.y];
      let c = vertices[face.i.z];
      let e = b.p - a.p;
      let f = c.p - a.p;
      let normal = cross(e, f);
      let area = dot(normal, normal);
      if (area < 1.e-28) { continue; }
      let v = p - a.p;
      let uv = closestBary(v, e, f, normal, area);
      let d = v - e * uv.x - f * uv.y;
      let d2 = dot(d, d);
      if (d2 >= best.distance) { continue; }
      let sn = afBakeUnit(a.n + (b.n - a.n) * uv.x + (c.n - a.n) * uv.y, normal * inverseSqrt(area));
      if (dot(sn, n) < .10) { continue; }
      best = RayHit(id, d2, uv);
    }
  }
  return best;
}

fn projectSurface(p: vec3f, n: vec3f, cage: vec3f, mat: u32) -> BakeRecord {
  let bias = job.bounds.x;
  let ray = select(n * job.bounds.y, cage, dot(cage, cage) > bias * bias);
  let distance = length(ray);
  let dir = -ray / distance;
  var hit = castRay(p + ray, dir, distance + job.bounds.y, NO_FACE, distance, mat);
  var grazing = hit.face == NO_FACE;
  if (!grazing) {
    let vi = faces[hit.face].i;
    let s = vertices[vi.x].n;
    let surface = s + (vertices[vi.y].n - s) * hit.uv.x + (vertices[vi.z].n - s) * hit.uv.y;
    grazing = abs(dot(n, surface)) < .32;
  }
  if (grazing) {
    let nearest = closestSurface(p, n, mat);
    if (nearest.face != NO_FACE) { hit = nearest; }
  }
  var q = BakeRecord(p, hit.face, n, 0., vec3f(0.), 0., vec3f(0.), 0.);
  if (hit.face == NO_FACE) { return q; }
  let fi = faces[hit.face].i;
  let a = vertices[fi.x];
  let b = vertices[fi.y];
  let c = vertices[fi.z];
  let e1 = b.p - a.p;
  let e2 = c.p - a.p;
  let dn1 = b.n - a.n;
  let dn2 = c.n - a.n;
  q.p = a.p + e1 * hit.uv.x + e2 * hit.uv.y;
  let geo = afBakeUnit(cross(e1, e2), n);
  let sn = afBakeUnit(a.n + dn1 * hit.uv.x + dn2 * hit.uv.y, geo);
  let signN = select(-1., 1., dot(sn, n) >= 0.);
  q.n = sn * signN;

  // Half trace of the shape operator. Invert the surface metric rather
  // than assuming triangles have equal edge length or orthogonal edges.
  let E = dot(e1, e1);
  let F = dot(e1, e2);
  let G = dot(e2, e2);
  let area2 = cross(e1, e2);
  let trace = G * dot(e1, dn1) - F * (dot(e1, dn2) + dot(e2, dn1)) + E * dot(e2, dn2);
  let curve = .5 * trace * signN * job.bounds.z / max(1.e-28, dot(area2, area2));
  q.curve = curve / (1. + abs(curve));
  let through = castRay(q.p - q.n * bias, -q.n, job.scene.x + job.bounds.y, hit.face, -1., 0u);
  if (through.face != NO_FACE) {
    q.thickness = clamp((through.distance + bias) / job.bounds.w, 0., 1.);
  }
  return q;
}

// Cranley-Patterson rotation of a cosine-weighted Fibonacci disk. The
// phase is tied to the hit point, independent of page assignment or chunk.
fn phaseAt(p: vec3f) -> f32 {
  let r = round(p / max(job.scene.x * .0007, job.bounds.x));
  var hash = bitcast<u32>(i32(r.x)) * 15823u + bitcast<u32>(i32(r.y)) * 9737333u;
  hash += bitcast<u32>(i32(r.z)) * 440817757u + job.sampling.y;
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash = (hash ^ (hash >> 15u)) * 0x846ca68bu;
  return f32(hash >> 8u) * (1. / 16777216.);
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= job.work.x * job.work.y) { return; }
  let tri = job.page.w + id.x / job.work.y;
  let recordIndex = id.x + u32(job.scene.y);
  let k = id.x % job.work.y;
  let row = u32(floor((sqrt(8. * f32(k) + 1.) - 1.) * .5));
  let x = k - row * (row + 1u) / 2u;
  let span = job.page.y - job.page.y / 4u;
  let weights = vec3f(f32(row - x), f32(x), f32(span - 1u - row)) / f32(span - 1u);
  let a = corners[tri * 3u];
  let b = corners[tri * 3u + 1u];
  let c = corners[tri * 3u + 2u];
  let n = afBakeUnit(a.n * weights.x + b.n * weights.y + c.n * weights.z, a.n);
  var q: BakeRecord;
  if (job.work.z == 0u) {
    let p = a.p * weights.x + b.p * weights.y + c.p * weights.z;
    let cageDelta = ((a.cage - a.p) * weights.x + (b.cage - b.p) * weights.y + (c.cage - c.p) * weights.z) * a.hasCage;
    q = projectSurface(p, n, cageDelta, a.material);
  } else {
    q = records[recordIndex];
  }
  if (q.face == NO_FACE) {
    q.n = vec3f(0., 0., 1.);
    q.bent = q.n;
    q.access = 1.;
    q.p.x = 0.;
    records[recordIndex] = q;
    return;
  }

  let basisX = afBakePerp(q.n);
  let basisY = cross(q.n, basisX);
  let phase = phaseAt(q.p);
  let origin = q.p + q.n * job.bounds.x;
  let count = f32(job.sampling.x);
  for (var i = job.work.z; i < job.work.z + job.work.w; i++) {
    let radial = (f32(i) + .5) / count;
    let phi = 6.28318530718 * fract(f32(i) * .61803398875 + phase);
    let omega = sqrt(radial) * (basisX * cos(phi) + basisY * sin(phi)) + sqrt(1. - radial) * q.n;
    let h = castRay(origin, omega, job.bounds.z, q.face, -1., 0u);
    var visible = 1.;
    if (h.face != NO_FACE) {
      visible = smoothstep(0., job.bounds.z, h.distance);
      let f = faces[h.face];
      let s = vertices[f.i.x].n;
      let hitN = afBakeUnit(s + (vertices[f.i.y].n - s) * h.uv.x + (vertices[f.i.z].n - s) * h.uv.y, -omega);
      q.indirect += f.diffuse * ((1. - visible) * abs(dot(omega, hitN)));
    }
    q.access += visible;
    q.bent += omega * visible;
  }

  if (job.work.z + job.work.w == job.sampling.x) {
    let raw = a.t * weights.x + b.t * weights.y + c.t * weights.z;
    let tangent = afBakeUnit(raw - dot(raw, n) * n, afBakePerp(n));
    let hand = select(-1., 1., dot(vec3f(a.hand, b.hand, c.hand), weights) >= 0.);
    let toLocal = transpose(mat3x3f(tangent, cross(n, tangent) * hand, n));
    // The first moment of an unoccluded cosine hemisphere is 2/3 n.
    // Use its exact value on open surfaces so a finite disk cannot add a
    // random tangent tilt. Ease into it at the edge of very light shading.
    q.bent = mix(q.bent, q.n * (count * (2. / 3.)), smoothstep(.98, 1., q.access / count));
    q.p.x = clamp(1.5 * length(q.bent) / count, 0., 1.);
    q.n = afBakeUnit(toLocal * q.n, vec3f(0., 0., 1.));
    q.bent = afBakeUnit(toLocal * q.bent, q.n);
    q.access /= count;
    q.indirect /= count;
  }
  records[recordIndex] = q;
}
`
