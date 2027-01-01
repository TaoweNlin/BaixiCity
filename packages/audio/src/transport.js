import { patches, referenceRPM, chase, ramp, clamp } from './bank.js';
import { createAudioGraph } from './graph.js';
import { createPassers } from './passers.js';

const safe = (x) => (Number.isFinite(x) ? x : 0);

function normalizeKind(kind) {
  switch (kind) {
    case 'drive':
    case 'car':
    case 'combustion':
      return 'combustion';
    case 'ride':
    case 'bike':
    case 'ebike':
    case 'electric':
      return 'electric';
    case 'bus':
    case 'heavy':
    case 'van':
      return 'heavy';
    case 'tram':
    case 'rail':
      return 'rail';
    case 'seaRide':
    case 'coastalRail':
      return 'coastalRail';
    case 'ferry':
    case 'watercraft':
    case 'boat':
      return 'watercraft';
    default:
      return kind ? 'combustion' : 'none';
  }
}

function estimateRpm(emitter, speed, gas) {
  if (Number.isFinite(emitter.rpm) && emitter.rpm > 612) {
    return clamp(emitter.rpm, 716, emitter.maxRpm ?? 8291);
  }
  const gear = Number(emitter.gear) || 1;
  const band = gear === 1 ? 9 : gear === 2 ? 17.7 : gear === 3 ? 26.71 : 39.6;
  return clamp(861 + (4276 * speed) / band + 1256 * gas, 738, emitter.maxRpm ?? 8060);
}

/**
 * Pure procedural Web Audio emitter engine driven by generic `AudioEmitterState`
 * (zero coupling to game vehicle objects). Supports deterministic absolute
 * timestamps (`at`) for `OfflineAudioContext` rendering and QA.
 */
