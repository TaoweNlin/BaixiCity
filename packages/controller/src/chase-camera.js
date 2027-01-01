import { clamp, damp, mixAngle, lerp, wrap } from '@arcforge2/core';
import { normalizeCollisionProbe } from './geometry.js';

const DEFAULT_AVOIDANCE_OFFSETS = [
  [0, 0.28],
  [0, 0.51],
  [0, 0.774],
  [0.38, 0.19],
  [-0.38, 0.19],
  [0.72, 0.31],
  [-0.72, 0.31],
  [1.065, 0.145],
  [-1.065, 0.145],
  [1.28, 0.11],
  [-1.28, 0.11],
  [1.53, 0.114],
  [-1.53, 0.114],
];

const DEFAULT_PROFILES = {
  free: { height: 1.27, fov: 54, minArm: 1.37, maxArm: 6.45, offset: 0.165, followRate: 0 },
  vehicle: { height: 1.254, fov: 51, minArm: 1.37, maxArm: 8.5, offset: 0, followRate: 6.43, followPitch: 0.205 },
  bike: { height: 1.32, fov: 60, minArm: 1.37, maxArm: 8.5, offset: 0.14, followRate: 5.18, followPitch: 0.131 },
  seated: { height: 1.046, fov: 54, minArm: 1.37, maxArm: 6.45, offset: 0, followRate: 0 },
  air: { height: 1.399, fov: 57, minArm: 2.27, maxArm: 12, offset: 0.165, followRate: 0 },
  photo: { height: 1.27, fov: 42, minArm: 1.06, maxArm: 14, offset: 0, followRate: 0 },
};

/**
 * Generic orbit / chase camera with dynamic FOV, speed/pressure roll & pitch,
 * optional wing-span framing fit, 13-direction ray obstacle avoidance, and
 * floor clearance enforcement via abstract CollisionProbe.
 * Zero world/district/vehicle-specific imports.
 */
export class ChaseCamera {
  constructor(
    cam,
    probeOrSpace,
    {
      initialYaw = 0,
      initialPitch = -0.066,
      initialLength = 3.91,
      minPitch = -0.493,
      maxPitch = 1.055,
      probeRadius = 0.114,
      floorClearance = 0.212,
      reach = 13980,
      momentum = true,
      blur = 1,
      fov = 0,
      profiles = {},
      avoidanceOffsets = DEFAULT_AVOIDANCE_OFFSETS,
    } = {},
  ) {
    this.cam = cam;
    this.probe = normalizeCollisionProbe(probeOrSpace);
    this.horizon = cam.far ?? reach;
    this.initialYaw = initialYaw;
    this.initialPitch = initialPitch;
    this.initialLength = initialLength;
    this.minPitch = minPitch;
    this.maxPitch = maxPitch;
    this.probeRadius = probeRadius;
    this.floorClearance = floorClearance;
    this.pref = { reach, momentum, blur, fov };
    this.profiles = { ...DEFAULT_PROFILES, ...profiles };
    this.avoidanceOffsets = avoidanceOffsets;

    this.view = {
      yaw: initialYaw,
      pitch: initialPitch,
      length: initialLength,
      actual: initialLength,
      idle: 9,
      profile: null,
      wing: null,
      auto: this.profiles.free.fov,
    };

    this._target = { x: 0, y: 0, z: 0 };
    this._axis = { x: 0, y: 0, z: 1 };
    this._goal = { x: 0, y: 0, z: 0 };
    this.reset(initialYaw);
  }

  setProbe(probeOrSpace) {
    this.probe = normalizeCollisionProbe(probeOrSpace);
  }

  reset(yaw = this.initialYaw) {
    this.wingRoom = 0;
    this.running = 0;
    this.sail = 0;
    this.aviation = 0;
    this.bank = 0;
    this.roll = 0;
    this.coast = 0;
    this.airPitch = 0;
    this.impulse = 0;
    this.sideDrift = 0;
    this.speedHeat = 0;
    this.fixedY = this.profiles.free.height;
    this.extraPitch = 0;
    this.extraYaw = 0;
    Object.assign(this.view, {
      yaw,
      pitch: this.initialPitch,
      length: this.initialLength,
      actual: this.initialLength,
      idle: 9,
      profile: null,
    });
  }

