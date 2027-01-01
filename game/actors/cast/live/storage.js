// Local files can be opened in private mode, with a full disk or with
// storage disabled. None of those cases may change the character rendered.
const name='BaixiCity.citizen-geometry.1',shelf='pages'
export async function openShelf(){
 try{
   if(!globalThis.crypto?.subtle||!globalThis.indexedDB)return null
   return await new Promise(resolve=>{
      let expired=false
      const request=indexedDB.open(name,1)
      const fail=()=>{expired=true;resolve(null)}
      const timer=setTimeout(fail,1800)
      request.onupgradeneeded=()=>request.result.createObjectStore(shelf)
      request.onerror=request.onblocked=()=>{clearTimeout(timer);fail()}
      request.onsuccess=()=>{
         clearTimeout(timer)
         const db=request.result
         db.onversionchange=()=>db.close()
         if(expired)db.close()
         else resolve(db)
      }
   })
 }catch{return null}
}
export function transact(db,key,record){
 if(!db)return Promise.resolve(null)
 return new Promise(resolve=>{
   try{
     const tx=db.transaction(shelf,record?'readwrite':'readonly')
     const store=tx.objectStore(shelf)
     const job=record?store.put(record,key):store.get(key)
     const timer=setTimeout(()=>{try{tx.abort()}catch{};resolve(null)},2500)
     tx.onabort=tx.onerror=()=>{clearTimeout(timer);resolve(null)}
     tx.oncomplete=()=>{clearTimeout(timer);resolve(job.result??null)}
   }catch{resolve(null)}
 })
}
export async function digest(bytes){
 const value=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(value),n=>n.toString(16).padStart(2,'0')).join('')
}
