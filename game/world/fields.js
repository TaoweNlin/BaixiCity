import {farmPlots,plotAt,fieldMask,soilHeight} from './datum.js'
import {makeSite} from '../actors/research/ecology/site.js'
export const paddySites=new Map(farmPlots.map(f=>[f,makeSite({...f,kind:'paddy',grade:soilHeight,mask:(x,z)=>fieldMask(f,x,z),ground:true,density:0})]))
// The raised banks are physical. Do not fit capsules to LOD geometry.
export function bankRise(x,z){
 const f=plotAt(x,z)
 return f?paddySites.get(f).field(x,z).dy*fieldMask(f,x,z):0
}
