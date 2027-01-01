import code from './atelier.worker.js?worker-text'
import {fitWith,fittingStats} from './fitting.js'
import {identity} from '../variety/identity.js'
import {planFor} from './manifest.js'
import {portraitSource} from './portrait-source.js'
import {installPage,report,flush,digests} from './book.js'
import {digest} from './storage.js'

// The first thousand can be requested synchronously by F7, a deep link or
// a teleport. Prime their distinct cuts while the city is loading. Only
// selected parts become geometries, and individual fits stay in the LRU.
function reachable(){
 return Array.from({length:1000},(_,i)=>identity(i+1))
}
export function prepareCitizens(){
 const info={started:performance.now(),running:true,lateMs:0}
 const keys=planFor(reachable()),pending=new Set(keys)
 let hits=0,created=0,persistable=0
 // A transient worker or Wasm failure should not discard installed parts.
 // Retry the remaining immutable keys once with a fresh private workspace.
 // A repeated failure is surfaced. Geometry and reduction targets stay fixed.
 async function session(url,source,version){
    const worker=new Worker(url,{name:'Baixi / citizen atelier'})
    let timer,adopted=false
    try{
       return await new Promise((resolve,reject)=>{
          function arm(){
             clearTimeout(timer)
             timer=setTimeout(()=>reject(Error('市民部件生成超时')),60000)
          }
          worker.onmessage=({data})=>{
             try{
                if(data.error)throw Error(data.error)
                if(data.done){
                   if(pending.size)throw Error('Incomplete roster')
                   fitWith(worker);adopted=true
                   resolve(data.done);return
                }
                const {page,ticket,stored}=data
                if(!pending.has(page.key))throw Error('Unexpected part '+page.key)
                installPage(page,ticket,stored)
                pending.delete(page.key)
                if(stored)hits++;else created++
                if(ticket)persistable++
                arm()
             }catch(e){reject(e)}
          }
          worker.onmessageerror=()=>reject(Error('Invalid citizen buffer'))
          worker.onerror=e=>reject(Error((e.message||'市民生成失败')+' '+e.lineno+':'+e.colno))
          arm()
          worker.postMessage({keys:[...pending],version,source})
       })
    }finally{
       if(!adopted)worker.terminate()
       clearTimeout(timer)
    }
 }
 const ready=(async()=>{
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    try{
       const hash=globalThis.crypto?.subtle?await digest(new TextEncoder().encode(code)).catch(()=>''):''
       const source=portraitSource()
       let done
       info.retries=0
       try{done=await session(url,source,hash)}
       catch(error){
          info.retries=1;info.retryFrom=pending.values().next().value
          info.retryReason=String(error?.message??error).slice(0,116)
          done=await session(url,source,hash)
       }
       Object.assign(info,done,{planned:keys.length,created,hits,persistable})
    }finally{
       URL.revokeObjectURL(url)
       info.running=false;info.finished=performance.now()
    }
 })()
 // Surface any failure at the proper loading stage, without an unhandled
 // rejection if the WebGPU device failed earlier.
 ready.catch(()=>{})
 return {
    async join(){
       const begin=performance.now()
       await ready
       info.lateMs=performance.now()-begin
    },
    status:()=>({...info,...report(),fitting:fittingStats()}),flush,digests
 }
}
