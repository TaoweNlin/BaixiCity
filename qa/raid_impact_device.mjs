// Browser-free lifecycle test. No audio device, media or browser is opened.
// Only the offline worker-text import is substituted: plain Node has no
// build-time loader. The independent audio suite exercises the real worker.
import {registerHooks} from 'node:module'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
const hooks=registerHooks({resolve(spec,ctx,next){
 if(spec.endsWith('?worker-text'))return {shortCircuit:true,url:'data:text/javascript,export default ""'}
 return next(spec,ctx)
}})
const {soundBank}=await import('../game/client/audio.js')
hooks.deregister()
const history=[]
let device,blocked=false,auto=false
class VirtualDevice{
 constructor(){
   if(blocked)throw Error('device unavailable')
   device=this;this.currentTime=0;this.sampleRate=48000;this.destination={}
   this.state=auto?'running':'suspended'
   this.nodes=0;this.started=0;this.resumed=0
   history.push(this)
 }
 async resume(){this.resumed++;this.state='running'}
 async suspend(){this.state='suspended'}
 async close(){this.state='closed'}
 async decodeAudioData(){return {duration:138}}
 createPeriodicWave(){return {}}
 createBuffer(n,len,rate){
   const arr=Array.from({length:n},()=>new Float32Array(len))
   return {numberOfChannels:n,sampleRate:rate,length:len,duration:len/rate,getChannelData(i){return arr[i]}}
 }
 createGain(){
   this.nodes++
   const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},
     cancelScheduledValues(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
   const o={connect:n=>n,disconnect(){},start:()=>{this.started++},stop(){},gain:param(),pan:param(),
     playbackRate:param(),frequency:param(),Q:param(),delayTime:param()}
   if(!this.bus)this.bus=o
   return o
 }
 createBufferSource(){return this.createGain()}
 createBiquadFilter(){return this.createGain()}
 createWaveShaper(){return this.createGain()}
 createOscillator(){return this.createGain()}
 createStereoPanner(){return this.createGain()}
}
const listeners={}
globalThis.AudioContext=VirtualDevice
globalThis.window={AudioContext:VirtualDevice,addEventListener(name,fn){listeners[name]=fn}}
globalThis.document={body:{dataset:{raid:'brief'}},hidden:false}
globalThis.location={hash:'#raid'}
Object.defineProperty(navigator,'userActivation',{value:{hasBeenActive:false},configurable:true})
const disabled={sound:false},silent=soundBank(disabled)
listeners.pointerdown({isTrusted:true});silent.enabled(true)
assert.equal(history.length,0,'muted setup')
document.hidden=true
const hidden=soundBank({sound:true})
listeners.keydown({isTrusted:true});hidden.enabled(true)
assert.equal(history.length,0,'hidden setup')
document.hidden=false
for(const running of [false,true]){
 auto=running
 const option={sound:true},saved=history.length,fx=soundBank(option)
 const parked=device
 assert.equal(history.length,saved+1)
 assert.equal(device.state,'suspended')
 assert.equal(device.started,0);assert.equal(device.nodes,0)
 fx.enabled(true);listeners.pointerdown({isTrusted:false});fx.play('tps.02')
 assert.equal(device.nodes,0,'no playback or connections before gesture')
 listeners.pointerdown({isTrusted:true});await Promise.resolve()
 assert.equal(fx.fault,null)
 assert.equal(device,parked);assert.equal(device.state,'running')
 assert.ok(device.started>0)
 const before=device.started
 fx.play('tps.02');assert.equal(device.started,before+1)
 fx.enabled(false);assert.equal(device.bus.gain.value,0)
 document.hidden=true;device.state='suspended';listeners.keydown({isTrusted:true})
 assert.equal(device.state,'suspended')
 document.hidden=false;option.sound=false;fx.enabled(true)
 assert.equal(device.state,'suspended')
 option.sound=true;fx.enabled(true)
 assert.equal(device.state,'running');assert.equal(device.bus.gain.value,.43)
 assert.equal(device,parked)
}
const setup={sound:true},unopened=soundBank(setup)
setup.sound=false;unopened.enabled(false)
assert.equal(device.state,'closed');assert.equal(device.started,0)
blocked=true
const fallback=soundBank({sound:true})
blocked=false;listeners.keydown({isTrusted:true});await Promise.resolve()
assert.equal(fallback.fault,null);assert.equal(device.state,'running')
assert.ok(device.started>0)
const out=new URL('../output/raid10/impact/',import.meta.url)
mkdirSync(out,{recursive:true})
const report=history.map(d=>({state:d.state,resumed:d.resumed,nodes:d.nodes,started:d.started}))
writeFileSync(new URL('device.json',out),JSON.stringify(report,null,2))
console.log('virtual audio lifecycle passed',report)
