import {wire} from '../bake.js'
// Node and browser ESM development imports carry a harmless empty string.
// The offline compiler bundles this entry separately and exports its text.
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 globalThis.onmessage=event=>{
   const {key}=event.data,t=performance.now()
   try{
     const {geometry,send}=wire(event.data)
     globalThis.postMessage({key,geometry,ms:performance.now()-t},send)
   }catch(error){
     globalThis.postMessage({key,error:String(error?.stack||error)})
   }
 }
 globalThis.postMessage({ready:true})
}
export default ''
