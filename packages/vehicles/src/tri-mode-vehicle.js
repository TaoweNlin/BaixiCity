import { Events, clamp, damp, lerp, mixAngle, wrap } from '@arcforge2/core';
import { createVehicleFrame, updateFrameFromPose, soft, stepTo } from './math.js';
import { VEHICLE_MODES, MODE_LABELS, ModeSequence } from './sequence.js';
import { flarePath, DEFAULT_MOMENTUM_PROFILE } from './momentum.js';
import { computeLeanAndPitch, DEFAULT_WHEELBASE } from './steering.js';
import { HydroHull } from './hydro.js';
import { PropulsionSystem } from './propulsion.js';
import { SlipstreamSampler } from './slipstream.js';
import { OverdriveState } from './overdrive.js';
import { SurgeTransition } from './surge.js';
import { UndertowTrail } from './undertow.js';
import { AeroWing } from './aero.js';
import { GroundDrive } from './ground-drive.js';

function defaultSurface() {
  return {
    sampleHeight: () => 0,
    isWater: () => false,
    sampleTilt: () => ({ pitch: 0, bank: 0 }),
    resolveCollision: null,
    probeApproach: null,
    bounds: null,
  };
}

/**
 * Integrated tri-mode vehicle simulation (ground / watercraft / aircraft)
 * combining drivetrain, steering, hydrodynamic hull, aerodynamic wing/flare,
 * propulsion, slipstream, overdrive, surge, and undertow state machines.
 *
 * Zero direct `@arcforge2/vfx` or `@arcforge2/audio` imports — emits events
 * and exposes `getAudioEmitterState()` / `getFxSnapshot()` for consumers.
 *
 * Pacejka multi-body tire dynamics are NOT implemented (planned for future).
 */
export class TriModeVehicle {
  constructor({
    surface = {},
    waterLevel = -0.86,
    waterline = 0.226,
    wheelbase = DEFAULT_WHEELBASE,
    momentumProfile = DEFAULT_MOMENTUM_PROFILE,
    initialMode = VEHICLE_MODES.GROUND,
    initialPose = {},
    onSound = null,
    onEffect = null,
    onNote = null,
  } = {}) {
    this.events = new Events();
    if (onSound) this.events.on('sound', onSound);
    if (onEffect) this.events.on('effect', onEffect);
    if (onNote) this.events.on('note', onNote);

    this.surface = { ...defaultSurface(), ...surface };
    this.waterLevel = waterLevel;
    this.waterline = waterline;

    this.seq = new ModeSequence(initialMode);
    this.ground = new GroundDrive({ wheelbase, momentumProfile });
    this.hydro = new HydroHull({ waterLevel: waterLevel + 0.049 });
    this.aero = new AeroWing();
    this.propulsion = new PropulsionSystem();
    this.slipstream = new SlipstreamSampler();
    this.overdrive = new OverdriveState();
    this.surge = new SurgeTransition();
    this.undertow = new UndertowTrail({ waterLevel: waterLevel + 0.223 });
    this.frame = createVehicleFrame();

    this.pose = {
      x: initialPose.x ?? 0,
      y: initialPose.y ?? 0,
      z: initialPose.z ?? 0,
      yaw: initialPose.yaw ?? 0,
      vx: 0,
      vy: 0,
      vz: 0,
      turn: 0,
    };

    this.state = {
      mode: initialMode,
      desired: initialMode,
      speed: 0,
      yawRate: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      power: 0,
      brake: 0,
      boost: false,
      time: 0,
      spin: 0,
      travel: 0,
      plant: initialMode === VEHICLE_MODES.GROUND ? 1 : 0,
      water: this.seq.water,
      air: this.seq.air,
      height: 0,
      onSea: false,
      vertical: 0,
      hit: 0,
    };

    this.turnInput = 0;
    this.velocityYaw = this.pose.yaw;
    this.landing = null;
    this.flare = null;
    this.settleTime = 1;
    this.shoreTimer = 0;
    this.impactCooldown = 0;
    this._wasBoost = false;
    this._syncFrame();
  }

  on(event, listener) {
    return this.events.on(event, listener);
  }

  _emitSound(name, payload = {}) {
    this.events.emit('sound', { name, ...payload });
  }

  _emitEffect(name, payload = {}) {
    this.events.emit('effect', { name, ...payload });
  }

