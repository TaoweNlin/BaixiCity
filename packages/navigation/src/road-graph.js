/**
 * Generic sparse road-network Dijkstra router with continuous mid-segment
 * snapping, optional curved-segment knot expansion, and optional gateway
 * handoff to a local grid router.
 *
 * Extracted from metro/navigation.js with all city/deck/region hardcodes removed.
 */

const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const compact = (v) => Math.round(v * 100) / 100;
const flat = (p) => ({ x: p.x, z: p.z, surface: p.surface ?? 3 });

function defaultRoadAt(road, s) {
  if (typeof road.at === 'function') return road.at(s);
  const t = road.length > 0 ? clamp01(s / road.length) : 0;
  return {
    x: road.a.x + (road.b.x - road.a.x) * t,
    z: road.a.z + (road.b.z - road.a.z) * t,
  };
}

function defaultEdgeCost(length, width, mode) {
  if (mode === 'free') return length;
  return length * (width >= 20 ? 0.876 : width <= 9 ? 1.097 : 1.0);
}

/**
 * Create a reusable sparse road network router.
 *
 * @param {{
 *   roads: Array<{
 *     a: { x: number; z: number };
 *     b: { x: number; z: number };
 *     length?: number;
 *     w?: number;
 *     bend?: { arcLength?: number; n: number };
 *     at?: (s: number) => { x: number; z: number };
 *     surface?: number;
 *   }>;
 *   links?: Array<{ node: { x: number; z: number }; inner: { x: number; z: number }; includeInner?: boolean }>;
 *   edgeCost?: (length: number, width: number, mode: string, road?: any) => number;
 *   isExternal?: (x: number, z: number) => boolean;
 * }} plan
 */
