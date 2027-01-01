import {
  FORCE_FIELD_KINDS,
  PARTICLE_TYPES,
  PARTICLE_TYPE_NAMES,
  VFX_TRACK_KINDS,
  evaluateCurve,
  normalizeEmitterConfig,
  normalizeForceFieldConfig,
  normalizeTrailConfig,
  normalizeVfxTimelineTrack,
  sampleForceField,
  sampleTimelineTrack,
  validateVfxDescriptor,
} from '@arcforge2/vfx';
import { clamp, lerp } from '@arcforge2/core';

export const VFX_CAPABILITIES = Object.freeze({
  particleTypes: PARTICLE_TYPE_NAMES,
  particleTypeCount: PARTICLE_TYPE_NAMES.length,
  slashTrails: 'implemented',
  forceFields: FORCE_FIELD_KINDS,
  timelineTracks: VFX_TRACK_KINDS,
  boneSockets: 'implemented',
  materialParamTracks: 'implemented',
  eventTriggers: 'implemented',
  refractionSlot: 'partial',
  grabPassRefraction: 'future-plan',
  grabPassRefractionNote: 'Full grab-pass/depth screen-space refraction VFX authoring node is planned (future-plan); refractionSlots currently emit heat-distortion slot metadata only.',
});

/**
 * Resolve a socket binding against an optional bone-world-transform dictionary.
 * @param {object|undefined} socket
 * @param {Record<string, { position?: number[], rotation?: number[] }>} [bones]
 */
export function resolveSocketBinding(socket, bones = null) {
  if (!socket) {
    return { bone: null, worldPosition: [0, 0, 0], followRotation: false, followMode: 'world-spawn' };
  }
  const offset = Array.isArray(socket.offset) ? socket.offset : [0, 0, 0];
  const boneTransform = bones && socket.bone ? bones[socket.bone] : null;
  const basePos = Array.isArray(boneTransform?.position) ? boneTransform.position : [0, 0, 0];
  return {
    bone: socket.bone,
    worldPosition: [
      basePos[0] + (Number(offset[0]) || 0),
      basePos[1] + (Number(offset[1]) || 0),
      basePos[2] + (Number(offset[2]) || 0),
    ],
    followRotation: Boolean(socket.followRotation),
    followMode: socket.followMode ?? (socket.followRotation ? 'rigid' : 'position-only'),
    attached: Boolean(boneTransform),
  };
}

/**
 * Sample an emitter descriptor at a given local time (seconds).
 */
export function sampleEmitterAt(rawEmitter, time = 0, opts = {}) {
  const emitter = normalizeEmitterConfig(rawEmitter);
  const t = Math.max(0, Number(time) || 0);
  const sizeScale = emitter.sizeCurve ? evaluateCurve(emitter.sizeCurve, t, 1) : 1;
  const alphaScale = emitter.alphaCurve ? evaluateCurve(emitter.alphaCurve, t, emitter.alpha) : emitter.alpha;
  const emittedByRate = emitter.rate * t;
  const totalEmitted = Math.floor(emitter.burst + emittedByRate);
  return {
    id: emitter.id,
    kind: emitter.kind,
    kindName: PARTICLE_TYPE_NAMES[emitter.kind] ?? 'spark',
    time: t,
    totalEmitted,
    activeRate: emitter.rate,
    sizeRange: [emitter.size[0] * sizeScale, emitter.size[1] * sizeScale],
    sizeScale,
    alpha: clamp(alphaScale, 0, 1),
    color: emitter.color,
    socket: resolveSocketBinding(emitter.socket, opts.bones ?? null),
  };
}

/**
 * Sample an analytical dual-layer slash trail descriptor at time (seconds).
 */