  _emitNote(code) {
    this.events.emit('note', { code });
  }

  _syncFrame() {
    updateFrameFromPose(this.frame, {
      x: this.pose.x,
      y: this.pose.y,
      z: this.pose.z,
      yaw: this.pose.yaw,
      pitch: this.state.pitch,
      roll: this.state.roll,
      water: this.state.water,
      air: this.state.air,
    });
  }

  reset(pose = {}, mode = VEHICLE_MODES.GROUND) {
    this.seq.reset(mode);
    this.ground.reset();
    this.hydro.clear();
    this.aero.reset(pose.y ?? 0);
    this.slipstream.clear();
    this.overdrive.reset();
    this.undertow.clear();

    this.pose = {
      x: pose.x ?? 0,
      y: pose.y ?? 0,
      z: pose.z ?? 0,
      yaw: pose.yaw ?? 0,
      vx: 0,
      vy: 0,
      vz: 0,
      turn: 0,
    };
    const onSea = this.surface.isWater(this.pose.x, this.pose.z);
    const ground = this.surface.sampleHeight(this.pose.x, this.pose.z, this.pose.y);
    Object.assign(this.state, {
      mode,
      desired: mode,
      speed: 0,
      yawRate: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      power: 0,
      brake: 0,
      boost: false,
      time: 0,
      spin: 0,
      travel: 0,
      plant: mode === VEHICLE_MODES.GROUND ? 1 : 0,
      water: this.seq.water,
      air: this.seq.air,
      height: Math.max(0, this.pose.y - ground),
      onSea,
      vertical: 0,
      hit: 0,
    });
    this.turnInput = 0;
    this.velocityYaw = this.pose.yaw;
    this.landing = null;
    this.flare = null;
    this.settleTime = 1;
    this.shoreTimer = 0;
    this.impactCooldown = 0;
    this._wasBoost = false;
    this._syncFrame();
  }

  _shift(targetMode) {
    this.state.desired = targetMode;
    if (!this.seq.select(targetMode)) return false;
    this.settleTime = 0;
    this.aero.scanWait = 0;
    if (targetMode !== VEHICLE_MODES.AIR && this.seq.air > 0.001) {
      const sea = this.surface.isWater(this.pose.x, this.pose.z);
      const base = this.surface.sampleHeight(this.pose.x, this.pose.z, this.pose.y) + (sea ? -this.waterline : 0);
      this.flare = flarePath(this.pose.y - base, this.state.vertical, this.seq.duration);
    } else {
      this.flare = null;
    }
    this._emitSound('modeShift', { from: this.seq.source, to: targetMode });
    this._emitEffect('modeShift', { from: this.seq.source, to: targetMode });
    return true;
  }

  _holdAltitude(code = null) {
    this.landing = null;
    this.aero.downTime = 0;
    this.aero.blockedTime = 0;
    this.state.desired = VEHICLE_MODES.AIR;
    const ground = this.surface.sampleHeight(this.pose.x, this.pose.z, this.pose.y);
    this.aero.aimHigh = Math.max(this.pose.y, ground + this.aero.safeClearance);
    this.state.vertical = Math.max(0, this.state.vertical);
    if (code) this._emitNote(code);
  }

  requestMode(mode) {
    if (mode < 0 || mode > 2) return false;
    if (mode === VEHICLE_MODES.AIR) {
      this.landing = null;
      this.aero.downTime = 0;
      this.aero.blockedTime = 0;
      const ground = this.surface.sampleHeight(this.pose.x, this.pose.z, this.pose.y);
      const bump = this.seq.target === VEHICLE_MODES.AIR ? 2.86 : this.aero.takeoffClearance;
      this.aero.aimHigh = Math.min(this.aero.maxAltitude, Math.max(this.pose.y, ground) + bump);
      return this._shift(VEHICLE_MODES.AIR);
    }
    if (this.seq.target === VEHICLE_MODES.AIR && this.seq.air > 0.025) {
      this.landing = mode;
      this.aero.blockedTime = 0;
      this.aero.scanWait = 0;
      this.state.desired = this.surface.isWater(this.pose.x, this.pose.z) ? VEHICLE_MODES.WATER : mode;
      return true;
    }
    let next = mode;
    if (next === VEHICLE_MODES.GROUND && this.surface.isWater(this.pose.x, this.pose.z)) {
      this._emitNote('waterRequiresWatercraft');
      next = VEHICLE_MODES.WATER;
    }
    this.landing = null;
    return this._shift(next);
  }