export function createRoadNetwork(plan) {
  if (!plan || !Array.isArray(plan.roads)) {
    throw new TypeError('createRoadNetwork requires plan.roads array');
  }
  const edgeCost = typeof plan.edgeCost === 'function' ? plan.edgeCost : defaultEdgeCost;
  const isExternal = typeof plan.isExternal === 'function' ? plan.isExternal : () => true;
  const gateways = plan.links ?? [];

  /** @type {Array<any>} */
  const roads = plan.roads.map((r) => {
    const length = r.length ?? gap(r.a, r.b);
    return { ...r, length, w: r.w ?? 10 };
  });

  /** @type {Map<any, Array<[any, number, number, any]>>} */
  const adjacency = new Map();
  for (const r of roads) {
    for (const p of [r.a, r.b]) {
      if (!adjacency.has(p)) adjacency.set(p, []);
      adjacency.get(p).push([p === r.a ? r.b : r.a, r.bend?.arcLength ?? r.length, r.w, r]);
    }
  }

  let disposed = false;

  function nearest(p) {
    let best = null;
    let bestDistSq = Infinity;
    for (const r of roads) {
      const { a, b, length: L } = r;
      const denom = L * L || 1;
      const t = clamp01(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / denom);
      const { x, z } = defaultRoadAt(r, t * r.length);
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestDistSq) {
        bestDistSq = d;
        best = { a, b, r, t, x, z, surface: r.surface };
      }
    }
    return best;
  }

  function runDijkstra(origin, mode = 'free') {
    const queue = [];
    const prev = new Map();
    const cost = new Map();

    const offer = (fromNode, toNode, value) => {
      if (cost.has(toNode) && cost.get(toNode) <= value) return;
      cost.set(toNode, value);
      prev.set(toNode, fromNode);
      let i = queue.length;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (queue[parent][0] <= value) break;
        queue[i] = queue[parent];
        i = parent;
      }
      queue[i] = [value, toNode];
    };

    const from = nearest(origin);
    if (!from) return null;
    offer(null, from.a, edgeCost(from.t * from.r.length, from.r.w, mode, from.r));
    offer(null, from.b, edgeCost((1 - from.t) * from.r.length, from.r.w, mode, from.r));

    let visits = 0;
    while (queue.length) {
      const [value, u] = queue[0];
      const tail = queue.pop();
      if (queue.length) {
        let i = 0;
        for (let k = 1; k < queue.length; k = 2 * i + 1) {
          if (k + 1 < queue.length && queue[k + 1][0] < queue[k][0]) k++;
          if (queue[k][0] >= tail[0]) break;
          queue[i] = queue[k];
          i = k;
        }
        queue[i] = tail;
      }
      if (value !== cost.get(u)) continue;
      visits++;
      const edges = adjacency.get(u);
      if (!edges) continue;
      for (const [v, d, w, r] of edges) {
        offer(u, v, value + edgeCost(d, w, mode, r));
      }
    }

    function follow(path) {
      const out = [path[0]];
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        const r = a.r ?? b.r ?? adjacency.get(a)?.find((e) => e[0] === b)?.[3];
        if (r?.bend && r.bend.n > 0) {
          const tOf = (p) => (p === r.a ? 0 : p === r.b ? 1 : p.r === r ? p.t : null);
          const l = tOf(a);
          const h = tOf(b);
          if (l !== null && h !== null) {
            const dir = h > l ? 1 : -1;
            const n = r.bend.n;
            for (let j = dir > 0 ? Math.floor(l * n) + 1 : Math.ceil(l * n) - 1; dir * (h * n - j) > 0.0001; j += dir) {
              out.push(defaultRoadAt(r, (j * r.length) / n));
            }
          }
        }
        out.push(b);
      }
      return out;
    }

    function trace(node, endPoint) {
      const points = endPoint ? [endPoint] : [];
      for (let cur = node; cur; cur = prev.get(cur)) points.push(cur);
      points.push(from);
      return follow(points.reverse());
    }

    function finish(dest) {
      const to = nearest(dest);
      if (!to) return null;
      if (to.r === from.r) return follow([from, to]);
      const costA = (cost.get(to.a) ?? Infinity) + edgeCost(to.t * to.r.length, to.r.w, mode, to.r);
      const costB = (cost.get(to.b) ?? Infinity) + edgeCost((1 - to.t) * to.r.length, to.r.w, mode, to.r);
      if (!Number.isFinite(costA) && !Number.isFinite(costB)) return null;
      return trace(costA <= costB ? to.a : to.b, to);
    }

    return { finish, trace, cost, visits };
  }

  function packagePath(raw, a, b, mode, tStart, visits) {
    const points = [];
    for (const p of raw) {
      if (!points.length || gap(p, points.at(-1)) > 0.04) points.push(flat(p));
    }
    if (!points.length) return null;
    let len = 0;
    for (let j = points.length - 1; j >= 0; j--) {
      const p = points[j];
      const q = points[j + 1];
      if (q) len += gap(p, q);
      p.remaining = compact(len);
    }
    return {
      length: compact(len),
      points,
      mode,
      regional: true,
      startGap: compact(gap(a, points[0])),
      endGap: compact(gap(b, points.at(-1))),
      duration: compact(performance.now() - tStart),
      visits,
      cells: points.length,
    };
  }

  /**
   * Solve a route on the sparse road graph, optionally handing off across
   * `plan.links` gateways to a `localSolve(from, to, mode)` grid router.
   */
  async function solve(start, dest, mode = 'free', localSolve = null) {
    if (disposed) throw new Error('RoadNetwork has been disposed');
    const tStart = performance.now();
    const enter = isExternal(start.x, start.z);
    const leave = isExternal(dest.x, dest.z);

    if (!enter && !leave && typeof localSolve === 'function') {
      return localSolve(start, dest, mode);
    }

    const tree = runDijkstra(enter ? start : dest, mode);
    if (!tree) return null;
    let path = null;
    let visits = tree.visits;

    if (enter && leave) {
      path = tree.finish(dest);
    } else if (typeof localSolve === 'function' && gateways.length > 0) {
      const central = enter ? dest : start;
      const weight = (q) => tree.cost.get(q.node) + gap(q.inner, q.node) + gap(q.inner, central) * 1.212;
      const choices = gateways.filter((k) => tree.cost.has(k.node)).sort((u, v) => weight(u) - weight(v));
      for (const gate of choices) {
        const block = await localSolve(gate.inner, central, mode);
        if (!block) continue;
        const outerSteps = tree.trace(gate.node, gate.includeInner ? gate.inner : null);
        path = [...outerSteps, ...block.points];
        visits += block.visits || 0;
        if (!enter) path.reverse();
        break;
      }
    } else {
      path = tree.finish(enter ? dest : start);
      if (!enter && path) path.reverse();
    }

    if (!path) return null;
    return packagePath(path, start, dest, mode, tStart, visits);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    adjacency.clear();
    roads.length = 0;
  }

  return { solve, nearest, dispose, get nodeCount() { return adjacency.size; }, get edgeCount() { return roads.length; } };
}