export function sampleTrailAt(rawTrail, time = 0, opts = {}) {
  const trail = normalizeTrailConfig(rawTrail);
  const t = Math.max(0, Number(time) || 0);
  const totalWindow = trail.duration + trail.release;
  const active = t >= 0 && t <= totalWindow;
  const headU = trail.duration > 0 ? clamp(t / trail.duration, 0, 1) : 1;
  const tailU = trail.duration > 0 ? clamp((t - trail.tailLag) / trail.duration, 0, 1) : 1;
  const headDeg = lerp(trail.fromDeg, trail.toDeg, headU);
  const tailDeg = lerp(trail.fromDeg, trail.toDeg, tailU);
  const releaseFade = t <= trail.duration
    ? 1
    : trail.release > 0
      ? clamp(1 - (t - trail.duration) / trail.release, 0, 1)
      : 0;
  return {
    id: trail.id,
    time: t,
    active,
    headU,
    tailU,
    headDeg,
    tailDeg,
    arcSpanDeg: Math.abs(headDeg - tailDeg),
    radius: trail.radius,
    width: trail.width,
    opacity: releaseFade,
    motes: trail.motes,
    refraction: trail.refraction,
    refractionStatus: trail.refraction > 0 ? 'slot-metadata-only (grab-pass future-plan)' : 'disabled',
    socket: resolveSocketBinding(trail.socket, opts.bones ?? null),
  };
}

/**
 * Sample an entire VFX bundle at `time`, returning emitters, trails, force-field accelerations,
 * timeline track states, animated material parameters, triggered events, and refraction slot status.
 */
export function sampleBundleAt(bundle, time = 0, opts = {}) {
  const t = Math.max(0, Number(time) || 0);
  const point = Array.isArray(opts.point) && opts.point.length === 3 ? opts.point : [0, 1, 0];
  const velocity = Array.isArray(opts.velocity) && opts.velocity.length === 3 ? opts.velocity : [0, 0, 0];
  const bones = opts.bones ?? null;

  const emitters = (bundle.emitters ?? []).map((e) => sampleEmitterAt(e, t, { bones }));
  const trails = (bundle.trails ?? []).map((tr) => sampleTrailAt(tr, t, { bones }));

  const forceFields = [];
  const netAcceleration = [0, 0, 0];
  for (const rawField of bundle.forceFields ?? []) {
    const field = normalizeForceFieldConfig(rawField);
    const out = [0, 0, 0];
    sampleForceField(field, point, t, out, velocity);
    netAcceleration[0] += out[0];
    netAcceleration[1] += out[1];
    netAcceleration[2] += out[2];
    forceFields.push({
      id: field.id,
      kind: field.kind,
      enabled: field.enabled,
      acceleration: out,
    });
  }

  const timelines = [];
  const firedEvents = [];
  for (const rawTrack of bundle.timelines ?? []) {
    const track = normalizeVfxTimelineTrack(rawTrack);
    const sample = sampleTimelineTrack(track, t);
    timelines.push({
      id: track.id,
      kind: track.kind,
      targetId: track.targetId ?? null,
      ...sample,
    });
    if (track.kind === 'event') {
      for (const clip of sample.activeClips) {
        firedEvents.push({
          trackId: track.id,
          clipId: clip.id,
          payload: clip.payload,
          u: clip.u,
        });
      }
    }
  }

  const materialParams = (bundle.materialParamTracks ?? []).map((track) => ({
    id: track.id,
    materialSlot: track.materialSlot,
    param: track.param,
    value: evaluateCurve(track.keyframes, t, 0),
  }));

  const socketBindings = (bundle.socketBindings ?? []).map((binding) => ({
    id: binding.id,
    targetId: binding.targetId,
    targetKind: binding.targetKind,
    ...resolveSocketBinding(binding, bones),
  }));

  const refractionSlots = (bundle.refractionSlots ?? []).map((slot) => ({
    id: slot.id,
    strength: slot.strength,
    radius: slot.radius,
    ior: slot.ior ?? 1.33,
    mode: slot.mode ?? 'heat-distortion-slot',
    capability: slot.mode === 'grab-pass-future-plan' ? 'future-plan' : 'heat-distortion-slot',
    enabled: slot.enabled !== false,
  }));

  return {
    bundleId: bundle.id,
    time: t,
    probePoint: point,
    emitters,
    trails,
    forceFields,
    netAcceleration,
    timelines,
    materialParams,
    socketBindings,
    refractionSlots,
    firedEvents,
  };
}

