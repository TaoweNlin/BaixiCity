// Recreate the exact gameplay cue timeline for a fixed-clock capture.
// The recording never accesses a microphone or any desktop audio device.
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {clip} from '../game/raid/audio.js'
import {voiceBank,lines} from '../game/raid/voices.js'
import {sample} from '../game/tps/sound.js'
const dir=process.argv[2]
const {cues,seconds}=JSON.parse(fs.readFileSync(path.join(dir,'timeline.json'),'utf8'))
const rate=process.argv.includes('--48k')?48000:24000
const pcm=spawnSync('ffmpeg',['-nostdin','-loglevel','error','-i','pipe:0','-ar',String(rate),'-ac','1','-f','f32le','pipe:1'],{input:Buffer.from(voiceBank,'base64'),maxBuffer:32*1024*1024,windowsHide:true})
if(pcm.error)throw pcm.error
if(pcm.status!==0)throw new Error(pcm.stderr.toString())
const speech=new Float32Array(pcm.stdout.buffer,pcm.stdout.byteOffset,pcm.stdout.length/4)
const size=Math.ceil(rate*seconds),left=new Float32Array(size),right=new Float32Array(size)
let serial=0
const perGun=Object.create(null)
const bank=new Map()
function source(e){
 const world=typeof e==='object'
 const name=world?e.name:e
 const many=/^(02|08|09|36|41|rail|launcher|rifleA|rifleB|rotor)$/.test(name)
 const count=e.take??(many?(world?serial++%3:(perGun[name]||0)):0)
 if(!world&&many)perGun[name]=(count+1)%3
 const id=String(+world)+name+count
 if(!bank.has(id))bank.set(id,world?clip(name,24000,count):sample(name,48000,count))
 return bank.get(id)
}
const alarms=cues.filter(([,e])=>e.warning).map(([t,e])=>[t,t+lines[e.voice][3]])
const muteWhenAlarm=t=>{
 let gain=1
 for(const [start,end] of alarms){
   if(t<start||t>end+.144)continue
   gain=Math.min(gain,1-.59*Math.max(0,Math.min(1,(t-start)/.045,(end+.144-t)/.181)))
 }
 return gain
}
for(let j=0;j<cues.length;j++){
 const [time,e,cut]=cues[j]
 const at=Math.max(0,Math.round((time-.008)*rate))
 if(at>=size||!e||e.reset)continue
 // Two adjacent takes of the same phase may trigger the same reply on
 // opposite sides of a cut. Keep only the complete one for the montage.
 if(e.priority&&e.voice&&cues.slice(j+1).some(([t,q,nextCut])=>
     nextCut!==cut&&q.voice===e.voice&&t-time<1.7))continue
 const voice=e.voice&&lines[e.voice],x=voice?speech:source(e)
 const offset=voice?Math.floor(voice[2]*rate):0,step=(e.rate??1)*(voice?1:(typeof e==='object'?24000:48000)/rate)
 const end=voice?offset+Math.floor(voice[3]*rate):x.length
 // Carry a line across an edit until a new actor turn replaces it.
 let limit=Math.min(voice?size:Math.round(cut*rate),at+Math.floor((end-offset)/step),size)
 if(voice&&(e.priority||e.actor)){
   const next=cues.slice(j+1).find(([,q])=>q.reset||q.voice&&(!e.warning&&!q.warning&&e.priority&&q.priority||e.actor&&q.actor===e.actor))
   if(next)limit=Math.min(limit,Math.floor(next[0]*rate))
 }
 const gain=(e.gain??1)*(voice?e.priority?.93:.57:typeof e==='string'?.69:.51)
 const pan=e.pan??0,L=gain*Math.sqrt(1-pan),R=gain*Math.sqrt(1+pan)
 for(let k=at;k<limit;k++){
    const t=offset+(k-at)*step,i=Math.floor(t),r=t-i
    const y=(x[i]+r*((x[i+1]??0)-x[i]))*Math.min(1,(limit-k)/321,(size-k)/2980)
    const f=voice&&e.priority&&!e.warning?muteWhenAlarm(k/rate):1
    left[k]+=L*y*f;right[k]+=R*y*f
 }
}
const raw=Buffer.alloc(size*4)
const out=x=>Math.round(30118*Math.tanh(1.12*x))
for(let i=0;i<size;i++){
 raw.writeInt16LE(out(left[i]),i*4);raw.writeInt16LE(out(right[i]),i*4+2)
}
fs.writeFileSync(path.join(dir,'mix.pcm'),raw)
console.log('timeline',seconds.toFixed(2),'s',cues.length,'clips',cues.filter(e=>e[1].voice).length,'voices')
