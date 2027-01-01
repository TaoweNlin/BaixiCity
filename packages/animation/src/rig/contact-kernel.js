// Optional @arcforge2/wasm 'contact' kernel adapter.
// Eliminates the legacy inline base64 blob; callers inject a loaded WasmKernelHandle
// (from @arcforge2/wasm) or use the bit-equivalent pure-JS fallback.

let activeHandle = null;

/**
 * Attach (or clear with null) a loaded `contact` WasmKernelHandle from @arcforge2/wasm.
 * @param {import('@arcforge2/types').WasmKernelHandle | null} handle
 */
export function setContactKernelHandle(handle) {
  if (handle !== null) {
    if (!handle?.exports || typeof handle.exports.deform !== 'function' || typeof handle.exports.contacts !== 'function') {
      throw new TypeError('Expected a valid @arcforge2/wasm contact kernel handle');
    }
  }
  activeHandle = handle;
}

export function getContactKernelHandle() {
  return activeHandle;
}

/**
 * Create a scoped contact kinematics evaluator bound to an optional WasmKernelHandle.
 * @param {import('@arcforge2/types').WasmKernelHandle | null} [handle]
 */
export function createContactKernel(handle = activeHandle) {
  const useWasm = Boolean(handle?.exports?.deform && handle?.exports?.contacts);

  function plan(rig, rows) {
    const ordered = rows.slice().sort((a, b) => Math.floor(a[1] * 18) - Math.floor(b[1] * 18) || a[2] - b[2]);
    const matrices = [];
    const source = [];
    const order = [];
    const count = rows.length;
    const table = new Uint32Array(count);

    for (let i = 0; i < count; i++) {
      const [x, y, z, w] = ordered[i];
      for (const k of Object.keys(w)) {
        const amount = w[k];
        if (!(amount > 1e-7)) continue;
        const bone = rig.map[k];
        if (!bone) continue;
        const from = bone.template ?? bone.rest;
        const fit = bone.fit;
        const m = bone.matrix.elements;
        let index = matrices.indexOf(m);
        if (index < 0) {
          index = matrices.length;
          matrices.push(m);
        }
        order.push(index);
        source.push(
          (x - from.x) * (fit ? fit[0] : 1),
          (y - from.y) * (fit ? fit[1] : 1),
          (z - from.z) * (fit ? fit[2] : 1),
          amount,
        );
      }
      table[i] = order.length;
    }

    const map = new Uint32Array(count + order.length);
    map.set(table);
    map.set(order, count);
    const data = new Float64Array(source);
    const result = new Float64Array(7);

    if (useWasm && handle) {
      const mr = matrices.length * 128;
      const fr = Math.ceil(count / 16) * 416;
      const total = mr + fr + data.byteLength + map.byteLength + 288;
      const base = handle.baseOffset;
      handle.ensureCapacity(base + total);
      const start = base;
      const field = start + mr;
      const probes = field + fr;
      const output = probes + 224;
      const weights = output + 64;
      const ids = weights + data.byteLength;
      return {
        backend: 'wasm',
        handle,
        matrices,
        count,
        map,
        data,
        start,
        field,
        probes,
        output,
        weights,
        ids,
        result,
        totalBytes: base + total,
      };
    }

    // Pure-JS mirror matching packages/wasm/kernels/contact.cpp arithmetic
    return {
      backend: 'js',
      handle: null,
      matrices,
      count,
      map,
      data,
      points: new Float64Array(count * 3),
      result,
    };
  }

  function deform(p, side) {
    if (p.backend === 'wasm' && p.handle) {
      const views = p.handle.ensureCapacity(p.totalBytes);
      const n64 = new Float64Array(views.buffer);
      const n32 = views.u32;
      for (let i = 0; i < p.matrices.length; i++) {
        n64.set(p.matrices[i], (p.start >> 3) + i * 16);
      }
      n64.set(p.data, p.weights >> 3);
      n32.set(p.map, p.ids >> 2);
      p.handle.exports.deform(p.start, p.weights, p.ids, p.count, side, p.field);
      return;
    }

    // Exact JS fallback matching contact.cpp: double accumulation, float32 rounding
    const { matrices, count, map, data, points } = p;
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const stop = map[i];
      let x = 0;
      let y = 0;
      let z = 0;
      for (; cursor < stop; cursor++) {
        const m = matrices[map[count + cursor]];
        const o = cursor * 4;
        const a = data[o];
        const b = data[o + 1];
        const c = data[o + 2];
        const w = data[o + 3];
        x += w * (m[0] * a + m[4] * b + m[8] * c + m[12]);
        y += w * (m[1] * a + m[5] * b + m[9] * c + m[13]);
        z += w * (m[2] * a + m[6] * b + m[10] * c + m[14]);
      }
      const pOff = i * 3;
      points[pOff] = side * Math.fround(x);
      points[pOff + 1] = Math.fround(y);
      points[pOff + 2] = Math.fround(z);
    }
  }

  function writeSphere(n64, at, s, pt, r) {
    n64[at] = s * pt.x;
    n64[at + 1] = pt.y;
    n64[at + 2] = pt.z;
    n64[at + 3] = r;
  }

  function contacts(p, s, fit, elbow, wrist, forward, tempPoint) {
    const margin = fit ? 0 : 0.003;
    const sp = [
      [elbow.x, elbow.y, elbow.z, fit ? 0.071 : 0.062],
      [
        tempPoint.copy(elbow).lerp(wrist, 0.58).x,
        tempPoint.y,
        tempPoint.z,
        fit ? 0.093 : 0.082,
      ],
      [
        tempPoint.copy(elbow).lerp(wrist, 0.36).x,
        tempPoint.y,
        tempPoint.z,
        fit ? 0.091 : 0.076,
      ],
      [
        tempPoint.copy(elbow).lerp(wrist, 0.77).x,
        tempPoint.y,
        tempPoint.z,
        fit ? 0.078 : 0.071,
      ],
      [wrist.x, wrist.y, wrist.z, 0.046 + margin],
      [
        tempPoint.copy(wrist).addScaledVector(forward, 0.077).x,
        tempPoint.y,
        tempPoint.z,
        0.049 + margin,
      ],
      [
        tempPoint.copy(wrist).addScaledVector(forward, 0.138).x,
        tempPoint.y,
        tempPoint.z,
        0.049 + margin,
      ],
    ];

    if (p.backend === 'wasm' && p.handle) {
      const views = p.handle.ensureCapacity(p.totalBytes);
      const n64 = new Float64Array(views.buffer);
      const base = p.probes >> 3;
      for (let j = 0; j < 7; j++) {
        const [x, y, z, r] = sp[j];
        n64[base + j * 4] = s * x;
        n64[base + j * 4 + 1] = y;
        n64[base + j * 4 + 2] = z;
        n64[base + j * 4 + 3] = r;
      }
      p.handle.exports.contacts(p.field, p.count, p.probes, p.output);
      const outBase = p.output >> 3;
      for (let j = 0; j < 7; j++) {
        p.result[j] = n64[outBase + j];
      }
      return p.result;
    }

    const { points, count, result } = p;
    for (let j = 0; j < 7; j++) {
      const qx = s * sp[j][0];
      const qy = sp[j][1];
      const qz = sp[j][2];
      const r = sp[j][3];
      const r2 = r * r;
      let best = -0.014;
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        const dy = points[o + 1] - qy;
        const dz = points[o + 2] - qz;
        const d = r2 - dy * dy - dz * dz;
        if (d > 0) {
          const h = points[o] - qx + Math.sqrt(d);
          if (h > best) best = h;
        }
      }
      result[j] = best;
    }
    return result;
  }

  return {
    backend: useWasm ? 'wasm' : 'js',
    contactPlan: plan,
    deform,
    contacts,
    writeSphere,
  };
}

export function contactPlan(rig, rows, handle = activeHandle) {
  return createContactKernel(handle).contactPlan(rig, rows);
}

export function deform(plan, side) {
  return createContactKernel(plan.handle).deform(plan, side);
}

export function contacts(plan, s, fit, elbow, wrist, forward, tempPoint) {
  return createContactKernel(plan.handle).contacts(plan, s, fit, elbow, wrist, forward, tempPoint);
}