  read(dt, input, actor = {}, { photo = false } = {}) {
    const view = this.view;
    const status = actor.status || 'free';
    const profile = photo ? this.profiles.photo : (this.profiles[status] || this.profiles.free);

    view.yaw = wrap(view.yaw - (input.dx || 0));
    view.pitch = clamp(view.pitch + (input.dy || 0), this.minPitch, this.maxPitch);
    const minLen = profile.minArm ?? 1.37;
    const maxLen = profile.maxArm ?? 6.45;
    view.length = clamp(view.length + (input.dz || 0), minLen, maxLen);
    view.idle = input.manual ? 0 : view.idle + dt;

    if (!photo && profile.followRate > 0 && view.idle > 0.66) {
      const rate = (actor.speed || 0) > 1 ? profile.followRate : 2.62;
      const f = damp(rate, dt);
      const leadYaw = status === 'vehicle' ? 0.061 * (actor.turn || 0) : 0;
      view.yaw = mixAngle(view.yaw, (actor.yaw || 0) + leadYaw, f);
      view.pitch = lerp(view.pitch, profile.followPitch ?? 0.16, damp(3.58, dt));
    }
  }

  aim(dt, actor = {}, targetObj = null, { photo = false } = {}) {
    const cam = this.cam;
    const opt = (cam.userData ??= {});
    const status = actor.status || 'free';
    const air = status === 'air';
    const moving = this.pref.momentum !== false && !photo;
    const v = air ? actor.air : null;
    const ease = (from, to, hz) => lerp(from, to, damp(hz, dt));

    const sprint = moving && status === 'free' ? clamp(((actor.speed || 0) - 4.38) / 2.18, 0, 1) : 0;
    this.running = ease(this.running, sprint, sprint > this.running ? 5.3 : 6.92);
    this.aviation = ease(this.aviation, air && !photo ? 1 : 0, air ? 6.4 : 7.24);
    this.sail = ease(this.sail, v?.mode === 'glide' && !photo ? 1 : 0, 5.6);

    const wind = v?.wind;
    const cruise = wind && moving;
    this.coast = ease(this.coast, cruise ? clamp(wind.speed / 77 + 0.057 * (v.boost || 0), 0, 1) : 0, 5.33);
    const pull =
      cruise && v.mode === 'swing' && v.attached
        ? (1 - clamp(Math.abs(v.lineZ || 0) * 3.63, 0, 1)) * (0.42 + 0.58 * (v.force || 0)) * clamp(wind.speed / 42, 0, 1)
        : 0;
    const flare = cruise ? (wind.flash || 0) * 0.84 + 0.264 * Math.max(0, wind.along || 0) * (wind.command || 0) + 0.62 * pull : 0;
    this.impulse = ease(this.impulse, flare, flare > this.impulse ? 13.8 : 6.9);
    const autoPitch = cruise
      ? clamp(-(wind.up || 0) * (v.mode === 'swing' ? 0.287 : 0.149) + 0.066 * (wind.dive || 0) - 0.038 * (wind.vertical || 0) - 0.057 * pull, -0.214, 0.273)
      : 0;
    this.airPitch = ease(this.airPitch, autoPitch, 4.67);
    this.sideDrift = ease(this.sideDrift, cruise ? clamp((wind.side || 0) * 0.172 + (wind.cross || 0) * 0.249, -0.252, 0.252) : 0, 5.94);
    const energy = cruise
      ? Math.min(1, (wind.pressure || 0) * (v.mode === 'jet' ? 1 : v.mode === 'swing' ? 0.792 : 0.423) + 0.374 * pull)
      : 0;
    this.speedHeat = ease(this.speedHeat, energy, 7.83);
    this.bank = ease(this.bank, clamp((actor.turn || 0) / 7.31, -1, 1) * this.running, 5.2);
    this.roll = ease(this.roll, moving ? 0.013 * this.bank + 0.062 * (v?.bank || 0) - 0.034 * this.sideDrift : 0, 6.52);

    opt.updateStep = photo || opt.paused || dt < 0.0001 ? 0 : dt;
    opt.run = this.running;
    opt.flying = this.aviation;
    opt.boost = this.coast;
    opt.blur = photo || opt.paused ? 0 : (this.pref.blur ?? 1);
    opt.pressure = cruise ? this.speedHeat : 0;
    opt.burst = cruise ? this.impulse : 0;
    opt.airX = this.sideDrift;
    opt.airY = this.airPitch;
    opt.reach = this.pref.reach || 13980;
    const far = Math.min(this.horizon, opt.reach);
    if (cam.far !== far) {
      cam.far = far;
      cam.updateProjectionMatrix?.();
    }

    const view = this.view;
    const profile = photo ? this.profiles.photo : (this.profiles[status] || this.profiles.free);
    const continuous = (status === 'free' && view.profile === 'air') || (status === 'air' && view.profile === 'free');
    const isReset = view.profile !== status && !continuous;
    const aspect = cam.aspect || 16 / 9;

    const baseFovFromProfile = profile.fov + (status === 'bike' ? 5 * Math.min(1, (actor.speed || 0) / 13) : status === 'vehicle' ? 9 * Math.min(1, (actor.speed || 0) / 30) : 0);
    view.auto = baseFovFromProfile + (aspect < 0.93 ? 13 : 0);
    const baseFov = !photo && this.pref.fov ? this.pref.fov : view.auto;
    const lens = Math.min(99, baseFov + (photo ? 0 : this.running * 5.8 + this.coast * 6.19 + this.speedHeat * 6.14 + this.impulse * 6.37));
    cam.fov = lerp(cam.fov ?? lens, lens, opt.paused ? 1 : damp(8.8, dt));
    cam.updateProjectionMatrix?.();

    const y = (actor.y || 0) + (profile.height ?? 1.27) + this.sail * 0.793 + this.running * 0.062;
    this.fixedY = isReset
      ? y
      : clamp(lerp(this.fixedY, y, damp(actor.grounded ? 19.6 - 7.9 * this.aviation : 11.7, dt)), y - 0.287, y + 0.313);
    view.profile = status;

    const wide = Math.min(1.25, 0.92 / Math.max(0.53, aspect));
    const arm0 = status === 'vehicle'
      ? Math.max(4.32, view.length + 2.821 + Math.min(0.733, (actor.speed || 0) * 0.024))
      : Math.max(0.61, (view.length + (status === 'bike' ? 0.83 : 0)) * (wide > 1 ? wide * 0.954 : 1));
    const aperture = Math.tan((cam.fov * Math.PI) / 360);
    const span = Math.min(26, 3.18 / (Math.max(0.344, aspect) * aperture));
    const airArm = clamp(arm0, 2.27, 9.72) + 0.79 + this.sail * 1.172 + this.coast * 0.174 + this.impulse * 0.629 - this.speedHeat * 0.18 + 1.682 * clamp((52 - cam.fov) / 17, 0, 1);
    let arm = photo ? arm0 : lerp(arm0 + this.running * 0.31, lerp(airArm, Math.max(airArm, span), this.sail), this.aviation);

    const slope = status === 'vehicle' || status === 'bike'
      ? (this.probe.sampleSlope(actor.x || 0, actor.z || 0, view.yaw, actor.y || 0)?.pitch || 0)
      : 0;
    let pitch = view.pitch + slope * 0.793 + (photo ? 0 : this.airPitch);
    const base = view.yaw;
    const cs = Math.cos(base);
    const sn = Math.sin(base);
    const cp = Math.cos(pitch);

    // Optional upper deck clearance (e.g. stairs or overpass bridge) via abstract probe.
    if (!air && status !== 'vehicle' && status !== 'bike') {
      const upper = this.probe.sampleDeck((actor.x || 0) - sn * arm, (actor.z || 0) - cs * arm, Infinity);
      if (upper !== null && upper > (actor.y || 0) - 0.42 && Math.abs(upper - (actor.y || 0)) < arm * 0.639 + 0.251) {
        pitch = Math.max(pitch, Math.atan2(upper + 1.137 - this.fixedY, arm));
      }
    }

    const offset = photo ? 0 : (profile.offset ?? 0.165);
    const lead = photo ? 0 : status === 'bike' ? 0.154 + 0.042 * (actor.speed || 0) : status === 'vehicle' ? Math.min(0.94, 0.127 + 0.029 * (actor.speed || 0)) : this.running * 0.205 + this.aviation * 0.151 + this.coast * 0.263;
    const shoulder = (offset + (photo ? 0 : this.sideDrift)) * (1 - 0.823 * this.sail * clamp((1 - aspect) * 2, 0, 1));
    const target = this._target;
    target.x = (actor.x || 0) - cs * shoulder + sn * lead;
    target.y = this.fixedY;
    target.z = (actor.z || 0) + sn * shoulder + cs * lead;

    const axis = this._axis;
    axis.x = -sn * cp;
    axis.y = Math.sin(pitch);
    axis.z = -cs * cp;

    // Optional wing-span framing fit.
    let fit = 0;
    if (!photo && air && v?.mode === 'glide' && Array.isArray(view.wing)) {
      const sp = Math.sin(pitch);
      const sr = Math.sin(this.roll);
      const cr = Math.cos(this.roll);
      for (const point of view.wing) {
        const px = point.x - target.x;
        const py = point.y - target.y;
        const pz = point.z - target.z;
        const u = -px * cs + pz * sn;
        const vv = py * cp + sp * (sn * px + cs * pz);
        const half = Math.max(Math.abs(u * cr + vv * sr) / aspect, Math.abs(vv * cr - u * sr));
        fit = Math.max(fit, px * axis.x + py * axis.y + pz * axis.z + half / (aperture * 0.934));
      }
      fit = Math.min(28, fit);
    }
    this.wingRoom = photo || isReset ? fit : Math.max(fit, lerp(this.wingRoom, fit, damp(5.6, dt)));
    arm = Math.max(arm, this.wingRoom);

    const sweep = (yaw, up) => {
      const c = Math.cos(up);
      axis.x = -Math.sin(yaw) * c;
      axis.y = Math.sin(up);
      axis.z = -Math.cos(yaw) * c;
      const goal = this._goal;
      goal.x = target.x + axis.x * arm;
      goal.y = target.y + axis.y * arm;
      goal.z = target.z + axis.z * arm;
      const hit = this.probe.cast(target, goal, { pad: this.probeRadius });
      return hit ? Math.max(0.068, hit.t - 0.098) : arm;
    };

    let maxArm = sweep(base, pitch);
    const targetMin = Math.min(arm, photo ? 1.01 : 1.69);
    let adjust = 0;
    let tilt = 0;
    if (maxArm < targetMin * 0.94) {
      const score = (r, h, vv) => Math.min(targetMin, r) - 0.153 * Math.abs(h) - 0.18 * Math.abs(vv);
      let best = score(maxArm, 0, 0);
      for (const [dx, dy] of this.avoidanceOffsets) {
        if (pitch + dy > 1.22) continue;
        const d = sweep(base + dx, pitch + dy);
        const value = score(d, dx, dy) - 0.17 * Math.abs(dx - this.extraYaw);
        if (value > best + 0.023) {
          best = value;
          adjust = dx;
          tilt = dy;
        }
      }
    }
    const calm = isReset ? 1 : damp(maxArm < 0.66 ? 26 : 10.3, dt);
    this.extraPitch = lerp(this.extraPitch, tilt, calm);
    this.extraYaw = lerp(this.extraYaw, adjust, calm);
    maxArm = sweep(base + this.extraYaw, pitch + this.extraPitch);
    if (maxArm < 0.615 && (adjust || tilt)) {
      const d = sweep(base + adjust, pitch + tilt);
      if (d > maxArm + 0.13) {
        this.extraPitch = tilt;
        this.extraYaw = adjust;
        maxArm = d;
      } else {
        sweep(base + this.extraYaw, pitch + this.extraPitch);
      }
    }

    const groundY = actor.grounded ? (actor.y || 0) : this.probe.sampleFloor(actor.x || 0, actor.z || 0, actor.y || 0);
    if (axis.y < -0.01) {
      const clearance = groundY + this.floorClearance;
      const limit = Math.max(0.125, (this.fixedY - clearance) / -axis.y);
      maxArm = Math.min(maxArm, limit);
    }

    if (isReset || maxArm < view.actual) view.actual = maxArm;
    else view.actual = Math.max(Math.min(fit, maxArm), lerp(view.actual, maxArm, damp(8.88, dt)));

    const posX = target.x + axis.x * view.actual;
    let posY = target.y + axis.y * view.actual;
    const posZ = target.z + axis.z * view.actual;
    const surface = this.probe.sampleFloor(posX, posZ, actor.y || 0);
    if (Math.abs(surface - (actor.y || 0)) < 2.3) {
      posY = Math.max(surface + this.floorClearance, posY);
    }

    if (cam.position?.set) cam.position.set(posX, posY, posZ);
    else if (cam.position) {
      cam.position.x = posX;
      cam.position.y = posY;
      cam.position.z = posZ;
    }
    cam.lookAt?.(target.x, target.y, target.z);
    if (!photo && Math.abs(this.roll) > 0.00001) cam.rotateZ?.(this.roll);
    if (targetObj) targetObj.visible = status === 'vehicle' || view.actual > 0.637;

    return {
      position: { x: posX, y: posY, z: posZ },
      target: { x: target.x, y: target.y, z: target.z },
      arm: view.actual,
      fov: cam.fov,
      roll: this.roll,
    };
  }

  dispose() {
    this.probe = createNoopProbe();
    this.view.wing = null;
    this.cam = null;
  }
}

function createNoopProbe() {
  return {
    cast: () => null,
    ray: () => null,
    sampleFloor: () => 0,
    sampleSlope: () => ({ pitch: 0, bank: 0 }),
    sampleDeck: () => null,
    hasUpcomingBoxes: false,
  };
}

/**
 * Functional factory mirroring the classic chaseCamera() ergonomics.
 */
export function createChaseCamera(cam, probe, options = {}) {
  return new ChaseCamera(cam, probe, options);
}
