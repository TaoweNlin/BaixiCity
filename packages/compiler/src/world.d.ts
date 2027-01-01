export type WorldStream = Uint8Array | Uint8ClampedArray | Int8Array | Uint16Array | Int16Array | Uint32Array | Int32Array | Float32Array | Float64Array
export interface WorldIdentity {source: string;schema: string}
export interface WorldPage<M=unknown> {meta: M;streams: WorldStream[]}
export declare class WorldWriter implements WorldIdentity {
  constructor(identity:WorldIdentity)
  readonly source:string
  readonly schema:string
  readonly size:number
  add(key:string,meta:unknown,streams?:readonly WorldStream[]):number
  intern(meta:unknown,streams?:readonly WorldStream[]):string
  finish(info?:unknown):Uint8Array
}
export interface WorldReader<I=unknown> extends Readonly<WorldIdentity> {
  readonly info:I
  readonly size:number
  keys():IterableIterator<string>
  has(key:string):boolean
  /** Streams reference immutable archive bytes unless copy is true. */
  read<M=unknown>(key:string,options?:{copy?:boolean}):WorldPage<M>|null
  validate():number
}
export declare function openWorld<I=unknown>(data:Uint8Array,identity?:Partial<WorldIdentity>):WorldReader<I>
export type WorldIndices=Uint8Array|Uint16Array|Uint32Array
export type WorldInstances=[Float32Array,Float32Array,WorldIndices,Float32Array,WorldIndices]
export declare function compileInstances(matrices:Float32Array,colors:Float32Array):WorldInstances
export declare function openInstances(streams:readonly WorldStream[]):{
  readonly count:number
  copy(start:number,matrices:Float32Array,colors:Float32Array):void
}
export interface WorldGeometry {
  attributes:Record<string,{array:WorldStream;itemSize:number;normalized?:boolean}>
  index?:Uint16Array|Uint32Array|Uint8Array|null
  meta?:unknown
}
/** @ prefix is reserved for embedded geometry handles. */
export type WorldToken=string|readonly unknown[]
export interface WorldBatch {
  geometry:WorldGeometry|WorldToken
  material:unknown
  matrices:Float32Array
  colors:Float32Array
  /** Sphere x,y,z,r, followed by box min/max XYZ. Null for client-resolved shapes. */
  bounds?:Float64Array|readonly number[]|null
}
export interface WorldCounts {cells:number;geometries:number;batches:number;instances:number}
export declare class StaticWorldCompiler {
  constructor(identity:WorldIdentity)
  readonly counts:WorldCounts
  addCell(key:string,batches:readonly WorldBatch[],meta?:unknown,extras?:readonly WorldStream[]):number
  finish(info?:unknown):Uint8Array
}
export interface StaticWorld<I=unknown> extends Readonly<WorldIdentity> {
  readonly counts:WorldCounts
  readonly info:I
  keys():IterableIterator<string>
  has(key:string):boolean
  geometry(key:string):WorldGeometry
  readCell<M=unknown>(key:string):{
    meta:M
    instances:ReturnType<typeof openInstances>
    batches:{geometry:WorldToken;material:unknown;count:number;start:number;bounds:Float64Array|null}[]
    extras:WorldStream[]
  } | null
  validate():number
}
export declare function openStaticWorld<I=unknown>(bytes:Uint8Array,identity?:Partial<WorldIdentity>):StaticWorld<I>
