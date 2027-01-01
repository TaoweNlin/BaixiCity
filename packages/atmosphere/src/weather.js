/**
 * Generic WeatherController driving WeatherState and sun/atmosphere grades
 * for continuous day / dusk / night cycles. Zero city-specific constants.
 */

export const DEFAULT_WEATHER_PRESETS = Object.freeze({
  clear: Object.freeze({ cloudCover: 0.25, rainIntensity: 0, wetness: 0, windSpeed: 6, windDirXZ: [0.85, -0.52] }),
  overcast: Object.freeze({ cloudCover: 0.78, rainIntensity: 0, wetness: 0.1, windSpeed: 10, windDirXZ: [0.75, -0.66] }),
  drizzle: Object.freeze({ cloudCover: 0.85, rainIntensity: 0.35, wetness: 0.55, windSpeed: 13, windDirXZ: [0.8, -0.6] }),
  storm: Object.freeze({ cloudCover: 0.96, rainIntensity: 0.92, wetness: 1.0, windSpeed: 22, windDirXZ: [0.88, -0.47] }),
});

export const DEFAULT_LIGHTING_GRADES = Object.freeze({
  day: Object.freeze({
    index: 1,
    sun: [-0.365, 0.807, 1.0],
    fog: [0.596, 0.792, 0.922],
    density: 0.00456,
    ambientSky: [0.71, 0.839, 1.0],
    ambientBounce: [0.651, 0.647, 0.722],
    ambientIntensity: 1.21,
    keyColor: [1.0, 0.941, 0.824],
    keyIntensity: 4.87,
    rimColor: [0.596, 0.776, 1.0],
    rimIntensity: 0.32,
    environmentIntensity: 0.665,
  }),
  dusk: Object.freeze({
    index: 0,
    sun: [1.0, 0.201, 0.102],
    fog: [0.886, 0.706, 0.659],
    density: 0.00521,
    ambientSky: [0.655, 0.706, 0.937],
    ambientBounce: [0.706, 0.522, 0.475],
    ambientIntensity: 1.04,
    keyColor: [1.0, 0.733, 0.49],
    keyIntensity: 5.36,
    rimColor: [1.0, 0.706, 0.514],
    rimIntensity: 0.27,
    environmentIntensity: 0.51,
  }),
  night: Object.freeze({
    index: 2,
    sun: [-0.5, 0.585, -0.72],
    fog: [0.216, 0.286, 0.475],
    density: 0.00564,
    ambientSky: [0.573, 0.718, 1.0],
    ambientBounce: [0.576, 0.533, 0.698],
    ambientIntensity: 1.13,
    keyColor: [0.541, 0.682, 1.0],
    keyIntensity: 0.974,
    rimColor: [0.965, 0.475, 0.584],
    rimIntensity: 0.47,
    environmentIntensity: 0.443,
  }),
});

const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
};

function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function normalize2(v) {
  const len = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / len, v[1] / len];
}

/**
 * Normalize a grade key ('day' | 'dusk' | 'gold' | 'night' | 0 | 1 | 2 | boolean).
 */
export function gradeOf(mode) {
  if (mode === 2 || mode === 'gold' || mode === 'dusk') return 'dusk';
  if (mode === true || mode === 1 || mode === 'night') return 'night';
  return 'day';
}

/**
 * Stateful, city-agnostic weather and diurnal cycle controller.
 * Smoothly interpolates sun direction, color, elevation, fog, ambient colors,
 * cloud cover, rain intensity, wetness, and wind.
 */
export class WeatherController {
  /**
   * @param {{
   *   timeOfDay?: number,          // 0..24 hours (default 13.5)
   *   cycleSpeed?: number,         // hours per real second (default 0 = paused)
   *   preset?: keyof typeof DEFAULT_WEATHER_PRESETS,
   *   weather?: Partial<import('@arcforge2/types').WeatherState>,
   *   grades?: typeof DEFAULT_LIGHTING_GRADES,
   *   wetnessDryRate?: number,
   *   wetnessSoakRate?: number,
   *   latitudeRad?: number,
   *   azimuthOffsetRad?: number,
   * }} [options]
   */
  constructor(options = {}) {
    this.timeOfDay = ((options.timeOfDay ?? 13.5) % 24 + 24) % 24;
    this.cycleSpeed = options.cycleSpeed ?? 0;
    this.grades = options.grades ?? DEFAULT_LIGHTING_GRADES;
    this.wetnessDryRate = options.wetnessDryRate ?? 0.04;
    this.wetnessSoakRate = options.wetnessSoakRate ?? 0.2;
    this.latitudeRad = options.latitudeRad ?? 0.55;
    this.azimuthOffsetRad = options.azimuthOffsetRad ?? 0.35;

    const basePreset = DEFAULT_WEATHER_PRESETS[options.preset ?? 'clear'] ?? DEFAULT_WEATHER_PRESETS.clear;
    const init = { ...basePreset, ...options.weather };
    this._current = {
      cloudCover: clamp01(init.cloudCover),
      rainIntensity: clamp01(init.rainIntensity),
      wetness: clamp01(init.wetness),
      windSpeed: Math.max(0, Number.isFinite(init.windSpeed) ? init.windSpeed : 6),
      windDirXZ: normalize2(init.windDirXZ ?? [1, 0]),
      umbrellaActive: Boolean(init.umbrellaActive),
      covered: Boolean(init.covered),
      shelterTileOrigin: init.shelterTileOrigin ? [...init.shelterTileOrigin] : [0, 0],
      shelterTexture: init.shelterTexture ?? undefined,
    };
    this._target = {
      cloudCover: this._current.cloudCover,
      rainIntensity: this._current.rainIntensity,
      windSpeed: this._current.windSpeed,
      windDirXZ: [...this._current.windDirXZ],
    };
    this._transitionRate = 1.0;
    this._modeOverride = null;
  }

