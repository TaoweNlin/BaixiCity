import {fitOrder} from './fit.worker-task.js'
import {generate,prepare} from './generate.js'
import {installReference} from './worker-reference.js'
import {buffers} from './page.js'
import {openShelf,transact,digest} from './storage.js'
import {pack,seal,restore} from './cache-codec.js'

async function preparePages({keys,source,version}){
 const start=performance.now()
 await prepare
 const db=typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined'&&version?await openShelf():null
 const revision=db?version+'-'+await digest(pack(source)):''
 const stats={available:!!db,planned:keys.length,created:0,hits:0,invalid:0,persistable:0,
    generationMs:0,codecMs:0,totalMs:0}
 let installed=false
 try{
  for(const key of new Set(keys)){
    let page=null,ticket=null,stored=0
    const cached=await transact(db,key)
    if(cached){
       try{page=await restore(cached,revision,key)}catch{}
       if(page){stats.hits++;stored=cached.bytes.byteLength}
       else stats.invalid++
    }
    if(!page){
       if(!installed){installReference(source);installed=true}
       const begin=performance.now()
       page=generate(key)
       stats.generationMs+=performance.now()-begin
       stats.created++
       if(db){
          const at=performance.now()
          try{ticket=await seal(page,revision);stats.persistable++}catch{}
          stats.codecMs+=performance.now()-at
       }
    }
    const send=buffers(page)
    if(ticket)send.add(ticket.bytes)
    postMessage({page,ticket,stored},[...send])
    // Without a storage transaction the loop otherwise runs as a single
    // uninterrupted microtask chain and holds all detached allocations.
    if(!db&&stats.created%6===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
 }finally{db?.close()}
 stats.totalMs=performance.now()-start
 postMessage({done:stats})
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 globalThis.onmessage=e=>e.data?.fit?fitOrder(e.data):preparePages(e.data).catch(error=>postMessage({error:String(error?.stack||error)}))
}
export default ''
