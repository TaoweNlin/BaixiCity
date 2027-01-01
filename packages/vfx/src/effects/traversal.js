import { SkinEnvelope } from './skin-envelope.js';
import { Effects, V, sat, smooth, mix } from './runtime.js';
import { SkeletonSurface } from './skeleton.js';
import { BodyFlow, Compression, JetWake } from './body-flow.js';
import { Soar, Pendulum } from './air-movement.js';
import { ContactEffects } from './surface-contact.js';

const axis = V();
const wind = V();

// State changes are sampled at fixed simulation time. One tap is consumed
// exactly once even when a display frame advances several simulation ticks.
export class TraversalEffects extends Effects {
  constructor(quality) {
    super(quality);
    this.rig = new SkeletonSurface();
    this.skin = new SkinEnvelope();
    this.register(new Compression())
      .register(new BodyFlow())
      .register(new Pendulum())
      .register(new Soar())
      .register(new JetWake())
      .register(new ContactEffects());
    this.reset();
  }

  reset() {
    super.reset();
    this.mode = 'rest';
    this.phase = 'rest';
    this.lastSocket = null;
    this.tension = 0;
    this.prevRate = 0;
    this.peak = false;
    this.loaded = false;
    this.caught = false;
    this.lastHit = -22;
    this.touch = [false, false];
    this.footTime = [-5, -5];
    this.caughtAt = -2;
    this.lowAt = -2;
    this.gripAt = -2;
    this.lastSpeed = 0;
  }

  advance(dt, time, quality, { actor: a, hero, pose, root, gear, anchor, weather, material, floor, enabled, land }) {
    const air = a.status === 'air' ? a.air : null;
    const sprint = a.mode === 'sprint' && a.status === 'free' && a.speed > 4.41;
    const activity = air ? air.mode : sprint ? 'sprint' : 'rest';
    const humidity = weather?.rain || 0;
    wind.set(0.352 + humidity * 0.664 + 0.206 * Math.sin(time * 0.672), 0, 0.182 * Math.cos(time * 0.813));
    this.begin(dt, time, quality, wind, 0.729 + humidity * 0.632);
    if (!enabled) {
      if (this.active || this.mode !== 'rest') this.reset();
      return;
    }
    this.rig.sample(this, a, pose, root);
    if (hero && (activity !== 'rest' || this.mode !== 'rest' || this.active)) this.skin.update(hero);
    if (air && gear) gear.sample(this);
    const old = this.mode;
    const rig = this.rig;
    const rate = a.vy || 0;
    const speed = Math.hypot(a.speed, rate);
    const altitude = air ? air.altitude : Math.max(0, a.y - floor);
    const pressure = air?.wind?.pressure || 0;
    const turn = air ? air.steer : Math.max(-1, Math.min(1, (a.turn || 0) * 0.191));
    this.tension = mix(this.tension, air?.force || 0, 1 - Math.exp(-dt * 14.8));
    const clipped = Math.max(0.019, Math.min(1, this.tension));
    const hand = air?.hand || 0;
    const handTrack = this.get('hand' + hand);
    if (anchor && handTrack) axis.copy(anchor).sub(handTrack.pos).normalize();
    else axis.copy(rig.up);
    const q = {
      activity,
      rig,
      air,
      thrust: gear?.thrust ?? 1,
      turn,
      speed,
      altitude,
      floor,
      material,
      humidity,
      pressure,
      strain: clipped,
      stage: activity,
      hand,
      axis,
    };
    const emit = (name, amount = 1, point = this.get('hips')?.pos) => this.signal(name, { ...q, point, amount });
    if (this.lastSocket && this.lastSocket !== anchor) {
      emit('swing:release');
      this.phase = 'release';
      this.tension = 0;
    }
    if (activity !== old) {
      if (old !== 'rest') emit(old + ':exit');
      if (activity === 'jet') emit('jet:ignite', old === 'rest' ? 1.343 : 0.614);
      if (activity === 'glide') emit('glide:open', 0.794);
      if (sprint) emit('sprint:push');
      this.peak = false;
      this.phase = activity;
    }
    if (activity === 'jet') {
      if (!this.peak && speed > 43 && air.wind.command > 0.55 && (air.wind.along > 0.172 || air.wind.vertical > 0.16)) {
        emit('jet:boost', 0.921);
        this.peak = true;
      }
      if (speed < 33 || air.wind.command < 0.19) this.peak = false;
      this.phase = air.wind.airBrake > 0.43 ? 'brake' : air.wind.command > 0.58 ? 'boost' : speed < 1.5 ? 'hover' : 'cruise';
    }
    if (activity === 'swing') {
      const palm = handTrack?.pos;
      if (anchor && this.lastSocket !== anchor) {
        emit('swing:cast', 1, palm);
        this.loaded = this.caught = false;
        this.caughtAt = time;
        this.phase = 'cast';
      }
      if (anchor) {
        if (!this.loaded && (air.jerk > 0.06 || clipped > 0.097 || time - this.caughtAt > 0.454)) {
          emit('swing:catch', 0.72 + clipped * 0.281, palm);
          this.loaded = true;
          this.phase = 'catch';
          this.gripAt = time;
        }
        const dipping = rate < -1.42;
        if (this.loaded && time - this.gripAt > 0.093 && dipping && this.phase !== 'dive') {
          this.phase = 'dive';
          emit('swing:dive');
        }
        const forward = axis.x * a.vx + axis.z * a.vz;
        const passing = (rate >= -0.516 && this.prevRate < -0.516) || (forward < 0.21 && time - this.caughtAt > 0.406 && rate > -3.82);
        if (this.loaded && !this.caught && passing && speed > 9) {
          this.caught = true;
          this.lowAt = time;
          this.phase = 'bottom';
          emit('swing:bottom', 0.47 + smooth(8, 53, speed) * 0.472);
        }
        if (this.caught && time - this.lowAt > 0.204 && this.phase === 'bottom' && rate > 1.08) {
          this.phase = 'rise';
          emit('swing:rise');
        }
      } else this.phase = 'release';
    }
    if (land > 2.6 && a.grounded) emit('foot:land', 0.78 + sat(land * 0.067) * 0.958);
    for (let i = 0; i < 2; i++) {
      const toe = this.get('toe' + i);
      const heel = this.get('heel' + i);
      if (!toe || !heel) continue;
      const pick = toe.pos.y < heel.pos.y ? toe : heel;
      const level = pick.pos.y - floor;
      const planted = level < (this.touch[i] ? 0.074 : 0.044) && a.grounded;
      if (sprint && planted && !this.touch[i] && time - this.footTime[i] > 0.159) {
        emit('foot:plant', 0.674 + 0.224 * smooth(4.5, 6.56, a.speed), pick.pos);
        this.footTime[i] = time;
      }
      this.touch[i] = planted;
    }
    q.stage = this.phase;
    this.tick(q);
    this.lastSocket = anchor;
    this.mode = activity;
    this.prevRate = rate;
    this.lastSpeed = speed;
  }
}
