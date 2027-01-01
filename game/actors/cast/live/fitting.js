// Reuse the offline character workshop after startup. Late, failed or
// superseded requests always take the same synchronous fitting path.
import {needsTemplate,stageTemplate,clearTemplates} from './book.js'
let atelier,serial=0,frame=-1,best=null,bytes=0
const stocked=new Set(),jobs=new Map(),ready=new Map()
const limit=32*1024*1024
const totals={requests:0,hits:0,misses:0,abandoned:0,errors:0,retired:0}
export function fittingStats(){
 return {...totals,bytes,waiting:jobs.size,ready:ready.size}
}
export function clearFitting(){
 jobs.clear();ready.clear();bytes=0;best=null;clearTemplates()
}
function drop(){
 const old=atelier
 atelier=null;stocked.clear();clearFitting()
 old?.terminate()
}
export function fitWith(worker){
 drop()
 atelier=worker
 worker.onmessage=({data:v})=>{
    const task=v&&jobs.get(v.key)
    if(!task||v.id!==task.id)return
    jobs.delete(v.key)
    v.rank=task.rank;v.last=task.last
    if(v.error){totals.errors++;drop();return}
    if(v.warm){
       for(const packet of v.warm)stageTemplate(task.refs[packet.i],packet)
       v.warm=null
    }
    if(v.bytes>limit)return
    while(ready.size&&(ready.size>=30||bytes+v.bytes>limit)){
       const old=farthest()
       if(cost(old)<cost(v))return
       bytes-=old.bytes;ready.delete(old.key);totals.retired++
    }
    bytes+=v.bytes;ready.set(v.key,v)
 }
 worker.onmessageerror=()=>{totals.errors++;drop()}
 worker.onerror=e=>{e.preventDefault();totals.errors++;drop()}
}
function cost(v){return v.rank+Math.max(0,frame-v.last-2)*1.8}
function farthest(){
 let old
 for(const v of ready.values())if(!old||cost(old)<cost(v))old=v
 return old
}
export function startFittingFrame(){frame++;best=null}
export function orderFit(key,person,wardrobe,lod,rank){
 if(!atelier)return
 const current=ready.get(key)??jobs.get(key)
 if(current){current.last=frame;current.rank=rank;return}
 if(!best||rank<best.rank)best={key,person,wardrobe,lod,rank}
}
export function finishFittingFrame(){
 if(!best||!atelier||jobs.size>=2)return
 const {key,person,wardrobe,lod,rank}=best
 best=null
 // Do not keep replacing one useful, still nearby fit with another
 // of almost equal priority. Favour a rapidly approaching neighbour.
 if(ready.size&&(ready.size>=28||bytes>limit*.81)&&cost(farthest())<rank+.88)return
 const cuts=[],supply=[],refs=[]
 for(const item of wardrobe){
   const ref=item.tiers[lod]
   if(!ref)continue
   const {page,slot}=ref
   refs.push(ref)
   cuts.push([page.key,slot,needsTemplate(ref)])
   if(!stocked.has(page.key)){
     supply.push(page);stocked.add(page.key)
   }
 }
 try{
   const id=++serial
   jobs.set(key,{id,rank,last:frame,refs})
   // Original pages must stay accessible for teleports and custom fits.
   atelier.postMessage({fit:true,key,id,person,cuts,supply})
   totals.requests++
   return true
 }catch{totals.errors++;drop();return false}
}
export function takeFit(key,list){
 if(best?.key===key)best=null
 if(jobs.delete(key))totals.abandoned++
 const v=ready.get(key)
 if(!v){totals.misses++;return null}
 bytes-=v.bytes;ready.delete(key)
 if(list.length!==v.pieces.length||list.some(({type,g},i)=>{
    const r=v.pieces[i]
    return type!==r.type||g.name!==r.name||g.attributes.position.count!==r.count||g.index.count!==r.indices
 }))return null
 totals.hits++
 return v.pieces
}
