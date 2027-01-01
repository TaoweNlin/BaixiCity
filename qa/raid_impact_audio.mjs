// Node-only audio lifecycle and data integrity test. Does not attach a
// device, launch a renderer or synthesize any narrative voice content.
import {mkdirSync,writeFileSync} from 'node:fs'
import {Worker as Thread,isMainThread,parentPort} from 'node:worker_threads'
import {strict as assert} from 'node:assert'
import {synthesizeBank} from '../game/tps/sound-bank.worker.js'
import {preparePCM,pcmRate} from '../game/tps/sound-cache.js'
import {equipmentSound,sample} from '../game/tps/sound.js'
import {makeRaidAudio,clip} from '../game/raid/audio.js'
import {patches} from '../game/fleet/research/sound/bank.js'
import {createTransportSound} from '../game/fleet/research/sound/index.js'
import {createCityAmbience,ambiencePatches} from '../game/fleet/research/sound/nature.js'

if(!isMainThread){
 synthesizeBank((data,transfer)=>parentPort.postMessage(data,transfer))
}else{
 const out=new URL('../output/raid10/impact/',import.meta.url)
 mkdirSync(out,{recursive:true})
 let resolve,reject,done=false
 const ready=new Promise((yes,no)=>{resolve=yes;reject=no})
 const names=[]
 const original=globalThis.Worker
 class LocalThread{
   postMessage(){
     this.job=new Thread(new URL(import.meta.url))
     this.job.on('message',data=>{
       if(!data.done&&!data.city){
         assert.ok(data.wave.every(Number.isFinite))
         const {bank,name,take}=data
         names.push({bank,name,take})
       }
       this.onmessage({data})
       if(data.done){done=true;resolve()}
     })
     this.job.on('error',reject)
     this.job.on('exit',()=>{if(!done)reject(Error('unexpected audio worker exit'))})
   }
   terminate(){return this.job?.terminate()}
 }
 function context(){
   const started=[]
   const param=()=>({setTargetAtTime(){},setValueAtTime(){},cancelScheduledValues(){}})
   function node(){return {gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),connect(n){return n},disconnect(){},
       start(){started.push(this.buffer);this.onended?.()},stop(){}}}
   return {ctx:{
     sampleRate:48000,currentTime:0,createGain:node,createStereoPanner:node,createBufferSource:node,createWaveShaper:node,createBiquadFilter:node,
     createBuffer(n,len,rate){const raw=Array.from({length:n},()=>new Float32Array(len));return {duration:len/rate,length:len,numberOfChannels:n,getChannelData(i=0){return raw[i]},sampleRate:rate}}
   },started}
 }
 const clock=()=>performance.now(),n3=x=>+x.toFixed(3)
 globalThis.Worker=LocalThread
 const prepareStart=clock(),prepared=preparePCM('node-test')
 prepared.start();prepared.start()
 await ready
 const report={preparedMs:n3(clock()-prepareStart),worker:{...prepared.stats},play:{},variation:{}}
 assert.equal(report.worker.phase,'ready');assert.ok(names.length>65)
 const {ctx,started}=context(),game=makeRaidAudio(ctx,{},prepared)
 const cityStart=clock()
 prepared.cityAudio(ctx,beds=>{
   assert.ok(beds.transport.exhaust&&beds.ambience.flow&&beds.noise)
   report.city={installMs:n3(clock()-cityStart),transport:Object.keys(beds.transport).length,ambience:Object.keys(beds.ambience).length}
   const stage=context().ctx,bus=stage.createGain(),noise=beds.noise
   const begin=clock()
   const engine=createTransportSound(stage,bus,{noise,prepared:beds.transport})
   const natural=createCityAmbience(stage,bus,{noise,prepared:beds.ambience})
   engine.setEnabled(true);natural.setEnabled(true)
   report.city.graphMs=n3(clock()-begin)
   const old=clock()
   const original={transport:patches(stage,{noise}),ambience:ambiencePatches(stage,95,noise)}
   report.city.legacySynthesisMs=n3(clock()-old)
   for(const domain of ['transport','ambience'])for(const [key,ref] of Object.entries(original[domain])){
     const baked=beds[domain][key]
     assert.equal(ref.sampleRate,baked.sampleRate)
     assert.equal(ref.numberOfChannels,baked.numberOfChannels)
     for(let i=0;i<ref.numberOfChannels;i++)assert.deepEqual(ref.getChannelData(i),baked.getChannelData(i))
   }
   console.log('exact city wave match',report.city)
 })
 const fire=({name,bank,take})=>bank==='world'?game.play({name,take}):equipmentSound(ctx,{},name)
 for(const cue of names){
   const start=clock()
   fire(cue)
   const ms=clock()-start
   const {name,take,bank}=cue,key=bank+'/'+name+'/'+take
   const data=started.at(-1).getChannelData(0)
   const ref=(bank==='world'?clip:sample)(name,pcmRate(bank),take)
   assert.deepEqual(data,ref,key)
   let peak=0,energy=0
   for(const v of data){peak=Math.max(peak,Math.abs(v));energy+=v*v}
   assert.ok(peak>.001&&peak<=1.05,key+' unexpected peak '+peak)
   report.play[key]={ms:n3(ms),peak:n3(peak),rms:n3(Math.sqrt(energy/data.length))}
 }
 assert.equal(game.stats().fault,null)
 assert.equal(game.stats().playing,0)
 assert.equal(prepared.stats.hits,names.length)
 assert.equal(prepared.stats.cold,0)
 assert.equal(prepared.stats.bytes,0)
 report.after={...prepared.stats}
 globalThis.Worker=undefined
 const fallback=preparePCM('blocked'),other=context()
 const offline=makeRaidAudio(other.ctx,{},fallback)
 for(const {name,bank,take} of names){
   if(bank==='world')offline.play({name,take})
   else equipmentSound(other.ctx,{},name)
 }
 assert.deepEqual(other.started.map(b=>b.getChannelData(0)),started.map(b=>b.getChannelData(0)))
 assert.equal(fallback.stats.phase,'local')
 report.local={...fallback.stats}
 globalThis.Worker=original
 const rate=48000,src=new Float32Array(rate*7)
 function insert(clip,time,gain){
    let i=Math.round(rate*time)
    for(const k of clip){if(i>=src.length)break;src[i++]+=gain*k}
 }
 const sequence=[['02',.094,4],['08',.073,3],['09',.121,3],['36',1.04,1],['41',.185,3]]
 for(const [idx,[name,pace,count]] of sequence.entries()){
    const a=sample(name,rate,0),b=sample(name,rate,1)
    let ab=0,aa=0,bb=0
    for(let i=0;i<a.length;i++){ab+=a[i]*b[i];aa+=a[i]**2;bb+=b[i]**2}
    report.variation[name]=n3(ab/Math.sqrt(aa*bb))
    assert.ok(Math.abs(report.variation[name])<.92)
    for(let j=0;j<count;j++)insert(sample(name,rate,j%3),.1+idx*1.06+pace*j,.74)
 }
 for(const [i,name] of ['hit','armor','break','crit','kill','interrupt'].entries())insert(sample(name,rate),5.36+.248*i,.88)
 const pcm=Buffer.alloc(44+src.length*2)
 pcm.write('RIFF',0);pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
 pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22)
 pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34)
 pcm.write('data',36);pcm.writeUInt32LE(src.length*2,40)
 for(let i=0;i<src.length;i++)pcm.writeInt16LE(Math.round(31200*Math.tanh(src[i])),44+i*2)
 writeFileSync(new URL('foley.wav',out),pcm)
 writeFileSync(new URL('audio.json',out),JSON.stringify(report,null,2))
 console.log(JSON.stringify({worker:report.worker,after:report.after,local:report.local,elapsed:report.preparedMs,rifle:report.play['player/02/0'],variation:report.variation}))
}
