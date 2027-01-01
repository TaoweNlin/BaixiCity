// Re-schedule the exact game foley on the clock of the captured frames.
import fs from 'node:fs'
import path from 'node:path'
import {sample} from '../game/tps/sound.js'
const dir=process.argv[2],sr=48000
const log=JSON.parse(fs.readFileSync(path.join(dir,'recording.json'),'utf8'))
const n=Math.ceil(log.seconds*sr)
const l=new Float32Array(n),r=new Float32Array(n)
let serial=0
const cache=new Map()
for(const [name,t] of log.cues){
 const variation=/^\d+$/.test(name)?serial++%3:0
 const key=name+'.'+variation
 if(!cache.has(key))cache.set(key,sample(name,sr,variation))
 const voice=cache.get(key),start=Math.max(0,Math.round((t-1/log.hz)*sr))
 const side=['out','insert'].includes(name)?-.11:name==='crit'?.065:0
 for(let j=0;j<voice.length&&j+start<n;j++){
   l[start+j]+=voice[j]*(1-side);r[start+j]+=voice[j]*(1+side)
 }
}
const b=Buffer.alloc(44+4*n)
b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28)
b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40)
function pcm(x){return Math.round(Math.tanh(1.18*x)*29200)}
for(let i=0;i<n;i++){
 b.writeInt16LE(pcm(l[i]),44+4*i)
 b.writeInt16LE(pcm(r[i]),46+4*i)
}
fs.writeFileSync(path.join(dir,'fx.wav'),b)
console.log('Foley',cache.size,'voices',log.cues.length,'cues',n,'frames')

