import {materialize,buffers,restoreTemplate} from './page.js'
import {masters} from './manifest.js'
import {digest,openShelf,transact} from './storage.js'

export const racks=Object.create(null),bundles=Object.create(null)
for(const id of masters)racks[id+'_optics']=[{tiers:[]}]
const pages=new Map(),tickets=new Map(),used=new Set(),writes=new Map()
const decoded=new WeakSet(),templates=new Map(),budget=24*1024*1024
let standby=0,adopted=0
export const needsTemplate=ref=>!decoded.has(ref)&&!templates.has(ref)
export function stageTemplate(ref,{bytes,parts}){
 if(!ref||!needsTemplate(ref)||!Number.isSafeInteger(bytes)||bytes<0||bytes>budget)return
 while(templates.size&&standby+bytes>budget){
    const first=templates.keys().next().value
    standby-=templates.get(first).bytes;templates.delete(first)
 }
 templates.set(ref,{bytes,parts});standby+=bytes
}
export function clearTemplates(){templates.clear();standby=0}
let database,storedBytes=0,saved=0,pooled=0,rawBytes=0,written=0,failed=0,readMs=0,reads=0
const idle=f=>globalThis.requestIdleCallback?requestIdleCallback(f,{timeout:1800}):setTimeout(f,10)
function persist(key){
 if(used.has(key))return
 used.add(key)
 const ticket=tickets.get(key)
 if(!ticket)return
 tickets.delete(key)
 // The worker has already compressed the data. Only a part requested by
 // an actual character is allowed onto disk. Never block a draw on IDB.
 const wait=new Promise(resolve=>idle(resolve)).then(async()=>{
   const db=await (database??=openShelf())
   if(await transact(db,key,ticket)){storedBytes+=ticket.bytes.byteLength;written++}
   else failed++
 }).catch(()=>{failed++}).finally(()=>writes.delete(key))
 writes.set(key,wait)
}
export function installPage(page,ticket,stored){
 const {key,views,samples}=page
 if(pages.has(key))return
 const [who,,idx,level]=key.split('/'),index=+idx,lod=+level
 for(const slot of Object.keys(views)){
   let item
   if(slot==='base')item=bundles[who]??={id:who,tiers:[]}
   else{
     const rack=racks[who+'_'+slot]??=[]
     item=rack[index]??={tiers:[]}
   }
   item.tiers[lod]={page,slot}
   if(!lod){
      if(samples[slot])item.samples=samples[slot]
      if(slot==='base')item.sole=samples.sole
   }
 }
 if(page.shared){saved+=page.saved;pooled+=page.vertices}
 for(const b of buffers(page))rawBytes+=b.byteLength
 pages.set(key,page)
 if(ticket)tickets.set(key,ticket)
 if(stored)storedBytes+=stored
}
export function readTier(ref){
 if(!ref)throw Error('Missing citizen geometry')
 const {page,slot}=ref
 persist(page.key)
 const t=performance.now()
 const prefetched=templates.get(ref)
 let batch=null
 if(prefetched){
   templates.delete(ref);standby-=prefetched.bytes
   batch=restoreTemplate(page,slot,prefetched.parts)
   if(batch)adopted++
 }
 batch??=materialize(page,slot)
 decoded.add(ref)
 readMs+=performance.now()-t;reads++
 return batch
}
export function report(){
 return {pages:pages.size,reads,readMs,preparedReads:adopted,preparedBytes:standby,requested:used.size,pending:writes.size,written,failed,
    sharedVertices:pooled,duplicateVerticesRemoved:saved,rawBytes,storedBytes}
}
export const flush=()=>Promise.all([...writes.values()]).then(report)
// Audit builds expose a read-only attribute comparison against studio tiers.
// Looking at a part here must not mark it as used by gameplay.
export async function digests(){
 const all={}
 for(const [key,page] of pages){
   const record=all[key]={}
   for(const slot of Object.keys(page.views)){
      const pieces=materialize(page,slot),chunks=[]
      for(const {g} of pieces){
         for(const {array:a} of [g.index,...Object.values(g.attributes),...(g.morphAttributes.position??[])])
           chunks.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
         g.dispose()
      }
      record[slot]=await digest(await new Blob(chunks).arrayBuffer())
   }
 }
 return all
}
