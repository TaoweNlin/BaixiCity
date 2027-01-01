import {patterns,createKit} from '../core.js'
import {draft} from '../draft.js'
import {assemble} from '../assemble.js'
import {rigMap} from '../rig.js'
import {coatSamples} from '../envelope.js'
import {loadSole} from '../sole-data.js'
import {hairVariant} from '../variety/hair.js'
import {topVariant} from '../variety/tops.js'
import {bottomVariant} from '../variety/bottoms.js'
import {spectacles} from '../variety/glasses.js'
import {prepare,reduce} from '../shared/optimise.mjs'
import {renderParts} from '../shared/surfaces.mjs'
import {captureOrigins,pageOf} from './page.js'
import {orient} from './folds.js'
import {standard} from './manifest.js'
export {prepare}
const recipes={hair:hairVariant,coats:topVariant,bottoms:bottomVariant,optics:spectacles}
const sections={anatomy:['portrait','hands'],hair:['groom'],coats:['jackets'],bottoms:['lower'],optics:['accessory']}
const clean=x=>JSON.parse(JSON.stringify(x,(k,v)=>typeof v==='number'?+v.toFixed(6):v))
const rigs=new Map()
export function makeKit(key){
 const [who,slot,idx,level]=key.split('/'),index=+idx,lod=+level
 const spec=patterns[who]
 if(!spec||![0,1,2].includes(lod))throw Error('Unknown model '+key)
 if(slot==='base')return draft(spec,lod)
 const kit=createKit(spec,lod)
 recipes[slot](kit,index)
 for(const part of kit.parts)part.section=sections[slot][0]
 return kit
}
export function generate(key){
 const kit=makeKit(key),{spec,lod}=kit,who=spec.id,slot=key.split('/')[1]
 orient(kit,key)
 if(!rigs.has(who))rigs.set(who,rigMap(spec))
 const rig=rigs.get(who)
 const batches={},samples={}
 if(slot==='base'){
    // Draft the two uses just once. Each draws from these same positions,
    // weights and colours, even where the active emitter uses different LOD.
    let cursor=0
    for(const p of kit.parts){p.origin=cursor;cursor+=p.count}
    const origins=[],record=captureOrigins(origins)
    batches.base=assemble(kit,rig).map(b=>reduce(b,lod,undefined,record))
    if(!lod){samples.base=coatSamples(kit);samples.sole=loadSole(spec)}
    for(const name of standard){
       const parts=kit.parts.filter(p=>sections[name].includes(p.section))
       const group={...kit,parts}
       batches[name]=renderParts(group,rig,name,record)
       if(!lod&&(name==='coats'||name==='bottoms'))samples[name]=coatSamples(group)
    }
    return pageOf(key,batches,clean(samples),origins,cursor)
 }
 batches[slot]=renderParts(kit,rig,slot)
 if(!lod&&(slot==='coats'||slot==='bottoms'))samples[slot]=coatSamples(kit)
 return pageOf(key,batches,clean(samples))
}
