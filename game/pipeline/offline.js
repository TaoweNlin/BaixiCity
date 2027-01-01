// This module is also used by the workshop and the authoring process. Only
// the single-file game entry binds an archive. Absence is the live recipe path.
export const worldSchema='baixi/city-static/2'
let archive=null
export function bindStaticWorld(reader){archive=reader}
export function staticWorldStats(){return archive?.stats??null}
export function* prepareArrival(shops){
 if(archive&&typeof document!=='undefined'&&typeof Path2D!=='undefined')yield* archive.warm(shops)
}
export function offlineLayer(key,lod,h,site){
 return archive?.load(key+'/'+lod,lod,h,site)??null
}
