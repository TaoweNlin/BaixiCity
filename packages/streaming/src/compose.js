import { assetKinds } from './source.js';

// Generate a radiused rolled-cap high-poly reference mesh for unit frame baking.
export function rolledCap(steps = 32) {
  const N = steps + 1;
  const n = N * N * 6;
  const positions = new Float32Array(3 * n);
  const normals = new Float32Array(3 * n);
  const indices = new Uint32Array(36 * steps * steps);
  const materials = new Uint32Array(indices.length / 3);
  const a = Array.from({ length: N }, (_, k) => -0.5 * Math.cos((Math.PI * k) / steps));
  let l = 0;
  for (let side = 0; side < 6; side++) {
    const s = side % 2 ? 1 : -1;
    const x = side >> 1;
    const y = (x + 1) % 3;
    const z = (x + 2) % 3;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const slot = side * N * N + i * N + j;
        const k = slot * 3;
        const sample = [0.5 * s, a[j], a[i]];
        const ids = [x, y, z];
        const core = sample.map((t) => Math.max(-0.438, Math.min(0.438, t)));
        const v = sample.map((t, c) => t - core[c]);
        const length = Math.hypot(...v);
        for (let c = 0; c < 3; c++) {
          const h = v[c] / length;
          positions[k + ids[c]] = core[c] + h * 0.062;
          normals[k + ids[c]] = h;
        }
        if (i < steps && j < steps) {
          const b = slot + 1;
          const d = slot + N;
          const e = d + 1;
          indices.set(s > 0 ? [slot, b, e, slot, e, d] : [slot, e, b, slot, d, e], l);
          l += 6;
        }
      }
    }
  }
  return { positions, normals, indices, materials };
}

function highTint(high, base) {
  if (!base.colors) return;
  const dest = (high.colors = new Float32Array(high.positions.length));
  const pairs = high.sourcePairs;
  if (!pairs) {
    if (high.positions.length === base.colors.length) dest.set(base.colors);
    else dest.fill(0.54);
    return;
  }
  for (let i = 0; i < dest.length / 3; i++) {
    for (let k = 0; k < 3; k++) {
      dest[i * 3 + k] = (base.colors[pairs[i * 2] * 3 + k] + base.colors[pairs[i * 2 + 1] * 3 + k]) * 0.5;
    }
  }
}

export function combineLevels(data, source, size = 512) {
  const limit = (size / 8) ** 2;
  const { part, original, count, total } = source;
  const levels = [data.levels[0]];
  let n = levels[0].triangles;
  if (n > limit) throw new RangeError('Split the mesh into smaller continuous sections');
  if (!part) {
    for (const level of data.levels.slice(1)) {
      if (level.triangles >= levels.at(-1).triangles * 0.985 || level.triangles + n > limit) continue;
      levels.push(level);
      n += level.triangles;
    }
  }
  const vs = levels.reduce((s, l) => s + l.positions.length / 3, 0);
  const aliases = new Uint32Array(3 * n);
  const encoded = new Int16Array(12 * n);
  const low = {
    indices: new Uint32Array(3 * n),
    positions: new Float32Array(vs * 3),
    normals: new Float32Array(vs * 3),
    tangents: new Float32Array(vs * 4),
    cage: new Float32Array(vs * 3),
    materials: new Uint32Array(n),
  };
  let offset = 0;
  let cursor = 0;
  const ranges = [];
  for (const level of levels) {
    const { indices, sourceVertices, tangents } = level;
    for (const name of ['positions', 'normals', 'cage']) low[name].set(level[name], offset * 3);
    low.tangents.set(tangents, offset * 4);
    low.materials.set(level.materials, cursor / 3);
    for (let i = 0; i < indices.length; i++) {
      const v = indices[i];
      const k = cursor + i;
      low.indices[k] = v + offset;
      const src = sourceVertices[v];
      aliases[k] = original ? original[src] : src;
      for (let c = 0; c < 4; c++) {
        encoded[k * 4 + c] = Math.round(Math.max(-1, Math.min(1, tangents[v * 4 + c])) * 32767);
      }
    }
    ranges.push({ start: cursor, length: part ? total * 3 : indices.length, error: level.error, offset: level.maxOffset });
    offset += level.positions.length / 3;
    cursor += indices.length;
  }
  const chart = n <= (size / 32) ** 2 ? 32 : n <= (size / 16) ** 2 ? 16 : 8;
  return {
    low,
    draw: { ranges, chart, aliases, encoded, part, indexCount: part ? total * 3 : n * 3, first: part ? count : 0 },
  };
}

export function compilePart(compiler, packet, size = 512) {
  const { mesh, kind } = packet;
  const start = performance.now();
  const config = assetKinds[kind];
  const frame = kind === 'frame' && mesh.indices.length === 36;
  const { cage, error, offset } = config;
  const result = compiler.compile(mesh, {
    subdivide: frame ? 0 : 1,
    cage,
    error,
    maxOffset: offset,
    maxBulge: cage * 0.72,
    hardAngle: kind === 'paint' ? 37 : 48,
    ratios: packet.part ? [1] : [1, 0.75, 0.465],
  });
  const { low, draw } = combineLevels(result, packet, size);
  const high = frame ? rolledCap() : result.high;
  highTint(high, mesh);
  const settings = {
    aoRadius: config.radius,
    thicknessMax: Math.min(1.1, config.radius * 2),
    projectionMax: frame ? 0.104 : Math.max(cage * 3.7, 0.0006 + Math.max(...draw.ranges.map((r) => r.error)) * 1.48),
    matchMaterials: !frame,
    bias: kind === 'skin' ? 0.0014 : 0.00024,
  };
  const info = {
    ...result.stats,
    faces: mesh.indices.length / 3,
    high: high.indices.length / 3,
    charts: low.indices.length / 3,
    chart: draw.chart,
    sourceMs: packet.sourceMs,
    workerMs: performance.now() - start,
    kind,
  };
  return { low, high, settings, draw, info };
}
