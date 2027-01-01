import type {ResourceTracker} from '@arcforge2/types';
import type {SceneStreams} from './index.js';

/** Substitute the slot and optional local corner attributes on a primary-only shader. */
export function multiDrawWGSL(source:string):string;
export function multiDrawFormat(buffers:readonly GPUVertexBufferLayout[],detailed?:boolean):GPUVertexBufferLayout[];
export const multiDrawScan:string;
export const multiDrawScatter:string;
export interface MultiDrawOptions {
  tracker?:ResourceTracker|null;
  scope?:string;
  /** Eligibility per immutable source batch. Defaults to 4096 vertices and 8192 indices. */
  maxVertices?:number;
  maxIndices?:number;
  /** Total resident atlas capacity in elements, not bytes. */
  vertexCapacity?:number;
  indexCapacity?:number;
  maxParts?:number;
  /** Keep shorter runs as their original commands. Range 2 to 64. */
  minRun?:number;
  /** Maximum incremental upload per frame, in elements. */
  vertexBudget?:number;
  indexBudget?:number;
  /** Maximum frames before restitching a structurally changed list. */
  retainFrames?:number;
  enabled?:boolean;
}
export interface MultiDrawStats {
  groups:number;
  members:number;
  /** Original opaque records replaced minus new indirect records. */
  saved:number;
  vertices:number;
  indices:number;
  /** Resident GPU buffer bytes and this frame's upload bytes respectively. */
  bytes:number;
  touched:number;
  uploads:number;
  builds:number;
  retained:number;
  atlasVertices:number;
  atlasIndices:number;
  waiting:boolean;
  resets:number;
}
export interface MultiDrawPacket {
  multi:GPURenderPipeline;
  neutral:GPUBindGroup|null;
  geo:object;
  index:number;
  mat:{bind:GPUBindGroup;detailed?:boolean};
  n:1;fixedCount:0;mask:31;
}
/**
 * Ordered opaque triangle lists only. Construct after the indirect path
 * has been selected. Materials opt in through multi() returning a ready
 * pipeline or null while compiling. Unavailable and incompatible batches
 * retain their original commands without changing the main source lists.
 */
export class MultiDraw {
  constructor(device:GPUDevice,options?:MultiDrawOptions);
  readonly stats:MultiDrawStats;
  readonly opaque:(object|MultiDrawPacket)[]|null;
  enabled:boolean;
  /** Snapshot post-remap streams while the source heap is valid. */
  capture(geo:object,packed:ArrayBufferView,index:Uint16Array|Uint32Array):boolean;
  /** Before releasing or replacing the source GPU buffers. */
  forget(geo:object):void;
  /** Once, after slot planning. */
  prepare(stream:SceneStreams):void;
  /** After visibility and range culling in the same command buffer. */
  encode(pass:GPUComputePassEncoder):void;
  /** Record a fused opaque packet with view group 0 already bound. */
  record(pass:GPURenderPassEncoder|GPURenderBundleEncoder,packet:MultiDrawPacket,neutral?:GPUBindGroup):void;
  dispose():void;
}
