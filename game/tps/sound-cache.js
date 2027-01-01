// Prepare PCM during menu loading, without unlocking an AudioContext or
// issuing silent playback. Each native buffer is copied on first use only.
const attached=new WeakMap()
const id=(bank,name,take)=>bank+'/'+name+'/'+take
export const pcmRate=bank=>bank==='world'?24000:48000
export function attachPCM(ctx,prep){if(prep)attached.set(ctx,prep)}
export function acquirePCM(ctx,bank,name,take,synth){
 const rate=pcmRate(bank),prep=attached.get(ctx)
 const wave=prep?.take(bank,name,take)??synth(name,rate,take)
 const buffer=ctx.createBuffer(1,wave.length,rate)
 buffer.getChannelData(0).set(wave)
 return buffer
}

export function preparePCM(source){
 const table=new Map(),consumed=new Set()
 const stats={phase:'idle',prepared:0,hits:0,cold:0,bytes:0}
 let task,url,city=null,listener=null
 function hydrate(ctx){
   if(!city)return null
   const install=bank=>Object.fromEntries(Object.entries(bank).map(([key,{rate,channels}])=>{
     const buffer=ctx.createBuffer(channels.length,channels[0].length,rate)
     for(let i=0;i<channels.length;i++)buffer.getChannelData(i).set(channels[i])
     return [key,buffer]
   }))
   const result={noise:install(city.base).noise,transport:install(city.transport),ambience:install(city.ambience)}
   city=null;stats.city='installed'
   return result
 }
 function deliver(){
   if(!listener)return
   const accept=listener
   listener=null
   accept()
 }
 function cityAudio(ctx,receive){
   start()
   if(stats.phase==='warming'&&!city)listener=()=>receive(hydrate(ctx))
   else receive(hydrate(ctx))
 }
 function finish(phase){
   task?.terminate();task=null
   if(url)URL.revokeObjectURL(url)
   url=null;stats.phase=phase
   deliver()
 }
 function start(){
   if(stats.phase!=='idle')return
   if(!source||typeof Worker!=='function'){finish('local');return}
   stats.phase='warming'
   try{
     url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
     task=new Worker(url,{name:'白汐 / 战斗拟音'})
     task.onerror=e=>{e.preventDefault?.();finish('local')}
     task.onmessage=({data})=>{
       if(data.done){finish('ready');return}
       if(data.city){city=data.city;stats.city='prepared';deliver();return}
       const key=id(data.bank,data.name,data.take)
       if(consumed.has(key))return
       table.set(key,data.wave);stats.bytes+=data.wave.byteLength;stats.prepared++
     }
     task.postMessage('warm')
   }catch{finish('local')}
 }
 function take(bank,name,variation){
   start()
   const key=id(bank,name,variation),wave=table.get(key)
   consumed.add(key)
   if(!wave){stats.cold++;return}
   table.delete(key);stats.bytes-=wave.byteLength;stats.hits++
   return wave
 }
 return {start,take,cityAudio,stats}
}
