import { buildIndices } from './source.js';

const F = Float32Array;
const U = Uint32Array;

function makeInput(packet) {
  const { positions, normals, labels, colors, indices, tags, spans } = packet.assembly;
  const count = positions.length / 3;
  const materials = new U(indices.length / 3);
  const locks = new Uint8Array(count);
  const chart = new Int32Array(materials.length);
  const uv = labels ? new F(labels.length) : null;
  if (uv) for (let k = 0; k < labels.length; k++) uv[k] = labels[k] / 65535;
  for (let k = 0; k < packet.part.length; k++) chart[packet.part[k]] = k + 1;
  let group = 0;
  for (let f = 0; f < materials.length; f++) {
    while (group + 1 < spans.length && f * 3 >= spans[group][1]) group++;
    const a = indices[3 * f];
    const tag = tags[a];
    const region = spans.length ? spans[group][2] : 0;
    materials[f] = ((region & 1023) << 22) | (Math.round(tag * 16) & 4194303);
    const preserve = chart[f] || (tag >= 3 && tag <= 13) || tag === 19 || tag === 31 || tag === 49 || tag === 52;
    if (preserve) {
      locks[a] = locks[indices[3 * f + 1]] = locks[indices[3 * f + 2]] = 1;
    } else if (colors) {
      const b = indices[3 * f + 1];
      const c = indices[3 * f + 2];
      for (let i = 0; i < 3; i++) {
        const x = colors[a * 3 + i];
        if (Math.abs(colors[b * 3 + i] - x) > 0.117 || Math.abs(colors[c * 3 + i] - x) > 0.117) {
          locks[a] = locks[b] = locks[c] = 1;
          break;
        }
      }
    }
  }
  return { mesh: { positions, normals, uv, colors, indices, materials, locks }, chart };
}

function assembleIndices(result, draw, raw, chart, count) {
  const streams = [];
  for (const level of result.levels.slice(1)) {
    const length = level.indices.length;
    if (length >= draw.ranges.at(-1).length * 0.986) continue;
    const Index = count + draw.aliases.length <= 65535 ? Uint16Array : Uint32Array;
    const ix = new Index(length);
    let seen = 0;
    for (let j = 0; j < level.triangles; j++) {
      const local = chart[level.sourceFaces[j]];
      const b = j * 3;
      if (local) {
        const v = count + 3 * (local - 1);
        ix[b] = v;
        ix[b + 1] = v + 1;
        ix[b + 2] = v + 2;
        seen++;
      } else {
        for (let k = 0; k < 3; k++) ix[b + k] = level.sourceVertices[level.indices[b + k]];
      }
    }
    if (seen !== draw.part.length) throw new Error('A protected high/low correspondence was lost');
    draw.ranges.push({ length, start: draw.indexCount, error: level.error, offset: level.maxOffset });
    draw.indexCount += length;
    streams.push(ix);
  }
  const out = buildIndices(raw, draw);
  for (let k = 0; k < streams.length; k++) out.set(streams[k], draw.ranges[k + 1].start);
  draw.indexStream = out;
}

function neighbours(high, mesh, chart, range) {
  const pos = high.positions;
  const win = new F([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let i = 0; i < pos.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      win[j] = Math.min(win[j], pos[i + j] - range);
      win[j + 3] = Math.max(win[j + 3], pos[i + j] + range);
    }
  }
  const { indices: ix, positions: p, materials: names } = mesh;
  const cap = 9350;
  const list = new U(names.length);
  const size = new F(names.length);
  const bins = new U(256);
  let count = 0;
  for (let f = 0; f < names.length; f++) {
    if (chart[f]) continue;
    const a = ix[f * 3] * 3;
    const b = ix[f * 3 + 1] * 3;
    const c = ix[f * 3 + 2] * 3;
    let inside = true;
    for (let j = 0; j < 3; j++) {
      if (Math.max(p[a + j], p[b + j], p[c + j]) < win[j] || Math.min(p[a + j], p[b + j], p[c + j]) > win[j + 3]) {
        inside = false;
        break;
      }
    }
    if (!inside) continue;
    const x = p[b] - p[a];
    const y = p[b + 1] - p[a + 1];
    const z = p[b + 2] - p[a + 2];
    const u = p[c] - p[a];
    const v = p[c + 1] - p[a + 1];
    const w = p[c + 2] - p[a + 2];
    const area = (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2;
    const bin = Math.min(255, Math.max(0, Math.floor(177 + 3.78 * Math.log2(Math.max(1e-25, area)))));
    list[count++] = f;
    size[f] = bin;
    bins[bin]++;
  }
  if (!count) return high;
  let threshold = 0;
  if (count > cap) {
    let sorted = 0;
    for (let b = 255; b >= 0; b--) {
      sorted += bins[b];
      if (sorted >= cap) {
        threshold = b;
        break;
      }
    }
  }
  const capacity = Math.min(count, cap);
  const indices = new U(high.indices.length + 3 * capacity);
  const materials = new U(high.materials.length + capacity);
  indices.set(high.indices);
  materials.set(high.materials);
  const seen = new U(p.length / 3);
  const dest = { indices, materials };
  let written = pos.length / 3;
  let faces = 0;
  for (const name of ['positions', 'normals', 'colors']) {
    dest[name] = new F(pos.length + capacity * 9);
    if (high[name]) dest[name].set(high[name]);
    else if (name === 'colors') dest[name].fill(0.5, 0, pos.length);
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < count && faces < capacity; j++) {
      const f = list[j];
      if (pass === 0 ? size[f] <= threshold : size[f] !== threshold) continue;
      materials[high.materials.length + faces] = 0x7fffffff;
      for (let k = 0; k < 3; k++) {
        const v = ix[f * 3 + k];
        if (!seen[v]) {
          seen[v] = written + 1;
          for (let d = 0; d < 3; d++) {
            dest.positions[written * 3 + d] = p[v * 3 + d];
            dest.normals[written * 3 + d] = mesh.normals[v * 3 + d];
            dest.colors[written * 3 + d] = mesh.colors?.[v * 3 + d] ?? 0.5;
          }
          written++;
        }
        indices[high.indices.length + faces * 3 + k] = seen[v] - 1;
      }
      faces++;
    }
  }
  if (faces !== capacity) throw new Error('Incomplete local bake neighbourhood');
  for (const name of ['positions', 'normals', 'colors']) dest[name] = dest[name].subarray(0, written * 3);
  return dest;
}

export function completeAssembly(compiler, packet, bake, needsRays) {
  if (!packet.assembly) return bake;
  const start = performance.now();
  const { mesh, chart } = makeInput(packet);
  const { info, draw } = bake;
  const wheel = packet.kind === 'wheel';
  const high = packet.total > 73500;
  const result = compiler.compile(mesh, {
    ratios: [1, 0.866, 0.615],
    cage: 0.002,
    error: wheel ? 0.00096 : high ? 0.00068 : 0.00139,
    maxOffset: wheel ? 0.022 : high ? 0.046 : 0.068,
    hardAngle: 37,
    maxTurn: 25,
  });
  assembleIndices(result, draw, mesh.indices, chart, packet.count);
  if (needsRays) bake.high = neighbours(bake.high, mesh, chart, bake.settings.aoRadius);
  info.bakeFaces = bake.high.indices.length / 3;
  info.assemblyQem = result.stats.qemMs;
  info.assemblyWorker = performance.now() - start;
  info.assemblyCollapses = result.stats.collapses;
  info.workspaceBytes = Math.max(info.workspaceBytes, result.stats.workspaceBytes);
  return bake;
}