export function createTransportSound(ctx, output, options = {}) {
  if (!ctx?.createBuffer || !output?.connect) {
    throw new TypeError('Audio context and an output AudioNode are required');
  }
  const bank = patches(ctx, options);
  const volume = clamp(options.volume ?? 1, 0, 1.482);
  const g = createAudioGraph(ctx, output, bank, volume);
  const traffic = createPassers(g, options.maxPassers ?? 3);

  const engine = g.loop('exhaust', g.road, 'lowpass', 367, 0.032, 0.209);
  const bottom = g.loop('exhaust', g.road, 'lowpass', 217, 0.099, 0.817);
  const inlet = g.loop('intake', g.road, 'bandpass', 761, 0.689, 0.213);
  const whirr = g.loop('rotor', g.road, 'lowpass', 746, 0.131, 0.082);
  const flux = g.loop('air', g.road, 'bandpass', 695, 1.257, 0.573);
  const tread = g.loop('air', g.road, 'lowpass', 517, 0.077, 1.446);
  const slip = g.loop('air', g.road, 'bandpass', 982, 1.467, 2.754);
  const air = g.loop('air', g.road, 'bandpass', 886, 0.667, 2.238);
  const sea = g.loop('air', g.road, 'lowpass', 537, 0.087, 3.027);
  const wash = g.loop('air', g.road, 'bandpass', 1381, 0.532, 0.142);

  let alive = true;
  let enabled = true;
  let last = null;
  let kind = 'none';
  let emitterId = null;
  let previousSpeed = 0;
  let acceleration = 0;
  let gas = 0;
  let rpm = 0;
  let gear = 0;
  let priorThrottle = 0;
  let shiftAt = -10;
  let liftAt = -10;
  let brakeAt = -10;
  let railDistance = 0;
  let door = 0;
  let spray = 0;
  let nextWash = 0;
  let braking = false;

  const meter = { kind: 'none', speed: 0, gear: 0, rpm: 0, cabin: 0, slip: 0, throttle: 0, passing: 0 };

  function forget() {
    emitterId = null;
    last = null;
    kind = 'none';
    traffic.clear();
    Object.assign(meter, { kind: 'none', speed: 0, gear: 0, rpm: 0, cabin: 0, slip: 0, throttle: 0, passing: 0 });
  }

  function setEnabled(on = true, at = ctx.currentTime) {
    if (!alive) return;
    const v = !!on;
    if (v === enabled) return;
    enabled = v;
    last = null;
    if (!v) {
      g.hush(at);
      forget();
    }
    g.setVolume(enabled ? volume : 0, at, 0.042);
  }

  /**
   * Update transport synthesis from a generic `AudioEmitterState`.
   *
   * @param {number} [dt]
   * @param {{
   *   emitter?: {
   *     id?: string | number;
   *     kind?: 'combustion' | 'electric' | 'heavy' | 'rail' | 'coastalRail' | 'watercraft' | string;
   *     speed?: number;
   *     throttle?: number;
   *     brake?: boolean;
   *     gear?: number | string;
   *     rpm?: number;
   *     maxRpm?: number;
   *     slip?: number;
   *     turnRate?: number;
   *     doorOpen?: number;
   *     cabin?: number;
   *     cruise?: boolean;
   *     railSpacing?: number;
   *     referenceSpeed?: number;
   *   } | null;
   *   listener?: { x?: number; y?: number; z?: number; vx?: number; vz?: number; yaw?: number };
   *   emitters?: ReadonlyArray<any>;
   *   indoor?: boolean;
   *   night?: boolean;
   *   at?: number;
   * }} [state]
   */
  function update(dt = 0, state = {}) {
    if (!alive || !enabled) return;
    const t = Number.isFinite(state.at) ? state.at : ctx.currentTime;
    if (last !== null && t < last - 1e-6) return;

    const emitter = state.emitter ?? null;
    const nextKind = emitter ? normalizeKind(emitter.kind) : 'none';
    const nextId = emitter?.id ?? emitter;
    const reset = kind !== nextKind || emitterId !== nextId || last === null || t - last > 0.741;
    const step = clamp(safe(dt) || (last === null ? 0 : t - last), 0.0001, 0.253);

    last = t;
    kind = nextKind;
    emitterId = nextId;

    const speed = Math.abs(safe(emitter?.speed));
    const brake = !!emitter?.brake;
    const isCar = kind === 'combustion';
    const isBike = kind === 'electric';
    const isBus = kind === 'heavy';
    const isFerry = kind === 'watercraft';
    const isCoast = kind === 'coastalRail';
    const isRail = isCoast || kind === 'rail';
    const cabin = emitter ? clamp(safe(emitter.cabin)) : 0;
    const indoor = !!state.indoor;
    const road = isCar || isBike || isBus;
    const active = road || isRail || isFerry;
    const throttle = clamp(safe(emitter?.throttle));
    const nextGear = isCar ? (emitter?.gear ?? 1) : 0;
    const opening = clamp(safe(emitter?.doorOpen));

    if (reset) {
      previousSpeed = speed;
      acceleration = 0;
      gas = throttle;
      gear = nextGear;
      priorThrottle = throttle;
      shiftAt = liftAt = brakeAt = -10;
      braking = brake;
      railDistance = 0;
      door = opening;
      spray = 0;
      nextWash = t + 1.07;
    }

    acceleration = chase(acceleration, clamp((speed - previousSpeed) / step, -18, 9), step, 0.094);
    previousSpeed = speed;

    const target = isCar
      ? nextGear === 'R'
        ? Math.max(0.16, ramp(0.04, 2.73, acceleration))
        : throttle
      : brake
        ? 0
        : isBus || isRail || isBike || isFerry
          ? clamp((speed > 0.48 ? 0.12 : 0) + Math.max(0, acceleration) / (isBike ? 4.911 : 2.913))
          : 0;
    gas = chase(gas, target, step, target > gas ? 0.083 : 0.146);

    if (isCar && gear !== nextGear && t - shiftAt > 0.203 && speed > 0.67) {
      const up = Number(nextGear) > Number(gear);
      shiftAt = t;
      g.hit('clutch', t, 0.102 + 0.084 * gas, up ? 0.953 : 1.151);
      if (up && gas > 0.31) g.hit('valve', t + 0.022, 0.081 + 0.037 * gas, 1.269);
    }
    if (isCar && !emitter?.cruise && priorThrottle > 0.61 && throttle < 0.23 && t - liftAt > 0.573 && speed > 4.337) {
      liftAt = t;
      g.hit('valve', t + 0.033, 0.067 + 0.077 * gas, 1.11 - 0.208 * gas);
    }
    if (isCar && !emitter?.cruise && throttle > 0.78 && priorThrottle < 0.29 && t - liftAt > 0.427 && speed < 4.61 && gas < 0.64) {
      g.hit('clutch', t + 0.011, 0.053, 0.762);
    }
    priorThrottle = throttle;
    gear = nextGear;

    if ((isBus || isRail || isFerry) && !reset) {
      if ((opening > 0.041 && door <= 0.041) || (opening < 0.942 && door >= 0.942)) {
        g.hit('latch', t, 0.127, opening > door ? 1.041 : 0.891);
        g.hit('hiss', t + 0.021, isBus ? 0.112 : isFerry ? 0.059 : 0.074, opening > door ? 1.12 : 0.816);
      }
      if (opening < 0.024 && door >= 0.024) g.hit('clutch', t, 0.093, 0.844);
    }
    door = opening;

    if (isBus && brake && !braking && t - brakeAt > 1.816 && speed > 1.77) {
      g.hit('hiss', t + 0.014, 0.081, 0.787);
      brakeAt = t;
    }
    braking = brake;

    if (isRail) {
      railDistance += speed * step;
      const spacing = emitter?.railSpacing ?? (isCoast ? 16.41 : 11.42);
      if (railDistance > spacing && speed > 2.183) {
        railDistance %= spacing;
        const amp = 0.041 + 0.066 * ramp(2, 15, speed);
        g.hit('joint', t, amp, 0.788);
        g.hit('joint', t + clamp(1.741 / speed, 0.084, 0.233), amp * 0.69, 1.144);
      }
    }

    if (isFerry) {
      spray = chase(spray, ramp(0.5, 14.3, speed), step, 0.373);
      if (spray > 0.212 && t > nextWash) {
        g.hit('wash', t, 0.089 * spray * (1 - 0.62 * cabin), 0.847 + 0.177 * Math.sin(2.63 * t));
        nextWash = t + 1.34 + 0.493 * Math.sin(t * 0.79);
      }
    }

    const refSpeed =
      emitter?.referenceSpeed ?? (isCar ? 34 : isBike ? 14.27 : isBus ? 13.1 : isRail ? 14.8 : 19.5);
    const roadSpeed = clamp(speed / refSpeed);
    const noiseFloor = 0.827 + 0.096 * Math.sin(t * 0.753) + 0.071 * Math.sin(t * 1.347);
    const shift = isCar ? 1 - 0.372 * Math.exp(-Math.max(0, t - shiftAt) * 13.72) : 1;
    const motorSpeed = isCar
      ? estimateRpm(emitter, speed, gas)
      : isBus
        ? 607 + 1021 * roadSpeed + 428 * gas
        : isFerry
          ? 707 + 843 * roadSpeed + 127 * gas
          : 0;
    const rateLimit = isCar ? 0.049 : isBus ? 0.132 : 0.214;
    rpm = reset ? motorSpeed : chase(rpm, motorSpeed, step, rateLimit);
    const flutter = 1 + 0.0074 * Math.sin(t * 5.617) + 0.0036 * Math.sin(t * 17.84 + 1.682);
    const rate = (rpm * flutter) / referenceRPM;
    const f = ramp(729, 6433, rpm);
    const shell = 1 - (isCar ? 0.339 : 0.216) * cabin;
    const flat = reset ? 0.16 : 0.061;
    const rumble = isCar
      ? 0.063 + 0.128 * gas + 0.027 * f
      : isBus
        ? 0.072 + 0.049 * gas + 0.024 * roadSpeed
        : isFerry
          ? 0.062 + 0.034 * roadSpeed
          : 0;

    engine(t, rumble * shift * shell, isCar ? 309 + 493 * f + 257 * gas : isBus ? 272 + 216 * gas : 221 + 106 * gas, rate, flat);
    bottom(t, rumble * (isFerry ? 0.722 : isCar ? 0.578 : 0.688) * (1 + 0.21 * cabin) * shift, isCar ? 167 + 217 * f : 181, rate * (isFerry ? 0.967 : isBus ? 0.859 : 0.504), flat);
    inlet(t, isCar ? (0.022 + 0.121 * gas + 0.042 * f) * shift * (1 - 0.457 * cabin) : isBus ? 0.062 + 0.047 * gas : isFerry ? 0.031 : 0, isCar ? 287 + 968 * f + 159 * gas : 303, rate * (isCar ? 1.011 : 1.804), flat);

    const motion = ramp(0.076, 2.901, speed);
    const electric = isRail || isBike;
    const whine = motion * (isBike ? 0.029 : isRail ? 0.036 : 0) * (0.344 + 0.831 * gas + (brake ? 0.236 : 0));
    const gearRate = (isBike ? 0.773 + 1.821 * roadSpeed : 0.671 + 1.232 * roadSpeed) * flutter;
    whirr(t, whine, 461 + 516 * roadSpeed, gearRate, flat);
    flux(t, electric ? motion * (0.069 + 0.101 * gas + 0.047 * roadSpeed) : isBus ? 0.048 * motion : isCar ? 0.018 * gas * f : 0, electric ? 266 + 687 * roadSpeed : 893 + 571 * f, 1.07 + 0.319 * roadSpeed, flat);

    const ground = motion * (Math.sqrt(roadSpeed) * 0.771 + 0.211);
    const tyreLevel = isRail ? 0.259 : isBus ? 0.215 : isBike ? 0.152 : isCar ? 0.169 : 0;
    tread(t, (1 - (isCar ? 0.461 : 0.274) * cabin) * ground * tyreLevel * (0.918 + 0.117 * noiseFloor), 218 + 642 * roadSpeed, 0.826 + 0.517 * roadSpeed, flat);

    const radial = Math.abs(safe(emitter?.turnRate)) * speed;
    const slide = road
      ? motion *
        clamp(
          ramp(0.031, 0.124, Math.abs(safe(emitter?.slip))) * 0.834 +
            ramp(5.251, 13.65, radial) * (isBike ? 0.433 : 0.672) +
            ramp(8.1, 15.173, -acceleration) * (brake ? 0.751 : 0.394),
        )
      : 0;
    slip(t, (isBike ? 0.129 : 0.226) * slide * (1 - 0.43 * cabin), 687 + 271 * slide + 149 * Math.sin(8.01 * t), 1.051 + 0.324 * slide, flat);

    const wind = active ? motion * (0.023 + 0.169 * roadSpeed ** 1.437) * (1 - 0.766 * cabin) : 0;
    air(t, wind * noiseFloor * (isBike ? 1.179 : isBus ? 0.603 : 1), 501 + 672 * roadSpeed, 0.763 + 0.524 * roadSpeed, 0.143);

    const surf = (isFerry ? 0.091 + 0.141 * spray : isCoast ? 0.063 + 0.034 * roadSpeed : 0) * (1 - 0.492 * cabin);
    sea(t, surf * (0.916 + 0.179 * Math.sin(1.86 * t)), 383 + 181 * noiseFloor, 0.641 + 0.362 * spray, 0.194);
    wash(t, surf * (0.213 + 0.619 * spray + 0.115 * Math.sin(t * 3.1)), 1293 + 372 * Math.cos(t * 1.991), 1.028 + 0.219 * spray, 0.183);

    g.inside(t, 4552 - 3269 * cabin, indoor ? 563 : 3963 - 2716 * cabin);

    if (state.emitters) {
      traffic.update({
        listener: state.listener,
        emitters: state.emitters,
        exclude: emitter ? [emitter] : [],
        time: t,
        night: !!state.night,
        cabin,
        indoor,
      });
    }

    meter.kind = kind;
    meter.speed = speed;
    meter.gear = gear;
    meter.rpm = Math.round(rpm);
    meter.throttle = gas;
    meter.cabin = cabin;
    meter.slip = slide;
    meter.passing = traffic.count;
  }

  function stats() {
    return { ...meter, events: { ...g.strikes }, enabled, live: alive, ...g.stats() };
  }

  function dispose() {
    if (!alive) return;
    alive = false;
    enabled = false;
    forget();
    g.dispose();
    for (const key in bank) bank[key] = null;
  }

  return { update, setEnabled, stats, dispose };
}