  step(dt, input = {}) {
    if (!(dt > 0 && Number.isFinite(dt))) return this.getState();

    const s = this.seq;
    const st = this.state;
    const p = this.pose;
    const x0 = p.x;
    const y0 = p.y;
    const z0 = p.z;
    const v0 = st.speed;
    const prevYaw = p.yaw;

    st.time += dt;
    this.impactCooldown = Math.max(0, this.impactCooldown - dt);
    const wasWater = this.surface.isWater(p.x, p.z);

    if (this.landing !== null && input.ascend) this._holdAltitude();

    const rawTurn = -(input.side || 0);
    this.turnInput = lerp(this.turnInput, rawTurn, damp(rawTurn ? 7.33 : 10.49, dt));

    const drive = this.ground.step({
      speed: v0,
      dt,
      seq: s,
      desiredMode: st.desired,
      onWater: wasWater,
      input,
      turnInput: this.turnInput,
      pendingLanding: this.landing !== null,
      settleTime: this.settleTime,
    });

    st.speed = drive.speed;
    st.yawRate = drive.yawRate;
    st.steer = drive.steerAngle;
    st.boost = drive.boosting;
    st.power = lerp(st.power, drive.boosting ? 1 : drive.throttle * 0.62, damp(5.9, dt));
    st.brake = lerp(st.brake, drive.braking ? 1 : 0, damp(8, dt));

    if (drive.boosting && !this._wasBoost) {
      this.overdrive.triggerPulse();
      this._emitSound('boostStart');
    }
    this._wasBoost = drive.boosting;

    const v = st.speed;
    const m = Math.abs(v);
    const yaw = wrap(p.yaw + st.yawRate * dt);
    this.velocityYaw = m < 0.3 ? yaw : mixAngle(this.velocityYaw, yaw, damp(lerp(23, 6.97, s.water + s.air), dt));

    let x = p.x + Math.sin(this.velocityYaw) * v * dt;
    let z = p.z + Math.cos(this.velocityYaw) * v * dt;
    if (this.surface.bounds) {
      const b = this.surface.bounds;
      x = clamp(x, b.minX, b.maxX);
      z = clamp(z, b.minZ, b.maxZ);
    }

    const sea = this.surface.isWater(x, z);
    const ground = this.surface.sampleHeight(x, z, p.y);
    let isAir = s.target === VEHICLE_MODES.AIR;

    this.shoreTimer = Math.max(0, this.shoreTimer - dt);
    if (sea || isAir) this.shoreTimer = 0;
    if (sea !== wasWater && !isAir) {
      this.settleTime = 0;
      if (s.target === VEHICLE_MODES.GROUND) {
        this._shift(VEHICLE_MODES.WATER);
        this._emitSound('waterEnter');
      } else if (wasWater && ground <= this.waterLevel + 1.16) {
        this.shoreTimer = 0.39;
      }
    }

    const probeApproach = this.surface.probeApproach;
    if (isAir) {
      if (input.ascend) {
        st.desired = VEHICLE_MODES.AIR;
        this.aero.aimHigh = Math.max(this.aero.aimHigh, p.y) + dt * (drive.boosting ? 29 : 17.7);
      }
      if (input.descend && !input.ascend && this.landing === null) {
        this.aero.aimHigh = Math.min(this.aero.aimHigh, p.y) - dt * (drive.boosting ? 31 : 18.9);
        this.aero.downTime += dt;
        if (this.aero.downTime > 0.27 && y0 - ground <= this.aero.descentThreshold && s.air > 0.51) {
          this.landing = sea ? VEHICLE_MODES.WATER : VEHICLE_MODES.GROUND;
        }
      } else {
        this.aero.downTime = 0;
      }
      if (this.landing !== null) {
        st.desired = sea ? VEHICLE_MODES.WATER : this.landing;
        const clearance = p.y - ground;
        if (clearance > 13.5) {
          this.aero.aimHigh = ground + 4.17;
        } else {
          const blocked = probeApproach ? probeApproach({ x, z, y: p.y, yaw: this.velocityYaw, speed: v, yawRate: st.yawRate, seq: s, flare: this.flare }) : 0;
          if (blocked > 0) {
            this.aero.blockedTime += dt;
            this.aero.aimHigh = ground + blocked;
            if (this.aero.blockedTime > 1.4 && m < 0.7) this._holdAltitude('landingBlocked');
          } else {
            this.aero.blockedTime = 0;
            this.aero.aimHigh = ground + 4.17;
            if (clearance <= this.aero.descentThreshold) {
              const target = sea ? VEHICLE_MODES.WATER : this.landing;
              this.landing = null;
              this.aero.downTime = 0;
              this._shift(target);
            }
          }
        }
      }
    } else if (this.flare && s.air > 0.18 && probeApproach) {
      const blocked = probeApproach({ x, z, y: p.y, yaw: this.velocityYaw, speed: v, yawRate: st.yawRate, seq: s, flare: this.flare });
      if (blocked > 0) {
        const target = s.target;
        this._shift(VEHICLE_MODES.AIR);
        this.landing = target;
        this.aero.aimHigh = ground + blocked;
      }
    }

    isAir = s.target === VEHICLE_MODES.AIR;
    if (s.advance(dt)) this._emitSound('modeLock', { mode: s.target });
    if (s.locked) this.settleTime += dt;

    let y = p.y;
    if (isAir) {
      const alt = this.aero.stepAltitude({
        y: p.y,
        ground,
        dt,
        input,
        boost: drive.boosting,
        landing: this.landing,
        sea,
        airBlend: s.air,
        vertical: st.vertical,
      });
      y = alt.y;
      st.vertical = alt.vertical;
    } else {
      const base = ground + (sea ? -this.waterline : 0);
      const floatOff = sea
        ? this.hydro.sampleBuoyancyWave(st.time, x, z)
        : (0.153 + 0.017 * Math.cos(2.69 * st.time));
      let desired = base + floatOff * s.water + (this.flare ? this.flare(s.t) : 2.97 * s.air + s.raise + 0.019 * s.click);
      if (s.locked) this.flare = null;
      if (!this.flare && sea && s.water > 0.2 && ground <= this.waterLevel + 0.06) {
        desired = this.ground.skimShore({
          x,
          z,
          y: desired,
          speed: v,
          velocityYaw: this.velocityYaw,
          waterLevel: this.waterLevel,
          isWater: this.surface.isWater,
          sampleHeight: this.surface.sampleHeight,
        });
      }
      if (this.shoreTimer > 0 && !this.flare) {
        desired += Math.max(0, 0.51 - floatOff * s.water) * soft(0, 0.39, this.shoreTimer);
      }
      const follow = s.locked && s.target === VEHICLE_MODES.GROUND
        ? 0.224
        : this.flare
          ? dt * Math.max(10, Math.abs(st.vertical))
          : s.air > 0.02
            ? dt * 7.2
            : this.shoreTimer > 0 || (sea && desired > base + 0.055)
              ? dt * 8.6
              : dt * 4.7;
      y = stepTo(y0, desired, follow);
      st.vertical = (y - y0) / dt;
    }

    let hit = null;
    if (this.surface.resolveCollision) {
      hit = this.surface.resolveCollision({ x, y, z, yaw, fromX: x0, fromY: y0, fromZ: z0, seq: s, roll: st.roll, dt });
      if (hit) {
        x = hit.x;
        y = hit.y;
        z = hit.z;
        if (hit.above || hit.below) {
          st.vertical = 0;
          this.aero.aimHigh = y;
          if (this.landing !== null) this._holdAltitude('landingBlocked');
          if (hit.below && !isAir) {
            this._shift(VEHICLE_MODES.AIR);
            this.aero.aimHigh = y + 2.21;
          }
        }
        if (hit.collision) {
          const along = ((x - x0) * Math.sin(yaw) + (z - z0) * Math.cos(yaw)) / dt;
          st.speed = clamp(along, Math.min(0, v), Math.max(0, v)) * 0.92;
          if (!this.impactCooldown && Math.abs(v - st.speed) > 3.6) {
            this._emitSound('impact', { deltaV: Math.abs(v - st.speed) });
            this.impactCooldown = 0.55;
            st.hit = 1;
          }
        }
      }
    }

    st.hit *= Math.exp(-9.3 * dt);
    Object.assign(p, {
      x,
      y,
      z,
      yaw,
      vx: (x - x0) / dt,
      vy: (y - y0) / dt,
      vz: (z - z0) / dt,
      turn: wrap(yaw - prevYaw) / dt,
    });
    st.height = Math.max(0, p.y - this.surface.sampleHeight(p.x, p.z, p.y));
    st.onSea = this.surface.isWater(p.x, p.z);

    const grade = st.onSea || isAir ? { bank: 0, pitch: 0 } : this.surface.sampleTilt(p.x, p.z, p.yaw, p.y);
    const { targetRoll, targetPitch } = computeLeanAndPitch({
      speed: st.speed,
      prevSpeed: v0,
      dt,
      yawRate: st.yawRate,
      turnInput: this.turnInput,
      vertical: st.vertical,
      hit: st.hit,
      time: st.time,
      seq: s,
      grade,
      plant: st.plant,
    });
    st.roll = lerp(st.roll, targetRoll, damp(8.39, dt));
    st.pitch = lerp(st.pitch, targetPitch, damp(9, dt));
    st.plant = lerp(st.plant, s.target === VEHICLE_MODES.GROUND ? 1 - soft(0.052, 1.24, Math.abs(st.speed)) : 0, damp(16, dt));
    st.water = s.water;
    st.air = s.air;
    st.mode = s.target;

    const driveLoad = Math.min(1, Math.abs(st.speed) / 32);
    st.spin += dt * (4.6 + driveLoad * 7.38) * s.air;
    st.travel += st.speed * dt * s.road;

    this._syncFrame();
    this.propulsion.update({ air: s.air, water: s.water, power: st.power, time: st.time });
    this.overdrive.step(dt, { boosting: st.boost, speed: st.speed, power: st.power });
    this.slipstream.append(this.frame, st, dt);
    this.undertow.step(this.frame, st, dt);
    const hydroCue = this.hydro.step(dt, this.frame, st, s);
    if (hydroCue) {
      this._emitSound(hydroCue);
      this._emitEffect(hydroCue, { onSea: st.onSea, speed: st.speed });
    }

    return this.getState();
  }

