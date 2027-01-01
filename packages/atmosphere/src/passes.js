/**
 * RenderGraph PassNode factories for @arcforge2/atmosphere.
 * Wired to WeatherState and FrameState.
 */

/**
 * Create a RenderGraph PassNode for compute sky, scattering, volumetric clouds,
 * cloud shadow map, and GGX/Lambert IBL.
 * @param {ReturnType<import('./sky/index.js').createSky>} sky
 * @param {{ id?: string, weatherController?: import('./weather.js').WeatherController, ownsResource?: boolean }} [opts]
 */
export function createSkyPass(sky, opts = {}) {
  return {
    id: opts.id ?? 'sky',
    kind: 'compute',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? [],
    writes: opts.writes ?? ['skyLut'],
    enabled: opts.enabled,
    execute(ctx) {
      if (opts.weatherController) {
        opts.weatherController.update(ctx.frame.dt ?? 0);
        opts.weatherController.applyToFrame(ctx.frame);
      }
      const weather = ctx.frame.weather ?? ctx.world?.getWeatherState?.();
      if (weather) {
        sky.setWeather({
          coverage: weather.cloudCover,
          windSpeed: weather.windSpeed,
        });
      }
      sky.encode(ctx.encoder, {
        time: ctx.frame.time,
        frameIndex: ctx.frame.index,
        quality: ctx.frame.quality,
        sun: ctx.frame.sunDir,
        eye: ctx.frame.cameraPosition,
        night: ctx.frame.night ?? 0,
        evening: ctx.frame.evening ?? 0,
        weather,
        profiler: ctx.device?.timer,
      });
    },
    dispose() {
      if (opts.ownsResource) sky.dispose();
    },
  };
}

/**
 * Create a RenderGraph PassNode for world-space precipitation streaks & splashes.
 * @param {import('./rain.js').Precipitation} precipitation
 * @param {{ id?: string, getTargets?: (ctx: any) => any, ownsResource?: boolean }} [opts]
 */
export function createRainPass(precipitation, opts = {}) {
  return {
    id: opts.id ?? 'rain',
    kind: 'render',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? ['depth', 'direct'],
    writes: opts.writes ?? ['main'],
    enabled:
      opts.enabled ??
      ((frame) => (frame.weather?.rainIntensity ?? 0) >= 0.007),
    execute(ctx) {
      precipitation.prepare(ctx.world, ctx.frame);
      const targets =
        typeof opts.getTargets === 'function'
          ? opts.getTargets(ctx)
          : opts.targets ?? {
              main: ctx.getView('main'),
              depth: ctx.getView('depth'),
            };
      precipitation.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer);
    },
    dispose() {
      if (opts.ownsResource) precipitation.dispose();
    },
  };
}

/**
 * Create a RenderGraph PassNode for camera-aligned froxel volumetric air scattering.
 * @param {import('./air.js').Air} air
 * @param {{ id?: string, getTargets?: (ctx: any) => any, ownsResource?: boolean }} [opts]
 */
export function createAirVolumePass(air, opts = {}) {
  return {
    id: opts.id ?? 'precipitation-air',
    kind: 'compute',
    sideEffect: opts.sideEffect ?? false,
    reads: opts.reads ?? ['depth', 'skyLut', 'shadowMap'],
    writes: opts.writes ?? ['main'],
    enabled: opts.enabled ?? ((frame) => frame.flags?.volume !== false),
    execute(ctx) {
      const targets =
        typeof opts.getTargets === 'function'
          ? opts.getTargets(ctx)
          : opts.targets ?? {
              w: ctx.frame.size?.width ?? 1,
              h: ctx.frame.size?.height ?? 1,
              mainTex: ctx.getTexture('main'),
              airTex: ctx.getTexture('main'),
            };
      air.encode(ctx.encoder, targets, ctx.frame, ctx.device?.timer);
    },
    dispose() {
      if (opts.ownsResource) air.dispose();
    },
  };
}
