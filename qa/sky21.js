// page.evaluate(source, {modes:[{}, {pairedSkyLight:true}], frames:92})
// Use a paused #audit game. All kernels, textures and inputs stay native.
// Isolate the dispatches for timing without modifying shipping shaders.
async({modes=[{}, {pairedSkyLight:true,tightCloudBounds:true,gatherSkyAtlas:true}],frames=92,rate=45,readback=true,separate=true}={})=>{
 const {device:d,frame,sky}=qa.look.native
 if(!d.features.has('timestamp-query'))throw Error('WebGPU timestamp-query required')
 const median=(a,f=.5)=>+a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*f))].toFixed(5)
 const describe=a=>({n:a.length,avg:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(5),p50:median(a),p95:median(a,.95)})
 const U=GPUBufferUsage
 const fence=d.createBuffer({size:8,usage:U.COPY_DST|U.MAP_READ})
 async function waitForGPU(){
   const commands=d.createCommandEncoder()
   commands.clearBuffer(fence)
   d.queue.submit([commands.finish()])
   await fence.mapAsync(GPUMapMode.READ)
   fence.unmap()
 }
 async function digest(){
   const parts=[],s=sky.stats()
   let bytes=0
   for(let i=0;i<=s.mips;i++){
     const irradiance=i===s.mips,mipLevel=irradiance?0:i,texture=irradiance?sky.irradiance:sky.texture
     const width=Math.max(1,texture.width>>mipLevel),height=Math.max(1,texture.height>>mipLevel)
     const row=Math.ceil(8*width/256)*256
     parts.push({texture,mipLevel,width,height,row,offset:bytes})
     bytes+=height*row
   }
   const buffer=d.createBuffer({size:bytes,usage:U.COPY_DST|U.MAP_READ})
   try{
     const e=d.createCommandEncoder()
     for(const {texture,mipLevel,width,height,row,offset} of parts){
       e.copyTextureToBuffer({texture,mipLevel},{buffer,bytesPerRow:row,offset},[width,height,1])
     }
     d.queue.submit([e.finish()])
     await buffer.mapAsync(GPUMapMode.READ)
     const data=buffer.getMappedRange()
     const hash=async(offset,length)=>{
       const x=await crypto.subtle.digest('SHA-256',new Uint8Array(data,offset,length))
       return [...new Uint8Array(x)].map(n=>n.toString(16).padStart(2,'0')).join('')
     }
     const result=[]
     for(const p of parts)result.push(await hash(p.offset,p.row*p.height))
     return {bytes,mipsAndIrradiance:result}
   }finally{buffer.destroy()}
 }
 async function run(mode){
   const count=2048,labels=[],query=d.createQuerySet({type:'timestamp',count})
   const result=d.createBuffer({size:count*8,usage:U.COPY_SRC|U.QUERY_RESOLVE})
   const read=d.createBuffer({size:count*8,usage:U.COPY_DST|U.MAP_READ})
   const eye=frame.eye.clone(),sun=frame.sun.clone?.()??frame.sun
   const input={time:0,frameIndex:0,eye,sun,settings:{...frame.settings,pairedSkyLight:false,gatherSkyAtlas:false,tightCloudBounds:false,...mode},
     quality:frame.quality,weather:frame.weather,night:frame.night,evening:frame.evening}
   const start=sky.stats()
   function stamp(label){
     const begin=labels.length*2
     if(begin+1>=count)throw Error('Reduce frame count')
     labels.push([input.frameIndex,label])
     return {querySet:query,beginningOfPassWriteIndex:begin,endOfPassWriteIndex:begin+1}
   }
   try{
     sky.invalidate()
     for(let i=0;i<frames;i++){
       const e=d.createCommandEncoder()
       input.time=i/rate;input.frameIndex=i
       eye.copy(frame.eye);eye.x+=input.time*4.2;eye.z+=Math.sin(input.time*.96)*2
       const stamped={beginComputePass(desc){
         if(!separate)return e.beginComputePass({...desc,timestampWrites:stamp('sky')})
         let pipe,bind
         return {setPipeline(p){pipe=p},setBindGroup(i,b){bind=b},end(){},
           dispatchWorkgroups(...dims){
             const label=pipe.label.split('/').at(-1)
             const p=e.beginComputePass({label,timestampWrites:stamp(label)})
             p.setPipeline(pipe);p.setBindGroup(0,bind);p.dispatchWorkgroups(...dims);p.end()
           }}
       }}
       sky.encode(stamped,input)
       d.queue.submit([e.finish()])
       if((i&15)===15){
         await waitForGPU()
         if(i===15)console.warn('sky21 first 16 frames completed')
       }
     }
     const commands=d.createCommandEncoder()
     commands.resolveQuerySet(query,0,labels.length*2,result,0)
     commands.copyBufferToBuffer(result,0,read,0,labels.length*16)
     d.queue.submit([commands.finish()])
     await read.mapAsync(GPUMapMode.READ)
     const t=new BigUint64Array(read.getMappedRange()),samples={},total=Array(frames).fill(0)
     for(let j=0;j<labels.length;j++){
       const [i,label]=labels[j],ms=Number(t[j*2+1]-t[j*2])/1e6
       total[i]+=ms
       if(i>1)(samples[label]??=[]).push(ms)
     }
     const end=sky.stats(),changes={}
     for(const k of ['cloudStripes','cloudCycles','panoramas','convolutions','veilUpdates'])changes[k]=end[k]-start[k]
     return {mode,changes,fullBuild:total[0],total:describe(total.slice(2)),
       kernels:Object.fromEntries(Object.entries(samples).map(([k,a])=>[k,describe(a)])),
       pixels:readback?await digest():undefined,diagnostics:await sky.diagnostics()}
   }finally{query.destroy();result.destroy();read.destroy()}
 }
 console.warn('sky21 waiting for initial queue')
 const results=[]
 try{
   await waitForGPU()
   for(const mode of modes){
     console.warn('sky21 begin',JSON.stringify(mode))
     results.push(await run(mode))
     console.warn('sky21 end',JSON.stringify(mode),JSON.stringify(results.at(-1).total))
   }
 }
 finally{fence.destroy();sky.invalidate()}
 return {results,errors:qa.look.native.errors}
}