/**
 * Validate semantic cross-references and runtime descriptor constraints on a VFX bundle.
 */
export function validateVfxBundleSemantics(bundle) {
  const errors = [];
  const warnings = [];
  const err = (code, path, message) => errors.push({ code, path, message, severity: 'error' });
  const warn = (code, path, message) => warnings.push({ code, path, message, severity: 'warning' });

  const emitterIds = new Set();
  (bundle.emitters ?? []).forEach((e, i) => {
    const res = validateVfxDescriptor('emitter', e);
    for (const d of res.errors) err(d.code, `$.emitters[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    for (const d of res.warnings) warn(d.code, `$.emitters[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    if (emitterIds.has(e.id)) err('DUPLICATE_ID', `$.emitters[${i}].id`, `Duplicate emitter id "${e.id}".`);
    emitterIds.add(e.id);
  });

  const trailIds = new Set();
  (bundle.trails ?? []).forEach((tr, i) => {
    const res = validateVfxDescriptor('trail', tr);
    for (const d of res.errors) err(d.code, `$.trails[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    for (const d of res.warnings) warn(d.code, `$.trails[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    if (trailIds.has(tr.id)) err('DUPLICATE_ID', `$.trails[${i}].id`, `Duplicate trail id "${tr.id}".`);
    trailIds.add(tr.id);
  });

  const forceIds = new Set();
  (bundle.forceFields ?? []).forEach((f, i) => {
    const res = validateVfxDescriptor('forceField', f);
    for (const d of res.errors) err(d.code, `$.forceFields[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    if (forceIds.has(f.id)) err('DUPLICATE_ID', `$.forceFields[${i}].id`, `Duplicate forceField id "${f.id}".`);
    forceIds.add(f.id);
  });

  const timelineIds = new Set();
  (bundle.timelines ?? []).forEach((tl, i) => {
    const res = validateVfxDescriptor('timeline', tl);
    for (const d of res.errors) err(d.code, `$.timelines[${i}].${d.path.replace(/^\$\.?/, '')}`, d.message);
    if (timelineIds.has(tl.id)) err('DUPLICATE_ID', `$.timelines[${i}].id`, `Duplicate timeline id "${tl.id}".`);
    timelineIds.add(tl.id);
    if (tl.targetId) {
      const targetExists =
        (tl.kind === 'emitter' && emitterIds.has(tl.targetId)) ||
        (tl.kind === 'trail' && trailIds.has(tl.targetId)) ||
        (tl.kind === 'forceField' && forceIds.has(tl.targetId)) ||
        tl.kind === 'paramCurve' ||
        tl.kind === 'event';
      if (!targetExists) {
        err('DANGLING_TARGET', `$.timelines[${i}].targetId`, `Timeline "${tl.id}" references missing ${tl.kind} "${tl.targetId}".`);
      }
    }
  });

  (bundle.eventTriggers ?? []).forEach((trig, i) => {
    if (!timelineIds.has(trig.timelineId)) {
      err('DANGLING_TIMELINE', `$.eventTriggers[${i}].timelineId`, `Event trigger "${trig.id}" references missing timeline "${trig.timelineId}".`);
    }
  });

  (bundle.refractionSlots ?? []).forEach((slot, i) => {
    if (slot.mode === 'grab-pass-future-plan') {
      warn(
        'FUTURE_PLAN_FEATURE',
        `$.refractionSlots[${i}].mode`,
        `Refraction slot "${slot.id}" targets full grab-pass refraction which is marked future-plan; only metadata & heat-distortion slot binding is active.`,
      );
    }
  });

  return { ok: errors.length === 0, errors, warnings };
}

export { PARTICLE_TYPES, PARTICLE_TYPE_NAMES, FORCE_FIELD_KINDS, VFX_TRACK_KINDS };