  /**
   * Jump or smoothly transition weather toward a preset or partial override.
   */
  setWeather(spec, { instant = false, transitionRate = 0.5 } = {}) {
    const preset = typeof spec === 'string' ? DEFAULT_WEATHER_PRESETS[spec] : spec;
    if (!preset) return this;
    if (preset.cloudCover !== undefined) this._target.cloudCover = clamp01(preset.cloudCover);
    if (preset.rainIntensity !== undefined) this._target.rainIntensity = clamp01(preset.rainIntensity);
    if (preset.windSpeed !== undefined) this._target.windSpeed = Math.max(0, preset.windSpeed);
    if (preset.windDirXZ !== undefined) this._target.windDirXZ = normalize2(preset.windDirXZ);
    if (preset.umbrellaActive !== undefined) this._current.umbrellaActive = Boolean(preset.umbrellaActive);
    if (preset.covered !== undefined) this._current.covered = Boolean(preset.covered);
    if (preset.shelterTileOrigin !== undefined) this._current.shelterTileOrigin = [...preset.shelterTileOrigin];
    if (preset.shelterTexture !== undefined) this._current.shelterTexture = preset.shelterTexture;
    this._transitionRate = Math.max(0.01, transitionRate);
    if (instant) {
      this._current.cloudCover = this._target.cloudCover;
      this._current.rainIntensity = this._target.rainIntensity;
      this._current.windSpeed = this._target.windSpeed;
      this._current.windDirXZ = [...this._target.windDirXZ];
      if (preset.wetness !== undefined) this._current.wetness = clamp01(preset.wetness);
    }
    return this;
  }

  /**
   * Lock to a discrete grade ('day' | 'dusk' | 'night') or pass null for diurnal solar curve.
   */
  setGrade(mode) {
    this._modeOverride = mode == null ? null : gradeOf(mode);
    return this;
  }

