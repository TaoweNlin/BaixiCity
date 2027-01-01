import type {BufferGeometry} from 'three';
import type {ResourceTracker} from '@arcforge2/types';
import type {SceneStreams} from './index.js';
export const rangeTriangles: 2048;
export interface PreparedIndexRanges {
  step: number;
  vertexCount: number;
  indexCount: number;
  boxes: Float32Array;
}
/** Set on geometry.afIndexRanges before uploading an immutable mesh. */
export interface IndexRangeDescriptor {
  /** Conservative world-space displacement and numerical safety margin. */
  padding: number;
  /** Bits 0..3 select the main view and up to three cascades. Defaults to 1. */
  mask?: number;
  /** Shaders must use stable slot identity instead of raw instance_index. */
  compactInstances?: boolean;
  /** The optional result from prepareIndexRanges on this exact geometry. */
  prepared?: PreparedIndexRanges;
}
export function indexRangeBounds(geometry: BufferGeometry): Float32Array;
export function prepareIndexRanges(geometry: BufferGeometry): PreparedIndexRanges;
export function indexRangeWGSL(instancesWGSL: string): string;
export class IndexRangeCuller {
  constructor(device: GPUDevice, options: {
    instancesWGSL:string;
    tracker?:ResourceTracker|null;
    scope?:string;
    work?:number;
  });
  /** Experimental. Set before prepare(). Uses the original ranges by default. */
  splitWindows: boolean;
  readonly windows: {
    record(pass: GPURenderPassEncoder | GPURenderBundleEncoder, batch: object, layer: number): boolean;
  } | null;
  readonly stats: {
    groups:number;
    ranges:number;
    layers:number;
    compiled:number;
    prepared:number;
    pending:number;
    bytes:number;
    uploads:number;
    windows?:{ groups:number; layers:number; bytes:number; uploads:number };
  };
  prepare(stream: SceneStreams): void;
  encode(pass: GPUComputePassEncoder): void;
  dispose(): void;
}
