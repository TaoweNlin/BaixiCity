/**
 * Parameterized planar water reflection controller.
 * Reads WaterPlaneSpec entries from WorldDataProvider.getWaterPlanes() — zero
 * hardcoded estuary or city coordinates. Tracks allocations in ResourceTracker
 * and supports device.lost recovery via restore().
 */

import * as T from 'three';
import { frameFloats, upload, passColor, passDepth } from '@arcforge2/gpu';
import { extractFrustumPlanes } from '@arcforge2/render-graph';
import { reverseView } from './rear.js';

const clip = new T.Box3();
const tmp = new T.Matrix4();
const eye = new T.Vector3();
const inv = new T.Matrix4();
const viewMat = new T.Matrix4();
const projMat = new T.Matrix4();
const clamp = (a, lo, hi) => Math.min(hi, Math.max(lo, a));

/**
 * Compute adaptive planar reflection fade radius from camera altitude and projection scale.
 * @param {number} minimum
 * @param {number} altitude
 * @param {number} projection - proj.elements[5]
 * @returns {[number, number]} [radius, fadeWidth]
 */
export function waterSpan(minimum, altitude, projection) {
  const scale = clamp(projection * 0.769, 0.717, 2.32);
  const radius = Math.max(minimum, Math.min(5100, 48 + altitude * 17.5 * scale));
  return [radius, Math.max(34, radius * 0.173)];
}

/**
 * Four unprojected viewport corners bound whether any water plane below the
 * eye line can intersect the perspective frustum (accounting for lens shift).
 */
export function seesBelow(frame) {
  const cam = frame?.cam ?? frame?.camera;
  const m = cam?.matrixWorld?.elements;
  const p = frame?.proj?.elements ?? frame?.proj;
  if (!m || !p || (cam && !cam.isPerspectiveCamera) || !p[0] || !p[5]) return true;
  const x = m[1] / p[0];
  const y = m[5] / p[5];
  const vertical = -m[9] + x * (p[8] || 0) + y * (p[9] || 0);
  return vertical - Math.abs(x) - Math.abs(y) < 0.00015;
}

function getEyeVector(frame, out) {
  const e = frame?.eye ?? frame?.cameraPosition;
  if (!e) return out.set(0, 0, 0);
  if (typeof e.x === 'number') return out.set(e.x, e.y, e.z);
  return out.set(e[0] ?? 0, e[1] ?? 0, e[2] ?? 0);
}

function toMatrix4(src, out) {
  if (!src) return out.identity();
  if (src.isMatrix4) return out.copy(src);
  if (src.elements) return out.fromArray(src.elements);
  return out.fromArray(src);
}

function distanceToBox(box, point) {
  return box.distanceToPoint(point);
}

function resolveWorldPlanes(world) {
  if (!world) return [];
  if (typeof world.getWaterPlanes === 'function') {
    return world.getWaterPlanes() || [];
  }
  if (Array.isArray(world)) return world;
  if (Array.isArray(world.waters)) return world.waters;
  return [];
}

function specToBox(spec, out) {
  if (spec?.bounds?.min && spec?.bounds?.max) {
    out.min.set(spec.bounds.min[0], spec.bounds.min[1], spec.bounds.min[2]);
    out.max.set(spec.bounds.max[0], spec.bounds.max[1], spec.bounds.max[2]);
    return { valid: true, elevation: spec.elevation ?? out.max.y };
  }
  if (spec?.geometry) {
    spec.updateWorldMatrix?.(true, false);
    if (!spec.geometry.boundingBox) spec.geometry.computeBoundingBox();
    out.copy(spec.geometry.boundingBox).applyMatrix4(spec.matrixWorld);
    return { valid: true, elevation: out.max.y };
  }
  return { valid: false, elevation: 0 };
}

/**
 * Evaluate the smoothstep ramp used by long-view estuary blending without
 * hardcoding any world coordinates.
 * @param {T.Vector3} eyePos
 * @param {import('@arcforge2/types').WaterPlaneSpec} spec
 * @param {number} padY
 */
