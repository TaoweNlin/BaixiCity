// Stable public entry for arbitrary AF2 games. Individual family subpaths
// allow the bundler to drop the catalog and every factory a game doesn't use.
import {characterCatalog,createResident,createPilot,createTrainerGeometry} from './character/index.js'
import {streetCatalog,createStreetAsset,disposeBuilt} from './street/index.js'
import {surfaceSpecs,surface} from './surfaces/surfaces.js'
import {fleetCatalog,createTransport} from './fleet/catalog.js'
import {foliageCatalog,createPlant} from './foliage/index.js'
export * as character from './character/index.js'
export * as fleet from './fleet/catalog.js'
export * as street from './street/index.js'
export * as foliage from './foliage/index.js'
export * as materials from './surfaces/index.js'
export * as geometry from './geometry/index.js'
export {prepareGeometry,bindGeometry} from './geometry/index.js'

const recipes=new Map()
function family(family,entries,build){
 for(const row of entries){
   const key=family+'.'+row.id
   if(recipes.has(key))throw Error('Duplicate asset '+key)
   const info=Object.freeze({...row,key,family,requiresTemplate:family==='character'&&row.factory==='createPilot'})
   recipes.set(key,{info,make:opts=>build(row,opts)})
 }
}
family('character',characterCatalog,(s,o)=>{
 if(s.factory==='createTrainerGeometry')return createTrainerGeometry({...s.parameters,...o})
 if(s.factory==='createPilot'){
   const {template,...params}=o
   if(!template)throw new TypeError(s.id+' needs a Q07-compatible skin, body and hand template')
   return createPilot(template,{...params,...s.parameters,outfit:s.id==='pilot'?params.outfit??'relay':s.parameters.outfit})
 }
 return createResident({...o,...s.parameters,seed:o.seed??s.parameters.seed??1,lod:o.lod??s.parameters.lod??0,
   style:s.category==='motion'?s.parameters.style:o.style??s.parameters.style??'day'})
})
family('street',streetCatalog,(s,o)=>{
 const asset=createStreetAsset(s.id,o)
 asset.dispose=()=>disposeBuilt(asset.root)
 return asset
})
family('fleet',fleetCatalog,(s,o)=>createTransport(s.id,o))
family('foliage',foliageCatalog,(s,o)=>createPlant(s.id,o))
family('surface',surfaceSpecs,(s,{color,...options})=>surface(s.id,color,options))
export const assetCatalog=Object.freeze(Array.from(recipes.values(),r=>r.info))
export const assetInfo=key=>recipes.get(key)?.info??null
export function createAsset(key,options={}){
 const entry=recipes.get(key)
 if(!entry)throw new RangeError('Unknown asset '+String(key))
 return entry.make(options)
}