  /**
   * Neutral emitter descriptor compatible with @arcforge2/audio consumers.
   */
  getAudioEmitterState() {
    const st = this.state;
    return {
      kind: 'tri-mode-vehicle',
      mode: MODE_LABELS[st.mode] || 'ground',
      position: { x: this.pose.x, y: this.pose.y, z: this.pose.z },
      velocity: { x: this.pose.vx, y: this.pose.vy, z: this.pose.vz },
      speed: Math.abs(st.speed),
      signedSpeed: st.speed,
      power: st.power,
      brake: st.brake,
      boost: st.boost,
      waterBlend: st.water,
      airBlend: st.air,
      onWater: st.onSea,
      altitude: st.height,
      transitionProgress: this.seq.t,
    };
  }

  /**
   * Pure data snapshot for external VFX consumers (zero coupling to @arcforge2/vfx).
   */
  getFxSnapshot() {
    const st = this.state;
    const burn = this.overdrive.burn;
    return {
      mode: MODE_LABELS[st.mode] || 'ground',
      nozzles: this.propulsion.nozzles,
      exhaustIntensity: this.propulsion.getExhaustIntensity(st),
      articulation: this.aero.articulation(st.air, st.water),
      hydro: this.hydro.sampleEffects(this.frame, st, st.time, burn),
      slipstream: this.slipstream.sampleAll(this.frame, st, { time: st.time, burn }),
      overdrive: this.overdrive.sampleShockFront(this.frame, st, st.time),
      surge: this.surge.sample(this.frame, st, this.seq, { burn, time: st.time }),
      undertow: this.undertow.sampleRibbons(this.frame, st, { burn, time: st.time }),
    };
  }

  getState() {
    return {
      pose: { ...this.pose },
      state: { ...this.state },
      modeLabel: MODE_LABELS[this.state.mode] || 'ground',
      transition: { source: this.seq.source, target: this.seq.target, t: this.seq.t, locked: this.seq.locked },
    };
  }

  dispose() {
    this.events.clear();
    this.ground.dispose();
    this.hydro.dispose();
    this.aero.dispose();
    this.propulsion.dispose();
    this.slipstream.dispose();
    this.overdrive.dispose();
    this.surge.dispose();
    this.undertow.dispose();
    this.landing = null;
    this.flare = null;
  }
}

export const createTriModeVehicle = (opts) => new TriModeVehicle(opts);