function computeEstuaryWeight(eyePos, spec, padY = 0) {
  const b = spec.bounds;
  if (!b) return 0;
  const cx = (b.min[0] + b.max[0]) * 0.5;
  const cz = (b.min[2] + b.max[2]) * 0.5;
  const halfX = Math.max(1, (b.max[0] - b.min[0]) * 0.5);
  const halfZ = Math.max(1, (b.max[2] - b.min[2]) * 0.5);
  const fadeMargin = Math.max(32, spec.farSpan ? spec.farSpan * 0.08 : Math.min(halfX, halfZ) * 0.12);
  const elev = spec.elevation ?? b.max[1];
  const altRamp = clamp((eyePos.y - (elev + 39 + padY)) / 29, 0, 1);
  const xRamp = clamp((Math.abs(eyePos.x - cx) - Math.max(0, halfX - fadeMargin)) / fadeMargin, 0, 1);
  const zRamp = clamp((Math.abs(eyePos.z - cz) - Math.max(0, halfZ - fadeMargin)) / fadeMargin, 0, 1);
  const amount = Math.max(altRamp, xRamp, zRamp);
  return amount;
}

/**
 * Planar reflection controller shared by all horizontal water bodies at the
 * nearest visible waterline.
 */
export class WaterPlane {
  /**
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   * @param {{ resources?: import('@arcforge2/gpu').ResourceTracker | null, scope?: string }} [options]
   */
  constructor(engineOrDevice, options = {}) {
    this._scope = options.scope ?? 'water';
    this._resources = options.resources ?? engineOrDevice?.resources ?? null;
    this.device = engineOrDevice?.device ?? engineOrDevice;
    this.values = new Float32Array(frameFloats);
    this.opt = new Float32Array(4);
    this.vp = new T.Matrix4();
    this.view = new T.Matrix4();
    this.planes = new Float32Array(24);
    this.enabled = false;
    this.rear = false;
    this.w = 1;
    this.h = 1;
    this.activePlaneId = null;
    this.activeElevation = 0;
    this.activeStrength = 0;
    this._disposed = false;
    this._allocateBuffers();
  }

  _allocateBuffers() {
    this.uniform = upload(this.device, 'Water · opposite view', frameFloats * 4);
    this.params = upload(this.device, 'Water · plane and footprint', 16);
    if (this._resources) {
      this._resources.track('buffer', this.uniform, frameFloats * 4, this._scope, 'Water · opposite view');
      this._resources.track('buffer', this.params, 16, this._scope, 'Water · plane and footprint');
    }
  }

  _releaseBuffers() {
    if (this._resources) {
      if (this.uniform) this._resources.release(this.uniform);
      if (this.params) this._resources.release(this.params);
    } else {
      this.uniform?.destroy?.();
      this.params?.destroy?.();
    }
    this.uniform = null;
    this.params = null;
  }

  /**
   * Recreate GPU resources after device.lost recovery.
   * @param {GPUDevice | import('@arcforge2/gpu').EngineDevice} engineOrDevice
   */
  restore(engineOrDevice) {
    this._releaseBuffers();
    if (engineOrDevice) {
      this.device = engineOrDevice.device ?? engineOrDevice;
      if (engineOrDevice.resources) this._resources = engineOrDevice.resources;
    }
    this._disposed = false;
    this._allocateBuffers();
  }

  resize(targets, frame) {
    const quality = frame?.quality ?? 'medium';
    const ratio = quality === 'low' ? 0 : quality === 'high' ? 0.641 : 0.459;
    this.w = Math.max(1, Math.round(targets.w * ratio));
    this.h = Math.max(1, Math.round(targets.h * ratio));
    if (typeof targets.add === 'function') {
      targets.add('waterPlane', 'rgba16float', {}, this.w, this.h);
      targets.add('waterClip', 'depth32float', { sample: false }, this.w, this.h);
    }
  }

