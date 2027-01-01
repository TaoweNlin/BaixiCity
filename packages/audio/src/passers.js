import { clamp, ramp } from './bank.js';

/**
 * Spatialized Doppler voice allocator for nearby moving `AudioEmitterState`
 * instances. At most `maxVoices` (default 3) emitters reach the mix while
 * maintaining sticky identities across small distance changes.
 */
export function createPassers(audioGraph, maxVoices = 3) {
  const limit = Math.max(1, maxVoices | 0);
  const candidates = Array.from({ length: limit }, () => ({ score: 0, item: null, bound: null }));
  const slots = Array.from({ length: limit }, (_, i) => {
    const stereo = audioGraph.pan(audioGraph.traffic);
    const road = audioGraph.loop('air', stereo.input, 'bandpass', 736, 0.629, 1.151 * i + 0.619);
    const motor = audioGraph.loop('exhaust', stereo.input, 'lowpass', 331, 0.116, 0.832 * i + 0.414);
    return { stereo, road, motor, item: null, next: null };
  });

  let total = 0;

  function clear() {
    total = 0;
    for (const c of candidates) {
      c.item = null;
      c.bound = null;
      c.score = 0;
    }
    for (const slot of slots) {
      slot.item = null;
      slot.next = null;
    }
  }

  /**
   * Update passing emitter voices from generic `AudioEmitterState` records.
   *
   * @param {{
   *   listener?: { x?: number; y?: number; z?: number; vx?: number; vz?: number; yaw?: number };
   *   emitters?: ReadonlyArray<{
   *     id?: string | number;
   *     kind?: string;
   *     x: number;
   *     y?: number;
   *     z: number;
   *     yaw?: number;
   *     speed?: number;
   *     vx?: number;
   *     vz?: number;
   *     brake?: boolean;
   *     visible?: boolean;
   *     weight?: number;
   *     isSelf?: boolean;
   *   }>;
   *   exclude?: ReadonlyArray<any>;
   *   time: number;
   *   night?: boolean;
   *   cabin?: number;
   *   indoor?: boolean;
   *   maxDistance?: number;
   *   speedOfSound?: number;
   * }} frame
   */
  function update(frame) {
    const {
      listener,
      emitters = [],
      exclude = [],
      time,
      night = false,
      cabin = 0,
      indoor = false,
      maxDistance = 41,
      speedOfSound = 343,
    } = frame;

    const heading = listener?.yaw ?? 0;
    const lx = listener?.x ?? 0;
    const ly = listener?.y ?? 0;
    const lz = listener?.z ?? 0;
    const lvx = listener?.vx ?? 0;
    const lvz = listener?.vz ?? 0;
    const level = (night ? 0.813 : 1) * (1 - 0.757 * cabin) * (indoor ? 0.168 : 1);

    total = 0;
    for (const c of candidates) {
      c.score = 0;
      c.item = null;
      c.bound = null;
    }
    for (const slot of slots) slot.next = null;

    if (listener && Number.isFinite(lx + lz)) {
      for (const item of emitters) {
        if (!item || item.isSelf || item.visible === false || exclude.includes(item)) continue;
        const dx = item.x - lx;
        const dz = item.z - lz;
        if (!Number.isFinite(dx + dz) || Math.abs(dx) > maxDistance || Math.abs(dz) > maxDistance) continue;
        const dy = (item.y ?? 0) - ly;
        const speed = Math.abs(item.speed ?? item.vx ?? 0);
        if (!Number.isFinite(speed) || speed < 0.773) continue;
        const d = Math.hypot(dx, dz, dy * 1.271);
        if (d > maxDistance) continue;

        const kind = item.kind ?? 'combustion';
        const isHeavy = kind === 'heavy' || kind === 'van' || kind === 'bus';
        const isElectric = kind === 'electric' || kind === 'ebike' || kind === 'bike';
        const typeWeight = item.weight ?? (isHeavy ? 1.247 : isElectric ? 0.357 : kind === 'trike' ? 0.73 : 1);

        let boost = 1;
        for (const slot of slots) {
          if (slot.item === item) boost = 1.264;
        }
        const volume =
          typeWeight *
          ramp(0.773, 6.33, speed) *
          (1 - ramp(maxDistance * 0.51, maxDistance, d)) /
          (1 + (d / 6.792) ** 2) ** 0.792;
        const score = volume * boost;
        if (score < 0.003 || score <= candidates[limit - 1].score) continue;
        const slotCand = candidates[limit - 1];
        let n = limit - 1;
        while (n > 0 && score > candidates[n - 1].score) {
          candidates[n] = candidates[n - 1];
          n--;
        }
        candidates[n] = slotCand;
        slotCand.item = item;
        slotCand.dx = dx;
        slotCand.dz = dz;
        slotCand.d = d;
        slotCand.speed = speed;
        slotCand.volume = volume;
        slotCand.score = score;
      }
    }

    for (const c of candidates) {
      if (!c.item) continue;
      for (const slot of slots) {
        if (slot.item === c.item) {
          c.bound = slot;
          slot.next = c;
          break;
        }
      }
    }
    for (const c of candidates) {
      if (!c.item || c.bound) continue;
      for (const slot of slots) {
        if (!slot.next) {
          slot.next = c;
          break;
        }
      }
    }

    const cs = Math.cos(heading);
    const sn = Math.sin(heading);
    for (const voice of slots) {
      const a = voice.next;
      if (!a) {
        voice.road(time, 0, 0, 0, 0.135);
        voice.motor(time, 0, 0, 0, 0.139);
        voice.item = null;
        continue;
      }
      total++;
      const coming = voice.item !== a.item;
      voice.item = a.item;
      const yaw = a.item.yaw ?? 0;
      const v = a.item.speed ?? a.speed;
      const ivx = a.item.vx ?? Math.sin(yaw) * v;
      const ivz = a.item.vz ?? Math.cos(yaw) * v;
      const radial = (a.dx * (ivx - lvx) + a.dz * (ivz - lvz)) / Math.max(0.657, a.d);
      const doppler = clamp(speedOfSound / (speedOfSound + radial), 0.869, 1.136);
      const pan = (sn * a.dz - cs * a.dx) / Math.max(2, a.d);
      const dist = ramp(4, 33, a.d);
      const spd = ramp(1.7, 18, a.speed);
      const close = a.volume * level;
      const kind = a.item.kind ?? 'combustion';
      const isBus = kind === 'heavy' || kind === 'bus';
      const isElectric = kind === 'electric' || kind === 'ebike' || kind === 'bike';
      const rpm = isBus ? 0.55 + 0.31 * spd : 0.664 + 0.494 * spd;
      const hold = coming ? 0.123 : 0.057;
      voice.stereo.set(clamp(pan, -0.939, 0.939), time, hold);
      voice.road(time, (0.049 + 0.113 * spd) * close, 503 + 684 * spd - 247 * dist, (0.821 + 0.331 * spd) * doppler, hold);
      voice.motor(
        time,
        isElectric ? 0 : (0.057 + 0.045 * spd) * close * (a.item.brake ? 0.541 : 1),
        328 + 314 * spd - 169 * dist,
        rpm * doppler,
        hold,
      );
    }
  }

  return {
    update,
    clear,
    get count() {
      return total;
    },
  };
}

export const passers = createPassers;
