// A single local CPU worker bakes shared assets in order of visibility.
// Only the original immutable profile and packed geometry cross this seam.
import code from './shapes.worker.js?worker-text'
import {frameForWorker,unwire} from '../bake.js'
const unavailable=()=>!code||typeof Worker!=='function'||!globalThis.URL?.createObjectURL||typeof Blob!=='function'
const pending=new Map(),listeners=[]
let worker=null,url=null,flight=null,releaseTimer=0,watchdog=0,disabled=false
let queued=0,ready=0,completed=0,dropped=0,bakeMs=0,hostMs=0,error=''
const time=()=>performance.now()
function revoke(){
 if(url){URL.revokeObjectURL(url);url=null}
}
function idle(){
 for(const notify of listeners.splice(0))notify()
}
function close(){
 revoke()
 clearTimeout(watchdog);clearTimeout(releaseTimer)
 if(worker){
   worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null
   worker.terminate()
 }
 worker=null;flight=null;ready=0
}
export function stopBaking(){
 dropped+=pending.size+Number(Boolean(flight))
 pending.clear();close();idle()
}
function fail(reason){
 error=String(reason||'Worker unavailable').slice(0,256)
 disabled=true;stopBaking()
}
function arm(){
 clearTimeout(watchdog)
 watchdog=setTimeout(()=>fail('Resident preparation timeout'),15000)
}
function pump(){
 if(!worker||!ready||flight)return
 let next=null
 for(const job of pending.values()){
   if(!next||next.priority>job.priority)next=job
 }
 if(!next){
   clearTimeout(watchdog);clearTimeout(releaseTimer)
   releaseTimer=setTimeout(close,6500)
   idle();return
 }
 flight=next
 pending.delete(next.key)
 clearTimeout(releaseTimer)
 arm()
 try{worker.postMessage(next.message)}catch(e){fail(e)}
}
function wake(){
 if(worker)return true
 if(disabled||unavailable())return false
 try{
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   const source=worker=new Worker(url,{name:'Baixi / residents'})
   source.onmessage=event=>{
     if(source!==worker)return
     if(event.data.ready){revoke();ready=1;pump();return}
     const {key,geometry,ms,error}=event.data
     if(error||!flight||key!==flight.key){fail(error||'Mismatched preparation job');return}
     const t=time()
     try{flight.receive(key,flight.lod,unwire(geometry))}catch(e){fail(e);return}
     hostMs+=time()-t;bakeMs+=ms;completed++
     flight=null;pump()
   }
   source.onerror=e=>{e.preventDefault();fail(e.message)}
   source.onmessageerror=()=>fail('Invalid resident buffer')
   arm()
   return true
 }catch(e){fail(e);return false}
}
export function queueShape(key,profile,bones,lod,priority,receive){
 if(!wake())return false
 if(flight?.key===key)return true
 const waiting=pending.get(key)
 if(waiting){
   waiting.priority=Math.min(priority,waiting.priority)
   return true
 }
 pending.set(key,{key,lod,priority,receive,message:{...frameForWorker(profile,bones),key,lod}})
 queued++;pump();return !disabled
}
export function bakingIdle(){
 if(!pending.size&&!flight)return Promise.resolve()
 return new Promise(resolve=>listeners.push(resolve))
}
export function bakeryStatus(){
 return {available:!disabled&&!unavailable(),alive:!!worker,ready:!!ready,
   pending:pending.size,inFlight:flight?.key||null,queued,completed,dropped,bakeMs,hostMs,error,sourceChars:code.length}
}
