/**
 * Minimal example: build a flattened stackless BVH, inspect deterministic LTC
 * tables, and wire @arcforge2/lighting pass factories into a RenderGraph.
 */

import { RenderGraph } from '@arcforge2/render-graph';
import {
  staticWorld,
  flatten,
  ltcFit,
  resolveSolarProjection,
  createSolarMapPass,
  createShadowCascadePass,
  createDirectLightingPass,
  createIrradiancePass,
  createContactShadowPass,
} from '../src/index.js';

const world = staticWorld({
  proxies: [
    { x: 0, y: 0, z: 0, w: 12, h: 6, d: 8, albedo: [0.6, 0.55, 0.5] },
    { x: 16, y: 0, z: 4, w: 6, h: 10, d: 6, albedo: [0.4, 0.45, 0.55] },
  ],
});

const bvh = flatten(world.list, world.regions, true);
const ltc = ltcFit(16, 24);
const proj = resolveSolarProjection({
  originXZ: [0, 0],
  spanXZ: [4096, 4096],
  altitudeTop: 512,
  altitudeSpan: 1024,
});

console.log('BVH nodes:', bvh.count, 'surfaces:', bvh.n);
console.log('LTC fit length:', ltc.length);
console.log('Solar projection:', proj);

// Pass factories accept live GPU instances:
export function wireLightingPasses(graph, { solarMap, directLight, irradiance, contactLight, renderCascades }) {
  graph
    .addPass(createSolarMapPass(solarMap))
    .addPass(createShadowCascadePass({ renderCascades }))
    .addPass(createDirectLightingPass(directLight))
    .addPass(createIrradiancePass(irradiance))
    .addPass(createContactShadowPass(contactLight));
  return graph;
}

export const demoGraph = new RenderGraph();
