export interface PacketPage {
  first:number;
  jobs:number;
  bounds:ArrayLike<number>|null;
  additions:Uint32Array;
  packet?:number;
}
export interface PacketDirectory {
  table:Uint32Array;
  size:number;
  count:number;
}
export interface PacketKernel {
  readonly stats:{frames:number;compiled:number;reused:number;bytes:number;copied:number;fallbacks:number};
  /** Snapshot six binary64 bounds and the (sum index, instance count) pairs.
   * Store the returned address in page.packet. A zero address uses JS. */
  register(page:PacketPage):number;
  /** Return the immutable record to its size class before changing the page. */
  release(page:PacketPage):void;
  /** One row per active page, filled as [packet, unused, slot, live band].
   * Each view has 24 sanitized coefficients or null for conservative inclusion.
   * The returned scratch view is valid until commit. */
  stage(planes:ReadonlyArray<ArrayLike<number>|null>|null,count:number,sumWords:number):Uint32Array|null;
  /** Publishes only complete results. On false run the existing JS aggregation. */
  commit(sums:Uint32Array,directory:PacketDirectory):boolean;
  dispose():void;
}
export function createPacketKernel():PacketKernel|null;
