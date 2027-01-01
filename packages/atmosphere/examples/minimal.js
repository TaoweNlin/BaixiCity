/**
 * Minimal example: drive WeatherController through a day/dusk/night cycle
 * and wire @arcforge2/atmosphere passes into a RenderGraph.
 */

import { RenderGraph } from '@arcforge2/render-graph';
import {
  WeatherController,
  createSkyPass,
  createAirVolumePass,
  createRainPass,
} from '../src/index.js';

const weather = new WeatherController({ timeOfDay: 13.5, preset: 'clear' });
console.log('Noon solar state:', weather.getSolarState());

weather.setTimeOfDay(18.0).setWeather('drizzle', { instant: true });
console.log('Dusk drizzle:', weather.getSolarState().grade, weather.getWeatherState());

export function wireAtmospherePasses(graph, { sky, air, precipitation }) {
  graph
    .addPass(createSkyPass(sky, { weatherController: weather }))
    .addPass(createAirVolumePass(air))
    .addPass(createRainPass(precipitation));
  return graph;
}

export const demoGraph = new RenderGraph();
