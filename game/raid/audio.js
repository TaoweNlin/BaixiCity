import {clip,rifles} from './foley.js'
import {lines,voiceBank} from './voices.js'
import {attachPCM,acquirePCM} from '../tps/sound-cache.js'
export {clip}

function bytes(data){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data).buffer
 const raw=atob(data),buf=new Uint8Array(raw.length)
 for(let i=0;i<buf.length;i++)buf[i]=raw.charCodeAt(i)
 return buf.buffer
}
export function makeRaidAudio(ctx,bus,prepared){
 attachPCM(ctx,prepared)
 const sounds=new Map(),playing=new Set(),voices=new Map(),levels=new WeakMap()
 const speechBus=ctx.createGain()
 speechBus.connect(bus)
 function lower(node,seconds=.042){
   const volume=node&&levels.get(node)
   if(!volume)return
   const t=ctx.currentTime
   volume.cancelScheduledValues(t);volume.setValueAtTime(volume.value,t)
   volume.linearRampToValueAtTime(0,t+seconds);node.stop(t+seconds+.006)
 }
 function alertMix(length){
   const t=ctx.currentTime,vol=speechBus.gain
   vol.cancelScheduledValues(t);vol.setValueAtTime(vol.value,t)
   vol.linearRampToValueAtTime(.41,t+.045)
   vol.setValueAtTime(.41,t+length-.037)
   vol.linearRampToValueAtTime(1,t+length+.144)
 }
 let speech=null,active=null,waiting=null,serial=0,epoch=0,fault=null,voiceCount=0
 function prime(){
   prepared?.start()
   if(waiting)return waiting
   waiting=ctx.decodeAudioData(bytes(voiceBank)).then(data=>speech=data).catch(e=>{fault=String(e)})
   return waiting
 }
 function emit(buffer,e,start,length,rate=1){
   if(!buffer)return
   const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
   src.buffer=buffer;src.playbackRate.value=rate
   gain.gain.value=Math.min(1.4,e.gain??1)*(e.voice?e.priority?1.09:.82:.78)
   pan.pan.value=e.pan||0
   src.connect(gain).connect(pan).connect(e.voice&&e.priority&&!e.warning?speechBus:bus)
   src.onended=()=>{
     src.disconnect();pan.disconnect();gain.disconnect();playing.delete(src);if(src===active)active=null
     if(e.actor&&voices.get(e.actor)===src)voices.delete(e.actor)
   }
   if(e.voice){
     levels.set(src,gain.gain)
     const other=e.actor&&voices.get(e.actor)
     if(e.actor){lower(other);voices.set(e.actor,src)}
     if(e.warning)alertMix(length)
     else if(e.priority){
       if(active!==other)lower(active,.069)
       active=src
     }
     voiceCount++
   }
   playing.add(src)
   src.start(0,start,length)
 }
 function play(e){
   if(e.reset){
     epoch++
     for(const node of playing)node.stop()
     voices.clear();active=null
     speechBus.gain.cancelScheduledValues(ctx.currentTime)
     speechBus.gain.setValueAtTime(1,ctx.currentTime)
     return
   }
   if(e.voice){
    const line=lines[e.voice],session=epoch
    if(!line)return
    const speak=()=>{if(session===epoch)emit(speech,e,line[2],line[3],e.rate)}
    if(speech)speak()
    else prime().then(speak)
    return
   }
   const variation=e.take??(rifles[e.name]?serial++%3:0),key=e.name+variation
   if(!sounds.has(key)){
    sounds.set(key,acquirePCM(ctx,'world',e.name,variation,clip))
   }
   const buffer=sounds.get(key)
   emit(buffer,e,0,buffer.duration,e.rate)
 }
 return {prime,play,stats:()=>({fault,synthesis:prepared?.stats,clips:sounds.size,seconds:speech?.duration??0,voiceCount,playing:playing.size})}
}
