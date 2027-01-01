import {sample} from './sound.js'
import {clip} from '../raid/foley.js'
import {pcmRate} from './sound-cache.js'
import {patches} from '../fleet/research/sound/bank.js'
import {ambiencePatches} from '../fleet/research/sound/nature.js'

// Same synthesis kernels and source rates as the transport and ambience
// graphs, with plain transferable channels in place of device AudioBuffers.
function cityBeds(send){
 const transfer=[]
 const host={sampleRate:48000,createBuffer(count,length,rate){
   const channels=Array.from({length:count},()=>new Float32Array(length))
   for(const channel of channels)transfer.push(channel.buffer)
   return {sampleRate:rate,length,numberOfChannels:count,channels,getChannelData:i=>channels[i]}
 }}
 const noise=host.createBuffer(1,Math.round(host.sampleRate*3.7),host.sampleRate)
 const white=noise.getChannelData(0)
 for(let i=0;i<white.length;i++)white[i]=Math.random()*2-1
 const pack=bank=>Object.fromEntries(Object.entries(bank).map(([key,b])=>[key,{rate:b.sampleRate,channels:b.channels}]))
 const city={base:pack({noise}),transport:pack(patches(host,{noise})),ambience:pack(ambiencePatches(host,95,noise))}
 send({city},transfer)
}

// The offline build embeds this worker. Prioritise draw, first burst,
// common impacts and early foot contacts over infrequent boss effects.
export function synthesizeBank(send){
 cityBeds(send)
 const seen=new Set()
 function write(bank,name,take=0){
   const key=bank+'/'+name+'/'+take
   if(seen.has(key))return
   seen.add(key)
   const wave=(bank==='player'?sample:clip)(name,pcmRate(bank),take)
   send({bank,name,take,wave},[wave.buffer])
 }
 const player=(name,take=0)=>write('player',name,take)
 const world=(name,take=0)=>write('world',name,take)
 for(const name of ['form','draw','02','metal','hit','brass','armor','crit','kill','break'])player(name)
 for(const name of ['sole','wallConcrete','wallCloth','rifleA','shield','pass','tissue'])world(name)
 for(let i=0;i<3;i++)for(const name of ['02','08','09','36','41'])player(name,i)
 for(const name of ['away','tick','out','open','insert','close','empty','wood','stone','glass','sea','interrupt'])player(name)
 for(let i=0;i<3;i++)for(const name of [
   'sole','kit','plated','wallPanel','wallTimber','wallConcrete','wallCloth',
   'rifleA','rifleB','rotor','rail','launcher'
 ])world(name,i)
 for(const name of ['shield','tissue','shatter','blast','boom','gate','splinter','fuse','pass','break',
   'steel','read','accept','lure','capacitor','checkpoint','success','fail','med','repair','pause','resume'])world(name)
 send({done:true})
}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 self.onmessage=()=>synthesizeBank((data,transfer)=>self.postMessage(data,transfer))
}
