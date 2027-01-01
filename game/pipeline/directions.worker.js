import bytes from '@arcforge2/wasm/kernels/route.wasm'
import {directions} from './directions.js'
let ready=null
self.onmessage=async({data})=>{
 try{
   if(data.ways){
     ready=directions(bytes,data.ways)
     const {stats}=await ready
     self.postMessage({stats});return
   }
   const graph=await ready
   const route=graph.solve(data.from,data.to,data.mode)
   self.postMessage({route,id:data.id})
 }catch(error){self.postMessage({message:String(error?.message??error),id:data.id})}
}
