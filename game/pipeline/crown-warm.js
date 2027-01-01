import code from './cover.worker.js?worker-text'
import {installCrown} from '../actors/research/canopy/index.js'
import {installTree} from './botany.js'
import {tileQueue,acceptTile} from './city-tiles.js'
// Only the four medium elms are required by the first district. Join the
// distant shells alongside the high-detail orchard, after city construction.
const variants=[['elm',0],['elm',1],['camphor',0],['camphor',1],['cherry',0],['golden',0]]
let shellsReady=Promise.resolve()
export const forestStartup={ready:0,bytes:0,worker:false,elapsed:0,error:'',trees:0,treeBytes:0,streetMs:0}
// The last crown is already installed and the street is unblocked. Reuse
// that thread for later terrain and shop surfaces, without a second barrier.
function prepareTiles(worker,url){
 const start=performance.now(),stats=forestStartup.tiles={ready:0,late:0,bytes:0,elapsed:0,error:''}
 let done=false,timer
 function close(reason){
    if(done)return
    done=true;clearTimeout(timer)
    stats.error=reason||'';stats.elapsed=Math.round(performance.now()-start)
    worker.terminate();URL.revokeObjectURL(url)
 }
 try{
    const tiles=tileQueue()
    if(!tiles.length){close();return}
    worker.onmessage=({data})=>{
       if(done)return
       if(data.complete){close();return}
       try{
          if(acceptTile(data.id,data.pixels)){
             stats.ready++
             for(const p of data.pixels)stats.bytes+=p.byteLength
          }else stats.late++
       }catch(e){close(e.message)}
    }
    worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();close(e.message||'worker')}
    timer=setTimeout(()=>close('timeout'),18000)
    worker.postMessage({tiles})
 }catch(e){close(e.message)}
}
export function warmCanopy(){
 const start=performance.now()
 let proceed
 const street=new Promise(resolve=>{proceed=()=>{
    forestStartup.streetMs=Math.round(performance.now()-start)
    proceed=null;resolve(forestStartup)
 }})
 shellsReady=new Promise(resolve=>{
  let worker,url,timer,done=false,elms=0
  function finish(reason){
    if(done)return
    done=true;clearTimeout(timer)
    if(worker)worker.terminate()
    if(url)URL.revokeObjectURL(url)
    forestStartup.error=reason||''
    forestStartup.elapsed=Math.round(performance.now()-start)
    proceed?.();resolve()
  }
  try{
    if(!code||typeof Worker!=='function'){finish('synchronous');return}
    url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    worker=new Worker(url,{name:'白汐 / 山林轮廓'})
    timer=setTimeout(()=>finish('timeout'),6700)
    worker.onmessage=({data})=>{
      if(done)return
      if(data.complete){
        forestStartup.worker=true
        const thread=worker,source=url
        worker=url=null
        finish()
        prepareTiles(thread,source)
        return
      }
      const {packet,tree}=data
      try{
        if(packet){
           installCrown(packet)
           forestStartup.ready++
           for(const v of Object.values(packet))if(ArrayBuffer.isView(v))forestStartup.bytes+=v.byteLength
        }
        if(tree){
           if(installTree(tree)){
              forestStartup.trees++
              for(const part of [tree.bark,tree.leaves])for(const a of part.attrs)forestStartup.treeBytes+=a.byteLength
           }
           if(tree.id==='elm'&&++elms===4)proceed?.()
        }
      }catch(e){finish(String(e.message))}
    }
    worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();finish(String(e.message||'worker'))}
    worker.postMessage({canopy:variants,extraElm:[2,3]})
  }catch(e){finish(String(e.message))}
 })
 return street
}

export const orchardStartup={ready:0,bytes:0,workers:0,duplicates:0,elapsed:0,errors:[]}
// Cold construction of high-detail flowering crowns used to interrupt a
// continuous approach to the station. Build the same shared shapes off-thread
// while the renderer, street facades and vehicle pools initialize.
export function warmBranches(){
 const stats=orchardStartup,start=performance.now(),staging=[]
 const garden=['elm','cherry'].flatMap(id=>[0,1,2,3].map(seed=>[id,seed,0]))
 const detail=[['weeping',0,0],['golden',0,0],['golden',1,0],['camphor',0,0],['camphor',1,0]]
 const queue=(navigator.hardwareConcurrency||4)>=6?[garden.filter(a=>a[0]==='elm').concat(detail),garden.filter(a=>a[0]==='cherry')]:[garden.concat(detail)]
 const once=growth=>new Promise(resolve=>{
   let thread,url,timer,done=false
   function finish(reason){
     if(done)return
     done=true
     clearTimeout(timer)
     thread?.terminate()
     if(url)URL.revokeObjectURL(url)
     if(reason)stats.errors.push(reason)
     resolve()
   }
   try{
     if(!code||typeof Worker!=='function'){finish('fallback');return}
     url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
     thread=new Worker(url,{name:'白汐 / 枝叶网格'})
     timer=setTimeout(()=>finish('timeout'),16000)
     thread.onmessage=({data})=>{
       if(done)return
       if(data.complete){stats.workers++;finish();return}
       if(!data.packet)return
       try{
         const tree=installTree(data.packet)
         if(tree){
           stats.ready++
           for(const g of [tree.bark,tree.leaves]){
             stats.bytes+=g.index.array.byteLength
             for(const a of Object.values(g.attributes))stats.bytes+=a.array.byteLength
           }
           if(data.packet.id==='weeping'||data.packet.id==='golden')staging.push(tree)
         }else stats.duplicates++
       }catch(e){finish('transfer '+e.message)}
     }
     thread.onerror=thread.onmessageerror=e=>{e.preventDefault?.();finish(e.message||'worker')}
     thread.postMessage({growth})
   }catch(e){finish(String(e.message))}
 })
 const ready=Promise.all([shellsReady,...queue.map(once)]).then(()=>{stats.elapsed=Math.round(performance.now()-start)})
 return {ready,upload(streams){
   if(streams)for(const tree of staging){
     streams.resources(tree.bark)
     streams.resources(tree.leaves)
   }
   staging.length=0
 }}
}

// Run the identical hill survey while the main thread builds the port.
// Only the exact immutable numeric arrays cross the worker boundary.
// No waiting for another frame on a slow device: a late job falls back
// to the normal contour builder and all workers are retired on handoff.
export function prepareRelief(plan){
 const start=performance.now()
 const status={started:false,used:false,ms:0,reason:'',vertices:0}
 let url,thread,packet=null,matched=0
 function close(){
   if(thread)thread.terminate()
   if(url)URL.revokeObjectURL(url)
   url=thread=null
 }
 try{
    if(typeof Worker==='function'&&code&&(navigator.hardwareConcurrency||4)>=4){
       url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
       thread=new Worker(url,{name:'白汐 / 山脊与坡面测绘'})
       thread.onmessage=e=>{
         if(!thread)return
         packet=e.data.packet
         matched=e.data.estateCount
         status.vertices=packet?.p?.length/3||0
         status.ms=Math.round(performance.now()-start)
         close()
       }
       thread.onerror=thread.onmessageerror=e=>{
         e.preventDefault?.();status.reason=e.message||'worker';close()
       }
       thread.postMessage({passes:plan.passes})
       status.started=true
    }
 }catch(e){status.reason=String(e.message);close()}
 return {status,take(pads){
    close()
    if(!packet||matched!==pads.estates.length){
       if(!status.reason)status.reason=packet?'different survey':status.started?'late':'synchronous'
       packet=null
       return null
    }
    const result=packet
    packet=null
    status.used=true
    return result
 }}
}
