import type {Box3,Sphere,Vector3,Plane} from 'three';
export interface SectorFootprint {
  x:number; z:number; radius:number; reach:number; mid:number;
  base:number; advance:number; skyline?:boolean; outer?:unknown; active?:unknown;
  versions:unknown[];
}
/** Recreate when changing survey parameters. Contents of each versions array
 * and current visibility masks may change without invalidating the survey. */
export class SectorWindow {
  constructor(cells:readonly SectorFootprint[],padding:(range:number,advance:number)=>number,evictionMargin?:number);
  readonly count:number;
  readonly edge:Float64Array;
  readonly range:Float64Array;
  readonly pad:Float64Array;
  readonly live:Uint8Array;
  /** 1 eligible, 2 inside near guard, 4 beyond fine range. */
  readonly state:Uint8Array;
  /** Positive indices are active, negative entries are bitwise complements
   * of parcels that need a deactivation or eviction check. */
  readonly indices:Int32Array;
  update(x:number,z:number,horizon:number,guard:number,lod:number,street:number,skyline:number,density:number):boolean;
  /** Returns the used prefix of indices, in stable survey order. */
  collect(masks:Uint8Array,allowEviction:boolean):number;
}
export class SectorBoxes {
  constructor(entries:readonly {bounds:Box3;sphere?:Sphere}[]);
  distance(i:number,point:Vector3):number;
  /** Entries queried by this method must have a supplied sphere. */
  farthest(i:number,point:Vector3):number;
  intersects(i:number,planes:readonly Plane[]):boolean;
}
