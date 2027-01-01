import type {ResourceTracker} from '@arcforge2/types'

export interface ShadowIndexOptions {
  maxBytes?:number
  maxVertices?:number
  minReuse?:number
  /** Additional 32-bit fields required by the pass, e.g. [4,5] for UV. */
  preserveWords?:readonly number[]
}
export interface ShadowIndexOwner {
  d: GPUDevice
  tracker?: ResourceTracker | null
  scope?: string
}
export interface ShadowIndexPage {
  ib: GPUBuffer | null
  /** Size in bytes of the primary stream, offset of the alternate. */
  offset: number
  original: Uint8Array | null
}
export interface ShadowIndexSource {
  id: number
  name?: string
  attributes: { position:{ version?: number, usage?: number }, skinIndex?: unknown }
  morphAttributes?: { position?: readonly unknown[] }
}
/** Position starts at byte zero of each record. Passes using the alternate
 * index buffer must depend only on position and instance, with baseVertex 0. */
export class PassIndexPool {
  constructor(options?: ShadowIndexOptions)
  readonly stats: {bytes:number,peakBytes:number,meshes:number,scanned:number,built:number,merged:number,invalidated:number,extraBuffers:number}
  compile<T extends Uint16Array|Uint32Array>(packed:ArrayBufferView,index:T,vertices:number,stride?:number):
    {index:T extends Uint16Array?Uint16Array:Uint32Array,merged:number}|null
  prepare(owner:ShadowIndexOwner,geometry:ShadowIndexSource,packed:ArrayBufferView,index:Uint16Array|Uint32Array,vertices:number):ShadowIndexPage|null
  invalidate(owner:ShadowIndexOwner,page:ShadowIndexPage|null):void
  /** Release accounting. The caller owns the combined IB. */
  forget(page:ShadowIndexPage|null):void
}
export { PassIndexPool as ShadowIndexPool }
