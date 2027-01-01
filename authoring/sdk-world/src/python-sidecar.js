import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { assertValid } from '@arcforge2/sdk-core';
import { JsGeometryKernel } from './geometry-kernel.js';

const WORLD_IR_SCHEMA = JSON.parse(
  fs.readFileSync(new URL('../schemas/world-ir.schema.json', import.meta.url), 'utf8'),
);

/**
 * Optional pluggable Python/Shapely sidecar geometry kernel communicating strictly
 * over validated JSON IR (`schemas/world-ir.schema.json`).
 * Zero binary serialization, zero hardcoded project coordinates.
 *
 * Falls back cleanly to explicit errors unless `fallbackKernel` is supplied.
 */
export class PythonShapelySidecarKernel extends JsGeometryKernel {
  /**
   * @param {{ pythonBin?: string; sidecarScript?: string; timeoutMs?: number; fallbackKernel?: JsGeometryKernel }} [opts]
   */
  constructor(opts = {}) {
    super();
    this.id = 'python-shapely-sidecar';
    this.pythonBin = opts.pythonBin ?? 'python';
    this.sidecarScript = opts.sidecarScript ?? null;
    this.timeoutMs = opts.timeoutMs ?? 15000;
    this.fallbackKernel = opts.fallbackKernel ?? null;
  }

  /**
   * Probe whether the configured Python executable + Shapely package + sidecar script are available.
   */
  isAvailable() {
    if (!this.sidecarScript || !fs.existsSync(this.sidecarScript)) {
      return { available: false, reason: 'sidecarScript not configured or missing' };
    }
    const probe = spawnSync(this.pythonBin, ['-c', 'import shapely, json; print(shapely.__version__)'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    if (probe.status !== 0) {
      return {
        available: false,
        reason: probe.error?.message || probe.stderr?.trim() || 'shapely not importable',
      };
    }
    return { available: true, shapelyVersion: probe.stdout.trim() };
  }

  /**
   * Invoke the optional sidecar over stdin/stdout JSON IR.
   * @param {string} op
   * @param {object} payload
   */
  invokeIr(op, payload) {
    const request = { version: '2.0', op, payload };
    assertValid(request, WORLD_IR_SCHEMA, 'world-ir-request');
    const status = this.isAvailable();
    if (!status.available) {
      throw new Error(`PythonShapelySidecarKernel unavailable: ${status.reason}`);
    }
    const proc = spawnSync(this.pythonBin, [this.sidecarScript], {
      input: JSON.stringify(request),
      encoding: 'utf8',
      timeout: this.timeoutMs,
    });
    if (proc.status !== 0) {
      throw new Error(`Sidecar failed (exit ${proc.status}): ${proc.stderr || proc.error?.message || 'unknown error'}`);
    }
    const parsed = JSON.parse(proc.stdout);
    if (!parsed || parsed.ok !== true) {
      throw new Error(`Sidecar rejected op "${op}": ${parsed?.error ?? 'invalid response'}`);
    }
    return parsed.result;
  }

  clipPolygon(subjectRing, clipRing) {
    if (this.isAvailable().available) {
      return this.invokeIr('clipPolygon', { subjectRing, clipRing });
    }
    if (this.fallbackKernel) return this.fallbackKernel.clipPolygon(subjectRing, clipRing);
    return super.clipPolygon(subjectRing, clipRing);
  }

  insetPolygon(ring, distance, miterLimit = 2.0) {
    if (this.isAvailable().available) {
      return this.invokeIr('insetPolygon', { ring, distance, miterLimit });
    }
    if (this.fallbackKernel) return this.fallbackKernel.insetPolygon(ring, distance, miterLimit);
    return super.insetPolygon(ring, distance, miterLimit);
  }
}
