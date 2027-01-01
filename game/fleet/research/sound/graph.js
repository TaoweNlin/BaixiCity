import {clamp} from './bank.js'

// Each control is a slew to the new state, never a sample discontinuity.
// Suppress duplicate automation points while an input is stationary.
function smoothParam(param,initial,epsilon=.00008){
 let previous=initial
 param.value=initial
 return (value,time,lag=.056)=>{
  if(!Number.isFinite(value)||value===previous||(value!==0&&Math.abs(previous-value)<=epsilon))return
  param.setTargetAtTime(value,time,lag)
  previous=value
 }
}
export function graph(ctx,output,buffer,volume){
 const nodes=[],loops=[],stops=[],short=new Set()
 let stopped=false
 const wire=(node,to)=>{
  if(to)node.connect(to)
  nodes.push(node);return node
 }
 const gain=(to,level=1)=>{
  const node=wire(ctx.createGain(),to)
  node.gain.value=level
  return node
 }
 const filter=(to,type,hz,q)=>{
  const f=wire(ctx.createBiquadFilter(),to)
  f.type=type;f.frequency.value=hz;f.Q.value=q
  return f
 }
 const pan=(to,x=0)=>{
  if(!ctx.createStereoPanner)return {input:to,set:()=>{}}
  const node=wire(ctx.createStereoPanner(),to)
  return {input:node,set:smoothParam(node.pan,x,.008)}
 }
 const wet=gain(output,volume)
 const setVolume=smoothParam(wet.gain,volume)
 const limit=wire(ctx.createWaveShaper(),wet)
 const curve=new Float32Array(1025)
 for(let i=0;i<curve.length;i++)curve[i]=.673*Math.tanh((i/512-1)/.673)
 limit.curve=curve
 const mix=filter(limit,'highpass',28,.032)
 const road=filter(mix,'lowpass',4493,.131)
 const traffic=filter(mix,'lowpass',3486,.166)
 const shade=smoothParam(road.frequency,4493,11),wall=smoothParam(traffic.frequency,3486,11)
 const wake=ctx.currentTime
 function loop(name,to,kind,hz,q,offset){
  const level=gain(to,0)
  const tone=filter(level,kind,hz,q)
  const node=wire(ctx.createBufferSource(),tone)
  node.buffer=buffer[name];node.loop=true
  const g=smoothParam(level.gain,0)
  const f=smoothParam(tone.frequency,hz,1.9)
  const speed=smoothParam(node.playbackRate,1,.00043)
  node.start(wake,offset%node.buffer.duration)
  loops.push(node);stops.push(g)
  return (time,amount,cut,rate,lag=.066)=>{
   g(clamp(amount,0,.88),time,lag)
   if(amount<.00011)return
   f(clamp(cut,32,ctx.sampleRate*.43),time,.047)
   speed(clamp(rate,.128,4.674),time,Math.min(.061,lag))
  }
 }
 const strikes={clutch:0,valve:0,joint:0,latch:0,hiss:0,wash:0}
 function hit(kind,t,level,pitch=1){
  if(stopped||!buffer[kind]||level<=0)return
  const src=ctx.createBufferSource(),amp=ctx.createGain()
  src.buffer=buffer[kind];src.playbackRate.value=clamp(pitch,.611,1.84)
  amp.gain.value=clamp(level,0,.446)
  src.connect(amp);amp.connect(road)
  const event={src,amp}
  short.add(event)
  src.onended=()=>{src.disconnect();amp.disconnect();short.delete(event)}
  src.start(t);strikes[kind]++
 }
 function inside(time,cut,street){
  shade(cut,time,.152)
  wall(street,time,.152)
 }
 function hush(time){
  for(const g of stops)g(0,time,.043)
 }
 function dispose(){
  if(stopped)return
  stopped=true
  for(const node of loops)node.stop()
  for(const {src,amp} of short){
   src.onended=null;src.stop();src.disconnect();amp.disconnect()
  }
  short.clear()
  for(const node of nodes)node.disconnect()
  nodes.length=0;loops.length=0;stops.length=0
 }
 return {traffic,road,loop,pan,inside,hit,strikes,setVolume,hush,dispose,
  stats(){return {loops:loops.length,oneShots:short.size,nodes:nodes.length}}}
}