  setTimeOfDay(hours) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this._modeOverride = null;
    return this;
  }

  /**
   * Advance weather transitions, wetness accumulation/drying, and diurnal time.
   */
  update(dt = 0) {
    const step = Math.max(0, Number.isFinite(dt) ? dt : 0);
    if (this.cycleSpeed !== 0 && this._modeOverride === null) {
      this.timeOfDay = (((this.timeOfDay + this.cycleSpeed * step) % 24) + 24) % 24;
    }
    const alpha = step > 0 ? 1 - Math.exp(-this._transitionRate * step) : 0;
    if (alpha > 0) {
      this._current.cloudCover = lerp(this._current.cloudCover, this._target.cloudCover, alpha);
      this._current.rainIntensity = lerp(this._current.rainIntensity, this._target.rainIntensity, alpha);
      this._current.windSpeed = lerp(this._current.windSpeed, this._target.windSpeed, alpha);
      this._current.windDirXZ = normalize2([
        lerp(this._current.windDirXZ[0], this._target.windDirXZ[0], alpha),
        lerp(this._current.windDirXZ[1], this._target.windDirXZ[1], alpha),
      ]);
      if (this._current.rainIntensity > 0.01) {
        this._current.wetness = clamp01(this._current.wetness + this._current.rainIntensity * this.wetnessSoakRate * step);
      } else {
        this._current.wetness = clamp01(this._current.wetness - this.wetnessDryRate * step);
      }
    }
    return this.getWeatherState();
  }

  /**
   * Return a cloned WeatherState conforming to @arcforge2/types.
   */
  getWeatherState() {
    return {
      cloudCover: this._current.cloudCover,
      rainIntensity: this._current.rainIntensity,
      wetness: this._current.wetness,
      windSpeed: this._current.windSpeed,
      windDirXZ: [this._current.windDirXZ[0], this._current.windDirXZ[1]],
      umbrellaActive: this._current.umbrellaActive,
      covered: this._current.covered,
      shelterTileOrigin: [...this._current.shelterTileOrigin],
      shelterTexture: this._current.shelterTexture,
    };
  }

  /**
   * Compute sun direction, elevation, color, evening/night factors, fog, and
   * ambient colors for the current timeOfDay (or locked grade).
   */
  getSolarState() {
    if (this._modeOverride) {
      const g = this.grades[this._modeOverride] ?? this.grades.day;
      const sunDir = normalize3(g.sun);
      return {
        grade: this._modeOverride,
        sunDir,
        sunElevation: Math.asin(Math.max(-1, Math.min(1, sunDir[1]))),
        sunColor: [...g.keyColor],
        sunIntensity: g.keyIntensity,
        fogColor: [...g.fog],
        fogDensity: g.density,
        ambientSky: [...g.ambientSky],
        ambientBounce: [...g.ambientBounce],
        ambientIntensity: g.ambientIntensity,
        rimColor: [...g.rimColor],
        rimIntensity: g.rimIntensity,
        environmentIntensity: g.environmentIntensity,
        evening: this._modeOverride === 'dusk' ? 1 : 0,
        night: this._modeOverride === 'night' ? 1 : 0,
      };
    }

    // Continuous diurnal solar arc: 6h sunrise, 12h noon, 18h sunset, 0h midnight
    const hourAngle = ((this.timeOfDay - 12) / 24) * Math.PI * 2;
    const rawElev = Math.cos(hourAngle) * Math.cos(this.latitudeRad) + 0.12;
    const elev = Math.max(-1, Math.min(1, rawElev));
    const az = Math.sin(hourAngle) + this.azimuthOffsetRad;
    const horiz = Math.sqrt(Math.max(0.01, 1 - elev * elev));

    // During night, orient directional key light to a soft moonlight elevation above horizon.
    const night = 1 - smoothstep(-0.18, 0.08, elev);
    const dusk = smoothstep(-0.12, 0.1, elev) * (1 - smoothstep(0.18, 0.45, elev));
    const sunDir = night > 0.85
      ? normalize3([-Math.sin(az) * 0.65, 0.58, -Math.cos(az) * 0.65])
      : normalize3([Math.sin(az) * horiz, Math.max(0.04, elev), Math.cos(az) * horiz]);

    const { day, dusk: d, night: n } = this.grades;
    const dayToDusk = lerp3(day.keyColor, d.keyColor, dusk);
    const sunColor = lerp3(dayToDusk, n.keyColor, night);
    const sunIntensity = lerp(lerp(day.keyIntensity, d.keyIntensity, dusk), n.keyIntensity, night);
    const fogColor = lerp3(lerp3(day.fog, d.fog, dusk), n.fog, night);
    const fogDensity = lerp(lerp(day.density, d.density, dusk), n.density, night);
    const ambientSky = lerp3(lerp3(day.ambientSky, d.ambientSky, dusk), n.ambientSky, night);
    const ambientBounce = lerp3(lerp3(day.ambientBounce, d.ambientBounce, dusk), n.ambientBounce, night);
    const ambientIntensity = lerp(lerp(day.ambientIntensity, d.ambientIntensity, dusk), n.ambientIntensity, night);
    const environmentIntensity = lerp(lerp(day.environmentIntensity, d.environmentIntensity, dusk), n.environmentIntensity, night);

    const grade = night > 0.5 ? 'night' : dusk > 0.5 ? 'dusk' : 'day';
    return {
      grade,
      sunDir,
      sunElevation: Math.asin(Math.max(-1, Math.min(1, elev))),
      sunColor,
      sunIntensity,
      fogColor,
      fogDensity,
      ambientSky,
      ambientBounce,
      ambientIntensity,
      rimColor: lerp3(lerp3(day.rimColor, d.rimColor, dusk), n.rimColor, night),
      rimIntensity: lerp(lerp(day.rimIntensity, d.rimIntensity, dusk), n.rimIntensity, night),
      environmentIntensity,
      evening: dusk,
      night,
    };
  }

  /**
   * Apply current weather and solar state onto a FrameState-like object.
   */
  applyToFrame(frame) {
    const solar = this.getSolarState();
    const weather = this.getWeatherState();
    frame.sunDir = solar.sunDir;
    frame.sunColor = solar.sunColor;
    frame.sunElevation = solar.sunElevation;
    frame.evening = solar.evening;
    frame.night = solar.night;
    frame.grade = solar.grade;
    frame.weather = weather;
    return { solar, weather };
  }
}