  /**
   * Compute reflected view/projection and plane uniform from WorldDataProvider water specs.
   * @param {object} frame
   * @param {import('@arcforge2/types').WorldDataProvider | ReadonlyArray<import('@arcforge2/types').WaterPlaneSpec>} world
   */
  prepare(frame, world) {
    if (this._disposed) return;
    const settings = frame?.settings ?? {};
    const debugView = frame?.debugView ?? settings.debug ?? 0;
    const quality = frame?.quality ?? 'medium';
    const allowed =
      quality !== 'low' &&
      settings.reflections !== false &&
      settings.planar !== false &&
      (!debugView || debugView === 19);
    const cam = frame?.cam ?? frame?.camera;
    const driverView = frame?.driverView ?? cam?.userData?.driverView;
    this.rear = allowed && !!driverView && settings.rear !== false;
    if (this.rear) return reverseView(this, frame, driverView);

    const waterVisible = allowed && seesBelow(frame);
    const eyePos = getEyeVector(frame, eye);
    const frustum = frame?.frustum;
    toMatrix4(frame?.proj, projMat);
    const projY = projMat.elements[5] || 1;
    const defaultFar = quality === 'high' ? 156 : 105;

    let dist = Infinity;
    let height = null;
    let strength = 0;
    let activeId = null;

    if (waterVisible) {
      const specs = resolveWorldPlanes(world);
      for (const spec of specs) {
        if (!spec || spec.visible === false) continue;
        const { valid, elevation } = specToBox(spec, clip);
        if (!valid) continue;
        const y = elevation;
        clip.min.y -= 0.076;
        clip.max.y += 0.076;
        if (y + 0.15 > eyePos.y) continue;
        if (frustum?.intersectsBox && !frustum.intersectsBox(clip)) continue;

        if (spec.isLongViewEstuary) {
          // Parameterized long-view estuary blending driven strictly by WaterPlaneSpec.
          const amount = computeEstuaryWeight(eyePos, spec);
          if (eyePos.y > y + 0.05 && amount > 0.001 && strength < 0.998) {
            const weight = amount * amount * (3 - 2 * amount);
            if (strength < weight) {
              const k = strength / weight;
              height = y + ((height ?? y) - y) * k * k * (3 - 2 * k);
              strength = weight;
              activeId = spec.id ?? activeId;
            }
          }
          continue;
        }

        const d = distanceToBox(clip, eyePos);
        if (d >= dist) continue;
        const far = spec.farSpan ?? defaultFar;
        const [radius, fade] = waterSpan(far, eyePos.y - y, projY);
        if (d >= radius) continue;
        const coverage = clamp((radius - d) / fade, 0, 1);
        strength = coverage * coverage * (3 - 2 * coverage);
        dist = d;
        height = y;
        activeId = spec.id ?? activeId;
      }
    }

    this.activePlaneId = activeId;
    this.activeElevation = height ?? 0;
    this.activeStrength = strength;
    this.enabled = strength > 0.001;
    this.opt.set([height ?? 0, strength, 1 / this.w, 1 / this.h]);
    this.device.queue.writeBuffer(this.params, 0, this.opt);
    if (!this.enabled) return;

    toMatrix4(frame?.view, viewMat);
    tmp.makeScale(1, -1, 1).setPosition(0, 2 * height, 0);
    this.view.multiplyMatrices(viewMat, tmp);
    this.vp.multiplyMatrices(projMat, this.view);
    this.planes = extractFrustumPlanes(this.vp);

    const u = this.values;
    if (frame?.data) u.set(frame.data);
    this.vp.toArray(u, 0);
    inv.copy(this.vp).invert().toArray(u, 16);
    this.vp.toArray(u, 32);
    this.view.toArray(u, 48);
    eyePos.applyMatrix4(tmp).toArray(u, 144);
    u[147] = height;
    u.set([this.w, this.h, 1 / this.w, 1 / this.h], 168);
    this.device.queue.writeBuffer(this.uniform, 0, u);
  }

  encode(encoder, targets, timer, streams) {
    if (!this.enabled || this._disposed) return;
    const colorView = targets.waterPlane;
    const depthView = targets.waterClip;
    const pass = encoder.beginRenderPass({
      label: this.rear ? 'Water · rear view' : 'Water · planar reflection',
      colorAttachments: [passColor(colorView)],
      depthStencilAttachment: passDepth(depthView),
      timestampWrites: timer?.stamp?.(this.rear ? 'rearView' : 'waterPlane'),
    });
    streams?.draw?.(pass, 'tide');
    pass.end();
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.enabled = false;
    this._releaseBuffers();
  }
}
