export type CoverageMode = 0|2|3
export function resolveCoverageMode(mode?:CoverageMode|'0'|'2'|'3'|boolean|null,positionStream?:boolean):CoverageMode
export interface CoverageFrame {
  readonly height?:number
  readonly eye?:unknown
  readonly proj?:{readonly elements:ArrayLike<number>}
}
export function depthRangeSquared(frame:CoverageFrame,pixels?:number,height?:number):number
export function splitOpaqueEntries(code:string,names:readonly string[]):string

export type PoseRow = {addr: number, entry?: {row?:number} | null}
export function stablePoseRows(): (draws: PoseRow[]) => void
